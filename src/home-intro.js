function createNeonLighting(scene, layer) {
  const lighting = scene.add.graphics();
  layer.add(lighting);
  lighting.fillGradientStyle(0x00eaff, 0xff149a, 0x12334a, 0x5c164c, 0.22, 0.32, 0.05, 0.18).fillRect(0, 96, 1100, 395);
  lighting.fillGradientStyle(0x00eaff, 0xff28ba, 0x00eaff, 0xff28ba, 0.2, 0.3, 0, 0).fillRect(0, 490, 1100, 160);
  const tube = (points, colour) => {
    [[28, 0.05], [16, 0.12], [8, 0.35], [3, 1]].forEach(([width, alpha]) => lighting.lineStyle(width, colour, alpha).strokePoints(points));
  };
  tube([{ x: 30, y: 100 }, { x: 570, y: 100 }], 0xff28ba);
  tube([{ x: 30, y: 115 }, { x: 30, y: 474 }, { x: 560, y: 474 }], 0x00eaff);
  tube([{ x: 1070, y: 100 }, { x: 1070, y: 474 }, { x: 665, y: 474 }], 0xff28ba);
  tube([{ x: 65, y: 110 }, { x: 337, y: 110 }, { x: 337, y: 355 }], 0xff79cf);
  tube([{ x: 65, y: 110 }, { x: 65, y: 355 }, { x: 337, y: 355 }], 0x75faff);
  tube([{ x: 707, y: 278 }, { x: 970, y: 278 }], 0xff28ba);
  tube([{ x: 697, y: 511 }, { x: 982, y: 511 }], 0x00eaff);
  for (let strip = 0; strip < 6; strip += 1) {
    lighting.fillStyle(strip % 2 ? 0xff28ba : 0x00eaff, 0.18 - strip * 0.025)
      .fillRect(710 - strip * 17, 530 + strip * 16, 260 + strip * 34, 3);
  }
  return lighting;
}

export function playHomeIntro(scene, complete) {
  const layer = scene.add.container(0, 0).setDepth(200);
  const art = scene.add.graphics();
  layer.add(art);
  const box = (x, y, width, height, colour) => art.fillStyle(colour).fillRect(x, y, width, height);
  box(0, 0, 1100, 650, 0x25172d);
  for (let row = 0; row < 12; row += 1) {
    box(0, row * 42, 1100, 3, 0x63405c);
    for (let column = 0; column < 14; column += 1) box(column * 84 + row % 2 * 42, row * 42, 3, 42, 0x63405c);
  }
  box(0, 490, 1100, 160, 0x302d45);
  for (let plank = 0; plank < 10; plank += 1) box(0, 495 + plank * 19, 1100, 2, 0x60627a);
  box(65, 110, 272, 245, 0xd5ab71);
  box(77, 122, 248, 220, 0x143a5a);
  box(77, 288, 248, 54, 0xd8f6ff);
  for (let flake = 0; flake < 23; flake += 1) box(87 + flake * 67 % 224, 132 + flake * 43 % 147, 5, 5, 0xffffff);
  box(197, 122, 9, 220, 0xd5ab71);
  box(77, 223, 248, 9, 0xd5ab71);
  box(720, 55, 240, 455, 0x8f6261);
  for (let row = 0; row < 11; row += 1) {
    box(720, 55 + row * 40, 240, 3, 0x563e51);
    box(760 + row % 2 * 80, 55 + row * 40, 3, 40, 0x563e51);
  }
  box(705, 270, 270, 25, 0xe9c997);
  box(755, 310, 170, 190, 0x161b2c);
  box(695, 500, 290, 22, 0xe9c997);
  box(780, 467, 110, 16, 0x6d392d);
  box(795, 423, 28, 48, 0xffa525);
  box(828, 401, 26, 73, 0xffe969);
  box(862, 432, 20, 42, 0xff623e);
  for (const x of [755, 875]) {
    box(x, 290, 25, 48, 0xe83355);
    box(x, 328, 40, 18, 0xe83355);
    box(x - 3, 286, 31, 12, 0xffffff);
  }
  box(300, 526, 360, 46, 0xad2051);
  box(310, 536, 340, 26, 0xefd44d);
  box(375, 345, 120, 139, 0x184b47);
  box(357, 414, 155, 79, 0x238b6c);
  box(365, 488, 18, 41, 0xe0b06e);
  box(482, 488, 18, 41, 0xe0b06e);
  const lighting = createNeonLighting(scene, layer);
  const paint = scene.add.graphics();
  const bucket = scene.add.graphics();
  bucket.fillStyle(0xb9d8e5).fillRect(568, 480, 34, 35);
  bucket.fillStyle(0xff28ba).fillRect(566, 478, 38, 7).fillRect(574, 493, 22, 14);
  bucket.lineStyle(3, 0xffffff).strokeRect(574, 470, 22, 12);
  layer.add([paint, bucket]);
  const label = (x, y, text, size, colour, font = 'Courier New') => {
    const object = scene.add.text(x, y, text, { fontFamily: font, fontSize: `${size}px`, color: colour, align: 'center', stroke: '#171b2c', strokeThickness: 5 }).setOrigin(0.5);
    layer.add(object);
    return object;
  };
  label(550, 38, 'ROVANIEMI / LAPLAND / CHRISTMAS EVE', 26, '#ff9bdc').setShadow(0, 0, '#ff149a', 12, true, true);
  label(200, 378, "SANTA'S HOME", 20, '#aaffd9', 'Papyrus');
  label(550, 610, 'One quiet evening before the production incident...', 23, '#ffffff', 'Comic Sans MS');
  const santa = scene.add.container(430, 429);
  const body = scene.add.graphics();
  const pixel = (x, y, width, height, colour) => body.fillStyle(colour).fillRect(x, y, width, height);
  pixel(-32, -40, 62, 70, 0xef2948);
  pixel(-40, -26, 16, 51, 0xef2948);
  pixel(28, -26, 16, 51, 0xef2948);
  pixel(-34, 16, 68, 13, 0x171b2c);
  pixel(-7, 16, 15, 13, 0xffe55a);
  pixel(-27, 30, 22, 40, 0xef2948);
  pixel(8, 30, 22, 40, 0xef2948);
  pixel(-32, 61, 29, 14, 0x171b2c);
  pixel(8, 61, 29, 14, 0x171b2c);
  pixel(-27, -86, 54, 51, 0xf2bc94);
  pixel(-30, -55, 60, 23, 0xffffff);
  pixel(-20, -32, 40, 12, 0xffffff);
  pixel(-29, -100, 58, 21, 0xef2948);
  pixel(-17, -114, 39, 20, 0xef2948);
  pixel(17, -114, 20, 16, 0xffffff);
  pixel(-30, -83, 62, 10, 0xffffff);
  pixel(-13, -71, 6, 6, 0x171b2c);
  pixel(12, -71, 6, 6, 0x171b2c);
  pixel(-40, -26, 4, 51, 0x72faff);
  pixel(40, -26, 4, 51, 0xff8bd4);
  santa.add(body).setScale(1, 0.78);
  layer.add(santa);
  const paintingArm = scene.add.graphics();
  santa.add(paintingArm);
  const roller = scene.add.container(564, 240).setVisible(false);
  const tool = scene.add.graphics();
  tool.lineStyle(5, 0xb9d8e5).lineBetween(-16, 82, -16, 25).lineBetween(-16, 25, 0, 25).lineBetween(0, 25, 0, 8);
  tool.fillStyle(0xefd44d).fillRect(-21, 66, 10, 20);
  tool.fillStyle(0xff28ba).fillRect(-16, -8, 32, 16);
  tool.fillStyle(0xffa9e7).fillRect(-16, -8, 32, 4);
  roller.add(tool);
  layer.add(roller);
  const portal = scene.add.container(840, 405).setScale(0);
  const rings = scene.add.graphics();
  rings.fillStyle(0x101324).fillEllipse(0, 0, 140, 180);
  [0xff28ce, 0x00eaff, 0x9cff36].forEach((colour, index) => rings.lineStyle(5, colour).strokeEllipse(0, 0, 150 + index * 12, 190 + index * 12));
  for (let index = 0; index < 18; index += 1) {
    const angle = index * Math.PI / 9;
    rings.fillStyle(index % 2 ? 0x00eaff : 0xff28ce).fillRect(Math.cos(angle) * 80, Math.sin(angle) * 99, 12, 5);
  }
  portal.add(rings);
  const signal = scene.add.container(0, 0).setScale(0.75);
  const glitches = scene.add.graphics();
  signal.add(glitches);
  const codes = ['0xDEAD25', '01101011', 'FF:00:FF', '10110001', '0xBADF00', '01011100'].map((text, index) => {
    const horizontal = index % 2 ? 32 : -115;
    const code = scene.add.text(horizontal, -100 + index * 39, text, {
      fontFamily: 'Courier New', fontSize: '13px', color: index % 2 ? '#63f2e0' : '#ff8bd4',
      stroke: '#061318', strokeThickness: 3,
    }).setAlpha(0.9);
    signal.add(code);
    return { label: code, horizontal };
  });
  scene.drawPortalGlitches(glitches, 0);
  portal.add(signal);
  layer.add(portal);
  const caption = label(550, 82, 'Santa is off duty. Probably.', 21, '#9cffca');
  const painter = { progress: 0 };
  const state = { layer, santa, portal, lighting, signal, glitches, codes, paint, bucket, roller, paintingArm, painter, stage: 'seated' };
  const moving = scene.motionEnabled();
  const timers = [];
  const tweens = [];
  const later = (delay, callback) => timers.push(scene.time.delayedCall(delay, callback));
  const animate = config => tweens.push(scene.tweens.add(config));
  const drawPaint = progress => {
    paint.clear();
    for (let stroke = 0; stroke < 3; stroke += 1) {
      const coverage = Math.max(0, Math.min(1, progress - stroke));
      if (!coverage) continue;
      const top = stroke % 2 ? 240 + 132 * (1 - coverage) : 240;
      paint.fillStyle(0xff28ba).fillRect(548 + stroke * 34, top, 34, 132 * coverage);
    }
    const stroke = Math.min(2, Math.floor(progress));
    const coverage = Math.min(1, progress - stroke);
    roller.setPosition(564 + stroke * 34, 240 + 132 * (stroke % 2 ? 1 - coverage : coverage));
    const handX = roller.x - 16 - santa.x;
    const handY = roller.y + 76 - santa.y;
    paintingArm.clear().lineStyle(16, 0xef2948).lineBetween(32, -26, handX, handY);
    paintingArm.fillStyle(0xffffff).fillRect(handX - 7, handY - 7, 14, 14);
  };
  const finishPainting = () => {
    painter.progress = 3;
    drawPaint(3);
    roller.setVisible(false);
    paintingArm.clear();
    state.stage = 'painted';
    caption.setText('Fresh paint. Definitely dry enough to deploy.');
  };
  const cleanup = () => {
    timers.forEach(timer => timer.remove());
    tweens.forEach(tween => tween.stop());
    scene.events.off('shutdown', cleanup);
    layer.destroy(true);
  };
  state.cancel = cleanup;
  scene.events.once('shutdown', cleanup);
  later(900, () => {
    state.stage = 'portal';
    caption.setText('INCOMING: emergency Christmas deployment!');
    animate({ targets: portal, scaleX: 1, scaleY: 1, duration: moving ? 700 : 200, ease: 'Sine.easeOut' });
    scene.animatePortalGlitches({ world: scene, portal: signal, glitches, codes, tweens });
    if (moving) animate({ targets: rings, angle: 360, duration: 2400 });
  });
  later(900, () => {
    state.stage = 'standing';
    caption.setText('Wait. This wall still needs a Christmas makeover.');
    animate({ targets: santa, scaleY: 1, x: 500, y: 424, duration: moving ? 300 : 150 });
  });
  later(1250, () => {
    state.stage = 'painting';
    caption.setText('Hot pink first. Production later.');
    if (moving) {
      roller.setVisible(true);
      drawPaint(0);
      animate({ targets: painter, progress: 3, duration: 1500, onUpdate: () => drawPaint(painter.progress), onComplete: finishPainting });
    } else finishPainting();
  });
  later(3050, () => {
    finishPainting();
    state.stage = 'jumping';
    caption.setText('Next stop: production!');
    if (moving) {
      animate({ targets: santa, x: 840, duration: 1050, ease: 'Sine.easeInOut' });
      animate({ targets: santa, y: 255, duration: 500, yoyo: true, ease: 'Sine.easeOut' });
      later(650, () => animate({ targets: santa, scaleX: 0.05, scaleY: 0.05, alpha: 0, duration: 430, ease: 'Sine.easeIn' }));
    } else animate({ targets: santa, alpha: 0, duration: 350 });
  });
  later(4200, () => {
    state.stage = 'departed';
    animate({ targets: portal, scaleX: 0, scaleY: 0, duration: moving ? 450 : 150 });
    animate({ targets: layer, alpha: 0, duration: 550 });
  });
  later(4800, () => { cleanup(); complete(); });
  return state;
}