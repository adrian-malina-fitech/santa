export const leaderboardKey = 'santa-bug-delivery.leaderboard.v2';
export const legacyLeaderboardKey = 'santa-bug-delivery.leaderboard.v1';

function validLegacyResult(result) {
  return result && /^[A-Z]{3}$/.test(result.nickname) &&
    Number.isInteger(result.seconds) && result.seconds >= 0 && result.seconds <= 240 &&
    Number.isInteger(result.hp) && result.hp >= 1 && result.hp <= 10 &&
    typeof result.id === 'string' && result.id.length <= 100;
}

export function validResult(result) {
  return validLegacyResult(result) &&
    Number.isSafeInteger(result.score) && result.score >= 0 &&
    Number.isSafeInteger(result.bonusPoints) && result.bonusPoints >= 0 && result.bonusPoints <= result.score;
}

export function rankResults(results) {
  return results.filter(validResult).sort((first, second) => second.score - first.score || first.seconds - second.seconds || second.hp - first.hp).slice(0, 100);
}

export function loadResults(storage) {
  const current = storage.getItem(leaderboardKey);
  if (current === null) {
    const legacy = storage.getItem(legacyLeaderboardKey);
    if (legacy === null) return [];
    const parsed = JSON.parse(legacy);
    if (!Array.isArray(parsed)) throw new Error('Invalid legacy leaderboard');
    const migrated = rankResults(parsed.filter(validLegacyResult).map((entry) => ({
      id: entry.id, nickname: entry.nickname, seconds: entry.seconds, hp: entry.hp,
      score: 0, bonusPoints: 0, legacy: true,
    })));
    storage.setItem(leaderboardKey, JSON.stringify(migrated));
    return migrated;
  }
  const parsed = JSON.parse(current);
  if (!Array.isArray(parsed)) throw new Error('Invalid leaderboard');
  return rankResults(parsed);
}

export function saveResult(storage, result) {
  if (!validResult(result)) throw new Error('Invalid result');
  const previous = loadResults(storage);
  const ranked = rankResults([...previous.filter((entry) => entry.id !== result.id), result]);
  storage.setItem(leaderboardKey, JSON.stringify(ranked));
  return ranked;
}

export function createLeaderboard({ onOpen, onClose }) {
  const dialog = document.getElementById('leaderboard-dialog');
  const form = document.getElementById('leaderboard-entry');
  const status = document.getElementById('leaderboard-status');
  const save = document.getElementById('leaderboard-save');
  const selects = [...form.querySelectorAll('select')];
  let pending = null;
  const nickname = () => [0, 1, 2].map((slot) => selects.find((select) => Number(select.dataset.slot) === slot).value).join('');
  const updateNickname = () => { document.getElementById('leaderboard-nickname').textContent = nickname(); };
  const bind = (id, callback) => {
    const element = document.getElementById(id);
    const run = () => { if (element.getAttribute('aria-disabled') !== 'true') callback(); };
    element.addEventListener('click', run);
    element.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') event.preventDefault();
      if (event.key === 'Enter' && !event.repeat) run();
    });
    element.addEventListener('keyup', (event) => { if (event.key === ' ') { event.preventDefault(); run(); } });
  };
  const render = () => {
    const body = document.getElementById('leaderboard-rows');
    body.replaceChildren();
    try {
      const ranked = loadResults(localStorage);
      document.getElementById('leaderboard-empty').hidden = ranked.length > 0;
      [...ranked].reverse().forEach((entry, index) => {
        const row = document.createElement('tr');
        if (index === ranked.length - 1) row.className = 'leaderboard-best';
        const minutes = Math.floor(entry.seconds / 60);
        const time = `${minutes}:${String(entry.seconds % 60).padStart(2, '0')}`;
        const score = entry.legacy ? '0 (OLD)' : String(entry.score);
        [String(ranked.length - index).padStart(2, '0'), entry.nickname, score, time, `${entry.hp}/10`].forEach((text) => {
          const cell = document.createElement('td');
          cell.textContent = text;
          row.append(cell);
        });
        body.append(row);
      });
      status.textContent = pending ? 'RELEASE VERIFIED / THREE LETTERS REQUIRED' : 'LOCAL MEMORY ONLINE / BEST SIGNAL AT THE BOTTOM';
      if (!pending && ranked.some((entry) => entry.legacy)) status.textContent = 'LEGACY RECORDS MIGRATED / PREVIOUS SCORES UNAVAILABLE';
    } catch {
      document.getElementById('leaderboard-empty').hidden = true;
      status.textContent = 'LOCAL MEMORY UNREADABLE / SAVING MAY BE UNAVAILABLE';
    }
  };
  const open = () => {
    if (dialog.open) return;
    form.hidden = !pending;
    save.setAttribute('aria-disabled', 'false');
    if (pending) {
      selects.forEach((select) => {
        const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
        for (let index = letters.length - 1; index > 0; index -= 1) {
          const other = Math.floor(Math.random() * (index + 1));
          [letters[index], letters[other]] = [letters[other], letters[index]];
        }
        select.replaceChildren(...letters.map((letter) => new Option(letter, letter)));
        select.value = 'A';
      });
      updateNickname();
      document.getElementById('leaderboard-run').textContent = `${pending.score} POINTS (${pending.bonusPoints} BONUS) / ${pending.seconds}s / ${pending.hp} HP`;
    }
    render();
    onOpen();
    dialog.showModal();
  };
  selects.forEach((select) => select.addEventListener('change', updateNickname));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!pending) return;
    try {
      saveResult(localStorage, { ...pending, nickname: nickname() });
      pending = null;
      form.hidden = true;
      render();
      status.textContent = 'MEMORY WRITTEN / CHRISTMAS RECORD PRESERVED';
      document.getElementById('leaderboard-close').focus();
    } catch {
      status.textContent = 'WRITE FAILED / STORAGE BLOCKED, FULL, OR CORRUPT / RETRY OR CLOSE';
    }
  });
  bind('leaderboard-save', () => form.requestSubmit());
  bind('leaderboard-close', () => dialog.close());
  bind('leaderboard-motion', () => {
    const stopped = dialog.dataset.still !== 'true';
    dialog.dataset.still = String(stopped);
    document.getElementById('leaderboard-motion').setAttribute('aria-pressed', String(stopped));
  });
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  dialog.addEventListener('close', onClose);
  window.addEventListener('storage', (event) => { if ([leaderboardKey, legacyLeaderboardKey, null].includes(event.key) && dialog.open) render(); });
  return {
    open,
    offer(result) {
      pending = { id: crypto.randomUUID(), seconds: result.seconds, hp: result.hp, score: result.score, bonusPoints: result.bonusPoints };
      open();
    },
    clearPending() { pending = null; },
  };
}