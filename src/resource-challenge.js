export class ResourceRound {
  constructor(random = Math.random) {
    this.random = random;
    this.selected = 0;
    this.gifts = [];
    this.spawned = 0;
    this.resolved = 0;
    this.caught = 0;
    this.missed = 0;
    this.tick = 0;
    this.elapsed = 0;
    this.done = false;
  }

  update(delta) {
    this.elapsed += delta;
    const results = [];
    const interval = Math.max(270, 430 - this.caught * 5);
    while (!this.done && this.elapsed >= interval) {
      this.elapsed -= interval;
      this.tick += 1;
      this.gifts.forEach(gift => {
        gift.step += 1;
        if (gift.step < 6) return;
        const caught = gift.lane === this.selected;
        if (caught) this.caught += 1; else this.missed += 1;
        this.resolved += 1;
        results.push(caught);
      });
      this.gifts = this.gifts.filter(gift => gift.step < 6);
      if (this.spawned < 18 && this.tick % 2 === 1) {
        this.gifts.push({ lane: Math.floor(this.random() * 4), step: 0 });
        this.spawned += 1;
      }
      this.done = this.resolved === 18;
    }
    return results;
  }
}

export function createResourceChallenge(scene, complete) {
  const round = new ResourceRound();
  const music = scene.game.christmasMusic;
  music.setResourceActive(true);
  const layer = scene.add.container(0, 0);
  const art = scene.add.graphics();
  const ink = scene.add.graphics();
  art.fillStyle(0xc54146).fillRect(0, 0, 1100, 650);
  art.fillStyle(0xdcd8ca).fillRect(180, 110, 740, 430);
  art.fillStyle(0x334138).fillRect(198, 126, 704, 396);
  art.fillStyle(0xc8d5ac).fillRect(210, 138, 680, 372);
  const title = scene.add.text(550, 53, 'CPU / GPU OVERLOAD', { fontFamily: 'Courier New', fontSize: '32px', color: '#fff1ce', fontStyle: 'bold' }).setOrigin(0.5);
  const subtitle = scene.add.text(550, 90, 'SANTA LCD-01 // LOW RESOURCE MODE', { fontFamily: 'Courier New', fontSize: '18px', color: '#fff1ce' }).setOrigin(0.5);
  const counter = scene.add.text(550, 163, '', { fontFamily: 'Courier New', fontSize: '21px', color: '#273a28' }).setOrigin(0.5);
  const status = scene.add.text(550, 578, 'CATCH 12 OF 18 GIFTS', { fontFamily: 'Courier New', fontSize: '24px', color: '#fff1ce' }).setOrigin(0.5);
  layer.add([art, ink, title, subtitle, counter, status]);
  scene.disasterLayer.add(layer);
  const lanes = [
    { from: [226, 215], to: [450, 305] }, { from: [226, 345], to: [450, 440] },
    { from: [874, 215], to: [650, 305] }, { from: [874, 345], to: [650, 440] },
  ];
  const surface = document.getElementById('game');
  const previousLabel = surface.getAttribute('aria-label');
  const direction = document.querySelector('.direction');
  const previousParent = direction.parentElement;
  const previousSibling = direction.nextSibling;
  const focusedControl = direction.contains(document.activeElement) ? document.activeElement : null;
  direction.classList.add('lcd-controls');
  surface.append(direction);
  focusedControl?.focus({ preventScroll: true });
  surface.setAttribute('aria-label', 'LCD gift catcher. Four fixed positions: Q or left for upper left, A or down for lower left, W or up for upper right, D or right for lower right. Catch twelve of eighteen gifts.');
  const controls = [...document.querySelectorAll('[data-move]')].map(element => ({
    element, text: element.textContent, title: element.title, label: element.getAttribute('aria-label'), pressed: element.getAttribute('aria-pressed'),
  }));
  const slots = { left: 0, down: 1, up: 2, right: 3 };
  const names = ['Upper left', 'Lower left', 'Upper right', 'Lower right'];
  const arrows = ['\u2196', '\u2199', '\u2197', '\u2198'];
  controls.forEach(({ element }) => {
    const slot = slots[element.dataset.move];
    element.textContent = arrows[slot];
    element.title = names[slot];
    element.setAttribute('aria-label', names[slot]);
  });
  const gift = (horizontal, vertical, alpha) => {
    ink.fillStyle(0x273a28, alpha).fillRect(horizontal - 10, vertical - 10, 20, 20);
    ink.fillStyle(0xc8d5ac).fillRect(horizontal - 2, vertical - 10, 4, 20).fillRect(horizontal - 10, vertical - 2, 20, 4);
  };
  const draw = () => {
    ink.clear();
    lanes.forEach(({ from, to }, lane) => {
      ink.lineStyle(3, 0x273a28, 0.3).lineBetween(from[0], from[1] + 15, to[0], to[1] + 15);
      for (let step = 0; step < 6; step += 1) gift(from[0] + (to[0] - from[0]) * step / 5, from[1] + (to[1] - from[1]) * step / 5, 0.08);
      const alpha = lane === round.selected ? 1 : 0.08;
      ink.lineStyle(11, 0x273a28, alpha).lineBetween(lane < 2 ? 518 : 582, 340, to[0], to[1] + 8);
      ink.lineStyle(5, 0x273a28, alpha).strokeRect(to[0] - 27, to[1] + 8, 54, 28);
    });
    ink.fillStyle(0x273a28).fillRect(525, 294, 50, 42).fillRect(517, 340, 66, 65).fillRect(525, 400, 18, 64).fillRect(557, 400, 18, 64);
    ink.fillTriangle(518, 294, 581, 294, 552, 260);
    ink.fillStyle(0xc8d5ac).fillRect(530, 315, 40, 20).fillRect(535, 300, 5, 5).fillRect(560, 300, 5, 5);
    round.gifts.forEach(({ lane, step }) => {
      const { from, to } = lanes[lane];
      gift(from[0] + (to[0] - from[0]) * step / 5, from[1] + (to[1] - from[1]) * step / 5, 1);
    });
    counter.setText(`CAUGHT ${String(round.caught).padStart(2, '0')} / 12   MISSED ${round.missed}   LEFT ${18 - round.resolved}`);
    controls.forEach(({ element }) => element.setAttribute('aria-pressed', String(slots[element.dataset.move] === round.selected)));
  };
  draw();
  controls.forEach(control => {
    control.activate = () => {
      if (scene.sys.isPaused()) return;
      round.selected = slots[control.element.dataset.move];
      draw();
    };
    control.keydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      control.activate();
    };
    control.element.addEventListener('pointerdown', control.activate);
    control.element.addEventListener('keydown', control.keydown);
  });
  return {
    round, layer,
    update(delta, pressed) {
      const selected = ['left', 'down', 'up', 'right'].findIndex((name, index) => pressed(name) || pressed(['q', 'a', 'w', 'd'][index]));
      if (selected >= 0) round.selected = selected;
      const previousTick = round.tick;
      const results = round.update(delta);
      if (round.tick !== previousTick && !results.length) music.beep('step');
      results.forEach(caught => {
        music.beep(caught ? 'catch' : 'miss');
        if (caught) scene.awardBonus('lcd'); else scene.missed += 1;
      });
      if (results.length) scene.sync();
      draw();
      if (round.done) complete(round.caught >= 12, round.caught);
    },
    cancel() {
      music.setResourceActive(false);
      layer.destroy(true);
      const activeControl = direction.contains(document.activeElement) ? document.activeElement : null;
      direction.classList.remove('lcd-controls');
      if (previousSibling) previousSibling.before(direction); else previousParent.append(direction);
      activeControl?.focus({ preventScroll: true });
      surface.setAttribute('aria-label', previousLabel);
      controls.forEach(({ element, text, title: oldTitle, label, pressed, activate, keydown }) => {
        element.removeEventListener('pointerdown', activate);
        element.removeEventListener('keydown', keydown);
        element.textContent = text;
        element.title = oldTitle;
        if (label === null) element.removeAttribute('aria-label'); else element.setAttribute('aria-label', label);
        if (pressed === null) element.removeAttribute('aria-pressed'); else element.setAttribute('aria-pressed', pressed);
      });
    },
  };
}