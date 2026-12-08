import Phaser from 'phaser';
import { preloadWinterEffects, WinterEffects } from './winter-effects.js';

export class GorgeChallenge extends Phaser.Scene {
  constructor() {
    super({ key: 'GorgeChallenge', physics: { arcade: { gravity: { y: 1100 } } } });
  }

  preload() { preloadWinterEffects(this); }

  create({ delivery, pressed }) {
    this.delivery = delivery;
    this.pressed = pressed;
    this.elapsed = 0;
    this.distance = 0;
    this.speed = 1;
    this.speedUntil = 0;
    this.duration = 18000;
    this.nextObstacle = 1200;
    this.wave = 0;
    this.lane = 1;
    this.lastDirection = 0;
    this.laneAt = 0;
    this.cleared = 0;
    this.stumbles = 0;
    this.pursuit = 0.2;
    this.groundY = 410;
    this.laneSpacing = 28 + (this.groundY - 150) / 2;
    this.encounterTravel = 1 - Math.sqrt((this.groundY - 150) / 540);
    this.obstacleTravelSeconds = 3.6;
    this.makeArt();
    this.backdrop = this.add.graphics();
    this.track = this.add.graphics();
    this.obstacles = this.physics.add.group({ allowGravity: false });
    this.fish = this.physics.add.group({ allowGravity: false });
    this.fallingHazards = this.physics.add.group();
    this.shadow = this.add.ellipse(550, this.groundY + 12, 112, 19, 0x214b58, 0.4);
    this.player = this.physics.add.image(550, this.groundY, 'gorge-santa-front').setVisible(false);
    this.player.body.setSize(2, 2).setAllowGravity(true);
    const floor = this.add.zone(550, this.groundY + 201, 1600, 400);
    this.physics.add.existing(floor, true);
    this.physics.add.collider(this.player, floor);
    this.teamHitbox = this.add.zone(550, this.groundY - 56, 120, 135);
    this.physics.add.existing(this.teamHitbox);
    this.teamHitbox.body.setAllowGravity(false);
    this.teamHitbox.body.moves = false;
    this.physics.add.overlap(this.teamHitbox, this.fallingHazards, (hitbox, hazard) => this.hitFallingHazard(hazard));
    this.physics.add.overlap(this.teamHitbox, this.fish, (hitbox, fish) => this.catchFish(fish));
    this.reins = this.add.graphics().setDepth(21);
    this.team = this.add.container(550, this.groundY).setScale(0.75).setDepth(22);
    this.reindeer = [-1, 1].map(side => this.add.image(side * 55, -7, 'gorge-deer-front').setScale(2.5));
    this.santa = this.add.image(0, -95, 'gorge-santa-front').setScale(3.5);
    this.team.add([this.santa, ...this.reindeer]);
    this.frost = Array.from({ length: 6 }, (_, index) => ({
      body: this.add.image(0, 0, 'gorge-frost').setDepth(16 - Math.floor(index / 2)),
      feet: this.add.graphics().setDepth(15 - Math.floor(index / 2)),
      horizontal: 550 + (index % 2 ? 1 : -1) * (70 + Math.floor(index / 2) * 40),
      side: index % 2 ? 1 : -1,
      row: Math.floor(index / 2),
    }));
    this.winterEffects = new WinterEffects(this, () => this.delivery.motionEnabled(), () => Boolean(this.delivery?.running) && !this.delivery.gorgePortal);
    this.winterEffects.weather('blizzard', 8, 0.22);
    this.frost.forEach(({ body }) => this.winterEffects.play('blizzard-vortex', body.x, body.y, { follow: body, followScale: 0.45, depth: body.depth - 1, alpha: 0.4 }));
    const textStyle = { fontFamily: 'Courier New', fontSize: '24px', fontStyle: 'bold', color: '#ffffff', stroke: '#102d37', strokeThickness: 5 };
    this.add.text(550, 28, 'JACK FROST // TURBO GORGE', { ...textStyle, fontFamily: 'Comic Sans MS', fontSize: '30px', color: '#ffff00' }).setOrigin(0.5).setDepth(40);
    this.status = this.add.text(550, 67, '', textStyle).setOrigin(0.5).setDepth(40);
    this.warning = this.add.text(550, 115, 'JACK FROST IS ON YOUR RUNNERS!', { ...textStyle, fontSize: '22px', color: '#ff5c62' }).setOrigin(0.5).setDepth(40);
    this.progress = this.add.rectangle(330, 90, 440, 6, 0xffff00).setOrigin(0, 0.5).setDepth(40);
    this.input.keyboard.on('keydown-SPACE', event => {
      if (!event.repeat && !event.target.closest?.('[role="button"], button, input, [contenteditable]')) this.jump();
    });
    this.input.on('pointerdown', pointer => { if (pointer.button === 0 || pointer.wasTouch) this.jump(); });
    this.drawWorld();
    this.renderTeam();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.delivery = null; });
    delivery.playGorgePortal(this, true, () => {
      if (this.delivery?.running) this.physics.world.resume();
    });
  }

  makeArt() {
    if (this.textures.exists('gorge-santa-front')) return;
    const art = this.make.graphics({ x: 0, y: 0, add: false });
    art.fillStyle(0x5c2534).fillRect(3, 25, 26, 10);
    art.fillStyle(0xff263c).fillRect(5, 23, 22, 8);
    art.fillStyle(0xffdb59).fillRect(1, 35, 30, 3).fillRect(1, 30, 3, 7).fillRect(28, 30, 3, 7);
    art.fillStyle(0xffffff).fillRect(8, 6, 16, 4).fillRect(6, 23, 20, 3);
    art.fillStyle(0xdc1937).fillRect(9, 1, 14, 5).fillRect(6, 12, 20, 11);
    art.fillStyle(0xffe0ba).fillRect(10, 10, 12, 3);
    art.fillStyle(0xffffff).fillRect(8, 0, 4, 4).fillRect(14, 13, 4, 10);
    art.fillStyle(0x151c25).fillRect(6, 20, 20, 3);
    art.fillStyle(0xffd44a).fillRect(14, 20, 4, 3);
    art.fillStyle(0xffe0ba).fillRect(10, 8, 12, 8);
    art.fillStyle(0xffffff).fillRect(8, 13, 16, 5).fillRect(11, 18, 10, 2);
    art.fillStyle(0x151c25).fillRect(12, 10, 2, 2).fillRect(18, 10, 2, 2);
    art.fillStyle(0xffad89).fillRect(15, 12, 3, 2);
    art.generateTexture('gorge-santa-front', 32, 40);
    art.clear();
    art.fillStyle(0x6b3844).fillRect(7, 12, 10, 14).fillRect(5, 26, 4, 6).fillRect(15, 26, 4, 6);
    art.fillStyle(0xdab17d).fillRect(7, 7, 10, 9).fillRect(3, 7, 5, 3).fillRect(16, 7, 5, 3);
    art.fillStyle(0xffffff).fillRect(10, 20, 4, 7);
    art.fillStyle(0x55333d).fillRect(4, 1, 2, 8).fillRect(18, 1, 2, 8).fillRect(1, 3, 5, 2).fillRect(18, 3, 5, 2);
    art.fillStyle(0xff304c).fillRect(7, 15, 10, 3);
    art.fillStyle(0x151c25).fillRect(9, 9, 2, 2).fillRect(14, 9, 2, 2);
    art.fillStyle(0xffe0ba).fillRect(9, 12, 7, 3);
    art.fillStyle(0xff304c).fillRect(11, 12, 3, 3);
    art.generateTexture('gorge-deer-front', 24, 32);
    art.clear();
    art.fillStyle(0xc3efff).fillRect(7, 17, 18, 17).fillRect(10, 4, 12, 14);
    art.fillStyle(0xffffff).fillRect(7, 19, 8, 12).fillRect(10, 5, 6, 11);
    art.fillStyle(0x1c384a).fillRect(9, 0, 14, 4).fillRect(6, 4, 20, 3).fillRect(12, 10, 3, 3).fillRect(18, 10, 3, 3).fillRect(15, 23, 3, 3).fillRect(15, 29, 3, 3);
    art.fillStyle(0xff6d35).fillRect(15, 13, 8, 2);
    art.fillStyle(0x25abc7).fillRect(8, 17, 16, 3).fillRect(20, 20, 4, 9);
    art.fillStyle(0x68454c).fillRect(1, 20, 7, 3).fillRect(24, 20, 7, 3);
    art.generateTexture('gorge-frost', 32, 36);
    art.clear();
    art.fillStyle(0x30b9d8).fillTriangle(0, 60, 12, 0, 24, 60).fillTriangle(18, 60, 33, 16, 47, 60).fillTriangle(39, 60, 54, 6, 68, 60);
    art.fillStyle(0xffffff).fillTriangle(4, 56, 12, 0, 12, 56).fillTriangle(22, 56, 33, 16, 33, 56).fillTriangle(43, 56, 54, 6, 54, 56);
    art.generateTexture('gorge-icicle', 68, 60);
    art.clear();
    art.fillStyle(0x32c8e1).fillTriangle(0, 0, 18, 42, 34, 0);
    art.fillStyle(0xffffff).fillTriangle(4, 0, 18, 42, 18, 0);
    art.generateTexture('gorge-falling-icicle', 34, 42);
    art.clear();
    art.fillStyle(0xd72850).fillRect(2, 8, 30, 25);
    art.fillStyle(0xffff00).fillRect(13, 8, 7, 25).fillRect(2, 18, 30, 5);
    art.fillStyle(0x212536).fillRect(0, 6, 34, 4);
    art.fillStyle(0xffff00).fillRect(6, 1, 7, 5).fillRect(20, 1, 7, 5);
    art.generateTexture('gorge-danger-present', 34, 34);
    art.clear().fillStyle(0xffffff).fillEllipse(34, 15, 68, 30);
    art.fillStyle(0x32c8e1).fillEllipse(34, 15, 60, 24);
    art.fillStyle(0x102d37).fillEllipse(34, 15, 50, 18);
    art.fillStyle(0x27677e).fillRect(20, 13, 20, 3);
    art.generateTexture('gorge-hole', 68, 30);
    art.clear().fillStyle(0xffcf43).fillTriangle(0, 3, 10, 9, 0, 15);
    art.fillStyle(0xff7351).fillRect(8, 4, 20, 10).fillRect(13, 1, 8, 3);
    art.fillStyle(0xffe6ab).fillRect(12, 10, 14, 4);
    art.fillStyle(0xffffff).fillRect(23, 5, 4, 4);
    art.fillStyle(0x102d37).fillRect(25, 6, 2, 2);
    art.generateTexture('gorge-fish', 30, 18);
    for (const [kind, colour] of [['boost', 0x00ff66], ['slow', 0x52c4ff]]) {
      art.clear().fillStyle(colour).fillRect(0, 0, 68, 30);
      art.fillStyle(0x112d38);
      if (kind === 'boost') {
        art.fillTriangle(15, 5, 30, 15, 15, 25).fillTriangle(35, 5, 50, 15, 35, 25);
      } else {
        art.fillRect(16, 5, 8, 20).fillRect(34, 5, 8, 20);
      }
      art.generateTexture(`gorge-${kind}`, 68, 30);
    }
    art.destroy();
  }

  jump() {
    if (!this.delivery?.running || this.delivery.gorgePortal || !this.sys.isActive() || !this.player.body.blocked.down) return;
    this.winterEffects.play('snowflake-burst', this.player.x, this.player.y, { scale: 0.45, depth: 23 });
    this.player.setVelocityY(-560);
  }

  spawnObstacle(lane = Phaser.Math.Between(0, 2), kind = 'icicle') {
    const obstacle = this.obstacles.create(550, 690, `gorge-${kind}`).setOrigin(0.5, 1);
    obstacle.body.moves = false;
    obstacle.lane = lane;
    obstacle.kind = kind;
    obstacle.armedAt = this.elapsed + 1200;
    obstacle.travel = 0;
    obstacle.resolved = false;
    this.markLane(obstacle, kind === 'hole' ? 'ICE HOLE / FISH +1 HP' : kind.toUpperCase(), ['icicle', 'hole'].includes(kind) ? '#ff5364' : '#ffff00');
    if (['hole', 'slow'].includes(kind)) this.winterEffects.play('blizzard-vortex', obstacle.x, obstacle.y, { follow: obstacle, followScale: 0.5, depth: 20, alpha: 0.4 });
    if (kind === 'hole') {
      obstacle.fish = this.fish.create(550, 690, 'gorge-fish').setVisible(false);
      obstacle.fish.body.moves = false;
      obstacle.fish.body.enable = false;
      obstacle.once('destroy', () => { if (obstacle.fish.active) obstacle.fish.destroy(); });
    }
    return obstacle;
  }

  markLane(hazard, label, colour) {
    hazard.marker = this.add.text(550 + (hazard.lane - 1) * this.laneSpacing, 557, label, {
      fontFamily: 'Courier New', fontSize: '19px', fontStyle: 'bold', color: colour,
      backgroundColor: '#102d37', padding: { x: 6, y: 4 },
    }).setOrigin(0.5).setDepth(30);
    hazard.once('destroy', () => { if (hazard.marker.active) hazard.marker.destroy(); });
  }

  spawnFallingHazard(lane, kind = 'falling-icicle', delay = 0) {
    const hazard = this.fallingHazards.create(550 + (lane - 1) * this.laneSpacing, -70, `gorge-${kind}`).setScale(1.875).setDepth(26);
    hazard.body.setAllowGravity(false);
    hazard.lane = lane;
    hazard.kind = kind;
    hazard.armedAt = this.elapsed + 900 + delay;
    hazard.resolved = false;
    this.markLane(hazard, kind === 'falling-icicle' ? 'FALLING ICE!' : 'BAD PRESENT!', '#ff5364');
    if (kind === 'falling-icicle') this.winterEffects.play('ice-lance', hazard.x, hazard.y, { follow: hazard, scale: 0.4, depth: 25, alpha: 0.6 })?.setAngle(90);
    return hazard;
  }

  spawnWave() {
    const lane = Phaser.Math.Between(0, 2);
    const pattern = this.wave % 6;
    this.wave += 1;
    if (pattern === 0) this.spawnObstacle(lane);
    if (pattern === 1) {
      this.spawnObstacle(1, 'boost');
      this.spawnObstacle(lane === 1 ? 0 : lane, 'hole');
    }
    if (pattern === 2) this.spawnFallingHazard(lane);
    if (pattern === 3) {
      this.spawnObstacle(lane, 'slow');
      this.spawnObstacle((lane + 1) % 3, 'hole');
    }
    if (pattern === 4) {
      this.spawnFallingHazard(lane, 'danger-present');
      this.spawnFallingHazard((lane + 1) % 3, 'danger-present', 300);
    }
    if (pattern === 5) [0, 1, 2].forEach(position => this.spawnObstacle(position));
  }

  updateObstacles(step) {
    this.obstacles.getChildren().forEach(obstacle => {
      if (this.elapsed < obstacle.armedAt) return;
      obstacle.travel += step * this.speed / this.obstacleTravelSeconds;
      const perspective = Math.max(0, 1 - obstacle.travel) ** 2;
      obstacle.body.reset(550 + (obstacle.lane - 1) * (28 + perspective * 270), 150 + perspective * 540);
      obstacle.setScale(0.2 + perspective * 2.4).setDepth(24 - obstacle.travel * 15);
      if (obstacle.fish?.active) this.updateFish(obstacle);
      if (!obstacle.resolved && obstacle.travel >= this.encounterTravel) this.resolveObstacle(obstacle);
      if (obstacle.active && obstacle.travel > 1.08) obstacle.destroy();
    });
  }

  updateFish(hole) {
    const fish = hole.fish;
    const flight = (hole.travel - (this.encounterTravel - 0.18)) / 0.36;
    const airborne = flight > 0 && flight < 1;
    fish.setVisible(airborne);
    fish.body.enable = airborne;
    if (!airborne) return;
    fish.setScale(hole.scaleX).setDepth(hole.depth + 1);
    fish.body.reset(hole.x, hole.y - 18 * hole.scaleY - 150 * 4 * flight * (1 - flight));
    fish.setAngle(this.delivery.motionEnabled() ? (flight - 0.5) * 70 : 0);
  }

  catchFish(fish) {
    if (!this.delivery?.running || !fish.active || !fish.visible || this.player.y >= this.groundY - 51) return;
    fish.destroy();
    this.delivery.health = Math.min(10, this.delivery.health + 1);
    this.delivery.awardBonus('fish');
    this.delivery.sync();
    const message = `FISH CAUGHT! // +1 HP // ${this.delivery.health}/10`;
    this.warning.setText(message).setColor('#00ff66');
    document.getElementById('message').textContent = message;
  }

  updateFallingHazards() {
    this.teamHitbox.body.reset(this.player.x, this.player.y - 56);
    this.fallingHazards.getChildren().forEach(hazard => {
      if (!hazard.body.allowGravity && this.elapsed >= hazard.armedAt) hazard.body.setAllowGravity(true).setVelocityY(30);
      if (hazard.y > 650) {
        if (hazard.kind === 'falling-icicle') this.winterEffects.play('ice-shatter', hazard.x, 610, { scale: 0.6, depth: 26 });
        hazard.destroy();
      }
    });
  }

  hitFallingHazard(hazard) {
    if (!hazard.active || hazard.resolved || this.elapsed < hazard.armedAt) return;
    hazard.resolved = true;
    this.hurtBy(hazard, hazard.kind === 'danger-present' ? 'BAD PRESENT HIT' : 'FALLING ICICLE HIT');
  }

  resolveObstacle(obstacle) {
    obstacle.resolved = true;
    obstacle.marker.setVisible(false);
    const sameLane = Math.abs(this.player.x - (550 + (obstacle.lane - 1) * this.laneSpacing)) < 75;
    if (!sameLane || this.player.y < this.groundY - 51) {
      this.cleared += 1;
      return;
    }
    if (obstacle.kind === 'boost' || obstacle.kind === 'slow') {
      this.setSpeed(obstacle.kind === 'boost' ? 1.65 : 0.65);
      obstacle.destroy();
      return;
    }
    this.hurtBy(obstacle, obstacle.kind === 'hole' ? 'ICE HOLE HIT' : 'ICICLE HIT');
  }

  setSpeed(speed, duration = 3500) {
    this.speed = speed;
    if (speed < 1) this.winterEffects.play('frost-nova', this.player.x, this.player.y, { scale: 0.65, depth: 26 });
    this.speedUntil = this.elapsed + duration;
    const status = speed > 1 ? 'TURBO BOOST' : 'ICE BRAKES';
    const message = `${status} // SPEED ${Math.round(speed * 100)}%`;
    this.warning.setText(message).setColor(speed > 1 ? '#00ff66' : '#ffff00');
    document.getElementById('message').textContent = message;
  }

  hurtBy(hazard, message) {
    if (!this.delivery?.running) return;
    const delivery = this.delivery;
    const health = delivery.health;
    delivery.hitSleigh(hazard);
    if (!delivery.running || delivery.health === health) return;
    this.stumbles += 1;
    this.pursuit = Math.min(0.85, this.pursuit + 0.14);
    this.setSpeed(0.65, 1500);
    const feedback = `${message} // JACK FROST IS CLOSER!`;
    this.warning.setText(feedback).setColor('#ff5364');
    document.getElementById('message').textContent = feedback;
  }

  updateSpeed(step) {
    if (this.speed !== 1 && this.elapsed >= this.speedUntil) {
      this.speed = 1;
      this.warning.setText('CRUISE SPEED // 100%').setColor('#ffff00');
      document.getElementById('message').textContent = 'CRUISE SPEED // 100%';
    }
    this.pursuit = Phaser.Math.Clamp(this.pursuit + step * (0.004 + (1 - this.speed) * 0.16), 0.05, 0.85);
  }

  steer() {
    const direction = Number(this.pressed('right') || this.pressed('d')) - Number(this.pressed('left') || this.pressed('a'));
    if (direction && (direction !== this.lastDirection || this.elapsed >= this.laneAt)) {
      this.lane = Phaser.Math.Clamp(this.lane + direction, 0, 2);
      this.laneAt = this.elapsed + 260;
    }
    this.lastDirection = direction;
    this.player.setVelocityX(Phaser.Math.Clamp((550 + (this.lane - 1) * this.laneSpacing - this.player.x) * 12, -1100, 1100));
  }

  drawWorld() {
    const art = this.backdrop;
    art.clear().fillStyle(0xabe3f5).fillRect(0, 0, 1100, 650);
    art.fillStyle(0xfff0ba).fillRect(505, 73, 90, 50);
    art.fillStyle(0xeafaff).fillPoints([{ x: 400, y: 145 }, { x: 505, y: 50 }, { x: 550, y: 115 }, { x: 645, y: 38 }, { x: 730, y: 145 }], true);
    art.fillStyle(0x29657a).fillPoints([{ x: 0, y: 0 }, { x: 235, y: 0 }, { x: 435, y: 145 }, { x: 0, y: 650 }], true);
    art.fillStyle(0x368a9c).fillPoints([{ x: 1100, y: 0 }, { x: 865, y: 0 }, { x: 665, y: 145 }, { x: 1100, y: 650 }], true);
    art.fillStyle(0xe7f8ff).fillPoints([{ x: 0, y: 0 }, { x: 205, y: 0 }, { x: 435, y: 145 }, { x: 360, y: 150 }, { x: 150, y: 55 }, { x: 0, y: 75 }], true);
    art.fillPoints([{ x: 1100, y: 0 }, { x: 895, y: 0 }, { x: 665, y: 145 }, { x: 730, y: 155 }, { x: 950, y: 60 }, { x: 1100, y: 90 }], true);
    this.track.clear().fillStyle(0xd9f6ff).fillTriangle(550, 137, -100, 650, 1200, 650);
    for (let index = 0; index < 15; index += 1) {
      const travel = ((index / 15 - (this.distance / 3000) % 1 + 1) % 1) ** 2;
      const vertical = 145 + travel * 505;
      const width = 35 + travel * 610;
      this.track.lineStyle(2 + travel * 5, index % 2 ? 0x93dbe8 : 0xffffff, 0.8).lineBetween(550 - width, vertical, 550 + width, vertical);
      this.track.lineStyle(4 + travel * 10, 0x73c0d0).lineBetween(550 - width - 45, vertical - 25, 550 - width - 65, vertical + 22);
      this.track.lineBetween(550 + width + 45, vertical - 25, 550 + width + 65, vertical + 22);
    }
    this.track.lineStyle(2, 0x77c9dc, 0.6).lineBetween(535, 155, 360, 650).lineBetween(565, 155, 740, 650);
  }

  updatePursuit(step) {
    this.frost.forEach(pursuer => {
      const target = 550 + (this.player.x - 550) * 0.5 + pursuer.side * (55 + pursuer.row * 36);
      pursuer.horizontal += (target - pursuer.horizontal) * Math.min(1, step * 0.9);
    });
  }

  renderTeam() {
    const stride = this.delivery.motionEnabled() ? Math.sin(this.elapsed / 75) : 0;
    this.team.setPosition(this.player.x, this.player.y);
    this.reindeer.forEach((deer, index) => deer.setY(-7 + stride * (index ? -3 : 3)).setAngle(stride * 3));
    this.shadow.setPosition(this.player.x, this.groundY + 12).setScale(Math.max(0.4, 1 - (this.groundY - this.player.y) / 250));
    this.reins.clear().lineStyle(3, 0xffe281).lineBetween(this.player.x - 22.5, this.player.y - 54, this.player.x - 41.25, this.player.y - 13.5).lineBetween(this.player.x + 22.5, this.player.y - 54, this.player.x + 41.25, this.player.y - 13.5);
    this.frost.forEach(({ body, feet, horizontal, row }, index) => {
      const strideOffset = this.delivery.motionEnabled() ? Math.sin(this.elapsed / 85 + index) : 0;
      const vertical = 245 - row * 32 + this.pursuit * 40;
      const scale = 1.45 - row * 0.23 + this.pursuit * 0.45;
      body.setPosition(horizontal, vertical + strideOffset * 5).setScale(scale).setAngle(strideOffset * 6);
      feet.clear().fillStyle(0x173745).fillRect(horizontal - 27, vertical + scale * 16 + strideOffset * 9, 23, 10).fillRect(horizontal + 5, vertical + scale * 16 - strideOffset * 9, 23, 10);
    });
    this.status.setText(`${Math.max(0, Math.ceil((this.duration - this.distance) / 10))}m TO EXIT // SPEED ${Math.round(this.speed * 100)}% // HP ${this.delivery.health}/10`);
    this.progress.setScale(Phaser.Math.Clamp(this.distance / this.duration, 0, 1), 1);
  }

  update(time, delta) {
    if (!this.delivery?.running || this.delivery.gorgeChallenge !== this || this.delivery.gorgePortal) return;
    const step = Math.min(delta, 50) / 1000;
    this.elapsed += step * 1000;
    this.updateSpeed(step);
    this.distance += step * 1000 * this.speed;
    this.steer();
    this.updatePursuit(step);
    if (this.distance >= this.nextObstacle && this.distance < this.duration - 3000) {
      this.spawnWave();
      this.nextObstacle = this.distance + 1900;
    }
    this.updateObstacles(step);
    this.updateFallingHazards();
    if (!this.delivery?.running) return;
    this.drawWorld();
    this.renderTeam();
    if (this.distance >= this.duration) this.delivery.completeGorgeChallenge();
  }
}