import Phaser from 'phaser';
import { ChristmasMusic, carolTitles } from './music.js';
import { createLeaderboard } from './leaderboard.js';
import { GorgeChallenge } from './gorge.js';
import { showSplash } from './splash.js';
import { playHomeIntro } from './home-intro.js';
import { createResourceChallenge } from './resource-challenge.js';
import { preloadWinterEffects, WinterEffects } from './winter-effects.js';
import './style.css';

const ui = Object.fromEntries(['score', 'misses', 'clock', 'fault', 'message', 'health'].map((name) => [name, document.getElementById(name)]));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const held = new Set();
let leaderboard;
const bonusRewards = { duck: 10, pigeon: 20, ufo: 50, grinch: 50, godzilla: 100, ram: 25, coin: 15, heart: 5, fish: 5, lcd: 5 };
const versionFields = [...document.querySelectorAll('#release-panel input')];
const formatReleaseVersion = (values) => values.map((value, index) => String(value).padStart(index ? 2 : 1, '0')).join('.');
const faults = [
  { title: 'STEERING REVERSED', message: 'Left is right. Santa merged without review.', reverse: true },
  { title: 'BLIZZARD.EXE', message: 'Rudolph sneezed. Your gifts now have side effects.', wind: 130 },
  { title: 'COAL AS A SERVICE', message: 'Two out of three presents are coal. Christmas now runs on fossil dependencies.', coal: true },
  { title: 'MEMORY LEAK', message: 'Sleigh acceleration doubled. Brakes not included.', speed: 2 },
  { title: 'IT WORKS (FOR NOW)', message: 'Suspiciously normal. Do not get comfortable.' },
];
const weightedFaults = faults.flatMap((fault) => Array.from({ length: fault.coal ? 4 : 1 }, () => fault));
const disasters = [
  { kind: 'ufo', title: 'UFO RAID: ALIEN CODE REVIEW', message: 'Aliens are abducting your presents. Dodge the pink laser bolts!' },
  { kind: 'tokens', title: '429: NO MORE TOKENS', message: 'Santa exceeded his token budget. Gift generation is temporarily unavailable.' },
  { kind: 'godzilla', title: 'GODZILLA ATTACKS PRODUCTION', spokenTitle: 'Godzilla attacks production', message: 'Godzilla is eating deliveries. Land three Kongs on him! Elf shots cannot break his armour.' },
  { kind: 'ducks', title: 'RUBBER DUCK DEBUGGING STORM', message: 'Your debugging ducks became a weather system. Avoid the falling consultants.' },
  { kind: 'ransomware', title: 'GRINCHWARE: GIFTS ENCRYPTED', message: 'The Grinch encrypted new gifts. Delivering them costs a point. Wait it out!' },
  { kind: 'phone', title: 'CALL SANTA: ROTARY AUTH REQUIRED', message: 'Santa put deliveries on hold. Dial 555-1225 on the rotary phone to reconnect.' },
  { kind: 'resources', title: 'NOT ENOUGH CPU / GPU RESOURCES', spokenTitle: 'Not enough CPU or GPU resources', message: 'Graphics budget exhausted! LCD mode: catch 12 of 18 gifts using the four fixed basket positions.' },
  { kind: 'lantern', title: '显卡总裁事件：灯笼行动', message: '接上栅格总裁的女友余烬特工，再把她送到右侧的中国灯笼。两位角色均为虚构。' },
  { kind: 'rebase', title: 'MERGE CONFLICT: MANUAL REBASE', message: 'main diverged from origin/main. Open the Linux console and run git pull --rebase to resume deliveries.' },
  { kind: 'qwop', title: 'QWOP: SLEIGH MOTOR FAILURE', message: 'Q/W: left/right. O/P: up/down. Thrust is weak, intermittent, and shaky. Use the pause icon; P now steers!' },
  { kind: 'greedy', title: 'GREEDY SAM: YOU DO NOT NEED RAM', message: 'Greedy Sam says: You do not need RAM! His pigeons disagree. Shoot them before each steals 4 GB from the rack.' },
  { kind: 'volume', title: 'TOO LOUD FOR SANTA', message: 'Reduce soundtrack volume to 50%. Press the speaker at the right throw power; land between 45% and 55%.' },
  { kind: 'zero-day', title: 'ZERO-DAY: MERGE INJECTION', message: 'Falling bugs break bucket merges. Collect floating Bitcoin-style AI tokens to repair the broken branches!' },
  { kind: 'gorge', title: 'JACK FROST: TURBO GORGE', message: 'Race toward the camera! Arrow keys or A/D change lanes; Space, tap, or the present control jumps. Jump ground ice and ice holes; catch jumping fish for +1 HP (maximum 10). Dodge falling icicles and bad presents. Green arrows boost speed; blue brake patches slow you. Outrun Jack Frost to reach the 1800m exit.' },
];
const santaNumber = '5551225';
const rotaryTolerance = Phaser.Math.DegToRad(12);
const giftPhysics = { scale: 2.6, momentum: 0.7, velocityY: 60, extraGravity: 30 };
const kongScale = 5;
const chineseLabels = {
  'TOTAL POINTS': '总积分', 'PRODUCTION ERRORS': '生产错误',
  'TIME TO DEADLINE': '截止倒计时', 'CURRENT FEATURE™': '当前事件™',
  'WIND': '风向', 'CALM': '无风', 'RIGHT': '向右', 'LEFT': '向左',
  'GIT TREE.exe': '分支树.exe', 'MERGED': '已合并', 'PENDING': '待合并',
  'MERGE PENDING': '等待合并', 'MERGED INTO MAIN': '已合并到主分支',
  'NEXT': '下一个', 'NEXT GIFT': '下个礼物', 'RELEASE BLOCKED': '发布被阻止',
  'SANTA CLOCKED OUT': '圣诞老人已下班', 'ARROWS / WASD + SPACE': '方向键 / WASD + 空格',
  'Pause game': '暂停游戏', 'Resume game': '继续游戏',
  'Pause decorative motion': '暂停装饰动画', 'Resume decorative motion': '继续装饰动画',
  '● LIVE ON PROD': '● 生产环境运行中', 'ELF CONSOLE': '精灵控制台',
  'RESET ALL GIFTS': '重置所有礼物', '/ GRINCH MODE /': '/ 格林奇模式 /',
  "SANTA'S": '圣诞老人的', 'BUG DELIVERY': '漏洞快递',
  "Santa's Bug Delivery.exe": '圣诞老人的漏洞快递.exe',
  'Deliver presents. Break production. Ho ho oh no.': '送礼物，毁生产。圣诞快乐，糟糕！',
  'NORTH POLE INTERNET EXPLORER 0.0.1': '北极浏览器 0.0.1',
  'NOT SECURE · DEFINITELY FESTIVE': '不安全 · 很有节日气氛',
  '100%': '百分之百', 'UNTESTED': '未经测试', 'READY*': '就绪*',
  '!! NEW !!': '!! 新品 !!', 'FREE': '免费', 'RAM': '内存',
  'with every present': '每份礼物附送', 'Dear Santa,': '亲爱的圣诞老人，',
  'please fix my': '请修复我的', 'merge conflicts.': '合并冲突。',
  'BEST VIEWED ON': '最佳观看设备：', 'A BROKEN MONITOR': '坏掉的显示器',
  'NO': '不予', 'REFUNDS.': '退款。',
  '▣ christmas_final_FINAL_v7.exe': '▣ 圣诞_最终_最终版_v7.exe',
  '★ MERRY CHRISTMAS! HURRY UP! ★ FREE BUGS WITH EVERY GIFT ★ SHIPPING DIRECTLY TO PRODUCTION ★ MERRY CHRISTMAS! HURRY UP! ★': '★ 圣诞快乐！快一点！ ★ 每份礼物附送漏洞 ★ 直接送入生产环境 ★ 圣诞快乐！快一点！ ★',
  'MADE WITH PHASER & QUESTIONABLE DECISIONS': '使用 PHASER 和可疑的决策制作',
  '© 1999–2026 NORTH POLE SOFTWARE INC. // ALL BUGS RESERVED.': '© 1999–2026 北极软件公司 // 保留所有漏洞。',
  'Frontend Fran': '前端小弗', 'Backend Ben': '后端小本', 'DevOps Dee': '运维小迪',
  'Fullstack Flo': '全栈小芙', 'Intern.exe': '实习生.exe',
  'A: frontend': 'A：前端', 'B: backend': 'B：后端', 'C: sleigh': 'C：雪橇',
  'D: fullstack': 'D：全栈', 'E: intern': 'E：实习生',
  'NORTH POLE TECH PARK  •  PLEASE DO NOT FEED THE DEVELOPERS COAL': '北极科技园  •  请勿给程序员喂煤',
};
const branches = [
  { id: 'A', name: 'feat/frontend', color: '#ff5050', hex: 0xff5050 },
  { id: 'B', name: 'fix/backend', color: '#46e5ff', hex: 0x46e5ff },
  { id: 'C', name: 'ops/sleigh', color: '#a970ff', hex: 0xa970ff },
  { id: 'D', name: 'feat/fullstack', color: '#ffe34a', hex: 0xffe34a },
  { id: 'E', name: 'fix/intern', color: '#ff7ce1', hex: 0xff7ce1 },
];

class Delivery extends Phaser.Scene {
  constructor() { super('Delivery'); }

  preload() { preloadWinterEffects(this); }

  create() {
    if (!initialMenuShown) this.events.once(Phaser.Scenes.Events.CREATE, () => {
      initialMenuShown = true;
      syncMusicControl();
      openGameMenu();
      showSplash(game, bindMenuControl, () => { music.setPaused(false); void music.start(); });
    });
    leaderboard?.clearPending();
    this.points = 0;
    this.bonusPoints = 0;
    this.missed = 0;
    this.delivered = 0;
    this.remaining = 240;
    this.running = false;
    this.homeIntro = null;
    this.homeIntroPlayed = false;
    this.ended = false;
    this.dropAt = 0;
    this.elfShotAt = 0;
    this.facing = 1;
    this.elfAim = null;
    this.currentFault = {};
    this.steeringMode = null;
    this.steeringNoticeTimer = null;
    this.activeDisaster = null;
    this.disasterAnnouncement = null;
    this.disasterTimer = null;
    this.disasterDeck = Phaser.Utils.Array.Shuffle([...disasters]);
    this.hitAt = 0;
    this.health = 10;
    this.fireworksActive = false;
    this.fireworksElapsed = 900;
    this.heartShower = null;
    this.nextHeartShowerAt = Infinity;
    this.ramInstalled = 0;
    this.ramCargo = 0;
    this.ramCargoBonusClaimed = false;
    this.rotary = null;
    this.giftCourier = null;
    this.resourceChallenge = null;
    this.volumeChallenge = null;
    this.gorgeChallenge = null;
    this.rebase = null;
    this.qwop = null;
    this.incidentLocale = null;
    this.branches = branches.map((branch) => ({ ...branch, merged: false, broken: false }));
    this.nextGiftBranch = Phaser.Utils.Array.GetRandom(this.branches);
    this.released = false;
    this.releaseChallenge = null;
    this.releaseVersion = null;
    ui.fault.textContent = 'UNWRAP TO START';
    ui.message.textContent = 'Rudolph is waiting for your deployment.';
    this.decorate();
    this.makeTextures();
    this.targets = this.physics.add.staticGroup();
    this.chimneys = this.physics.add.staticGroup();
    this.houses.forEach((house) => {
      const chimney = this.add.zone(house.chimneyX, house.chimneyY + 3, 34, 10);
      this.chimneys.add(chimney);
      chimney.house = house;
    });
    const programmers = [];
    const names = ['Frontend Fran', 'Backend Ben', 'DevOps Dee', 'Fullstack Flo', 'Intern.exe'];
    names.forEach((name, index) => {
      const position = 120 + index * 210;
      programmers.push(this.add.image(position, 535, 'programmer').setScale(2.5));
      this.add.text(position, 602, name, { fontFamily: 'Courier New', fontSize: '14px', color: '#00ff00', backgroundColor: '#092321', padding: { x: 5, y: 4 } }).setOrigin(0.5);
      const target = this.add.zone(position, 563, 112, 42);
      this.targets.add(target);
      target.branchId = this.branches[index].id;
      const branch = this.branches[index];
      const bucket = this.add.graphics().setDepth(3);
      bucket.fillStyle(branch.hex, 0.9).fillPoints([
        { x: position - 52, y: 550 }, { x: position + 52, y: 550 },
        { x: position + 40, y: 586 }, { x: position - 40, y: 586 },
      ], true);
      bucket.lineStyle(5, branch.hex).strokeEllipse(position, 550, 110, 14);
      this.add.text(position, 568, `${branch.id}: ${branch.name.split('/')[1]}`, { fontFamily: 'Courier New', fontSize: '13px', fontStyle: 'bold', color: '#071e28' }).setOrigin(0.5).setDepth(4);
      branch.bucketLabel = this.add.text(position, 493, 'MERGE PENDING', { fontFamily: 'Courier New', fontSize: '12px', color: branch.color, backgroundColor: '#071e28', padding: { x: 4, y: 3 } }).setOrigin(0.5).setDepth(4);
    });
    this.sleigh = this.physics.add.image(470, 195, 'santa').setScale(3).setDrag(65).setMaxVelocity(390, 200);
    this.sleigh.body.setAllowGravity(false);
    this.sleigh.setPushable(false);
    this.coalCargo = this.add.container(0, 0, [
      this.add.rectangle(-8, 3, 42, 14, 0x776457).setStrokeStyle(2, 0xbdd2d5),
      this.add.image(-18, -4, 'coal-load').setScale(2.2),
      this.add.image(1, -4, 'coal-load').setScale(2.2),
      this.add.image(-8, -11, 'coal-load').setScale(2.2),
    ]).setDepth(2).setVisible(false);
    this.deer = [0, 1, 2].map(() => this.add.image(0, 0, 'reindeer').setScale(2.5));
    this.gifts = this.physics.add.group();
    this.zeroDayBugs = this.physics.add.group();
    this.aiTokens = this.physics.add.group({ allowGravity: false });
    this.kongs = this.physics.add.group();
    this.elfBullets = this.physics.add.group({ allowGravity: false });
    this.elfAimIndicator = this.add.graphics().setDepth(18).setVisible(false);
    this.healthHearts = this.physics.add.group({ allowGravity: false });
    this.hazards = this.physics.add.group({ allowGravity: false });
    this.grinches = this.physics.add.group({ allowGravity: false });
    this.winterEffects = new WinterEffects(this, () => this.motionEnabled(), () => this.running && !this.resourceChallenge && !this.gorgeChallenge && !this.homeIntro && !this.giftCourier && !this.rotary && !this.rebase && !this.volumeChallenge);
    this.winterEffects.weather('snow', 8, 0.35, () => !this.heartShower);
    this.winterEffects.weather('blizzard', 9, 0.22, () => Boolean(this.currentFault.wind) && !this.heartShower);
    this.opponents = this.add.group();
    this.createRamSystem();
    this.disasterLayer = this.add.container(0, 0).setDepth(14);
    this.physics.add.overlap(this.sleigh, this.hazards, (sleigh, hazard) => this.hitSleigh(hazard));
    this.physics.add.overlap(this.sleigh, this.healthHearts, (sleigh, heart) => this.collectHealthHeart(heart));
    this.physics.add.overlap(this.hazards, this.gifts, (hazard, gift) => this.loseGift(gift));
    this.physics.add.overlap(this.gifts, this.targets, (gift, target) => this.receive(gift, target));
    this.physics.add.overlap(this.gifts, this.chimneys, (gift, chimney) => this.receiveCoal(gift, chimney), (gift) => gift.isCoal);
    this.physics.add.overlap(this.zeroDayBugs, this.targets, (bug, target) => this.breakBranch(bug, target));
    this.physics.add.overlap(this.sleigh, this.aiTokens, (sleigh, token) => this.collectAiToken(token));
    this.physics.add.overlap(this.kongs, this.hazards, (kong, hazard) => this.receiveKong(kong, hazard));
    this.physics.add.collider(this.sleigh, this.grinches);
    this.physics.add.overlap(this.elfBullets, this.hazards, (elf, opponent) => this.receiveElf(elf, opponent));
    this.physics.add.overlap(this.elfBullets, this.grinches, (elf, opponent) => this.receiveElf(elf, opponent));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.disasterTimer?.remove());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.stopDisasterAnnouncement());
    this.events.on(Phaser.Scenes.Events.PAUSE, this.stopDisasterAnnouncement, this);
    this.events.on(Phaser.Scenes.Events.PAUSE, this.clearElfAim, this);
    this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,SPACE,Q,W,A,S,D,O,P');
    this.input.keyboard.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    this.input.keyboard.on('keydown-SPACE', (event) => {
      if (event.target?.closest?.('[role="button"]')) return;
      if (this.rotary) this.releaseRotary({ id: 'keyboard' });
      else this.action();
    });
    this.input.keyboard.on('keydown-P', (event) => {
      if (!event.repeat && this.activeDisaster?.kind !== 'qwop') togglePause();
    });
    this.input.on('pointerdown', (pointer) => {
      const button = pointer.event?.button ?? 0;
      this.elfAim = pointer.wasTouch ? null : { x: pointer.worldX, y: pointer.worldY };
      if (this.rotary) {
        if (button === 0) this.beginRotary(pointer);
      } else if (button === 0 || button === 2) this.action(button === 2, this.elfAim);
      this.updateElfAim();
    });
    this.input.on('pointermove', (pointer) => {
      this.turnRotary(pointer);
      this.elfAim = pointer.wasTouch ? null : { x: pointer.worldX, y: pointer.worldY };
      this.updateElfAim();
    });
    this.input.on('pointerup', (pointer) => this.releaseRotary(pointer));
    this.input.on('pointerupoutside', (pointer) => this.releaseRotary(pointer, true));
    const captureDial = (event) => {
      if (!this.rotary || event.button !== 0) return;
      const bounds = this.game.canvas.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) * 1100 / bounds.width;
      const vertical = (event.clientY - bounds.top) * 650 / bounds.height;
      if (Phaser.Math.Distance.Between(horizontal, vertical, this.rotary.x, this.rotary.y) < 180) this.game.canvas.setPointerCapture(event.pointerId);
    };
    const cancelDial = () => {
      if (this.rotary?.dragging) this.releaseRotary({ id: this.rotary.dragging.id }, true);
    };
    const leaveElfAim = () => this.clearElfAim();
    this.game.canvas.addEventListener('pointerdown', captureDial);
    this.game.canvas.addEventListener('pointercancel', cancelDial);
    this.game.canvas.addEventListener('lostpointercapture', cancelDial);
    this.game.canvas.addEventListener('pointerleave', leaveElfAim);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.closeResourceChallenge(false);
      this.closeGiftCourier(false);
      this.clearZeroDayRecovery();
      this.closeVolumeChallenge();
      this.closeGorgeChallenge();
      this.clearQwop();
      this.closeReleaseChallenge();
      this.closeRebaseConsole();
      this.restoreIncidentLanguage();
      this.game.canvas.removeEventListener('pointerdown', captureDial);
      this.game.canvas.removeEventListener('pointercancel', cancelDial);
      this.game.canvas.removeEventListener('lostpointercapture', cancelDial);
      this.game.canvas.removeEventListener('pointerleave', leaveElfAim);
      this.rotary?.returnTimer?.remove();
      if (this.rotary) {
        document.getElementById('game').setAttribute('aria-label', this.rotary.previousLabel);
        this.game.canvas.style.cursor = '';
        this.rotary = null;
      }
    });
    this.banner = this.add.text(550, 90, 'DEPLOYMENT WINDOW IS OPEN', { fontFamily: 'Courier New', fontSize: '16px', color: '#ffff00', backgroundColor: '#071e24', padding: { x: 14, y: 8 } }).setOrigin(0.5).setDepth(10);
    this.steeringNotice = this.add.text(550, 145, '', { fontFamily: 'Courier New', fontSize: '36px', fontStyle: 'bold', color: '#ff0000', backgroundColor: '#ffff00', stroke: '#00ff00', strokeThickness: 2, padding: { x: 14, y: 8 } }).setOrigin(0.5).setDepth(18).setVisible(false);
    this.giftPreview = this.add.image(58, 90, 'gift-A').setScale(2.6).setDepth(10);
    this.giftPreviewLabel = this.add.text(82, 90, 'NEXT: A', { fontFamily: 'Courier New', fontSize: '14px', color: '#ffffff', backgroundColor: '#071e28' }).setOrigin(0, 0.5).setDepth(10);
    this.dropGuide = this.add.graphics().setDepth(6);
    this.windIndicator = this.add.text(550, 38, 'WIND: CALM', { fontFamily: 'Courier New', fontSize: '17px', color: '#46e5ff', backgroundColor: '#071e28', padding: { x: 12, y: 6 } }).setOrigin(0.5).setDepth(10);
    this.santaHealthBar = this.add.graphics().setPosition(25, 45).setDepth(17);
    this.santaHealthLabel = this.add.text(25, 22, 'SANTA HP: 10/10', { fontFamily: 'Courier New', fontSize: '14px', color: '#ffffff', backgroundColor: '#071e28' }).setDepth(17);
    this.overlay = this.add.container(550, 320).setDepth(20);
    const backing = this.add.rectangle(0, 0, 580, 230, 0xc0c0c0).setStrokeStyle(6, 0xff0000);
    const heading = this.add.text(0, -70, 'UNWRAP THE DISASTER', { fontFamily: 'Comic Sans MS', fontSize: '30px', fontStyle: 'bold', color: '#ff0000' }).setOrigin(0.5);
    const instruction = this.add.text(0, -13, 'Merge 5 branches. Collect and rack 128 GB RAM.\nARROWS / WASD: fly   SPACE / TAP: drop\nRelease before the 4-minute deadline!', { fontFamily: 'Courier New', fontSize: '17px', color: '#102516', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
    const present = this.add.image(0, 73, 'gift').setScale(3).setInteractive({ useHandCursor: true });
    this.overlay.add([backing, heading, instruction, present]);
    this.overlayHeading = heading;
    this.overlayInstruction = instruction;
    this.time.addEvent({ delay: 1000, loop: true, callback: () => {
      if (!this.running || this.resourceChallenge) return;
      this.remaining -= 1;
      if (this.remaining <= 0) this.finish();
      this.sync();
    } });
    this.time.addEvent({ delay: 8500, loop: true, callback: () => {
      if (!this.running || this.resourceChallenge) return;
      this.currentFault = Phaser.Utils.Array.GetRandom(weightedFaults);
      this.refreshFeature();
      if (!this.activeDisaster) ui.message.textContent = this.currentFault.message;
      if (this.motionEnabled()) this.cameras.main.shake(140, 0.003);
    } });
    this.setupSignalGlitches([...programmers, this.sleigh, ...this.deer, this.giftPreview]);
    this.sync();
  }

  setupSignalGlitches(sprites) {
    document.querySelectorAll('.signal-corrupt').forEach((element) => {
      element.classList.remove('signal-corrupt');
      delete element.dataset.signal;
      delete element.dataset.signalStyle;
      element.style.removeProperty('--signal-delay');
    });
    const counters = [ui.score, ui.misses, ui.clock, ui.health];
    const details = [...document.querySelectorAll('#ram-status, #carol-name, .right-rail h2, .subtitle')];
    this.glitchedPage = [...Phaser.Utils.Array.Shuffle(counters).slice(0, 2), ...Phaser.Utils.Array.Shuffle(details).slice(0, 2)];
    this.glitchedPage.forEach((element, index) => {
      element.classList.add('signal-corrupt');
      element.dataset.signalStyle = index % 2 ? 'tear' : 'echo';
      element.style.setProperty('--signal-delay', `${-Phaser.Math.Between(0, 60) / 10}s`);
    });
    this.signalGlitches = [];
    Phaser.Utils.Array.Shuffle([...sprites]).slice(0, 3).forEach((target) => this.addActorGlitch(target));
    this.updateSignalGlitches(0);
  }

  addActorGlitch(target) {
    if (!this.signalGlitches || this.signalGlitches.length >= 14 || this.signalGlitches.some((effect) => effect.target === target)) return;
    const effect = {
      target,
      phase: Phaser.Math.Between(0, 4500),
      period: Phaser.Math.Between(4500, 7500),
      ghosts: [0x00fff0, 0xff365c, 0x00fff0, 0xff365c].map((color) => this.add.image(target.x, target.y, target.texture.key).setTintFill(color).setAlpha(0.24)),
      bands: this.add.graphics(),
    };
    this.signalGlitches.push(effect);
    target.once('destroy', () => {
      effect.ghosts.forEach((ghost) => { if (ghost.scene) ghost.destroy(); });
      if (effect.bands.scene) effect.bands.destroy();
      const index = this.signalGlitches.indexOf(effect);
      if (index !== -1) this.signalGlitches.splice(index, 1);
    });
  }

  maybeGlitchActor(target) {
    if (Phaser.Math.Between(0, 99) < 55) this.addActorGlitch(target);
  }

  updateSignalGlitches(time) {
    this.glitchedPage.forEach((element) => {
      if (element.dataset.signal !== element.textContent) element.dataset.signal = element.textContent;
    });
    const moving = this.motionEnabled();
    this.signalGlitches.forEach(({ target, phase, period, ghosts, bands }) => {
      const visible = target.active && target.visible;
      const burst = moving && (time + phase) % period < 1100;
      const offset = burst ? 10 : 3;
      ghosts.forEach((ghost, index) => {
        const sliced = index >= 2;
        const direction = index % 2 ? 1 : -1;
        ghost.setVisible(visible).setTexture(target.texture.key, target.frame.name)
          .setOrigin(target.originX, target.originY).setScale(target.scaleX, target.scaleY)
          .setFlip(target.flipX, target.flipY).setRotation(target.rotation)
          .setPosition(target.x + direction * (offset + (sliced ? 4 : 0)), target.y + direction)
          .setDepth(target.depth + 0.1).setAlpha(burst ? 0.4 : 0.18);
        if (sliced) {
          const frame = target.frame;
          const stripHeight = Math.max(1, Math.floor(frame.height / 5));
          const slide = moving ? Math.floor((time + phase) / 350) % 3 : 1;
          const stripTop = Math.min(frame.height - stripHeight, Math.floor(frame.height * (index === 2 ? 0.2 : 0.65)) + slide);
          ghost.setCrop(0, stripTop, frame.width, stripHeight).clearTint().setAlpha(burst ? 0.75 : 0.35);
        }
      });
      bands.clear().setDepth(target.depth + 0.2).setVisible(visible);
      if (!visible) return;
      const bounds = target.getBounds();
      bands.lineStyle(1, 0x00fff0, 0.5);
      for (let index = 1; index <= 3; index += 1) {
        const sweep = moving ? (time + phase) % 2200 / 2200 : 0.5;
        const vertical = bounds.y + bounds.height * ((index / 4 + sweep) % 1);
        bands.lineBetween(bounds.x + (burst ? 8 : 0), vertical, bounds.right + (burst ? 8 : 0), vertical);
        const drift = moving ? Math.sin(time / 500 + index) * 5 : 0;
        bands.fillStyle(index % 2 ? 0xff365c : 0x00fff0, 0.6)
          .fillRect(bounds.x - 7 + drift, vertical, 5 + index, 2)
          .fillRect(bounds.right + 3 - drift, vertical + 3, 4, 3);
      }
    });
  }

  makeTextures() {
    const palette = { r: 0xe93035, w: 0xffffff, s: 0xffc99a, b: 0x492a1b, y: 0xffdf3f, g: 0x00dc83, k: 0x12202a, c: 0x56dde5, t: 0xa87543, d: 0x634630, o: 0xff9436, h: 0x79c92b, a: 0x9aa7ac, v: 0x50636c };
    const sprites = {
      santa: ['       wwwrrrww         ', '        rrrrrr         ', '        sssssk         ', '       wwwwwww         ', '    ggggrrrrrww        ', '   gggggrrrrrrw        ', '   gggggrrrrrrw        ', ' bbbbbbbbbbbbbbbb      ', '  rrrrrrrrrrrrrrr      ', '  rrrrrrrrrrrrrrr      ', '    yy       yy    y   ', '    yyyyyyyyyyyyyyyy   '],
      reindeer: ['  d d        d d    ', '   d          d     ', '   tt        tt     ', '   tttttttttttttr   ', '  ttttttttttttttt   ', ' ttttttttttttt      ', ' tt  tt   tt tt     ', ' dd  dd   dd dd     '],
      gift: ['   yy yy   ', '    yyy    ', 'rrrryrrrrrr', 'rrrryrrrrrr', 'yyyyyyyyyyy', 'rrrryrrrrrr', 'rrrryrrrrrr', 'rrrryrrrrrr'],
      coal: ['   kkkk   ', ' kkkkkkk  ', 'kkkkkkkkkk', 'kkkbbkkkkk', ' kkkkkkkk '],
      'coal-load': ['   aaaa   ', ' aakkkkaa ', 'akvvkkkkka', 'akkkavkkka', ' akkkkkaa ', '  aaaaaa  '],
      programmer: ['     bbbbb     ', '     bbbbb     ', '     sssss     ', '     sksks     ', '     sssss     ', '   ccccccccc   ', '  ccccccccccc  ', ' sscccccccss   ', ' kkkkkkkkkkkkk ', ' kwgggggggggwk ', ' kwgkgggkgggwk ', ' kwwwwwwwwwwwk ', ' kkkkkkkkkkkkk ', '    kk kk      ', '   kkk kkk     '],
      ufo: ['         ccccc         ', '       ccgggggcc       ', '      ccggkgkggcc      ', '     ccccccccccccc     ', '   wwwwwwwwwwwwwwwww   ', ' wwwywwwywwwywwwywwwww ', '   kkkkkkkkkkkkkkkkk   ', '      cc  cc  cc       '],
      godzilla: ['             ggggg       ', '            ggggggg      ', '           gggkggggy     ', '           ggggggggg     ', '          cggggwww       ', '         ccgggggg        ', '        ccggggggg        ', '        cgggggggg        ', '       ccgggggggggg      ', '      ccgggggggggggg     ', '      cgggggggg  ggg     ', '     ccgggggggg   gg     ', '     cggggggggg          ', '    ccggggggggg          ', '    cgggggggggg          ', '   ccggggggggggg         ', '   cgggggggggggg         ', '  ccggggggggggggg        ', '  cggggggggggggggg       ', ' ccggggggggggggggg       ', ' cgggggggggggggggg       ', 'ccgggggggggggggggg       ', 'gggggggggggggggggg       ', 'gggggggggggggggggg       ', 'gggggg   ggggggggg       ', 'ggggg    gggg gggg       ', ' ggg     gggg gggg       ', '         gggg gggg       ', '        ggggg ggggg      ', '        wwwww wwwww      '],
      duck: ['     yyyyy   ', '    yyykyyr  ', '    yyyyyyrr ', '     yyyy    ', ' yy yyyyy    ', ' yyyyyyyyy   ', '  yyyyyyyy   ', '   yyyyyy    '],
      grinch: [
        '             ww       ',
        '          rrrww       ',
        '        rrrrrrr       ',
        '       rrrrrrrrr      ',
        '      wwwwwwwwwww     ',
        '    hh hhhhhhhh hh    ',
        '     hhhhhhhhhhh      ',
        '     hhkkhhkkhhh      ',
        '     hhykhhy khh      ',
        '      hhhhhhhhh       ',
        '      hkhhhhkhh       ',
        '       hkkkkhh        ',
        '        hhhhh         ',
        '      wwwwwwwww       ',
        '     rrrrrrrrrrr      ',
        '    hrrrrrwrrrrrh     ',
        '   hhrrrrrwrrrrrhh    ',
        '   h rrrrrwrrrrr h    ',
        '     rrrrrwrrrrr      ',
        '     rrrrrwrrrrr      ',
        '     wwwwwwwwwww      ',
        '      hhh   hhh       ',
        '      hhh   hhh       ',
        '     hhhh   hhhh      ',
        '   hhhhh     hhhhh    ',
      ],
      bolt: [
        '   kkkk   ',
        '   kkkk   ',
        '  kkkkkk  ',
        '   wwww   ',
        '  wkwkww  ',
        '  wwwooo  ',
        '   wwww   ',
        '  rrrrrr  ',
        '   rrww   ',
        '  wwwwww  ',
        ' wwwkwwww ',
        ' wwwwwwww ',
        ' wwwkwwww ',
        '  wwwwww  ',
        '   wwww   ',
      ],
      elf: [
        '       gg    ',
        '      gggg   ',
        '     gggggg  ',
        '    yyyyyyyy ',
        '   s ssssss s',
        '    sskssks  ',
        '     sssss   ',
        ' sss ggggg ss',
        '     ggrgg   ',
        '     ggrgg   ',
        '     yyyyy   ',
        '     gg gg   ',
        '    yyy yyy  ',
      ],
      ram: [' yyyyyyyyyyyyyyyyy ', ' ggggggggggggggggg ', ' gkkkgkkkgkkkgkkkg ', ' gkkkgkkkgkkkgkkkg ', ' ggggggggggggggggg ', ' y y y y y y y y y '],
      heart: ['  rr   rr  ', ' rrrr rrrr ', 'rrrrrrrrrrr', 'rrwrrrrrrrr', 'rrrrrrrrrrr', ' rrrrrrrrr ', '  rrrrrrr  ', '   rrrrr   ', '    rrr    ', '     r     '],
      speaker: [
        '                        ',
        '                        ',
        '  wwwwwwwwwwww          ',
        '  waaaaaaaaaaw          ',
        '  waggaaaayyaw     gg   ',
        '  waaaaaaaaaaw    g  g  ',
        '  waakkkkkaaaw   g    g ',
        '  wakwwwwwkaaw       g  ',
        '  wakwkkkwkaaw   g    g ',
        '  wakwwwwwkaaw    g  g  ',
        '  waakkkkkaaaw     gg   ',
        '  waaaaaaaaaaw          ',
        '  waakkkkkkaaw     gg   ',
        '  wakwwwwwwkaw    g  g  ',
        '  wkwwvvvvwwkw   g    g ',
        '  wkwvkkkkvwkw       g  ',
        '  wkwvkkkkvwkw   g    g ',
        '  wkwwvvvvwwkw    g  g  ',
        '  wakwwwwwwkaw     gg   ',
        '  waakkkkkkaaw          ',
        '  waaaaaaaaaaw          ',
        '  wwwwwwwwwwww          ',
        '   kkk    kkk           ',
        '                        ',
      ],
      rack: ['kkkkkkkkkkkkkkkkkkkkkkkk', 'kcccccccccccccccccccccck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kckwwwwwwwwwwwwwwwwykkck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kcccccccccccccccccccccck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kckwwwwwwwwwwwwwwwwgkkck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kcccccccccccccccccccccck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kckwwwwwwwwwwwwwwwwykkck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kcccccccccccccccccccccck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kckwwwwwwwwwwwwwwwwgkkck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kcccccccccccccccccccccck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kckwwwwwwwwwwwwwwwwykkck', 'kckkkkkkkkkkkkkkkkkkkkck', 'kcccccccccccccccccccccck', 'kkkkkkkkkkkkkkkkkkkkkkkk', 'kk                    kk'],
      pigeon: ['          cccc    ', '         ccwkc    ', '         ccccco   ', '  ww     ccccc    ', ' wwwww  cccccc    ', 'wwwwwwwwcccccc    ', '  wwwwwccccccc    ', '   ccccccccccc    ', '    ccccccccc     ', '      yy yy       ', '     yyy yyy      '],
      kong: [
        '          bbbbbb          ',
        '        bbttttttbb        ',
        '       bttttttttttb       ',
        '       bttbssssbttb       ',
        '       btskwsswkstb       ',
        '       btsssssssstb       ',
        '       btsbssssbstb       ',
        '        bswwwwwwsb        ',
        '  bbbb  bbsrrrrsbb  bbbb  ',
        ' bssttb bttssss ttb bttssb ',
        ' bsstttbbttttttttbbtttssb ',
        ' bbttttttttssss tttttttbb ',
        '  btttttttsssssstttttttb  ',
        '   bttttttsssssstttttb   ',
        '    bbttttsssssstttbb    ',
        '     bttttsssssstttb     ',
        '     bttttsssssstttb     ',
        '     btttttttttttttb     ',
        '     btttttttttttttb     ',
        '    btttttb  bttttttb    ',
        '    bttttb    btttttb    ',
        '   btttttb    bttttttb   ',
        '   bsssstb    btsssssb   ',
        '   bsssssb    bssssssb   ',
        '    bbbbb      bbbbbb    ',
      ],
      gpuDirector: ['    ccccc    ', '   ccccccc   ', '   sssssss   ', '   kcckcck   ', '   sssssss   ', '    sssss    ', '  ggggggggg  ', ' gggggyggggg ', ' sggggyggggs ', ' sggggyggggs ', '  ggggggggg  ', '   kk kkk    ', '   kk kkk    ', '  kkk kkkk   '],
      agentEmber: ['    bbbbb    ', '   bbbbbbb   ', '   bsssssbb  ', '   bsksksbb  ', '   bsssssbb  ', '   bbsssbbb  ', '  booooooob  ', '  oooocoooo  ', '  soooocoos  ', '  soooocoos  ', '   ooooooo   ', '    kk kk    ', '    kk kk    ', '   kkk kkk   '],
      lantern: ['      yy      ', '      yy      ', '    yyyyyy    ', '   rrrrrrrr   ', '  rryryryyrr  ', ' rrryryryyrrr ', ' rrryryryyrrr ', ' rrryryryyrrr ', '  rryryryyrr  ', '   rrrrrrrr   ', '    yyyyyy    ', '      yy      ', '     yyy      ', '     y y      '],
      bug: ['  c     c  ', '   c   c   ', '   ggggg   ', '  gkrkrkg  ', ' cgggggggc ', '   ggggg   ', ' ccgggggcc ', '   ggggg   ', ' cgggggggc ', '   ggggg   ', '  c     c  '],
      aiToken: ['    yyyyy    ', '  yyoooooyy  ', ' yyooowoooyy ', ' yooowwwoooy ', ' yooowowwooy ', ' yooowwwwooy ', ' yooowowwooy ', ' yooowowwooy ', ' yooowwwwooy ', ' yooowwwoooy ', ' yyooowoooyy ', '  yyoooooyy  ', '    yyyyy    '],
    };
    sprites['speaker-muted'] = sprites.speaker.map((row) => row.slice(0, 14).padEnd(24, ' '));
    branches.forEach((branch) => { sprites[`gift-${branch.id}`] = sprites.gift; });
    Object.entries(sprites).forEach(([name, rows]) => {
      if (this.textures.exists(name)) return;
      const branch = branches.find((entry) => name === `gift-${entry.id}`);
      const graphic = this.make.graphics({ x: 0, y: 0 }, false);
      rows.forEach((row, rowIndex) => [...row].forEach((pixel, column) => {
        if (!palette[pixel]) return;
        graphic.fillStyle(branch && pixel === 'r' ? branch.hex : palette[pixel]).fillRect(column, rowIndex, 1, 1);
      }));
      if (name === 'speaker-muted') {
        for (let pixel = 0; pixel < 8; pixel += 1) {
          graphic.fillStyle(palette.r).fillRect(15 + pixel, 8 + pixel, 2, 2).fillRect(22 - pixel, 8 + pixel, 2, 2);
        }
      }
      graphic.generateTexture(name, Math.max(...rows.map((row) => row.length)), rows.length);
      graphic.destroy();
    });
  }

  decorate() {
    const art = this.add.graphics();
    this.fireworkArt = this.add.graphics();
    art.fillStyle(0x071e28).fillRect(0, 0, 1100, 650);
    art.fillStyle(0xdffbde).fillCircle(930, 100, 46);
    art.fillStyle(0x071e28).fillCircle(915, 87, 43);
    for (let index = 0; index < 70; index += 1) {
      art.fillStyle(index % 3 ? 0x80b5ac : 0xffffff).fillRect(Phaser.Math.Between(0, 1100), Phaser.Math.Between(0, 390), 2, 2);
    }
    for (let index = 0; index < 11; index += 1) {
      const position = index * 110;
      const height = Phaser.Math.Between(90, 220);
      art.fillStyle(0x123b40).fillRect(position, 450 - height, 90, height);
      for (let row = 0; row < 5; row += 1) for (let column = 0; column < 3; column += 1) {
        art.fillStyle((row + column + index) % 3 ? 0x266167 : 0xe0b65b).fillRect(position + 12 + column * 24, 455 - height + row * 32, 9, 13);
      }
    }
    this.houses = [];
    for (let index = 0; index < 5; index += 1) {
      const position = 120 + index * 210;
      this.houses.push(this.createHouse(art, position, index));
    }
    art.fillStyle(0xe3f3e7).fillRect(0, 568, 1100, 82);
    art.fillStyle(0x94c7b7).fillRect(0, 579, 1100, 7);
    this.add.text(550, 634, 'NORTH POLE TECH PARK  •  PLEASE DO NOT FEED THE DEVELOPERS COAL', { fontFamily: 'Courier New', fontSize: '12px', color: '#2a5145' }).setOrigin(0.5);
    this.snowflakes = [];
  }

  createHouse(art, position, index) {
    const chimneyX = position + 42;
    const chimneyY = 330;
    art.fillStyle(0x8a3638).fillRect(position - 80, 402, 160, 140);
    art.fillStyle(0x753d42).fillRect(chimneyX - 12, chimneyY + 4, 24, 49);
    art.lineStyle(2, 0xd6957a);
    for (let brick = 0; brick < 4; brick += 1) art.lineBetween(chimneyX - 12, chimneyY + 12 + brick * 10, chimneyX + 12, chimneyY + 12 + brick * 10);
    art.fillStyle(0xdbefde).fillTriangle(position - 96, 404, position, 350, position + 96, 404);
    art.fillStyle(0xb56b5c).fillRect(chimneyX - 17, chimneyY - 2, 34, 8);
    art.fillStyle(0x101b20).fillRect(chimneyX - 11, chimneyY, 22, 4);
    art.fillStyle(0xffffff).fillRect(chimneyX - 19, chimneyY - 5, 38, 3);
    art.fillStyle(0x0a302d).fillRect(position - 45, 432, 90, 55);
    art.fillStyle(0x71c8b5).fillRect(position - 38, 439, 76, 39);
    art.fillStyle(0x234338).fillRect(position - 1, 433, 3, 54);
    for (let light = 0; light < 8; light += 1) art.fillStyle(light % 2 ? 0xffdf3f : 0xff3030).fillRect(position - 75 + light * 20, 408, 5, 7);
    return { x: position, chimneyX, chimneyY, branchId: branches[index].id, fireplace: null, fire: null };
  }

  lightFireplace(house) {
    if (house.fireplace) return;
    const room = this.add.graphics().setDepth(1);
    room.fillStyle(0x513629).fillRect(house.x - 38, 439, 76, 39);
    room.fillStyle(0x9c5944).fillRect(house.x - 29, 451, 40, 23);
    room.fillStyle(0x191519).fillRect(house.x - 23, 455, 28, 19);
    room.fillStyle(0xe6b67d).fillRect(house.x - 34, 448, 68, 6);
    room.fillStyle(0x372a25).fillRect(house.x - 35, 474, 70, 4);
    room.fillStyle(0xe93035).fillRect(house.x + 22, 453, 10, 16).fillRect(house.x + 15, 463, 17, 9);
    room.fillStyle(0xffffff).fillRect(house.x + 20, 451, 14, 5).fillRect(house.x + 15, 468, 7, 4);
    room.fillStyle(0x00dc83).fillRect(house.x + 24, 458, 3, 4);
    const fire = this.add.graphics({ x: house.x - 9, y: 472 }).setDepth(2);
    fire.fillStyle(0x634630).fillRect(-12, -4, 24, 4);
    fire.fillStyle(0xf26224).fillTriangle(-11, -4, -3, -18, 5, -4).fillTriangle(-4, -4, 6, -20, 12, -4);
    fire.fillStyle(0xffdf3f).fillTriangle(-7, -4, -1, -13, 4, -4).fillTriangle(1, -4, 5, -11, 9, -4);
    house.fireplace = room;
    house.fire = fire;
    if (this.houses.every((home) => home.fireplace)) this.fireworksActive = true;
  }

  updateFireworks(delta) {
    if (!this.fireworksActive) return;
    if (this.motionEnabled()) this.fireworksElapsed += Math.min(delta, 50);
    this.fireworkArt.clear();
    const colours = [0xff4657, 0x63f2e0, 0xffdf3f, 0xa5ff85];
    colours.forEach((colour, index) => {
      const age = this.fireworksElapsed + index * 700;
      const phase = age % 3600 / 3600;
      const horizontal = 140 + index * 260 + Math.sin(Math.floor(age / 3600) + index) * 24;
      const vertical = 65 + index % 2 * 85 + phase * phase * 35;
      const alpha = 1 - phase;
      for (let particle = 0; particle < 18; particle += 1) {
        const angle = particle * Math.PI * 2 / 18;
        const distance = (12 + phase * 80) * (particle % 3 ? 1 : 0.65);
        const offsetX = Math.cos(angle) * distance;
        const offsetY = Math.sin(angle) * distance;
        this.fireworkArt.lineStyle(2, colour, alpha * 0.4).lineBetween(horizontal + offsetX * 0.85, vertical + offsetY * 0.85, horizontal + offsetX, vertical + offsetY);
        this.fireworkArt.fillStyle(colour, alpha).fillRect(horizontal + offsetX - 2, vertical + offsetY - 2, 4, 4);
      }
    });
  }

  receiveCoal(gift, chimney) {
    if (!this.running || !gift.active || !gift.isCoal || gift.body.velocity.y <= 0) return;
    const house = chimney.house;
    this.lightFireplace(house);
    gift.destroy();
    this.points = Math.max(0, this.points - 1);
    this.missed += 1;
    ui.message.textContent = `${house.branchId}: coal lit the fireplace! Christmas stocking ready. Coal still costs one point and cannot merge a branch.`;
    this.sync();
  }

  start(skipIntro = false) {
    if (this.releaseChallenge || this.running || this.giftCourier) return;
    if (this.homeIntro) {
      if (!skipIntro) return;
      this.homeIntro.cancel();
      this.homeIntro = null;
      this.physics.world.resume();
    }
    if (!this.homeIntroPlayed && !skipIntro) {
      this.homeIntroPlayed = true;
      this.overlay.setVisible(false);
      this.physics.world.pause();
      held.clear();
      ui.fault.textContent = 'ROVANIEMI / CHRISTMAS EVE';
      ui.message.textContent = 'Santa is sitting at home in Rovaniemi. A portal opens in his fireplace; he jumps through to begin deliveries.';
      this.homeIntro = playHomeIntro(this, () => {
        this.homeIntro = null;
        this.physics.world.resume();
        held.clear();
        this.input.keyboard.resetKeys();
        this.start(true);
      });
      return;
    }
    this.homeIntroPlayed = true;
    this.running = true;
    this.nextHeartShowerAt = this.time.now + Phaser.Math.Between(15000, 25000);
    this.overlay.setVisible(false);
    ui.fault.textContent = 'IT WORKS (FOR NOW)';
    ui.message.textContent = 'Merge five branches and install 128 GB RAM. Fly into RAM modules, then drop them into the right rack.';
    this.scheduleDisaster(4500, 7500);
  }

  createRamSystem() {
    this.ramPickups = this.physics.add.group({ allowGravity: false });
    this.ramDrops = this.physics.add.group();
    this.rack = this.add.image(1035, 443, 'rack').setScale(3).setDepth(4);
    this.rackTarget = this.add.zone(1035, 443, 72, 72);
    this.physics.add.existing(this.rackTarget, true);
    this.add.text(1035, 365, 'RACK SERVER', { fontFamily: 'Courier New', fontSize: '14px', color: '#46e5ff', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(5);
    this.rackLabel = this.add.text(1035, 387, '0/128 GB', { fontFamily: 'Courier New', fontSize: '14px', color: '#ffff00', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(5);
    this.ramCargoLabel = this.add.text(0, 0, '', { fontFamily: 'Courier New', fontSize: '14px', color: '#70ff56', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(17);
    [[150, 180], [350, 280], [720, 180], [900, 280]].forEach(([horizontal, vertical]) => this.spawnRam(horizontal, vertical, 32));
    this.physics.add.overlap(this.sleigh, this.ramPickups, (sleigh, module) => this.collectRam(module));
    this.physics.add.overlap(this.rackTarget, this.ramDrops, (rack, module) => this.installRam(module));
  }

  spawnHealthHeart() {
    const heart = this.healthHearts.create(Phaser.Math.Between(70, 1030), -20, 'heart').setScale(3).setDepth(16).setVelocityY(100);
    heart.hpLabel = this.add.text(heart.x, heart.y - 24, '+1 HP', { fontFamily: 'Courier New', fontSize: '13px', color: '#ffffff', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(17);
    heart.once('destroy', () => heart.hpLabel.destroy());
  }

  collectHealthHeart(heart) {
    if (!this.running || !heart.active || this.health >= 10 || this.rotary || this.rebase || this.volumeChallenge || this.incidentLocale) return;
    heart.destroy();
    this.health = Math.min(10, this.health + 1);
    this.awardBonus('heart');
    ui.message.textContent = `HEART COLLECTED! Santa healed to ${this.health}/10 HP.`;
    this.sync();
  }

  updateHealthHearts() {
    this.healthHearts.getChildren().forEach((heart) => {
      heart.hpLabel.setPosition(heart.x, heart.y - 24);
      if (heart.y > 675) heart.destroy();
    });
    if (!this.running || this.rotary || this.rebase || this.volumeChallenge || this.incidentLocale) return;
    const now = this.time.now;
    if (!this.heartShower && now >= this.nextHeartShowerAt) this.heartShower = { until: now + 5000, nextAt: now };
    const shower = this.heartShower;
    if (!shower) return;
    if (now < shower.until && now >= shower.nextAt) {
      this.spawnHealthHeart();
      shower.nextAt = now + 650;
    }
    if (now >= shower.until && !this.healthHearts.getLength()) {
      this.heartShower = null;
      this.nextHeartShowerAt = now + Phaser.Math.Between(15000, 25000);
    }
  }

  clearHealthHearts() {
    this.healthHearts.clear(true, true);
    this.heartShower = null;
    this.nextHeartShowerAt = Infinity;
  }

  spawnRam(horizontal, vertical, amount, bonusClaimed = false) {
    if (!amount) return;
    const module = this.ramPickups.create(Phaser.Math.Clamp(horizontal, 90, 950), Phaser.Math.Clamp(vertical, 130, 310), 'ram').setScale(3).setDepth(8);
    this.tagRam(module, amount, bonusClaimed);
  }

  tagRam(module, amount, bonusClaimed = false) {
    module.ramAmount = amount;
    module.ramBonusClaimed = bonusClaimed;
    module.ramLabel = this.add.text(module.x, module.y - 23, `${amount} GB`, { fontFamily: 'Courier New', fontSize: '13px', color: '#70ff56', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(9);
    module.once('destroy', () => module.ramLabel.destroy());
  }

  collectRam(module) {
    if (!this.running || !module.active || this.ramCargo || this.rotary || this.rebase || this.volumeChallenge || this.incidentLocale) return;
    this.ramCargo = module.ramAmount;
    if (!module.ramBonusClaimed) this.awardBonus('ram');
    this.ramCargoBonusClaimed = true;
    module.destroy();
    ui.message.textContent = `${this.ramCargo} GB collected. Drop this module into the rack on the right.`;
    this.sync();
  }

  dropRam() {
    const module = this.ramDrops.create(this.sleigh.x, this.sleigh.y + 25, 'ram').setScale(3).setDepth(8)
      .setVelocity(this.dropVelocityX(), giftPhysics.velocityY).setGravityY(giftPhysics.extraGravity);
    this.tagRam(module, this.ramCargo, this.ramCargoBonusClaimed);
    this.ramCargo = 0;
    this.ramCargoBonusClaimed = false;
    ui.message.textContent = 'RAM DEPLOYED! Aim for the rack, not a programmer bucket.';
    this.sync();
  }

  installRam(module) {
    if (!this.running || !module.active) return;
    this.ramInstalled += module.ramAmount;
    module.destroy();
    ui.message.textContent = `${this.ramInstalled}/128 GB installed in the rack. Release needs all 128 GB and five merged branches.`;
    this.beginReleaseChallenge();
    this.sync();
  }

  updateRam() {
    this.ramCargoLabel.setPosition(Phaser.Math.Clamp(this.sleigh.x, 65, 1035), this.sleigh.y + 45).setText(`${this.ramCargo} GB RAM`).setVisible(Boolean(this.ramCargo) && !this.ended);
    [...this.ramPickups.getChildren(), ...this.ramDrops.getChildren()].forEach((module) => module.ramLabel.setPosition(module.x, module.y - 23));
    if (!this.running) return;
    this.ramDrops.getChildren().forEach((module) => {
      if (module.y < 620 && module.x > -60 && module.x < 1160) return;
      this.spawnRam(module.x, 220, module.ramAmount, module.ramBonusClaimed);
      module.destroy();
      ui.message.textContent = 'RAM missed the rack. A replacement module is floating nearby.';
    });
  }

  spawnPigeon() {
    if (this.hazards.countActive(true) >= 3) return;
    const pigeon = this.hazards.create(Phaser.Math.Between(0, 1) ? 60 : 1040, Phaser.Math.Between(150, 270), 'pigeon').setScale(4).setDepth(13);
    pigeon.stolenRam = 0;
    this.registerOpponent(pigeon, 2);
  }

  recoverPigeonRam(pigeon) {
    this.spawnRam(pigeon.x, 220, pigeon.stolenRam, true);
    pigeon.stolenRam = 0;
  }

  updatePigeons() {
    this.hazards.getChildren().forEach((pigeon) => {
      if (pigeon.stolenRam) {
        if (pigeon.x < -60 || pigeon.x > 1160 || pigeon.y < 80) {
          this.recoverPigeonRam(pigeon);
          pigeon.destroy();
          ui.message.textContent = 'A pigeon escaped with 4 GB. Replacement RAM is available to collect.';
        }
        return;
      }
      this.physics.moveTo(pigeon, this.rack.x, this.rack.y, 180);
      if (Phaser.Math.Distance.Between(pigeon.x, pigeon.y, this.rack.x, this.rack.y) > 65 || !this.ramInstalled) return;
      pigeon.stolenRam = Math.min(4, this.ramInstalled);
      this.ramInstalled -= pigeon.stolenRam;
      pigeon.setTint(0xff5555).setVelocity(220, -100);
      pigeon.healthLabel.setText(`HP ${pigeon.health}/${pigeon.maxHealth} / 4 GB`);
      ui.message.textContent = `A pigeon stole ${pigeon.stolenRam} GB! Shoot it and recover the RAM.`;
      this.sync();
    });
  }

  motionEnabled() {
    return !reducedMotion && document.documentElement.dataset.still !== 'true';
  }

  syncReleaseMotion() {
    const button = document.getElementById('release-motion');
    button.textContent = this.motionEnabled() ? 'Pause Motion' : 'Resume Motion';
    button.disabled = reducedMotion;
    button.setAttribute('aria-pressed', String(!this.motionEnabled()));
  }

  scheduleDisaster(minimum, maximum) {
    this.disasterTimer?.remove();
    this.disasterTimer = this.time.delayedCall(Phaser.Math.Between(minimum, maximum), () => this.beginDisaster());
  }

  spawnZeroDayBug() {
    const bucket = Phaser.Utils.Array.GetRandom(this.targets.getChildren());
    const bug = this.zeroDayBugs.create(bucket.x + Phaser.Math.Between(-35, 35), 75, 'bug').setScale(3.5).setDepth(13).setVelocityY(70);
    this.maybeGlitchActor(bug);
  }

  breakBranch(bug, target) {
    if (!this.running || !bug.active) return;
    const branch = this.branches.find((entry) => entry.id === target.branchId);
    bug.destroy();
    if (!branch || branch.broken) return;
    branch.broken = true;
    branch.bucketLabel.setText('ZERO-DAY / MERGE BROKEN').setColor('#ff365c');
    this.missed += 1;
    branch.repairTimer = this.time.delayedCall(Phaser.Math.Between(600, 1800), () => {
      branch.repairTimer = null;
      if (this.running && branch.broken) this.spawnAiToken(branch);
    });
    ui.message.textContent = `${branch.id}: zero-day broke the merge! Collect its floating AI coin to repair it.`;
    this.sync();
  }

  spawnAiToken(branch) {
    if (!branch.broken || branch.repairToken?.active) return;
    const token = this.aiTokens.create(Phaser.Math.Between(110, 990), Phaser.Math.Between(155, 290), 'aiToken').setScale(3).setDepth(16);
    token.body.moves = false;
    token.branchId = branch.id;
    token.baseX = token.x;
    token.baseY = token.y;
    token.phase = Phaser.Math.FloatBetween(0, Math.PI * 2);
    token.label = this.add.text(token.x, token.y - 27, `AI / ${branch.id}`, { fontFamily: 'Courier New', fontSize: '13px', color: '#ffe34a', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(17);
    token.once('destroy', () => { if (token.label.scene) token.label.destroy(); });
    branch.repairToken = token;
  }

  collectAiToken(token) {
    if (!this.running || !token.active || this.rebase || this.rotary || this.volumeChallenge || this.incidentLocale) return;
    const branch = this.branches.find((entry) => entry.id === token.branchId);
    if (!branch?.broken) return;
    branch.broken = false;
    branch.repairToken = null;
    branch.bucketLabel.setText(branch.merged ? 'MERGED INTO MAIN' : 'MERGE PENDING').setColor(branch.color);
    token.destroy();
    this.awardBonus('coin');
    ui.message.textContent = `${branch.id}: AI token collected. Zero-day repaired; ${branch.merged ? 'merge restored' : 'branch ready for a gift'}.`;
    this.sync();
    this.beginReleaseChallenge();
  }

  updateZeroDay() {
    this.zeroDayBugs.getChildren().forEach((bug) => { if (bug.y > 640) bug.destroy(); });
    if (this.physics.world.isPaused) return;
    this.aiTokens.getChildren().forEach((token) => {
      const time = this.time.now / 1000;
      token.body.reset(token.baseX + Math.sin(time + token.phase) * 28, token.baseY + Math.sin(time * 1.4 + token.phase) * 15);
      token.label.setPosition(token.x, token.y - 27);
    });
  }

  clearZeroDayRecovery() {
    this.branches.forEach((branch) => { branch.repairTimer?.remove(); branch.repairTimer = null; });
    if (this.aiTokens.children) this.aiTokens.clear(true, true);
    if (this.zeroDayBugs.children) this.zeroDayBugs.clear(true, true);
  }

  beginDisaster(kind) {
    if (!this.running && (!kind || !this.giftCourier)) return;
    if (!this.disasterDeck.length) this.disasterDeck = Phaser.Utils.Array.Shuffle([...disasters]);
    const event = kind ? disasters.find((disaster) => disaster.kind === kind) : this.disasterDeck.pop();
    if (!event) return;
    this.disasterTimer?.remove();
    this.clearDisaster();
    const duration = event.kind === 'godzilla' ? 18000 : 6500;
    this.activeDisaster = { ...event, expires: ['phone', 'lantern', 'rebase', 'volume', 'gorge', 'resources'].includes(event.kind) ? Infinity : this.time.now + duration, shotAt: this.time.now + 500 };
    if (event.kind === 'gorge') this.createGorgeChallenge();
    else if (event.kind === 'resources') this.openResourceChallenge();
    else if (event.kind === 'zero-day') this.spawnZeroDayBug();
    else this.createDisasterActors(event);
    if (['ufo', 'godzilla', 'ransomware'].includes(event.kind)) this.registerOpponent(this.activeDisaster.actor);
    this.refreshFeature();
    ui.message.textContent = event.message;
    this.announceDisaster(event);
    if (this.motionEnabled()) this.cameras.main.shake(180, 0.004);
  }

  announceDisaster(event) {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const chinese = event.kind === 'lantern';
    const spokenTitle = event.spokenTitle || event.title;
    const utterance = new SpeechSynthesisUtterance(chinese ? `突发事件：${spokenTitle}。` : `Incoming disaster: ${spokenTitle}.`);
    utterance.lang = chinese ? 'zh-CN' : 'en-US';
    utterance.rate = chinese ? 1.1 : 0.95;
    utterance.voice = window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith(chinese ? 'zh' : 'en')) || null;
    const finishAnnouncement = () => {
      if (this.disasterAnnouncement === utterance) this.disasterAnnouncement = null;
    };
    utterance.onend = finishAnnouncement;
    utterance.onerror = finishAnnouncement;
    this.disasterAnnouncement = utterance;
    window.speechSynthesis.speak(utterance);
  }

  stopDisasterAnnouncement() {
    if (!this.disasterAnnouncement) return;
    this.disasterAnnouncement = null;
    window.speechSynthesis?.cancel();
  }

  createDisasterActors(event) {
    if (event.kind === 'ufo') {
      this.activeDisaster.actor = this.hazards.create(550, 145, 'ufo').setScale(5).setDepth(13);
    } else if (event.kind === 'godzilla') {
      this.activeDisaster.actor = this.hazards.create(-80, 440, 'godzilla').setScale(8).setDepth(13).setVelocityX(65);
      this.sync();
    } else if (event.kind === 'phone') {
      this.createRotaryPhone();
    } else if (event.kind === 'volume') {
      this.createVolumeChallenge();
    } else if (event.kind === 'lantern') {
      this.createLanternEscort();
    } else if (event.kind === 'rebase') {
      this.createRebaseConsole();
    } else if (event.kind === 'qwop') {
      this.createQwop();
    } else if (event.kind === 'greedy') {
      this.disasterLayer.add(this.add.text(550, 350, 'GREEDY SAM: "YOU DO NOT NEED RAM!"', { fontFamily: 'Courier New', fontSize: '18px', color: '#ffff00', backgroundColor: '#071e28' }).setOrigin(0.5));
      this.spawnPigeon();
    } else if (['tokens', 'ransomware'].includes(event.kind)) {
      const terminal = this.add.rectangle(550, 360, 600, 112, 0x121212, 0.92).setStrokeStyle(5, event.kind === 'tokens' ? 0xffff00 : 0xff0000);
      const text = event.kind === 'tokens' ? 'TOKEN BUDGET: 0 / 0\nSantaGPT stopped responding.\nRetry after the holiday billing cycle.' : 'YOUR PRESENTS HAVE BEEN ENCRYPTED\nPay 999 candy canes to grinch@northpole\nOr wait 6 seconds. Your choice.';
      const notice = this.add.text(550, 360, text, { fontFamily: 'Courier New', fontSize: '20px', color: '#00ff00', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
      this.disasterLayer.add([terminal, notice]);
      if (event.kind === 'ransomware') {
        this.activeDisaster.actor = this.grinches.create(Phaser.Math.Clamp(this.sleigh.x + 145, 80, 1020), this.sleigh.y, 'grinch')
          .setScale(4).setDepth(15).setPushable(true).setDrag(110, 110).setMaxVelocity(390, 200).setBounce(0.15).setCollideWorldBounds(true);
        this.activeDisaster.actor.body.setSize(16, 23).setOffset(3, 2);
      }
    }
  }

  clearDisaster() {
    this.closeResourceChallenge();
    this.closeGiftCourier();
    this.stopDisasterAnnouncement();
    this.closeVolumeChallenge();
    this.closeGorgeChallenge();
    this.clearQwop();
    const localized = Boolean(this.incidentLocale);
    const rebasing = Boolean(this.rebase);
    const countering = this.activeDisaster?.kind === 'godzilla';
    this.closeRebaseConsole();
    this.restoreIncidentLanguage();
    if (this.rotary) {
      this.rotary.returnTimer?.remove();
      this.tweens.killTweensOf(this.rotary.dial);
      this.physics.world.resume();
      this.game.canvas.style.cursor = '';
      document.getElementById('game').setAttribute('aria-label', this.rotary.previousLabel);
      this.rotary = null;
      held.clear();
    }
    this.hazards.getChildren().filter((hazard) => hazard.texture.key === 'pigeon').forEach((pigeon) => this.recoverPigeonRam(pigeon));
    this.hazards.clear(true, true);
    this.zeroDayBugs.clear(true, true);
    this.grinches.clear(true, true);
    this.elfBullets.clear(true, true);
    this.kongs.clear(true, true);
    this.disasterLayer.removeAll(true);
    this.activeDisaster = null;
    this.sleigh.clearTint();
    if (localized || rebasing || countering) { this.refreshFeature(); this.sync(); }
  }

  refreshFeature() {
    const event = this.activeDisaster;
    const title = event?.title || this.currentFault.title || 'IT WORKS (FOR NOW)';
    ui.fault.textContent = title;
    let countdown = `${Math.max(0, Math.ceil(((event?.expires || 0) - this.time.now) / 1000))}s`;
    if (event?.kind === 'phone') countdown = 'DIAL 555-1225';
    if (event?.kind === 'lantern') countdown = event.carrying ? '送到灯笼' : '接上特工';
    if (event?.kind === 'rebase') countdown = 'git pull --rebase';
    if (event?.kind === 'godzilla') countdown = `${event.actor?.health ?? 3}/3 KONG HITS LEFT`;
    if (event?.kind === 'volume') countdown = 'TARGET: 45-55%';
    if (event?.kind === 'gorge') countdown = 'ESCAPE JACK FROST';
    if (event?.kind === 'resources') countdown = 'LCD: CATCH 12';
    this.banner.setText(event ? `${title} [${countdown}]` : title);
    this.banner.setColor(event ? '#ff7676' : '#ffff00');
  }

  createGorgeChallenge() {
    const surface = document.getElementById('game');
    const dropControl = document.getElementById('drop');
    this.gorgePreviousLabel = surface.getAttribute('aria-label');
    this.gorgePreviousDescription = surface.getAttribute('aria-description');
    this.gorgePreviousFocus = document.activeElement;
    this.gorgeDropLabel = dropControl.getAttribute('aria-label');
    this.gorgeDropTitle = dropControl.title;
    surface.setAttribute('aria-label', 'Jack Frost icy gorge chase');
    surface.setAttribute('aria-description', this.activeDisaster.message);
    dropControl.setAttribute('aria-label', 'Jump over icicles');
    dropControl.title = 'Jump over icicles';
    held.clear();
    this.sleigh.setAcceleration(0, 0).setVelocity(0, 0);
    this.clearElfAim();
    this.physics.world.pause();
    this.gorgeChallenge = this.scene.get('GorgeChallenge');
    music.setGorgeActive(true);
    syncCarolControl();
    this.playGorgePortal(this, false, () => {
      if (!this.running || !this.gorgeChallenge) return;
      this.scene.launch('GorgeChallenge', { delivery: this, pressed: name => held.has(name) || this.keys[name.toUpperCase()]?.isDown });
    });
    surface.focus({ preventScroll: true });
    ui.message.textContent = this.activeDisaster.message;
  }

  createGorgePortalVisuals(world) {
    const village = world === this;
    const subject = village ? this.sleigh : world.team;
    const origin = { x: subject.x, y: subject.y };
    const portalX = village ? Phaser.Math.Clamp(origin.x + this.facing * 160, 130, 970) : origin.x;
    const portalY = village ? origin.y : origin.y - 90;
    const portal = world.add.container(portalX, portalY).setDepth(100);
    const core = world.add.graphics();
    const glitches = world.add.graphics();
    portal.add([core, glitches]);
    core.fillStyle(0x061318, 0.95).fillEllipse(0, 0, 166, 218);
    [0x63f2e0, 0xff4657, 0xa5ff85].forEach((colour, index) => {
      core.lineStyle(5 - index, colour, 0.85).strokeEllipse(0, 0, 170 + index * 14, 222 + index * 14);
      core.lineStyle(2, colour, 0.7).strokeEllipse(0, 0, 60 + index * 28, 140 + index * 22);
    });
    for (let spark = 0; spark < 16; spark += 1) {
      const angle = spark * Math.PI * 2 / 16;
      core.fillStyle(spark % 2 ? 0xffdf3f : 0x63f2e0).fillRect(Math.cos(angle) * 107 - 3, Math.sin(angle) * 137 - 3, 6, 6);
    }
    const codes = ['0xDEAD25', '01101011', 'FF:00:FF', '10110001', '0xBADF00', '01011100'].map((text, index) => {
      const horizontal = index % 2 ? 24 : -120;
      const label = world.add.text(horizontal, -102 + index * 39, text, {
        fontFamily: 'Courier New', fontSize: '13px', color: index % 2 ? '#63f2e0' : '#a5ff85',
        stroke: '#061318', strokeThickness: 3,
      }).setAlpha(0.85);
      portal.add(label);
      return { label, horizontal };
    });
    this.drawPortalGlitches(glitches, 0);
    const traveller = this.createPortalTraveller(world, subject, village);
    const sources = (village ? [this.sleigh, ...this.deer, this.coalCargo] : [world.team, world.reins, world.shadow])
      .map((object) => ({ object, alpha: object.alpha }));
    return { portal, glitches, codes, traveller, sources, origin, portalX, portalY };
  }

  drawPortalGlitches(glitches, phase) {
    glitches.clear();
    const split = 9 + Math.sin(phase) * 8;
    glitches.lineStyle(3, 0xff4657, 0.65).strokeEllipse(-split, 3, 190, 240);
    glitches.lineStyle(3, 0x63f2e0, 0.65).strokeEllipse(split, -3, 190, 240);
    for (let row = 0; row < 39; row += 1) {
      const vertical = -114 + row * 6;
      glitches.fillStyle(0x63f2e0, 0.12).fillRect(-77, vertical, 154, 1);
    }
    const colours = [0xff4657, 0x63f2e0, 0xa5ff85, 0xffdf3f];
    for (let strip = 0; strip < 12; strip += 1) {
      const offset = Math.sin(phase + strip * 1.7) * 22 + Math.sin(phase * 2 + strip) * 8;
      const vertical = -108 + strip * 19;
      const width = 45 + strip % 4 * 24;
      const horizontal = -width / 2 + offset;
      const colour = colours[strip % colours.length];
      glitches.fillStyle(0x061318, 0.8).fillRect(-87, vertical - 2, 174, 8);
      glitches.fillStyle(colour, 0.65).fillRect(horizontal, vertical, width, 3);
      glitches.fillStyle(colours[(strip + 1) % colours.length], 0.45).fillRect(horizontal - offset, vertical + 4, width * 0.7, 2);
      glitches.fillStyle(colour, 0.8).fillRect(offset * 3, vertical + 7, 7 + strip % 3 * 3, 6);
    }
    glitches.lineStyle(2, 0xff4657, 0.8).strokeRect(-116, -138, 24, 13);
    glitches.lineStyle(2, 0x63f2e0, 0.8).strokeRect(92, 124, 24, 13);
  }

  animatePortalGlitches(transition) {
    if (!this.motionEnabled()) return;
    const { world, portal, glitches, codes } = transition;
    transition.tweens.push(world.tweens.addCounter({
      from: 0, to: Math.PI * 2, duration: 1600, repeat: -1,
      onUpdate: (tween) => {
        const phase = this.motionEnabled() ? tween.getValue() : 0;
        this.drawPortalGlitches(glitches, phase);
        portal.setRotation(Math.sin(phase) * 0.035);
        codes.forEach(({ label, horizontal }, index) => label.setX(horizontal + Math.sin(phase + index) * 9));
      },
    }));
  }

  createPortalTraveller(world, subject, village) {
    const traveller = world.add.container(subject.x, subject.y).setDepth(101);
    const sprites = village ? [this.sleigh, ...this.deer] : world.team.list;
    const scale = village ? { x: 1, y: 1 } : { x: subject.scaleX, y: subject.scaleY };
    sprites.forEach((sprite) => {
      const horizontal = village ? sprite.x - subject.x : sprite.x * scale.x;
      const vertical = village ? sprite.y - subject.y : sprite.y * scale.y;
      traveller.add(world.add.image(horizontal, vertical, sprite.texture.key, sprite.frame.name)
        .setScale(sprite.scaleX * scale.x, sprite.scaleY * scale.y).setFlip(sprite.flipX, sprite.flipY).setRotation(sprite.rotation));
    });
    return traveller;
  }

  playGorgePortal(world, arriving, complete) {
    this.cancelGorgePortal();
    world.physics.world.pause();
    const { portal, glitches, codes, traveller, sources, origin, portalX, portalY } = this.createGorgePortalVisuals(world);
    sources.forEach(({ object }) => object.setAlpha(0));
    const moving = this.motionEnabled();
    const shrinking = moving && !arriving;
    const openingDuration = moving ? 260 : 0;
    const crossingDuration = moving ? 600 : 240;
    const closingDuration = moving ? 220 : 100;
    if (arriving && moving) traveller.setPosition(portalX, portalY).setScale(0.03).setAlpha(0);
    portal.setScale(moving ? 0.05 : 1);
    if (arriving && !moving) traveller.setAlpha(0);
    const cleanup = () => this.cancelGorgePortal();
    const transition = { world, portal, glitches, codes, traveller, sources, cleanup, tweens: [], timer: null };
    this.gorgePortal = transition;
    this.animatePortalGlitches(transition);
    world.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    transition.tweens.push(world.tweens.add({ targets: portal, scale: 1, duration: openingDuration || 1, ease: 'Back.Out' }), world.tweens.add({
      targets: traveller,
      x: shrinking ? portalX : origin.x,
      y: shrinking ? portalY : origin.y,
      scale: shrinking ? 0.03 : 1,
      alpha: arriving ? 1 : 0,
      delay: openingDuration,
      duration: crossingDuration,
      ease: arriving ? 'Cubic.Out' : 'Cubic.In',
    }));
    transition.timer = world.time.delayedCall(openingDuration + crossingDuration, () => {
      if (this.gorgePortal !== transition) return;
      transition.tweens.push(world.tweens.add({ targets: portal, alpha: 0, scale: moving ? 0.05 : 1, duration: closingDuration }));
      transition.timer = world.time.delayedCall(closingDuration, () => {
        if (this.gorgePortal !== transition) return;
        this.cancelGorgePortal();
        complete();
      });
    });
  }

  cancelGorgePortal() {
    const transition = this.gorgePortal;
    if (!transition) return;
    this.gorgePortal = null;
    transition.timer?.remove();
    transition.tweens.forEach((tween) => tween.stop());
    transition.world.events.off(Phaser.Scenes.Events.SHUTDOWN, transition.cleanup);
    transition.sources.forEach(({ object, alpha }) => { if (object.scene) object.setAlpha(alpha); });
    if (transition.portal.scene) transition.portal.destroy();
    if (transition.traveller.scene) transition.traveller.destroy(true);
  }

  closeGorgeChallenge() {
    const returning = this.gorgePortal?.world === this && !this.gorgeChallenge;
    this.cancelGorgePortal();
    if (returning) this.physics.world?.resume();
    if (!this.gorgeChallenge) return;
    this.gorgeChallenge = null;
    music.setGorgeActive(false);
    syncCarolControl();
    this.scene.stop('GorgeChallenge');
    this.physics.world?.resume();
    const surface = document.getElementById('game');
    surface.setAttribute('aria-label', this.gorgePreviousLabel);
    if (this.gorgePreviousDescription === null) surface.removeAttribute('aria-description');
    else surface.setAttribute('aria-description', this.gorgePreviousDescription);
    const dropControl = document.getElementById('drop');
    if (this.gorgeDropLabel === null) dropControl.removeAttribute('aria-label');
    else dropControl.setAttribute('aria-label', this.gorgeDropLabel);
    dropControl.title = this.gorgeDropTitle;
    this.gorgePreviousFocus?.focus?.({ preventScroll: true });
    held.clear();
  }

  completeGorgeChallenge() {
    if (!this.running || !this.gorgeChallenge || this.gorgePortal || this.gorgeChallenge.distance < this.gorgeChallenge.duration) return;
    this.playGorgePortal(this.gorgeChallenge, false, () => {
      this.clearDisaster();
      this.playGorgePortal(this, true, () => {
        this.physics.world.resume();
        this.scheduleDisaster(2500, 5000);
        this.refreshFeature();
        ui.message.textContent = 'GORGE ESCAPED! Santa teleported home. Gift deliveries resumed.';
        this.beginReleaseChallenge();
      });
    });
  }

  createVolumeChallenge() {
    const surface = document.getElementById('game');
    this.volumePreviousLabel = surface.getAttribute('aria-label');
    this.volumePreviousFocus = document.activeElement;
    surface.setAttribute('aria-label', 'Santa volume challenge. A cycling power meter controls the speaker throw. Activate the speaker with click, tap, Enter or Space. Land between 45 and 55 percent to lower soundtrack volume.');
    held.clear();
    this.sleigh.setAcceleration(0, 0).setVelocity(0, 0);
    this.clearElfAim();
    this.physics.world.pause();
    this.volumeChallenge = this.scene.get('VolumeChallenge');
    this.scene.launch('VolumeChallenge', { delivery: this });
    syncMusicControl();
    ui.message.textContent = this.activeDisaster.message;
    document.getElementById('music').focus({ preventScroll: true });
  }

  closeVolumeChallenge() {
    if (!this.volumeChallenge) return;
    this.volumeChallenge = null;
    this.scene.stop('VolumeChallenge');
    this.physics.world?.resume();
    document.getElementById('game').setAttribute('aria-label', this.volumePreviousLabel);
    syncMusicControl();
    this.volumePreviousFocus?.focus?.({ preventScroll: true });
    held.clear();
  }

  completeVolumeChallenge(percent) {
    if (!Number.isFinite(percent) || !this.running || !this.volumeChallenge || percent < 45 || percent > 55) return;
    music.setVolume(percent / 100);
    this.clearDisaster();
    this.scheduleDisaster(2500, 5000);
    this.refreshFeature();
    ui.message.textContent = `VOLUME ${percent}%! Santa's ears survived. Deliveries resumed.`;
  }

  createQwop() {
    const hint = document.querySelector('.controlbar > span');
    const gameElement = document.getElementById('game');
    const letters = { left: 'Q', right: 'W', up: 'O', down: 'P' };
    this.qwop = {
      hint, hintText: hint.textContent, gameElement, description: gameElement.getAttribute('aria-description'),
      buttons: [...document.querySelectorAll('[data-move]')].map((element) => ({ element, text: element.textContent, title: element.title, label: element.getAttribute('aria-label') })),
    };
    hint.textContent = 'Q/W + O/P + SPACE';
    gameElement.setAttribute('aria-description', disasters.find((event) => event.kind === 'qwop').message);
    this.qwop.buttons.forEach(({ element }) => {
      const label = `${letters[element.dataset.move]}: shaky thrust ${element.dataset.move}`;
      element.textContent = letters[element.dataset.move];
      element.title = label;
      element.setAttribute('aria-label', label);
    });
    held.clear();
    this.input.keyboard.resetKeys();
  }

  clearQwop() {
    if (!this.qwop) return;
    const { hint, hintText, gameElement, description, buttons } = this.qwop;
    hint.textContent = hintText;
    if (description === null) gameElement.removeAttribute('aria-description'); else gameElement.setAttribute('aria-description', description);
    buttons.forEach(({ element, text, title, label }) => {
      element.textContent = text;
      element.title = title;
      if (label === null) element.removeAttribute('aria-label'); else element.setAttribute('aria-label', label);
    });
    this.qwop = null;
    held.clear();
    this.input.keyboard.resetKeys();
    if (this.sleigh.body) this.sleigh.setAcceleration(0, 0).setAngle(0);
  }

  createRebaseConsole() {
    const panel = document.getElementById('rebase-console');
    const editor = document.getElementById('rebase-command');
    this.rebase = { keyboardEnabled: this.input.keyboard.enabled, physicsPaused: this.physics.world.isPaused };
    this.physics.world.pause();
    this.sleigh.setVelocity(0, 0).setAcceleration(0, 0);
    held.clear();
    this.input.keyboard.removeCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    this.input.keyboard.enabled = false;
    this.dropGuide.clear();
    editor.textContent = '';
    document.getElementById('rebase-result').textContent = '';
    const rain = panel.querySelector('.matrix-rain');
    const glyphs = '01GITREBASE{}<>/+=#$';
    rain.replaceChildren(...Array.from({ length: 18 }, (_, index) => {
      const column = document.createElement('span');
      column.textContent = Array.from({ length: 24 }, () => Phaser.Utils.Array.GetRandom([...glyphs])).join('\n');
      column.style.setProperty('--rain-column', `${index * 100 / 18}%`);
      column.style.setProperty('--rain-duration', `${Phaser.Math.Between(9, 17)}s`);
      column.style.setProperty('--rain-delay', `${-Phaser.Math.Between(0, 170) / 10}s`);
      return column;
    }));
    panel.hidden = false;
    editor.focus({ preventScroll: true });
    this.sync();
  }

  closeRebaseConsole() {
    if (!this.rebase) return;
    const previous = this.rebase;
    this.rebase = null;
    const panel = document.getElementById('rebase-console');
    const focused = panel.contains(document.activeElement);
    panel.hidden = true;
    panel.querySelector('.matrix-rain').replaceChildren();
    document.getElementById('rebase-command').textContent = '';
    this.input.keyboard.enabled = previous.keyboardEnabled;
    this.input.keyboard.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    Object.values(this.keys).forEach((key) => key.reset());
    held.clear();
    if (!previous.physicsPaused) this.physics.world?.resume();
    if (focused) document.getElementById('game').focus({ preventScroll: true });
  }

  submitRebase() {
    if (!this.running || !this.rebase) return;
    const editor = document.getElementById('rebase-command');
    const command = editor.textContent.trim().replaceAll(/\s+/g, ' ');
    if (command !== 'git pull --rebase') {
      this.missed += 1;
      document.getElementById('rebase-result').textContent = 'fatal: still diverged. Required: git pull --rebase';
      editor.textContent = '';
      editor.focus({ preventScroll: true });
      ui.message.textContent = 'Rebase rejected. The elves refuse to resolve your conflicts for you.';
      this.sync();
      return;
    }
    this.clearDisaster();
    this.scheduleDisaster(2500, 5000);
    ui.message.textContent = 'Successfully rebased main onto origin/main. Gift deliveries resumed.';
  }

  localizeLabel(text) {
    return this.incidentLocale ? chineseLabels[text] || text : text;
  }

  setIncidentLanguage() {
    const locale = { language: document.documentElement.lang, title: document.title, nodes: [], canvas: [], attributes: [] };
    this.incidentLocale = locale;
    document.documentElement.lang = 'zh-Hans';
    document.title = '圣诞漏洞快递：灯笼行动';
    const walker = document.createTreeWalker(document.querySelector('.desktop'), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const text = node.textContent.trim();
      if (!chineseLabels[text]) continue;
      locale.nodes.push([node, node.textContent]);
      node.textContent = node.textContent.replace(text, chineseLabels[text]);
    }
    this.children.list.forEach((child) => {
      if (child.type !== 'Text' || !chineseLabels[child.text]) return;
      locale.canvas.push([child, child.text]);
      child.setText(chineseLabels[child.text]);
    });
    document.querySelectorAll('.desktop [aria-label], .desktop [title]').forEach((element) => {
      ['aria-label', 'title'].forEach((attribute) => {
        if (!element.hasAttribute(attribute)) return;
        locale.attributes.push([element, attribute, element.getAttribute(attribute)]);
      });
    });
    const names = { pause: '暂停游戏', drop: '先护送特工到灯笼', ornament: '先护送特工到灯笼', motion: '暂停装饰动画' };
    Object.entries(names).forEach(([id, label]) => document.getElementById(id).setAttribute('title', label));
    document.querySelectorAll('[data-move]').forEach((element) => element.setAttribute('title', { left: '向左飞', right: '向右飞', up: '向上飞', down: '向下飞' }[element.dataset.move]));
    document.getElementById('game').setAttribute('aria-label', '灯笼护送：用方向键或 WASD 飞到左侧的余烬特工身边接人，再飞到右侧的中国灯笼。');
    document.querySelector('.game-window').setAttribute('aria-label', '圣诞礼物快递游戏');
    document.querySelector('.right-rail').setAttribute('aria-label', '分支和发布状态');
    document.querySelector('.left-rail').setAttribute('aria-label', '节日干扰');
    this.sync();
  }

  restoreIncidentLanguage() {
    const locale = this.incidentLocale;
    if (!locale) return;
    this.incidentLocale = null;
    document.documentElement.lang = locale.language;
    document.title = locale.title;
    locale.nodes.forEach(([node, text]) => { if (node.isConnected) node.textContent = text; });
    locale.canvas.forEach(([child, text]) => { if (child.active) child.setText(text); });
    locale.attributes.forEach(([element, attribute, text]) => element.setAttribute(attribute, text));
  }

  createLanternEscort() {
    this.gifts.clear(true, true);
    const event = this.activeDisaster;
    event.carrying = false;
    const director = this.add.image(140, 240, 'gpuDirector').setScale(5);
    event.partner = this.add.image(285, 245, 'agentEmber').setScale(4.5);
    event.lantern = this.add.image(930, 235, 'lantern').setScale(6);
    const glow = this.add.circle(930, 235, 64, 0xffdf3f, 0.13).setStrokeStyle(3, 0xffdf3f);
    const style = { fontFamily: 'Courier New', fontSize: '18px', color: '#ffff00', backgroundColor: '#071e28', padding: { x: 6, y: 5 } };
    event.partnerLabel = this.add.text(285, 185, '余烬特工：接我上车', style).setOrigin(0.5);
    const directorLabel = this.add.text(140, 300, '栅格总裁（虚构）', style).setOrigin(0.5);
    const lanternLabel = this.add.text(930, 310, '中国灯笼：送到这里', style).setOrigin(0.5);
    event.objective = this.add.text(550, 365, '先接上余烬特工，再飞到右侧灯笼', { ...style, fontSize: '22px', color: '#46e5ff' }).setOrigin(0.5);
    const fiction = this.add.text(550, 397, '栅格总裁和他的间谍女友均为虚构角色', { ...style, fontSize: '14px', color: '#ffffff' }).setOrigin(0.5);
    this.disasterLayer.add([glow, director, event.partner, event.lantern, directorLabel, event.partnerLabel, lanternLabel, event.objective, fiction]);
    this.setIncidentLanguage();
    this.giftPreview.setVisible(false);
    this.giftPreviewLabel.setVisible(false);
  }

  updateLanternEscort(event) {
    if (!event.carrying && Phaser.Math.Distance.Between(this.sleigh.x, this.sleigh.y, event.partner.x, event.partner.y) <= 70) {
      event.carrying = true;
      event.partnerLabel.setText('余烬特工：已上车');
      event.objective.setText('已接到特工！飞到右侧中国灯笼');
      ui.message.textContent = '余烬特工已上车。飞到右侧的中国灯笼完成护送。';
    }
    if (!event.carrying) return;
    event.partner.setPosition(this.sleigh.x - 52, this.sleigh.y + 22);
    event.partnerLabel.setPosition(this.sleigh.x - 52, this.sleigh.y - 35);
    if (Phaser.Math.Distance.Between(event.partner.x, event.partner.y, event.lantern.x, event.lantern.y) > 65) return;
    this.clearDisaster();
    this.scheduleDisaster(2500, 5000);
    this.refreshFeature();
    ui.message.textContent = 'Agent Ember reached the Chinese lantern. Fictional GPU incident resolved; gift deliveries restored.';
  }

  fireHazard(event) {
    let hazard;
    if (event.kind === 'ducks') {
      hazard = this.hazards.create(Phaser.Math.Between(50, 1050), -25, 'duck').setScale(4).setVelocity(Phaser.Math.Between(-80, 80), 250);
      this.registerOpponent(hazard, 1);
    } else {
      const actor = event.actor;
      const position = event.kind === 'godzilla' ? { x: actor.x + 55, y: actor.y - 95 } : actor;
      hazard = this.hazards.create(position.x, position.y, 'bolt').setDisplaySize(event.kind === 'godzilla' ? 20 : 12, event.kind === 'godzilla' ? 30 : 18);
      this.physics.moveTo(hazard, this.sleigh.x, this.sleigh.y, event.kind === 'godzilla' ? 240 : 200);
      this.winterEffects.play('frost-breath', hazard.x, hazard.y, { follow: hazard, scale: 0.35, depth: 12, alpha: 0.45 })?.setRotation(Math.atan2(hazard.body.velocity.y, hazard.body.velocity.x));
    }
    hazard.setDepth(13);
    hazard.expires = this.time.now + 4500;
    if (event.kind !== 'ducks') this.maybeGlitchActor(hazard);
  }

  createRotaryPhone() {
    this.physics.world.pause();
    this.sleigh.setVelocity(0, 0).setAcceleration(0, 0);
    held.clear();
    const surface = document.getElementById('game');
    this.rotary = { x: 550, y: 408, entered: '', selected: 0, dragging: null, returning: false, previousLabel: surface.getAttribute('aria-label') };
    surface.setAttribute('aria-label', 'Santa rotary phone. Dial 555-1225. Drag a digit clockwise to the stop and release. Keyboard: up or down selects a hole, hold right to wind, space releases.');
    this.game.canvas.style.cursor = 'grab';
    const backing = this.add.rectangle(550, 357, 850, 500, 0x101b20, 0.97).setStrokeStyle(7, 0xff0000);
    const header = this.add.text(550, 135, 'SANTA HOTLINE // ANALOG AUTHENTICATION', { fontFamily: 'Courier New', fontSize: '22px', color: '#00ff00' }).setOrigin(0.5);
    const target = this.add.text(550, 172, 'CALL: 555-1225', { fontFamily: 'Comic Sans MS', fontSize: '28px', fontStyle: 'bold', color: '#ffff00' }).setOrigin(0.5);
    const readout = this.add.text(550, 216, '· · · - · · · ·', { fontFamily: 'Courier New', fontSize: '26px', color: '#56dde5' }).setOrigin(0.5);
    const body = this.add.graphics();
    body.fillStyle(0xb41c35).fillRoundedRect(340, 248, 420, 332, 35);
    body.fillStyle(0xe93035).fillRoundedRect(343, 239, 414, 48, 20);
    body.fillStyle(0x081418).fillRoundedRect(381, 249, 338, 29, 12);
    body.fillStyle(0x121212).fillCircle(550, 408, 166);
    body.lineStyle(5, 0x56dde5).strokeCircle(550, 408, 163);
    const dial = this.add.container(550, 408);
    const plate = this.add.circle(0, 0, 142, 0xc0c0c0).setStrokeStyle(4, 0xffff00);
    dial.add(plate);
    this.disasterLayer.add([backing, body, header, target, readout]);
    const holes = [];
    for (let index = 0; index < 10; index += 1) {
      const angle = Phaser.Math.DegToRad(-40 - index * 27);
      const hole = this.add.circle(Math.cos(angle) * 111, Math.sin(angle) * 111, 23, 0x12202a).setStrokeStyle(3, 0x56dde5);
      dial.add(hole);
      holes.push(hole);
      const digit = this.add.text(550 + Math.cos(angle) * 152, 408 + Math.sin(angle) * 152, String((index + 1) % 10), { fontFamily: 'Courier New', fontSize: '23px', fontStyle: 'bold', color: '#ffff00' }).setOrigin(0.5);
      this.disasterLayer.add(digit);
    }
    dial.add(this.add.circle(0, 0, 62, 0x081418).setStrokeStyle(3, 0x56dde5));
    dial.add(this.add.text(0, 0, 'NORTH\nPOLE\n☎', { fontFamily: 'Courier New', fontSize: '20px', align: 'center', color: '#00ff00' }).setOrigin(0.5));
    const stop = this.add.graphics();
    stop.lineStyle(11, 0xffff00).lineBetween(690, 454, 718, 470);
    const feedback = this.add.text(550, 592, 'ROTATE TO THE YELLOW STOP. RELEASE. REPEAT.', { fontFamily: 'Courier New', fontSize: '17px', color: '#ffffff' }).setOrigin(0.5);
    this.disasterLayer.add([dial, stop, feedback]);
    this.disasterLayer.bringToTop(dial);
    this.disasterLayer.bringToTop(stop);
    Object.assign(this.rotary, { dial, plate, stop, holes, readout, feedback });
    this.setRotaryFeedback(0xffdf3f, 'ROTATE TO THE YELLOW STOP. RELEASE. REPEAT.');
  }

  setRotaryFeedback(color, message) {
    const phone = this.rotary;
    if (!phone) return;
    phone.plate.setStrokeStyle(5, color);
    phone.stop.clear().lineStyle(11, color).lineBetween(690, 454, 718, 470);
    phone.holes.forEach((hole, index) => hole.setStrokeStyle(index === phone.selected ? 5 : 3, index === phone.selected ? color : 0x56dde5));
    phone.feedback.setText(message).setColor(`#${color.toString(16).padStart(6, '0')}`);
  }

  updateRotaryFeedback() {
    const phone = this.rotary;
    if (!phone?.dragging) return;
    const ready = phone.dial.rotation >= phone.dragging.target - rotaryTolerance;
    this.setRotaryFeedback(ready ? 0x70ff56 : 0xffdf3f, ready ? 'STOP REACHED // READY TO RELEASE' : `DIALING ${(phone.selected + 1) % 10} // WIND CLOCKWISE TO THE STOP`);
  }

  beginRotary(pointer) {
    const phone = this.rotary;
    if (!phone || phone.returning || phone.dragging || pointer.event?.button > 0) return;
    let selected = -1;
    let distance = 34;
    phone.holes.forEach((hole, index) => {
      const separation = Phaser.Math.Distance.Between(pointer.x, pointer.y, phone.x + hole.x, phone.y + hole.y);
      if (separation <= distance) { selected = index; distance = separation; }
    });
    if (selected < 0) return;
    phone.selected = selected;
    this.windRotary(pointer.id, Math.atan2(pointer.y - phone.y, pointer.x - phone.x));
  }

  windRotary(id, angle) {
    const phone = this.rotary;
    phone.dragging = { id, angle, target: Phaser.Math.DegToRad(60 + phone.selected * 27) };
    this.updateRotaryFeedback();
    this.game.canvas.style.cursor = 'grabbing';
  }

  turnRotary(pointer) {
    const phone = this.rotary;
    if (!phone?.dragging || phone.dragging.id !== pointer.id) return;
    if (Phaser.Math.Distance.Between(pointer.x, pointer.y, phone.x, phone.y) < 65) {
      phone.dragging.angle = null;
      return;
    }
    const angle = Math.atan2(pointer.y - phone.y, pointer.x - phone.x);
    const change = phone.dragging.angle === null ? 0 : Phaser.Math.Angle.Wrap(angle - phone.dragging.angle);
    phone.dial.rotation = Phaser.Math.Clamp(phone.dial.rotation + change, 0, phone.dragging.target);
    phone.dragging.angle = angle;
    this.updateRotaryFeedback();
  }

  releaseRotary(pointer, cancelled = false) {
    const phone = this.rotary;
    if (!phone?.dragging || phone.dragging.id !== pointer.id) return;
    if (!cancelled && pointer.id !== 'keyboard') this.turnRotary(pointer);
    const complete = !cancelled && phone.dial.rotation >= phone.dragging.target - rotaryTolerance;
    const digit = String((phone.selected + 1) % 10);
    const duration = Math.max(220, phone.dial.rotation * 180);
    phone.dragging = null;
    phone.returning = true;
    this.setRotaryFeedback(complete ? 0x70ff56 : 0xff7676, complete ? 'VALID ROTATION // WAIT FOR THE DIAL' : 'SHORT OR CANCELLED TURN // WAIT FOR THE DIAL');
    this.game.canvas.style.cursor = 'wait';
    if (this.motionEnabled()) this.tweens.add({ targets: phone.dial, rotation: 0, duration, ease: 'Linear' });
    else phone.dial.rotation = 0;
    phone.returnTimer = this.time.delayedCall(duration, () => {
      if (this.rotary !== phone) return;
      this.tweens.killTweensOf(phone.dial);
      phone.dial.rotation = 0;
      phone.returning = false;
      this.game.canvas.style.cursor = 'grab';
      this.commitRotaryDigit(digit, complete);
    });
  }

  commitRotaryDigit(digit, complete) {
    const phone = this.rotary;
    if (!phone) return;
    const number = phone.entered + digit;
    if (!complete || !santaNumber.startsWith(number)) {
      if (complete) {
        phone.entered = '';
        phone.readout.setText('· · · - · · · ·');
      }
      this.missed += 1;
      this.setRotaryFeedback(0xff7676, complete ? 'WRONG ELF. NUMBER CLEARED. HO HO NO.' : 'SHORT TURN // PREVIOUS DIGITS KEPT. RETRY.');
      ui.message.textContent = complete ? 'Santa heard a wrong number. Dial again from the beginning.' : 'Incomplete turn. Your correct digits are safe; try that digit again.';
      this.sync();
      return;
    }
    phone.entered = number;
    phone.readout.setText(number.padEnd(7, '·').split('').join(' '));
    this.setRotaryFeedback(0x70ff56, 'DIGIT ACCEPTED // NEXT HOLE, PLEASE');
    ui.message.textContent = `Santa hotline: ${number.length} of 7 digits dialed.`;
    if (number !== santaNumber) return;
    this.clearDisaster();
    this.createGiftCourier();
  }

  createGiftCourier() {
    this.running = false;
    this.physics.world.pause();
    this.sleigh.setVelocity(0, 0).setAcceleration(0, 0);
    held.clear();
    const surface = document.getElementById('game');
    const layer = this.add.container(0, 0);
    this.disasterLayer.add(layer);
    const art = this.add.graphics();
    art.fillStyle(0x173d52).fillRect(0, 0, 1100, 650);
    art.fillStyle(0xe6faff).fillRect(0, 455, 1100, 195);
    art.fillStyle(0x484259).fillRect(0, 520, 1100, 105);
    for (let stripe = 0; stripe < 8; stripe += 1) art.fillStyle(0xffe96e).fillRect(stripe * 150, 572, 82, 8);
    for (let tree = 0; tree < 6; tree += 1) {
      const horizontal = 45 + tree * 200;
      art.fillStyle(0x287b66).fillRect(horizontal, 305, 38, 150).fillRect(horizontal - 20, 355, 78, 90);
      art.fillStyle(0xffffff).fillRect(horizontal, 305, 38, 12).fillRect(horizontal - 20, 355, 78, 12);
    }
    layer.add(art);
    const caption = this.add.text(550, 100, 'SANTA ANSWERED // GIFT COURIER DISPATCHED', {
      fontFamily: 'Courier New', fontSize: '25px', color: '#ff9bdf', stroke: '#071e28', strokeThickness: 5, align: 'center',
    }).setOrigin(0.5);
    const santa = this.add.image(850, 475, this.sleigh.texture.key, this.sleigh.frame.name).setScale(4).setFlipX(true);
    const santaLabel = this.add.text(850, 385, 'SANTA', { fontFamily: 'Comic Sans MS', fontSize: '23px', color: '#ffff00' }).setOrigin(0.5);
    layer.add([caption, santa, santaLabel]);
    const moving = this.motionEnabled();
    const bike = this.add.container(moving ? -200 : 600, 470);
    const rider = this.add.graphics();
    const pixel = (x, y, width, height, colour) => rider.fillStyle(colour).fillRect(x, y, width, height);
    [20, 126].forEach(horizontal => {
      rider.fillStyle(0x10151e).fillCircle(horizontal, 29, 23);
      rider.fillStyle(0xb3d7df).fillCircle(horizontal, 29, 12);
      rider.fillStyle(0x10151e).fillCircle(horizontal, 29, 5);
    });
    rider.lineStyle(8, 0xff28ba).lineBetween(20, 29, 61, -5).lineBetween(61, -5, 126, 29).lineBetween(126, 29, 20, 29);
    rider.lineStyle(7, 0xc0e8ee).lineBetween(126, 29, 108, -38).lineBetween(108, -38, 94, -38);
    pixel(59, 0, 39, 24, 0x99a4af);
    pixel(73, -27, 35, 19, 0xff28ba);
    pixel(32, -35, 49, 10, 0x10151e);
    pixel(110, -22, 17, 9, 0xfff2a1);
    pixel(45, -74, 30, 39, 0x34a8f2);
    pixel(49, -102, 34, 25, 0x93f246);
    pixel(57, -78, 25, 15, 0xf2bc94);
    pixel(69, -94, 19, 9, 0x152938);
    rider.lineStyle(12, 0x34a8f2).lineBetween(69, -64, 93, -40);
    pixel(89, -44, 12, 10, 0xf2bc94);
    rider.lineStyle(12, 0x1a3452).lineBetween(61, -35, 85, -9).lineBetween(85, -9, 71, 18);
    pixel(67, 13, 22, 9, 0x10151e);
    bike.add(rider);
    layer.add(bike);
    const bags = [0xffdf57, 0xff8bd4, 0x93f246].map((colour, index) => {
      const bag = this.add.container(-70 + index * 32, -40);
      const sack = this.add.graphics();
      sack.fillStyle(colour).fillRect(0, 8, 30, 40).fillRect(5, 0, 20, 12);
      sack.fillStyle(0xffffff).fillRect(4, 7, 22, 4);
      const gift = this.add.image(15, 29, `gift-${String.fromCodePoint(65 + index)}`).setScale(0.8);
      bag.add([sack, gift]);
      bike.add(bag);
      return bag;
    });
    const courier = { layer, bike, bags, santa, stage: 'arriving', timers: [], tweens: [], previousLabel: surface.getAttribute('aria-label') };
    this.giftCourier = courier;
    surface.setAttribute('aria-label', 'Santa answered the phone. A delivery boy on a motorbike brings three bags of gifts to Santa.');
    ui.fault.textContent = 'MOTORBIKE GIFT DELIVERY';
    this.banner.setText('CALL CONNECTED // COURIER ON THE WAY');
    ui.message.textContent = 'Santa answered: Ho ho hello! A delivery boy is bringing three bags of gifts on his motorbike.';
    const later = (delay, callback) => courier.timers.push(this.time.delayedCall(delay, callback));
    const animate = config => courier.tweens.push(this.tweens.add(config));
    if (moving) animate({ targets: bike, x: 600, duration: 1400, ease: 'Sine.easeOut' });
    later(1450, () => {
      courier.stage = 'handoff';
      bike.setX(600);
      caption.setText('SPECIAL DELIVERY: THREE BAGS FOR SANTA!');
      bags.forEach((bag, index) => {
        const horizontal = bike.x + bag.x;
        const vertical = bike.y + bag.y;
        layer.add(bag);
        bag.setPosition(horizontal, vertical);
        if (moving) animate({ targets: bag, x: 725 + index * 35, y: 465, duration: 650, delay: index * 100, ease: 'Sine.easeInOut' });
        else bag.setPosition(725 + index * 35, 465);
      });
    });
    later(2500, () => {
      courier.stage = 'delivered';
      bags.forEach((bag, index) => bag.setPosition(725 + index * 35, 465));
      caption.setText('SANTA: HO HO THANK YOU!');
    });
    later(3100, () => {
      courier.stage = 'leaving';
      caption.setText('GIFTS RECEIVED // NEXT STOP: PRODUCTION');
      if (moving) animate({ targets: bike, x: 1280, duration: 1000, ease: 'Sine.easeIn' });
      else animate({ targets: bike, alpha: 0, duration: 150 });
    });
    later(4350, () => {
      this.closeGiftCourier();
      this.scheduleDisaster(2500, 5000);
      this.refreshFeature();
      ui.message.textContent = 'Santa received all three gift bags. The courier has left; deliveries authorized!';
    });
  }

  closeGiftCourier(resume = true) {
    const courier = this.giftCourier;
    if (!courier) return;
    this.giftCourier = null;
    courier.timers.forEach(timer => timer.remove());
    courier.tweens.forEach(tween => tween.stop());
    courier.layer.destroy(true);
    document.getElementById('game').setAttribute('aria-label', courier.previousLabel);
    held.clear();
    this.input.keyboard?.resetKeys();
    if (resume && !this.ended) {
      this.running = true;
      this.physics.world?.resume();
    }
  }

  updateRotary(step) {
    const phone = this.rotary;
    if (phone.returning) return;
    if (!phone.dragging) {
      const direction = Number(Phaser.Input.Keyboard.JustDown(this.keys.DOWN)) - Number(Phaser.Input.Keyboard.JustDown(this.keys.UP));
      if (direction) {
        phone.selected = (phone.selected + direction + 10) % 10;
        this.setRotaryFeedback(0xffdf3f, `SELECTED ${(phone.selected + 1) % 10} // WIND CLOCKWISE TO THE STOP`);
      }
      if (this.keys.RIGHT.isDown) this.windRotary('keyboard', 0);
    }
    if (phone.dragging?.id === 'keyboard') {
      phone.dial.rotation = Phaser.Math.Clamp(phone.dial.rotation + (Number(this.keys.RIGHT.isDown) - Number(this.keys.LEFT.isDown)) * step * 4, 0, phone.dragging.target);
      this.updateRotaryFeedback();
    }
  }

  updateDisaster() {
    const event = this.activeDisaster;
    if (!event) return;
    if (this.time.now >= event.expires) {
      this.clearDisaster();
      this.scheduleDisaster(2500, 5000);
      this.refreshFeature();
      ui.message.textContent = 'Disaster resolved itself. No incident report will be written.';
      return;
    }
    this.refreshFeature();
    if (event.kind === 'zero-day' && this.time.now >= event.shotAt) {
      event.shotAt = this.time.now + Phaser.Math.Between(900, 1500);
      this.spawnZeroDayBug();
    }
    if (event.kind === 'greedy') {
      if (this.time.now >= event.shotAt) { event.shotAt = this.time.now + 1000; this.spawnPigeon(); }
      this.updatePigeons();
      return;
    }
    if (event.kind === 'lantern') { this.updateLanternEscort(event); return; }
    if (event.kind === 'ufo') event.actor.setPosition(550 + Math.sin(this.time.now / 650) * 410, 150);
    if (['ufo', 'godzilla', 'ducks'].includes(event.kind) && this.time.now >= event.shotAt) {
      event.shotAt = this.time.now + (event.kind === 'ducks' ? 350 : 700);
      this.fireHazard(event);
    }
    this.hazards.getChildren().forEach((hazard) => {
      if (hazard !== event.actor && (hazard.y > 620 || hazard.x < -100 || hazard.x > 1200 || this.time.now >= hazard.expires)) hazard.destroy();
    });
    this.kongs.getChildren().forEach((kong) => {
      if (kong.y > 650 || kong.x < -60 || kong.x > 1160) {
        kong.destroy();
        ui.message.textContent = 'Kong missed Godzilla. Santa can drop another Kong.';
      }
    });
    if (this.time.now >= this.hitAt) this.sleigh.clearTint();
  }

  dropKong() {
    if (this.kongs.getLength()) {
      ui.message.textContent = 'Kong is still falling. One gorilla deployment at a time.';
      return;
    }
    this.kongs.create(this.sleigh.x, this.sleigh.y + 25, 'kong').setScale(kongScale).setDepth(13)
      .setVelocity(this.dropVelocityX(), giftPhysics.velocityY).setGravityY(giftPhysics.extraGravity);
    ui.message.textContent = 'KONG DEPLOYED! Land him on Godzilla.';
  }

  receiveKong(kong, hazard) {
    const event = this.activeDisaster;
    if (!this.running || !kong.active || event?.kind !== 'godzilla' || hazard !== event.actor) return;
    kong.destroy();
    hazard.health -= 1;
    this.winterEffects.play('ice-shatter', hazard.x, hazard.y, { scale: 0.8 });
    if (hazard.health) {
      this.drawHealthBar(hazard.healthGraphic, hazard.health, 3);
      this.updateOpponentHealthBars();
      this.refreshFeature();
      ui.message.textContent = `KONG HIT! Godzilla needs ${hazard.health} more Kong hits.`;
      return;
    }
    this.awardBonus('godzilla');
    this.winterEffects.play('frost-nova', hazard.x, hazard.y, { scale: 1.2 });
    this.clearDisaster();
    this.scheduleDisaster(2500, 5000);
    ui.message.textContent = 'THREE KONGS WIN! Godzilla defeated. Gift deliveries resumed.';
  }

  hitSleigh(hazard) {
    if (!this.running || !hazard.active || this.time.now < this.hitAt) return;
    this.hitAt = this.time.now + 1200;
    hazard.scene.winterEffects?.play('ice-shatter', hazard.x, hazard.y, { scale: 0.7, depth: 27 });
    this.health = Math.max(0, this.health - 1);
    this.points = Math.max(0, this.points - 2);
    this.missed += 1;
    this.sleigh.setVelocity(Phaser.Math.Between(-220, 220), 120).setTint(0xff5555);
    if (hazard.texture.key === 'pigeon') this.recoverPigeonRam(hazard);
    if (hazard !== this.activeDisaster?.actor) hazard.destroy();
    ui.message.textContent = `Santa was hit! HP ${this.health}/10. Two gifts rolled back.`;
    if (this.motionEnabled()) this.cameras.main.shake(150, 0.004);
    if (!this.health) this.finish(); else this.sync();
  }

  drawHealthBar(graphic, health, maximum) {
    graphic.clear();
    for (let segment = 0; segment < maximum; segment += 1) {
      graphic.fillStyle(segment < health ? 0x70ff56 : 0x071e28).fillRect(segment * 15, 0, 12, 10);
      graphic.lineStyle(1, 0xffffff).strokeRect(segment * 15, 0, 12, 10);
    }
  }

  registerOpponent(actor, maximum = 3) {
    actor.maxHealth = maximum;
    actor.health = maximum;
    actor.healthGraphic = this.add.graphics().setDepth(17);
    actor.healthLabel = this.add.text(0, 0, `HP ${maximum}/${maximum}`, { fontFamily: 'Courier New', fontSize: '12px', color: '#ffffff', backgroundColor: '#071e28' }).setOrigin(0.5, 0).setDepth(17);
    this.drawHealthBar(actor.healthGraphic, actor.health, maximum);
    actor.once('destroy', () => { actor.healthGraphic.destroy(); actor.healthLabel.destroy(); });
    this.opponents.add(actor);
    this.maybeGlitchActor(actor);
    this.updateOpponentHealthBars();
  }

  updateOpponentHealthBars() {
    this.opponents.getChildren().forEach((actor) => {
      const margin = actor.stolenRam ? 60 : 27;
      const horizontal = Phaser.Math.Clamp(actor.x, margin, 1100 - margin);
      const vertical = Phaser.Math.Clamp(actor.y - actor.displayHeight / 2 - 30, 108, 455);
      actor.healthGraphic.setPosition(horizontal - (actor.maxHealth * 15 - 3) / 2, vertical);
      const stolen = actor.stolenRam ? ` / ${actor.stolenRam} GB` : '';
      actor.healthLabel.setPosition(horizontal, vertical + 14).setText(`HP ${actor.health}/${actor.maxHealth}${stolen}`);
    });
  }

  clearElfAim() {
    this.elfAim = null;
    this.elfAimIndicator.setVisible(false);
  }

  updateElfAim() {
    this.elfAimIndicator.clear().setVisible(false);
    if (!this.running || !this.elfAim || this.sys.isPaused() || this.gorgePortal || this.rebase || this.rotary || this.volumeChallenge || this.gorgeChallenge || this.activeDisaster?.kind === 'lantern') return;
    const { x, y } = this.elfAim;
    this.elfAimIndicator.setVisible(true).lineStyle(1, 0xffff00, 0.65).lineBetween(this.sleigh.x, this.sleigh.y, x, y);
    this.elfAimIndicator.lineStyle(2, this.time.now < this.elfShotAt ? 0xff0000 : 0x00ff00).strokeCircle(x, y, 12);
    this.elfAimIndicator.lineBetween(x - 18, y, x + 18, y).lineBetween(x, y - 18, x, y + 18);
    this.elfAimIndicator.fillStyle(0xff0000).fillRect(x - 2, y - 2, 4, 4);
  }

  throwElf(aim) {
    if (!this.running || this.resourceChallenge || this.gorgePortal || this.rebase || this.rotary || this.volumeChallenge || this.gorgeChallenge || this.activeDisaster?.kind === 'lantern' || this.time.now < this.elfShotAt) return;
    this.elfShotAt = this.time.now + 250;
    const angle = aim ? Math.atan2(aim.y - this.sleigh.y, aim.x - this.sleigh.x) : Math.atan2(0, this.facing);
    const elf = this.elfBullets.create(this.sleigh.x, this.sleigh.y, 'elf').setScale(2.4).setDepth(16)
      .setVelocity(Math.cos(angle) * 620, Math.sin(angle) * 620).setAngle(Phaser.Math.RadToDeg(angle));
    elf.expires = this.time.now + 2000;
    this.maybeGlitchActor(elf);
    ui.message.textContent = 'ELF DEPLOYED! Christmas combat department is airborne.';
  }

  receiveElf(elf, opponent) {
    if (!this.running || !elf.active || !opponent.active || !opponent.health) return;
    elf.destroy();
    if (opponent.texture.key === 'godzilla') {
      ui.message.textContent = 'GODZILLA ARMOUR! Only three landed Kongs can defeat him.';
      return;
    }
    opponent.health -= 1;
    this.winterEffects.play('snowflake-burst', opponent.x, opponent.y, { scale: 0.6 });
    if (opponent.health) {
      this.drawHealthBar(opponent.healthGraphic, opponent.health, opponent.maxHealth);
      this.updateOpponentHealthBars();
      ui.message.textContent = `${opponent.texture.key.toUpperCase()} HIT! HP ${opponent.health}/${opponent.maxHealth}.`;
      return;
    }
    const name = opponent.texture.key.toUpperCase();
    this.winterEffects.play('frost-nova', opponent.x, opponent.y, { scale: 0.7 });
    this.awardBonus(opponent.texture.key);
    if (opponent === this.activeDisaster?.actor) {
      this.clearDisaster();
      this.scheduleDisaster(2500, 5000);
      this.refreshFeature();
    } else {
      if (opponent.texture.key === 'pigeon') this.recoverPigeonRam(opponent);
      opponent.destroy();
    }
    ui.message.textContent = `${name} DEFEATED! Elf deployment successful.`;
  }

  loseGift(gift) {
    if (!this.running || !gift.active) return;
    gift.destroy();
    this.missed += 1;
    ui.message.textContent = 'Your gift was intercepted. Please contact extraterrestrial support.';
    this.sync();
  }

  action(armed = false, aim = null) {
    if (this.resourceChallenge) return;
    if (this.gorgePortal) return;
    if (this.gorgeChallenge) {
      if (!armed) this.gorgeChallenge.jump();
      return;
    }
    if (this.releaseChallenge || this.volumeChallenge) return;
    if (this.ended) { this.scene.restart(); return; }
    if (!this.running) { this.start(); return; }
    if (armed) this.throwElf(aim); else this.drop();
  }

  drop() {
    if (!this.running || this.resourceChallenge || this.volumeChallenge || this.gorgeChallenge || this.gorgePortal || this.time.now < this.dropAt) return;
    this.dropAt = this.time.now + 360;
    if (this.rebase) {
      ui.message.textContent = 'Merge conflict blocks deliveries. Run git pull --rebase in the Linux console.';
      return;
    }
    if (this.activeDisaster?.kind === 'lantern') {
      ui.message.textContent = '礼物配送暂停：先接上余烬特工，再送到中国灯笼。';
      return;
    }
    if (this.rotary) {
      ui.message.textContent = 'Deliveries on hold. Call Santa on the rotary phone first.';
      return;
    }
    if (this.activeDisaster?.kind === 'godzilla') { this.dropKong(); return; }
    if (this.ramCargo) { this.dropRam(); return; }
    if (this.activeDisaster?.kind === 'tokens') {
      ui.message.textContent = '429: No more tokens! Santa cannot generate a present. Try again shortly.';
      return;
    }
    this.delivered += 1;
    const coal = this.currentFault.coal && this.delivered % 3 !== 0;
    const branch = this.nextBranch();
    const gift = this.gifts.create(this.sleigh.x, this.sleigh.y + 25, coal ? 'coal' : `gift-${branch.id}`).setScale(giftPhysics.scale);
    gift.branchId = branch.id;
    this.nextGiftBranch = null;
    const tag = this.add.text(gift.x, gift.y - 18, coal ? 'COAL' : branch.id, { fontFamily: 'Courier New', fontSize: '14px', fontStyle: 'bold', color: '#ffffff', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(5);
    gift.branchTag = tag;
    gift.once('destroy', () => tag.destroy());
    gift.isCoal = coal;
    gift.encrypted = this.activeDisaster?.kind === 'ransomware';
    if (gift.encrypted) tag.setText(`${branch.id}!`);
    gift.setVelocity(this.dropVelocityX(), giftPhysics.velocityY);
    gift.setAngularVelocity(Phaser.Math.Between(-150, 150));
    gift.setGravityY(giftPhysics.extraGravity);
    this.maybeGlitchActor(gift);
    this.sync();
  }

  dropVelocityX() {
    return this.sleigh.body.velocity.x * giftPhysics.momentum + (this.currentFault.wind || 0);
  }

  predictDrop() {
    const coal = this.currentFault.coal && (this.delivered + 1) % 3 !== 0;
    const countering = this.activeDisaster?.kind === 'godzilla';
    const carryingRam = Boolean(this.ramCargo) && !countering;
    const giftTexture = coal ? 'coal' : 'gift';
    const dropTexture = carryingRam ? 'ram' : giftTexture;
    const texture = this.textures.get(countering ? 'kong' : dropTexture);
    let scale = giftPhysics.scale;
    let impactTop = this.targets.getChildren()[0].body.top;
    if (coal && !carryingRam && !countering) impactTop = this.chimneys.getChildren()[0].body.top;
    if (carryingRam) { scale = 3; impactTop = this.rackTarget.body.top; }
    if (countering) { scale = kongScale; impactTop = this.activeDisaster.actor.body.top; }
    const impactY = impactTop - texture.getSourceImage().height * scale / 2;
    const delta = 1 / this.physics.world.fps;
    const gravity = this.physics.world.gravity.y + giftPhysics.extraGravity;
    const velocityX = this.dropVelocityX();
    let velocityY = giftPhysics.velocityY;
    let horizontal = this.sleigh.x;
    let vertical = this.sleigh.y + 25;
    const points = [{ x: horizontal, y: vertical }];
    for (let index = 0; index < 240; index += 1) {
      velocityY += gravity * delta;
      horizontal += velocityX * delta;
      vertical += velocityY * delta;
      points.push({ x: horizontal, y: vertical });
      if (vertical >= impactY || horizontal < -60 || horizontal > 1160) break;
    }
    return points;
  }

  updateFlightGuide() {
    const wind = this.currentFault.wind || 0;
    let direction = this.localizeLabel('CALM');
    if (wind > 0) direction = `${this.localizeLabel('RIGHT')} → ${wind}`;
    if (wind < 0) direction = `${this.localizeLabel('LEFT')} ← ${Math.abs(wind)}`;
    this.windIndicator.setText(`${this.localizeLabel('WIND')}: ${direction}`);
    this.dropGuide.clear();
    if (!this.running || ['phone', 'lantern', 'rebase'].includes(this.activeDisaster?.kind)) return;
    if (this.activeDisaster?.kind === 'tokens' && !this.ramCargo) return;
    const points = this.predictDrop();
    const branch = this.nextBranch();
    const coal = this.currentFault.coal && (this.delivered + 1) % 3 !== 0;
    let colour = coal ? 0x000000 : branch.hex;
    if (this.ramCargo) colour = 0x70ff56;
    if (this.activeDisaster?.kind === 'godzilla') colour = 0xa87543;
    this.dropGuide.lineStyle(3, colour, 0.85);
    for (let index = 1; index < points.length; index += 3) {
      const previous = points[index - 1];
      const next = points[Math.min(index + 1, points.length - 1)];
      this.dropGuide.lineBetween(previous.x, previous.y, next.x, next.y);
    }
    const landing = points.at(-1);
    this.dropGuide.strokeCircle(landing.x, landing.y, 10);
    this.dropGuide.lineBetween(landing.x - 14, landing.y, landing.x + 14, landing.y);
  }

  nextBranch() {
    if (!this.nextGiftBranch || this.nextGiftBranch.merged || this.nextGiftBranch.broken) {
      const pending = this.branches.filter((branch) => !branch.merged && !branch.broken);
      this.nextGiftBranch = Phaser.Utils.Array.GetRandom(pending) || this.branches[0];
    }
    return this.nextGiftBranch;
  }

  receive(gift, target) {
    if (!this.running || !gift.active) return;
    const branch = this.branches.find((entry) => entry.id === target?.branchId);
    const corrupted = gift.isCoal || gift.encrypted;
    const matches = branch && gift.branchId === branch.id;
    let message = 'Rudolph crossed the wires. Wrong colour bucket: merge rejected.';
    let label = 'CONFLICT: WRONG BUCKET';
    const accepted = matches && !corrupted && !branch.broken;
    if (corrupted) {
      this.points = Math.max(0, this.points - 1);
      message = 'Coal or encrypted code broke the build. Branch still waiting.';
      label = 'BUILD FAILED';
    } else if (branch?.broken) {
      message = `${branch.id}: merge broken by zero-day. Collect the AI token first.`;
      label = 'AI TOKEN REQUIRED';
    } else if (accepted) {
      if (branch.merged) {
        message = `${branch.name} is already merged. No duplicate release presents.`;
        label = 'ALREADY MERGED';
      } else {
        branch.merged = true;
        branch.bucketLabel.setText('MERGED INTO MAIN');
        this.points += 1;
        message = `${branch.name} merged into main. ${this.branches.filter((entry) => !entry.merged).length} branches remain.`;
        label = `+1 ${branch.id} MERGED!`;
      }
    }
    if (!accepted) this.missed += 1;
    const position = gift.x;
    gift.destroy();
    const feedback = this.add.text(Phaser.Math.Clamp(position, 140, 960), 510, label, { fontFamily: 'Courier New', fontSize: '16px', fontStyle: 'bold', color: accepted ? '#00ff00' : '#ff4444', backgroundColor: '#071e28' }).setOrigin(0.5).setDepth(15);
    this.tweens.add({ targets: feedback, y: 470, alpha: 0, duration: 1400, onComplete: () => feedback.destroy() });
    ui.message.textContent = message;
    if (this.branches.every((entry) => entry.merged)) this.beginReleaseChallenge();
    this.sync();
  }

  releaseReady() {
    return this.ramInstalled >= 128 && this.branches.every((branch) => branch.merged && !branch.broken);
  }

  beginReleaseChallenge() {
    if (this.releaseChallenge || this.gorgeChallenge || this.gorgePortal || this.ended || !this.releaseReady()) return;
    this.running = false;
    this.clearHealthHearts();
    this.disasterTimer?.remove();
    this.clearDisaster();
    this.gifts.clear(true, true);
    this.sleigh.setVelocity(0, 0).setAcceleration(0, 0);
    this.releaseChallenge = {
      target: [Phaser.Math.Between(1, 9), Phaser.Math.Between(0, 99), Phaser.Math.Between(0, 99)],
      values: [0, 0, 0], validated: false,
      keyboardEnabled: this.input.keyboard.enabled, physicsPaused: this.physics.world.isPaused,
    };
    this.physics.world.pause();
    held.clear();
    this.input.keyboard.removeCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    this.input.keyboard.enabled = false;
    versionFields.forEach((field, index) => {
      field.value = index ? '00' : '0';
      field.removeAttribute('aria-invalid');
    });
    document.getElementById('release-target').textContent = formatReleaseVersion(this.releaseChallenge.target);
    document.getElementById('version-result').textContent = 'AWAITING VERSION VALIDATION';
    document.getElementById('release-submit').disabled = true;
    this.syncReleaseMotion();
    document.getElementById('game').focus({ preventScroll: true });
    document.getElementById('release-dialog').showModal();
    this.banner.setText('ALL BRANCHES MERGED / VERSION CHECK REQUIRED');
    ui.fault.textContent = 'FINAL BOSS: VERSION.EXE';
    ui.message.textContent = 'Delivery deadline frozen. Santa refuses to ship an unvalidated version.';
    this.sync();
  }

  adjustReleaseVersion(part, step) {
    const challenge = this.releaseChallenge;
    if (!challenge || !Number.isInteger(part) || part < 0 || part > 2 || ![-1, 1].includes(step)) return;
    const value = Phaser.Math.Clamp(challenge.values[part] + step, 0, part ? 99 : 9);
    if (value === challenge.values[part]) return;
    challenge.values[part] = value;
    challenge.validated = false;
    versionFields[part].value = String(value).padStart(part ? 2 : 1, '0');
    versionFields.forEach((field) => field.removeAttribute('aria-invalid'));
    document.getElementById('release-submit').disabled = true;
    document.getElementById('version-result').textContent = 'VERSION CHANGED / VALIDATE AGAIN';
  }

  validateReleaseVersion() {
    const challenge = this.releaseChallenge;
    if (!challenge) return;
    challenge.validated = challenge.values.every((value, index) => value === challenge.target[index]);
    versionFields.forEach((field, index) => field.setAttribute('aria-invalid', String(challenge.values[index] !== challenge.target[index])));
    document.getElementById('release-submit').disabled = !challenge.validated;
    document.getElementById('version-result').textContent = challenge.validated
      ? 'VERSION VALIDATED / RELEASE AUTHORIZED'
      : `RUDOLPH REJECTED YOUR TAG / REQUIRED: ${formatReleaseVersion(challenge.target)}`;
    if (!challenge.validated) versionFields.find((field) => field.getAttribute('aria-invalid') === 'true').focus({ preventScroll: true });
  }

  submitRelease() {
    const challenge = this.releaseChallenge;
    if (!this.releaseReady() || !challenge?.validated || !challenge.values.every((value, index) => value === challenge.target[index])) return;
    this.finish(true);
  }

  closeReleaseChallenge() {
    if (!this.releaseChallenge) return;
    const previous = this.releaseChallenge;
    this.releaseChallenge = null;
    const dialog = document.getElementById('release-dialog');
    if (dialog.open) dialog.close();
    document.getElementById('release-submit').disabled = true;
    this.input.keyboard.enabled = previous.keyboardEnabled;
    this.input.keyboard.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    Object.values(this.keys).forEach((key) => key.reset());
    held.clear();
    if (!previous.physicsPaused) this.physics.world?.resume();
  }

  finish(released = false) {
    if (this.ended) return;
    if (released && (!this.releaseReady() || !this.releaseChallenge?.validated || !this.releaseChallenge.values.every((value, index) => value === this.releaseChallenge.target[index]))) return;
    if (released) this.releaseVersion = formatReleaseVersion(this.releaseChallenge.target);
    this.closeReleaseChallenge();
    this.released = released && this.branches.every((branch) => branch.merged);
    this.running = false;
    this.ended = true;
    this.clearZeroDayRecovery();
    this.clearHealthHearts();
    this.sleigh.setVelocity(0, 0);
    this.disasterTimer?.remove();
    this.clearDisaster();
    this.gifts.clear(true, true);
    const merged = this.branches.filter((branch) => branch.merged).length;
    this.overlayHeading.setText(this.released ? `RELEASE v${this.releaseVersion} SHIPPED!` : 'RELEASE BLOCKED!');
    this.overlayInstruction.setText(`${merged}/5 branches merged. ${this.ramInstalled}/128 GB installed.\n${this.released ? 'All requirements met. Santa shipped Christmas.' : 'Branches or RAM missed the deadline.'}\nTap the present to ship it again.`);
    this.overlay.setVisible(true);
    ui.fault.textContent = this.released ? 'ALL BRANCHES MERGED: RELEASED' : 'DEADLINE EXCEEDED: RELEASE BLOCKED';
    ui.message.textContent = this.released ? `All five branches merged with 128 GB RAM. Release v${this.releaseVersion} shipped by Santa!` : 'Santa has clocked out. Unmerged branches or missing rack RAM blocked the release.';
    this.ramPickups.clear(true, true);
    this.ramDrops.clear(true, true);
    this.ramCargo = 0;
    if (!this.health) {
      this.overlayHeading.setText('SANTA DOWN!');
      this.overlayInstruction.setText(`${merged}/5 branches merged. ${this.missed} production errors.\nSanta ran out of health. Release blocked.\nTap the present for a fresh round.`);
      ui.fault.textContent = 'NO HEALTH: RELEASE BLOCKED';
      ui.message.textContent = 'Santa has no health left. Christmas release cancelled.';
    }
    this.sync();
    if (this.released && this.health > 0) leaderboard.offer({ seconds: 240 - this.remaining, hp: this.health, score: this.points + this.bonusPoints, bonusPoints: this.bonusPoints });
  }

  awardBonus(kind) {
    const reward = bonusRewards[kind] || 0;
    if (!this.running || !reward) return;
    this.bonusPoints += reward;
    if (['ram', 'coin', 'heart', 'fish'].includes(kind)) {
      const collector = this.gorgeChallenge?.player ?? this.sleigh;
      const effects = this.gorgeChallenge?.winterEffects ?? this.winterEffects;
      effects.play('snowflake-burst', collector.x, collector.y, { scale: 0.6, depth: 28 });
    }
    this.sync();
  }

  sync() {
    document.getElementById('ram-progress').value = this.ramInstalled;
    document.getElementById('ram-progress').setAttribute('aria-valuetext', `${this.ramInstalled} of 128 GB installed`);
    document.getElementById('ram-status').textContent = `${this.ramInstalled}/128 GB installed / ${this.ramCargo} GB carried`;
    this.rackLabel.setText(`${this.ramInstalled}/128 GB`);
    ui.health.textContent = `HP ${this.health}/10`;
    this.santaHealthLabel.setText(`SANTA HP: ${this.health}/10`);
    this.drawHealthBar(this.santaHealthBar, this.health, 10);
    ui.score.textContent = String(this.points + this.bonusPoints).padStart(3, '0');
    ui.score.title = `${this.points} gift points + ${this.bonusPoints} bonus points`;
    ui.misses.textContent = String(this.missed).padStart(3, '0');
    ui.clock.textContent = `${this.remaining}${this.incidentLocale ? '秒' : 's'}`;
    const next = this.nextBranch();
    this.giftPreview.setTexture(`gift-${next.id}`).setScale(giftPhysics.scale).setVisible(!this.ended && !this.incidentLocale);
    this.giftPreviewLabel.setText(`${this.localizeLabel('NEXT')}: ${next.id}`).setVisible(!this.ended && !this.incidentLocale);
    this.renderGitGraph();
    this.syncKongPreview();
    if (this.ramCargo && this.activeDisaster?.kind !== 'godzilla') {
      this.giftPreview.setTexture('ram').setScale(2);
      this.giftPreviewLabel.setText(`NEXT: ${this.ramCargo} GB RAM`);
      const drop = document.getElementById('drop');
      drop.textContent = '▥';
      drop.title = `Drop ${this.ramCargo} GB RAM into the rack`;
      document.getElementById('next-gift').textContent = `NEXT DROP: ${this.ramCargo} GB RAM / RACK SERVER`;
    }
  }

  syncKongPreview() {
    const control = document.getElementById('drop');
    control.textContent = '🎁';
    if (this.activeDisaster?.kind !== 'godzilla') return;
    this.giftPreview.setTexture('kong').setScale(1.3);
    this.giftPreviewLabel.setText('NEXT: KONG');
    control.textContent = '🦍';
    control.title = 'Drop Kong onto Godzilla';
    const indicator = document.getElementById('next-gift');
    indicator.textContent = 'NEXT DROP: KONG / GODZILLA COUNTERMEASURE';
    indicator.style.setProperty('--branch-color', '#a87543');
  }

  renderGitGraph() {
    const graph = document.getElementById('git-graph');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 190 320');
    svg.setAttribute('aria-hidden', 'true');
    const draw = (tag, attributes) => {
      const element = document.createElementNS(svg.namespaceURI, tag);
      Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
      svg.append(element);
      return element;
    };
    draw('path', { d: 'M16 24 V310', stroke: '#ffffff', 'stroke-width': 4, fill: 'none' });
    draw('circle', { cx: 16, cy: 48, r: 6, fill: '#ffffff' });
    draw('text', { x: 28, y: 28, fill: '#ffffff', 'font-size': 14 }).textContent = 'main';
    const list = document.createElement('ul');
    this.branches.forEach((branch, index) => {
      const lane = 42 + index * 29;
      const head = 180 + index * 22;
      const mergePath = branch.merged ? ` L16 ${head + 28}` : '';
      const path = `M16 48 L${lane} 76 V${head}${mergePath}`;
      draw('path', { d: path, stroke: branch.broken ? '#ff365c' : branch.color, 'stroke-width': 4, fill: 'none', class: branch.broken ? 'broken-edge' : '', 'stroke-dasharray': branch.broken ? '5 7' : 'none' });
      if (branch.broken) draw('path', { d: path, stroke: '#00fff0', 'stroke-width': 2, fill: 'none', opacity: 0.65, transform: 'translate(3 0)', class: 'broken-edge' });
      draw('circle', { cx: lane, cy: head, r: 7, stroke: branch.color, 'stroke-width': 3, fill: branch.merged ? branch.color : '#071e28' });
      draw('text', { x: lane, y: head - 14, fill: branch.color, 'font-size': 13, 'text-anchor': 'middle' }).textContent = branch.id;
      if (branch.merged) draw('circle', { cx: 16, cy: head + 28, r: 5, fill: branch.color });
      if (!branch.broken) {
        const duration = 3.2 + index * 0.3;
        for (let markerIndex = 0; markerIndex < 2; markerIndex += 1) {
          const commit = draw('circle', { cx: 16, cy: 48, r: 3.5, fill: 'oklch(97% 0 0)', stroke: branch.color, 'stroke-width': 2, class: 'incoming-commit' });
          commit.style.setProperty('--commit-x', `${lane - 16}px`);
          commit.style.setProperty('--commit-y', `${head - 48}px`);
          commit.style.setProperty('--commit-duration', `${duration}s`);
          commit.style.setProperty('--commit-delay', `${-index * 0.4 - markerIndex * duration / 2}s`);
        }
      }
      const row = document.createElement('li');
      if (branch.broken) row.className = 'branch-broken';
      const swatch = document.createElement('span');
      swatch.className = 'branch-swatch';
      swatch.style.setProperty('--branch-color', branch.color);
      swatch.textContent = branch.id;
      const name = document.createElement('span');
      name.textContent = branch.name;
      name.lang = 'en';
      const status = document.createElement('small');
      const normalStatus = this.localizeLabel(branch.merged ? 'MERGED' : 'PENDING');
      status.textContent = branch.broken ? 'BROKEN / COLLECT AI TOKEN' : normalStatus;
      row.append(swatch, name, status);
      list.append(row);
    });
    const branchState = JSON.stringify(this.branches.map(branch => [branch.id, branch.color, branch.merged, branch.broken]));
    if (graph.dataset.branches !== branchState || !graph.querySelector('svg')) {
      graph.replaceChildren(svg, list);
      graph.dataset.branches = branchState;
    } else {
      graph.querySelector('ul').replaceWith(list);
    }
    graph.dataset.commits = String(!this.ended && !this.releaseChallenge);
    const count = this.branches.filter((branch) => branch.merged && !branch.broken).length;
    let pendingStatus = this.localizeLabel('RELEASE BLOCKED');
    if (this.ramInstalled < 128) pendingStatus = `${128 - this.ramInstalled} GB RAM REQUIRED`;
    const broken = this.branches.filter((branch) => branch.broken).length;
    if (broken) pendingStatus = `${broken} BROKEN / COLLECT AI TOKENS`;
    if (this.releaseChallenge) pendingStatus = 'VERSION CHECK REQUIRED';
    document.getElementById('release-state').textContent = this.released ? `v${this.releaseVersion} RELEASED` : `${count}/5 ${this.localizeLabel('MERGED')} / ${pendingStatus}`;
    const next = this.nextBranch();
    const indicator = document.getElementById('next-gift');
    indicator.textContent = this.ended ? this.localizeLabel('SANTA CLOCKED OUT') : `${this.localizeLabel('NEXT GIFT')}: ${next.id} / ${next.name}`;
    if (this.incidentLocale) indicator.textContent = '配送暂停：护送特工到灯笼';
    if (this.releaseChallenge) indicator.textContent = `REQUIRED VERSION: ${formatReleaseVersion(this.releaseChallenge.target)}`;
    if (this.rebase) {
      document.getElementById('release-state').textContent = `${count}/5 MERGED / REBASE REQUIRED`;
      indicator.textContent = 'MERGE CONFLICT: main ↔ origin/main';
    }
    indicator.style.setProperty('--branch-color', this.ended ? '#ffffff' : next.color);
    document.getElementById('drop').title = this.ended ? 'Restart release' : `Drop gift ${next.id}: ${next.name}`;
    if (this.incidentLocale) document.getElementById('drop').title = '先护送特工到灯笼';
  }

  updateSteeringNotice() {
    const notice = this.steeringNotice;
    if (!this.motionEnabled() && this.tweens.isTweening(notice)) {
      this.tweens.killTweensOf(notice);
      notice.setAlpha(1).setScale(1);
    }
    let mode = this.currentFault.reverse ? 'reversed' : 'normal';
    if (this.qwop) mode = 'qwop';
    if (mode === this.steeringMode) return;
    this.steeringMode = mode;
    this.tweens.killTweensOf(notice);
    this.steeringNoticeTimer?.remove();
    const keys = mode === 'qwop' ? '[Q][W][O][P]' : '[A][W][S][D]';
    notice.setText(`${keys} ${mode.toUpperCase()}`).setVisible(true).setAlpha(1).setScale(1);
    this.steeringNoticeTimer = this.time.delayedCall(2400, () => notice.setVisible(false));
    if (!this.motionEnabled()) return;
    notice.setAlpha(0).setScale(0.65);
    this.tweens.chain({ targets: notice, tweens: [
      { alpha: 1, scale: 1.08, duration: 280, ease: 'Cubic.Out' },
      { scale: 1, duration: 180, ease: 'Sine.Out' },
      { alpha: 0, scale: 1.15, delay: 1100, duration: 650, ease: 'Sine.In' },
    ] });
  }

  updateSteering(time) {
    this.updateSteeringNotice();
    const pressed = (name) => held.has(name) || this.keys[name.toUpperCase()]?.isDown;
    if (this.qwop) {
      const horizontal = Number(pressed('w') || held.has('right')) - Number(pressed('q') || held.has('left'));
      const vertical = Number(pressed('p') || held.has('down')) - Number(pressed('o') || held.has('up'));
      const pulse = Math.max(0, Math.sin(time / 170));
      const wobble = Math.sin(time / 110);
      this.sleigh.setAcceleration(horizontal * 150 * pulse + vertical * 50 * wobble, vertical * 125 * pulse + horizontal * 45 * wobble);
      this.sleigh.setAngle(Phaser.Math.Clamp(this.sleigh.body.velocity.x / 35 + (horizontal - vertical) * wobble * 24, -35, 35));
      return;
    }
    const horizontal = (pressed('right') || pressed('d') ? 1 : 0) - (pressed('left') || pressed('a') ? 1 : 0);
    const vertical = (pressed('down') || pressed('s') ? 1 : 0) - (pressed('up') || pressed('w') ? 1 : 0);
    const direction = this.currentFault.reverse ? -1 : 1;
    this.sleigh.setAcceleration(horizontal * direction * 430 * (this.currentFault.speed || 1) + (this.currentFault.wind || 0), vertical * 320);
    this.sleigh.setAngle(Phaser.Math.Clamp(this.sleigh.body.velocity.x / 35, -10, 10));
  }

  updateSleighTeam(time) {
    const horizontalVelocity = this.sleigh.body.velocity.x;
    if (horizontalVelocity) this.facing = Math.sign(horizontalVelocity);
    this.sleigh.setFlipX(this.facing < 0);
    this.coalCargo.setPosition(this.sleigh.x - this.facing * 20, this.sleigh.y + 2).setRotation(this.sleigh.rotation).setScale(this.facing, 1);
    this.coalCargo.setVisible(Boolean(this.currentFault.coal) && !this.ended && !this.ramCargo && !this.gorgeChallenge && this.activeDisaster?.kind !== 'godzilla');
    this.houses.forEach((house) => {
      if (house.fire) house.fire.setScale(1, this.motionEnabled() ? 1 + Math.sin(time / 260 + house.x) * 0.08 : 1);
    });
    this.deer.forEach((deer, index) => {
      deer.setFlipX(this.facing < 0).setPosition(this.sleigh.x + this.facing * (80 + index * 67), this.sleigh.y - 4 + (reducedMotion ? 0 : Math.sin(time / 170 + index) * 6));
    });
  }

  openResourceChallenge() {
    this.physics.world.pause();
    this.sleigh.setVelocity(0, 0).setAcceleration(0, 0);
    this.clearElfAim();
    this.dropGuide.clear();
    held.clear();
    this.resourceChallenge = createResourceChallenge(this, (success, caught) => {
      this.clearDisaster();
      if (!success) this.health = Math.max(0, this.health - 2);
      if (!this.health) { this.finish(); return; }
      this.scheduleDisaster(2500, 5000);
      this.refreshFeature();
      this.sync();
      ui.message.textContent = `LCD mode ended: ${caught}/18 gifts caught. ${success ? 'CPU/GPU resources restored!' : 'Overload cost 2 HP. Full graphics restored.'}`;
    });
  }

  closeResourceChallenge(resume = true) {
    if (!this.resourceChallenge) return;
    this.resourceChallenge.cancel();
    this.resourceChallenge = null;
    held.clear();
    this.input.keyboard?.resetKeys();
    if (resume) this.physics.world?.resume();
  }

  update(time, delta) {
    if (this.resourceChallenge && this.running) {
      this.resourceChallenge.update(Math.min(delta, 100), name => held.has(name) || this.keys[name.toUpperCase()]?.isDown);
      return;
    }
    const step = Math.min(delta, 50) / 1000;
    this.updateFireworks(delta);
    this.updateHealthHearts();
    this.snowflakes.forEach((flake, index) => { flake.setVisible(this.motionEnabled() && !this.heartShower); flake.y = (flake.y + step * (100 + index * 3)) % 650; flake.x = (flake.x + step * 30) % 1100; });
    this.updateSleighTeam(time);
    this.updateSignalGlitches(time);
    this.updateElfAim();
    this.updateFlightGuide();
    this.updateOpponentHealthBars();
    this.updateRam();
    this.updateZeroDay();
    if (!this.running) return;
    this.updateDisaster();
    if (this.gorgePortal || this.rebase || this.volumeChallenge || this.gorgeChallenge) return;
    if (this.rotary) { this.updateRotary(step); return; }
    this.updateSteering(time);
    if (this.sleigh.y < 120 || this.sleigh.y > 330) { this.sleigh.y = Phaser.Math.Clamp(this.sleigh.y, 120, 330); this.sleigh.setVelocityY(0); }
    if (this.sleigh.x < 35 || this.sleigh.x > 1065) {
      this.sleigh.x = Phaser.Math.Clamp(this.sleigh.x, 36, 1064);
      this.sleigh.setVelocityX(-this.sleigh.body.velocity.x * 0.8);
      this.points = 0;
      ui.message.textContent = this.incidentLocale ? '雪橇撞上雪堆，得分清零。请继续护送特工。' : 'Sleigh hit a snowdrift. All gifts rolled back to zero. Merry Christmas.';
      this.sync();
    }
    this.gifts.getChildren().forEach((gift) => {
      gift.branchTag?.setPosition(gift.x, gift.y - 18);
      if (gift.y > 590 || gift.x < -60 || gift.x > 1160) { gift.destroy(); this.missed += 1; ui.message.textContent = 'Rudolph\'s nose is too dim. Your gift missed production.'; this.sync(); }
    });
    this.elfBullets.getChildren().forEach((elf) => {
      if (elf.x < -60 || elf.x > 1160 || elf.y < -60 || elf.y > 710 || this.time.now >= elf.expires) elf.destroy();
    });
  }
}

class VolumeChallenge extends Phaser.Scene {
  constructor() {
    super({ key: 'VolumeChallenge', physics: { arcade: { gravity: { y: 500 } } } });
  }

  create({ delivery }) {
    this.delivery = delivery;
    this.flying = false;
    this.power = 0;
    this.chargeTime = 0;
    this.attempts = 0;
    this.scaleStart = 220;
    this.scaleWidth = 660;
    this.add.rectangle(550, 325, 1100, 650, 0x071e28, 0.97);
    this.add.text(550, 95, 'TOO LOUD FOR SANTA!', { fontFamily: 'Comic Sans MS', fontSize: '34px', fontStyle: 'bold', color: '#ff0000', backgroundColor: '#ffff00', padding: { x: 14, y: 8 } }).setOrigin(0.5);
    this.add.text(550, 155, 'REDUCE VOLUME TO 50% // ACCEPTABLE: 45-55%', { fontFamily: 'Courier New', fontSize: '22px', color: '#ffffff' }).setOrigin(0.5);
    this.add.image(900, 260, 'santa').setScale(7);
    this.add.text(900, 345, 'MY EARS!', { fontFamily: 'Comic Sans MS', fontSize: '22px', color: '#ff7676' }).setOrigin(0.5);
    this.volumeLabel = this.add.text(550, 205, `VOLUME: ${Math.round(music.volume * 100)}%`, { fontFamily: 'Courier New', fontSize: '28px', color: '#70ff56' }).setOrigin(0.5);
    this.add.rectangle(550, 455, this.scaleWidth, 24, 0xc0c0c0).setStrokeStyle(2, 0xffffff);
    this.add.rectangle(550, 455, this.scaleWidth * 0.1, 24, 0x70ff56);
    this.add.text(550, 412, '45-55%', { fontFamily: 'Courier New', fontSize: '22px', color: '#70ff56' }).setOrigin(0.5);
    for (let percent = 0; percent <= 100; percent += 25) {
      const horizontal = this.scaleStart + this.scaleWidth * percent / 100;
      this.add.rectangle(horizontal, 476, 2, 12, 0xffffff);
      this.add.text(horizontal, 494, `${percent}%`, { fontFamily: 'Courier New', fontSize: '18px', color: '#ffffff' }).setOrigin(0.5);
    }
    this.landingMarker = this.add.rectangle(550, 455, 4, 32, 0xff5050).setVisible(false);
    this.speaker = this.add.image(this.scaleStart, 350, 'speaker').setScale(3).setOrigin(0.5);
    this.speaker.setInteractive({ hitArea: new Phaser.Geom.Circle(this.speaker.width / 2, this.speaker.height / 2, 52 / this.speaker.scaleX), hitAreaCallback: Phaser.Geom.Circle.Contains, useHandCursor: true });
    this.physics.add.existing(this.speaker);
    const collisionRadius = 16 / this.speaker.scaleX;
    this.speaker.body.setCircle(collisionRadius, this.speaker.width / 2 - collisionRadius, this.speaker.height / 2 - collisionRadius).setAllowGravity(false);
    const floor = this.add.zone(550, 468, 1300, 2);
    this.physics.add.existing(floor, true);
    this.physics.add.collider(this.speaker, floor, () => this.landSpeaker());
    this.speaker.on('pointerdown', (pointer) => { if (pointer.button === 0) this.throwSpeaker(); });
    this.powerLabel = this.add.text(550, 538, 'THROW POWER: 0%', { fontFamily: 'Courier New', fontSize: '22px', color: '#ffff00' }).setOrigin(0.5);
    this.add.rectangle(550, 568, this.scaleWidth, 16, 0x161c17).setStrokeStyle(2, 0xffffff);
    this.powerBar = this.add.rectangle(this.scaleStart, 568, this.scaleWidth, 16, 0xffff00).setOrigin(0, 0.5).setScale(0, 1);
    this.feedback = this.add.text(550, 610, 'PRESS THE SPEAKER // LAND IN THE GREEN ZONE', { fontFamily: 'Courier New', fontSize: '18px', color: '#ffffff' }).setOrigin(0.5);
    const keyboardThrow = (event) => {
      if (event.target.closest?.('[role="button"], button, input, [contenteditable]')) return;
      if (!event.repeat) this.throwSpeaker();
    };
    this.input.keyboard.on('keydown-ENTER', keyboardThrow);
    this.input.keyboard.on('keyup-SPACE', keyboardThrow);
    syncMusicControl();
  }

  throwSpeaker() {
    if (paused || !this.sys.isActive() || this.flying || !this.delivery.running || this.delivery.volumeChallenge !== this) return;
    this.flying = true;
    this.attempts += 1;
    this.landingMarker.setVisible(false);
    this.speaker.body.reset(this.scaleStart, 350);
    this.speaker.body.setAllowGravity(true).setVelocity(70 + this.power * 3.6, -300);
    this.feedback.setText(`THROW ${this.attempts} // SANTA IS BRACING HIMSELF`);
    syncMusicControl();
  }

  landSpeaker() {
    if (!this.flying || !this.delivery.running || this.delivery.volumeChallenge !== this) return;
    const percent = Phaser.Math.Clamp(Math.round((this.speaker.x - this.scaleStart) / this.scaleWidth * 100), 0, 100);
    this.flying = false;
    this.speaker.body.setAllowGravity(false).setVelocity(0, 0);
    music.setVolume(percent / 100);
    this.volumeLabel.setText(`VOLUME: ${percent}%`);
    this.landingMarker.setPosition(this.scaleStart + this.scaleWidth * percent / 100, 455).setVisible(true);
    if (percent >= 45 && percent <= 55) {
      this.delivery.completeVolumeChallenge(percent);
      return;
    }
    const feedback = `LANDED ${percent}% // NEED 45-55% // TRY AGAIN`;
    this.feedback.setText(feedback);
    ui.message.textContent = feedback;
    this.speaker.body.reset(this.scaleStart, 350);
    syncMusicControl();
  }

  update(time, delta) {
    if (!this.delivery.running || this.delivery.volumeChallenge !== this || this.flying) return;
    this.chargeTime = (this.chargeTime + Math.min(delta, 50)) % 3600;
    this.power = this.chargeTime < 1800 ? this.chargeTime / 18 : (3600 - this.chargeTime) / 18;
    this.powerBar.setScale(this.power / 100, 1);
    this.powerLabel.setText(`THROW POWER: ${Math.round(this.power)}%`);
  }
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 1100,
  height: 650,
  pixelArt: true,
  backgroundColor: '#071e28',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade', arcade: { gravity: { y: 360 }, debug: false } },
  scene: [Delivery, VolumeChallenge, GorgeChallenge],
});

const scene = () => game.scene.getScene('Delivery');
document.addEventListener('scroll', () => game.scale.updateBounds(), { capture: true, passive: true });
const music = new ChristmasMusic(game.sound.context);
game.christmasMusic = music;
const activate = (element, callback) => {
  element.addEventListener('click', callback);
  element.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); callback(event); } });
};
let paused = false;
let initialMenuShown = false;
let focusPausedGame = false;
function togglePause() {
  if (!scene()?.sleigh) return;
  focusPausedGame = false;
  paused = !paused;
  music.setPaused(paused);
  if (paused) game.scene.pause('Delivery'); else game.scene.resume('Delivery');
  if (scene().volumeChallenge) {
    if (paused) game.scene.pause('VolumeChallenge'); else game.scene.resume('VolumeChallenge');
  }
  if (scene().gorgeChallenge?.delivery) {
    if (paused) game.scene.pause('GorgeChallenge'); else game.scene.resume('GorgeChallenge');
  }
  syncMusicControl();
  document.getElementById('pause').textContent = paused ? '▶' : 'Ⅱ';
  document.getElementById('pause').title = scene().localizeLabel(paused ? 'Resume game' : 'Pause game');
}
activate(document.getElementById('pause'), togglePause);
const gameMenu = document.getElementById('game-menu');
const tutorialSteps = [
  { title: '01 / Steer the sleigh', lines: [
    'Arrow keys or WASD accelerate Santa. On touch screens, hold the direction icons. Momentum carries you after release; avoid the screen edges, which reset your gift score.',
    'REVERSED swaps horizontal steering. QWOP replaces movement with Q = left, W = right, O = up, P = down; expect weak thrust and shaking. P is not pause during QWOP.',
    'Use the pause icon or Game Menu for a break. Space, a left-click/tap in the game, or the present icon starts a four-minute round and drops cargo.'
  ] },
  { title: '02 / Merge all five branches', lines: [
    'Drop each gift into the bucket with the same colour AND A–E letter. A correct delivery merges that branch into main; the Git tree on the right records your progress.',
    'A red, B cyan, C violet, D yellow, E pink. The next gift is random among unmerged branches, so check its preview before dropping. Green is RAM; brown is Kong.',
    'The dotted prediction shows your landing at bucket height. Account for wind and sleigh momentum. Wrong buckets, coal, encrypted gifts, and misses do not merge branches.'
  ] },
  { title: '03 / Install 128 GB RAM', lines: [
    'Fly into the four floating 32 GB RAM modules. Carry only one at a time, then drop it into the server rack on the far right.',
    'RAM cargo replaces your next gift drop. Check the carried amount and rack meter next to the Git tree. Missed RAM modules respawn; collect and try again.',
    'Greedy Sam sends pigeons that steal 4 GB each. Shoot the thieves, collect their dropped RAM, and return it to the rack. Escaped thieves also leave recoverable RAM.'
  ] },
  { title: '04 / Enemies, elves, and health', lines: [
    'Right-click to fire an elf toward the crosshair. The elf icon shoots in your facing direction. Each shot deals one damage; the red crosshair marks the short cooldown.',
    'Ducks have 1 HP, pigeons 2 HP, UFOs and Grinch 3 HP. UFOs fire snowmen and intercept gifts; ducks rain from above. Shooting individual ducks or pigeons does not end their whole incident.',
    'Santa has 10 HP. Hazards deal damage; zero HP ends the round. Catch falling +1 HP hearts to heal. Push Grinch without contact damage, or shoot him to end Grinchware and its gift encryption.'
  ] },
  { title: '05 / Godzilla requires Kong', lines: [
    'Godzilla has 3 HP and ignores elf shots. During his attack, the drop command releases a brown Kong instead of gifts or RAM.',
    'Aim using the Kong prediction, then land Kong directly on Godzilla. Three landed Kongs defeat him. Only one Kong can fall at a time; a miss lets you retry.',
    'Keep clear of Godzilla and his projectiles. His incident lasts 18 seconds; defeating him restores normal delivery. Kong hits do not count as branch merges.'
  ] },
  { title: '06 / Authentication and Git trouble', lines: [
    'Call Santa: dial 555-1225. Drag each numbered hole clockwise to the yellow stop and release. Wait for the dial to return. Keyboard: Up/Down select, Right winds, Left unwinds, Space releases.',
    'Merge conflict: manually type git pull --rebase in the Linux console, then press Enter or the return icon. This is a simulated command, not a real shell.',
    'The phone and console hold flight while the deadline continues. A token shortage temporarily blocks gifts; wait it out. Grinchware encrypts gifts, so end it before shipping more.'
  ] },
  { title: '07 / Lantern escort and volume', lines: [
    'Director Raster and Agent Ember: labels temporarily become Chinese. Fly close to Ember on the left to collect her, then carry her to the lantern on the right. Delivery resumes after the escort.',
    'Too Loud for Santa: press the speaker when the cycling power is right. The ballistic landing sets soundtrack volume; land between 45% and 55% to clear it. Misses allow retries.',
    'These challenges have no automatic timeout, and the four-minute deadline keeps ticking. The speaker challenge preserves mute. Opening the Game Menu pauses both game scenes and the deadline.'
  ] },
  { title: '08 / Survive the remaining chaos', lines: [
    'Read CURRENT FEATURE and the disaster warning. Wind, reversed steering, coal, and bad acceleration can change your next delivery. Adjust your position before dropping.',
    'UFO interception, wrong buckets, and hazard hits add production errors. Stay alive first; a shot or Kong victory never replaces a correctly matched gift delivery.',
    'The menu lets you mute music, stop decorative motion, resume, or restart. This tutorial pauses gameplay. Back and Next are both on the left; changing steps spins the whole page unless motion is stopped.'
  ] },
  { title: '09 / Finish and release', lines: [
    'Before 240 seconds expire, merge all five A–E branches AND install 128 GB RAM. Keep Santa above zero HP. The requirement completed last opens the Final Boss version dialog and freezes the deadline.',
    'Match the displayed X.YY.ZZ target using the plus/minus controls: major 0–9, minor and patch 00–99. Select Validate Version, then Release. Any version edit requires validation again.',
    'The Final Boss dialog swims around; Pause Motion holds it still. Escape or Reset cancels the release and resets the round. Finish this tutorial to return to the menu, then choose Play game.'
  ] }
];
let tutorialStep = 0;
let menuPausedGame = false;
let menuKeyboardEnabled = true;
let tutorialAnimations = [];
function cancelTutorialRotation() {
  tutorialAnimations.forEach((animation) => animation.cancel());
  tutorialAnimations = [];
  game.scale.updateBounds();
}
function rotateTutorialPage() {
  cancelTutorialRotation();
  if (document.documentElement.dataset.still === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const direction = tutorialStep % 2 ? 1 : -1;
  const desktop = document.querySelector('.desktop');
  desktop.style.transformOrigin = `50% ${window.innerHeight / 2 - desktop.getBoundingClientRect().top}px`;
  tutorialAnimations = [desktop, gameMenu].map((element) => element.animate([
    { transform: 'rotate(0deg) scale(1)' },
    { transform: `rotate(${direction * 150}deg) scale(0.65) skew(6deg, -4deg)`, offset: 0.3 },
    { transform: `rotate(${direction * 460}deg) scale(0.8) skew(-8deg, 5deg)`, offset: 0.65 },
    { transform: `rotate(${direction * 735}deg) scale(1.04)`, offset: 0.9 },
    { transform: `rotate(${direction * 720}deg) scale(1)` }
  ], { duration: 1100, easing: 'ease-in-out' }));
  tutorialAnimations.forEach((animation) => animation.finished.then(() => {
    animation.cancel();
    game.scale.updateBounds();
  }, () => {}));
}
function syncMenuControls() {
  const sound = document.getElementById('menu-sound');
  sound.setAttribute('aria-pressed', String(music.muted));
  sound.setAttribute('aria-disabled', String(music.unavailable));
  syncSpeakerIcon(sound.querySelector('img'), music.muted || music.unavailable);
  sound.querySelector('span').textContent = music.muted ? 'Unmute music' : 'Mute music';
  ['menu-motion', 'tutorial-motion'].forEach((id) => document.getElementById(id).setAttribute('aria-pressed', String(document.documentElement.dataset.still === 'true')));
  const playLabel = scene().ended ? 'Return to game' : 'Play game';
  document.getElementById('menu-play').textContent = scene().running ? '▶ Resume game' : `▶ ${playLabel}`;
}
function shuffleMenuButtons(container) {
  const previous = [...container.children];
  const shuffled = Phaser.Utils.Array.Shuffle([...previous]);
  if (shuffled.every((element, index) => element === previous[index])) shuffled.push(shuffled.shift());
  if (container.matches('.menu-commands')) {
    const alignments = Phaser.Utils.Array.Shuffle(shuffled.map((element, index) => ['start', 'center', 'end'][index % 3]));
    shuffled.forEach((element, index) => {
      element.style.setProperty('--menu-align', alignments[index]);
      element.style.setProperty('--menu-tilt', `${Phaser.Math.FloatBetween(-2.8, 2.8).toFixed(2)}deg`);
    });
  }
  container.append(...shuffled);
}
function renderTutorialArt() {
  const illustrations = [
    [['santa', 'Santa / 10 HP'], ['reindeer', 'Reindeer'], ['elf', 'Elf projectile']],
    branches.map((branch) => [`gift-${branch.id}`, `Gift ${branch.id}`]),
    [['ram', '32 GB RAM'], ['rack', 'Server rack'], ['pigeon', 'RAM thief / 2 HP']],
    [['elf', 'Weapon / elf'], ['bolt', 'Enemy snowman'], ['ufo', 'UFO / 3 HP'], ['duck', 'Duck / 1 HP'], ['grinch', 'Grinch / 3 HP'], ['pigeon', 'Pigeon / 2 HP']],
    [['kong', 'Weapon / Kong'], ['godzilla', 'Godzilla / 3 HP'], ['elf', 'Elf / armour blocked']],
    [['grinch', 'Grinchware'], ['coal', 'Coal penalty'], ['gift', 'Gift delivery']],
    [['agentEmber', 'Agent Ember'], ['gpuDirector', 'Director Raster'], ['lantern', 'Escort target']],
    [['heart', 'Heal +1 HP'], ['duck', 'Duck storm'], ['ufo', 'UFO raid']],
    [['programmer', 'Merge all branches'], ['ram', 'Install 128 GB'], ['rack', 'Release destination']]
  ];
  document.getElementById('tutorial-art').replaceChildren(...illustrations[tutorialStep].map(([texture, label]) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = game.textures.getBase64(texture);
    image.alt = `${label} game sprite`;
    image.width = 88;
    image.height = 80;
    const caption = document.createElement('figcaption');
    caption.textContent = label;
    figure.append(image, caption);
    return figure;
  }));
}
function showMenuHome() {
  cancelTutorialRotation();
  document.getElementById('debug-console').hidden = true;
  gameMenu.classList.remove('debug-active');
  document.getElementById('menu-home').hidden = false;
  document.getElementById('tutorial-wizard').hidden = true;
  document.getElementById('menu-heading').textContent = 'GAME MENU.exe';
  syncMenuControls();
  shuffleMenuButtons(document.querySelector('.menu-commands'));
  if (gameMenu.open) document.getElementById('menu-play').focus();
}
function showTutorialStep(rotate = true) {
  document.getElementById('debug-console').hidden = true;
  gameMenu.classList.remove('debug-active');
  document.getElementById('menu-home').hidden = true;
  document.getElementById('tutorial-wizard').hidden = false;
  document.getElementById('menu-heading').textContent = 'TUTORIAL.exe';
  document.getElementById('tutorial-progress').textContent = `STEP ${tutorialStep + 1} OF ${tutorialSteps.length}`;
  const heading = document.getElementById('tutorial-heading');
  heading.textContent = tutorialSteps[tutorialStep].title;
  renderTutorialArt();
  document.getElementById('tutorial-copy').replaceChildren(...tutorialSteps[tutorialStep].lines.map((line) => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
  document.getElementById('tutorial-back').setAttribute('aria-disabled', String(tutorialStep === 0));
  document.getElementById('tutorial-next').textContent = tutorialStep === tutorialSteps.length - 1 ? 'Finish ▶' : 'Next ▶';
  shuffleMenuButtons(document.querySelector('.tutorial-actions'));
  gameMenu.scrollTop = 0;
  heading.focus({ preventScroll: true });
  if (rotate) rotateTutorialPage();
}
function openGameMenu() {
  if (gameMenu.open || !scene()?.sleigh || document.getElementById('release-dialog').open) return;
  menuPausedGame = !paused;
  if (menuPausedGame) togglePause();
  held.clear();
  scene().input.keyboard.resetKeys();
  menuKeyboardEnabled = game.input.keyboard.enabled;
  game.input.keyboard.enabled = false;
  showMenuHome();
  gameMenu.showModal();
}
function bindMenuControl(id, callback) {
  const element = document.getElementById(id);
  const run = () => { if (element.getAttribute('aria-disabled') !== 'true') callback(); };
  element.addEventListener('click', run);
  element.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') event.preventDefault();
    if (event.key === 'Enter' && !event.repeat) run();
  });
  element.addEventListener('keyup', (event) => { if (event.key === ' ') { event.preventDefault(); run(); } });
}
function showDebugMenu() {
  if (!gameMenu.open) openGameMenu();
  if (!gameMenu.open) return;
  cancelTutorialRotation();
  document.getElementById('menu-home').hidden = true;
  document.getElementById('tutorial-wizard').hidden = true;
  document.getElementById('debug-console').hidden = false;
  gameMenu.classList.add('debug-active');
  document.getElementById('menu-heading').textContent = 'DEBUG // REALITY BREACH';
  document.getElementById('debug-status').textContent = scene().ended ? 'ROUND ENDED // RESTART FROM GAME MENU' : `SYSTEM PAUSED // ${disasters.length} INJECTIONS ONLINE`;
  document.querySelectorAll('[data-disaster]').forEach(control => control.setAttribute('aria-disabled', String(scene().ended)));
  gameMenu.scrollTop = 0;
  document.getElementById('debug-back').focus();
}
document.querySelector('.debug-rain').replaceChildren(...Array.from({ length: 20 }, (_, column) => {
  const stream = document.createElement('span');
  stream.textContent = Array.from({ length: 32 }, (_, row) => '01{}[]<>'.charAt((column * 13 + row * 7) % 8)).join('');
  stream.style.setProperty('--rain-duration', `${16 + column % 7}s`);
  stream.style.setProperty('--rain-delay', `${-column * 1.9}s`);
  return stream;
}));
document.getElementById('debug-disasters').replaceChildren(...disasters.map((disaster, index) => {
  const control = document.createElement('a');
  control.id = `debug-disaster-${disaster.kind}`;
  control.setAttribute('role', 'button');
  control.tabIndex = 0;
  control.dataset.disaster = disaster.kind;
  control.title = disaster.message;
  const code = document.createElement('span');
  code.textContent = `${String(index + 1).padStart(2, '0')} / ${disaster.kind.toUpperCase()}`;
  const title = document.createElement('strong');
  title.textContent = disaster.title;
  control.append(code, title);
  return control;
}));
disasters.forEach(disaster => bindMenuControl(`debug-disaster-${disaster.kind}`, () => {
  if (gameMenu.open && !scene().ended) gameMenu.close(`debug:${disaster.kind}`);
}));
bindMenuControl('debug-open', showDebugMenu);
bindMenuControl('menu-debug', showDebugMenu);
bindMenuControl('debug-back', showMenuHome);
bindMenuControl('debug-motion', () => {
  const panel = document.getElementById('debug-console');
  const still = panel.dataset.still !== 'true';
  panel.dataset.still = String(still);
  document.getElementById('debug-motion').setAttribute('aria-pressed', String(still));
});
bindMenuControl('menu-open', openGameMenu);
bindMenuControl('menu-close', () => gameMenu.close());
bindMenuControl('menu-play', () => {
  menuPausedGame = false;
  if (paused) togglePause();
  void music.start();
  if (!scene().running && !scene().ended) scene().start();
  gameMenu.close();
});
bindMenuControl('menu-tutorial', () => { tutorialStep = 0; showTutorialStep(false); });
bindMenuControl('menu-leaderboard', () => {
  gameMenu.addEventListener('close', () => leaderboard.open(), { once: true });
  gameMenu.close();
});
bindMenuControl('menu-sound', () => { music.setMuted(!music.muted); syncMusicControl(); syncMenuControls(); });
const toggleMenuMotion = () => { document.getElementById('motion').click(); cancelTutorialRotation(); syncMenuControls(); };
bindMenuControl('menu-motion', toggleMenuMotion);
bindMenuControl('tutorial-motion', toggleMenuMotion);
bindMenuControl('menu-restart', () => { menuPausedGame = false; gameMenu.close(); document.getElementById('reset').click(); });
bindMenuControl('tutorial-back', () => { tutorialStep -= 1; showTutorialStep(); });
bindMenuControl('tutorial-next', () => {
  if (tutorialStep === tutorialSteps.length - 1) showMenuHome();
  else { tutorialStep += 1; showTutorialStep(); }
});
bindMenuControl('tutorial-exit', showMenuHome);
gameMenu.addEventListener('keydown', (event) => event.stopPropagation());
gameMenu.addEventListener('close', () => {
  const selectedDisaster = gameMenu.returnValue;
  gameMenu.returnValue = '';
  cancelTutorialRotation();
  held.clear();
  scene().input.keyboard.resetKeys();
  game.input.keyboard.enabled = menuKeyboardEnabled;
  if (menuPausedGame && paused) togglePause();
  menuPausedGame = false;
  if (selectedDisaster.startsWith('debug:') && !scene().ended) {
    if (paused) togglePause();
    void music.start();
    if (!scene().running) scene().start(true);
    scene().beginDisaster(selectedDisaster.slice(6));
  }
});
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', cancelTutorialRotation);
let leaderboardPausedGame = false;
let leaderboardKeyboardEnabled = true;
leaderboard = createLeaderboard({
  onOpen() {
    leaderboardPausedGame = !paused;
    if (leaderboardPausedGame) togglePause();
    held.clear();
    scene().input.keyboard.resetKeys();
    leaderboardKeyboardEnabled = game.input.keyboard.enabled;
    game.input.keyboard.enabled = false;
  },
  onClose() {
    held.clear();
    scene().input.keyboard.resetKeys();
    game.input.keyboard.enabled = leaderboardKeyboardEnabled;
    if (leaderboardPausedGame && paused) togglePause();
    leaderboardPausedGame = false;
  },
});
const musicControl = document.getElementById('music');
const speakerIconSources = {};
function syncSpeakerIcon(image, muted = false) {
  const texture = muted ? 'speaker-muted' : 'speaker';
  if (!game.textures.exists(texture)) return;
  speakerIconSources[texture] ||= game.textures.getBase64(texture);
  if (image.getAttribute('src') !== speakerIconSources[texture]) image.src = speakerIconSources[texture];
}
const carolControl = document.getElementById('carol-change');
const syncCarolControl = () => {
  let trackTitle = music.gorgeActive ? 'Jack Frost - Winter Pursuit' : carolTitles[music.carolIndex];
  if (music.resourceActive) trackTitle = 'Mechanical LCD beeps';
  document.getElementById('carol-name').textContent = music.unavailable ? 'Music unavailable' : trackTitle;
  carolControl.setAttribute('aria-disabled', String(music.unavailable));
  const nextCarol = carolTitles[(music.carolIndex + 1) % carolTitles.length];
  const nextAction = music.gorgeActive ? `Select post-gorge carol: ${nextCarol}` : `Change carol to ${nextCarol}`;
  carolControl.title = music.unavailable ? 'Music unavailable in this browser' : nextAction;
  if (music.resourceActive) carolControl.title = `Select post-LCD carol: ${nextCarol}`;
};
music.onResourceChange = syncCarolControl;
bindMenuControl('carol-change', () => {
  music.setCarol((music.carolIndex + 1) % carolTitles.length);
  syncCarolControl();
});
carolControl.addEventListener('keydown', (event) => event.stopPropagation());
const syncMusicControl = () => {
  const challenge = scene()?.volumeChallenge;
  if (challenge) {
    syncSpeakerIcon(musicControl.firstElementChild);
    musicControl.title = 'Throw volume speaker (target 45-55%)';
    musicControl.setAttribute('aria-label', 'Throw volume speaker');
    musicControl.setAttribute('aria-describedby', 'message');
    musicControl.removeAttribute('aria-pressed');
    musicControl.setAttribute('aria-disabled', String(paused || challenge.flying));
    return;
  }
  syncSpeakerIcon(musicControl.firstElementChild, music.muted || music.unavailable);
  const actionTitle = music.muted ? 'Unmute Christmas music' : 'Mute Christmas music';
  musicControl.title = music.unavailable ? 'Music unavailable in this browser' : actionTitle;
  musicControl.setAttribute('aria-label', 'Mute Christmas music');
  musicControl.removeAttribute('aria-describedby');
  musicControl.setAttribute('aria-pressed', String(music.muted));
  musicControl.setAttribute('aria-disabled', String(music.unavailable));
};
const toggleMusic = () => {
  if (scene()?.volumeChallenge) { scene().volumeChallenge.throwSpeaker(); return; }
  if (music.unavailable) return;
  music.setMuted(!music.muted);
  syncMusicControl();
};
music.onUnavailable = () => { syncMusicControl(); syncCarolControl(); };
syncMusicControl();
syncCarolControl();
musicControl.addEventListener('click', toggleMusic);
musicControl.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') { event.preventDefault(); toggleMusic(); }
  if (event.key === ' ') event.preventDefault();
});
musicControl.addEventListener('keyup', (event) => {
  if (event.key === ' ') { event.preventDefault(); toggleMusic(); }
});
const startMusic = (event) => {
  if (!event.target.closest?.('#music')) void music.start();
};
document.querySelector('.game-window').addEventListener('pointerdown', startMusic);
document.querySelector('.game-window').addEventListener('keydown', startMusic);
document.addEventListener('contextmenu', (event) => event.preventDefault(), { capture: true });
document.addEventListener('visibilitychange', () => music.setHidden(document.hidden));
music.setHidden(document.hidden);
window.addEventListener('pagehide', (event) => { if (!event.persisted) music.dispose(); });
document.querySelectorAll('[data-version-part]').forEach((button) => {
  button.addEventListener('click', () => scene().adjustReleaseVersion(Number(button.dataset.versionPart), Number(button.dataset.step)));
});
document.getElementById('release-panel').addEventListener('submit', (event) => {
  event.preventDefault();
  scene().validateReleaseVersion();
});
document.getElementById('release-submit').addEventListener('click', () => scene().submitRelease());
document.getElementById('release-dialog').addEventListener('cancel', () => document.getElementById('reset').click());
document.getElementById('release-reset').addEventListener('click', () => document.getElementById('reset').click());
document.getElementById('release-motion').addEventListener('click', () => document.getElementById('motion').click());
activate(document.getElementById('rebase-run'), () => scene().submitRebase());
bindMenuControl('rebase-motion', () => {
  const panel = document.getElementById('rebase-console');
  const still = panel.dataset.still !== 'true';
  panel.dataset.still = String(still);
  document.getElementById('rebase-motion').setAttribute('aria-pressed', String(still));
});
let compositionEndedAt = null;
document.getElementById('rebase-command').addEventListener('compositionend', (event) => {
  compositionEndedAt = event.timeStamp;
});
document.getElementById('rebase-command').addEventListener('keydown', (event) => {
  event.stopPropagation();
  if (event.key !== 'Enter') return;
  event.preventDefault();
  if (event.isComposing || (compositionEndedAt !== null && Math.abs(event.timeStamp - compositionEndedAt) < 50)) return;
  scene().submitRebase();
});
activate(document.getElementById('drop'), () => { if (!paused) scene().action(); });
activate(document.getElementById('throw-elf'), () => { if (!paused) scene().action(true); });
activate(document.getElementById('ornament'), () => { if (!paused) scene().action(); });
activate(document.getElementById('reset'), () => {
  if (paused) togglePause();
  held.clear();
  scene().scene.restart();
  ui.message.textContent = 'The Grinch force-pushed. Everything is gone.';
  ui.fault.textContent = 'UNWRAP TO START';
});
activate(document.getElementById('motion'), () => {
  const still = document.documentElement.dataset.still !== 'true';
  document.documentElement.dataset.still = String(still);
  scene().snowflakes.forEach((flake) => flake.setVisible(!still));
  document.getElementById('motion').title = scene().localizeLabel(still ? 'Resume decorative motion' : 'Pause decorative motion');
  scene().syncReleaseMotion();
});
document.querySelectorAll('[data-move]').forEach((element) => {
  const name = element.dataset.move;
  element.addEventListener('pointerdown', (event) => { element.setPointerCapture(event.pointerId); held.add(name); if (!scene().running && !scene().ended) scene().start(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((event) => element.addEventListener(event, () => held.delete(name)));
  element.addEventListener('keydown', (event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); held.add(name); } });
  element.addEventListener('keyup', () => held.delete(name));
  element.addEventListener('blur', () => held.delete(name));
});
function pauseForFocusLoss() {
  held.clear();
  scene()?.input.keyboard?.resetKeys();
  if (!paused && scene()?.running) {
    togglePause();
    focusPausedGame = true;
  }
}
function recoverFocusPause() {
  if (document.hidden) return;
  if (focusPausedGame && !document.querySelector('dialog[open]')) {
    if (paused) togglePause();
    focusPausedGame = false;
  }
  if (music.bufferPromise) void music.start();
}
window.addEventListener('blur', pauseForFocusLoss);
window.addEventListener('focus', recoverFocusPause);
document.addEventListener('pointerdown', recoverFocusPause, { capture: true });
document.addEventListener('keydown', recoverFocusPause, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseForFocusLoss();
  else recoverFocusPause();
});
const snowfall = document.querySelector('.snow');
for (let index = 0; index < 36; index += 1) {
  const flake = document.createElement('i');
  flake.textContent = index % 3 ? '·' : '❄';
  flake.style.setProperty('--x', `${Math.random() * 100}%`);
  flake.style.setProperty('--duration', `${3 + Math.random() * 5}s`);
  flake.style.setProperty('--delay', `${-Math.random() * 8}s`);
  snowfall.append(flake);
}
window.__game = game;