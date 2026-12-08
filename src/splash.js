function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function glitter(context, x, y, radius, colour = '#fff') {
  context.save();
  context.translate(x, y);
  context.fillStyle = colour;
  context.shadowColor = colour;
  context.shadowBlur = 18;
  context.beginPath();
  context.moveTo(0, -radius);
  context.lineTo(radius / 5, -radius / 5);
  context.lineTo(radius, 0);
  context.lineTo(radius / 5, radius / 5);
  context.lineTo(0, radius);
  context.lineTo(-radius / 5, radius / 5);
  context.lineTo(-radius, 0);
  context.lineTo(-radius / 5, -radius / 5);
  context.closePath();
  context.fill();
  context.restore();
}

function disco(context, x, y, radius) {
  context.save();
  context.translate(x, y);
  context.rotate(-0.2);
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.clip();
  context.fillStyle = '#f78cd2';
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  for (let row = -10; row < 10; row += 1) {
    for (let column = -10; column < 10; column += 1) {
      const brightness = 35 + ((row * 17 + column * 23 + 400) % 55);
      context.fillStyle = `hsl(320 90% ${brightness}%)`;
      context.fillRect(column * radius / 10, row * radius / 10, radius / 10 - 2, radius / 10 - 2);
    }
  }
  const shine = context.createRadialGradient(-radius / 3, -radius / 3, 0, 0, 0, radius);
  shine.addColorStop(0, '#ffffffbb');
  shine.addColorStop(0.6, '#ffffff00');
  shine.addColorStop(1, '#830050aa');
  context.fillStyle = shine;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();
  glitter(context, x - radius / 3, y - radius / 3, 30);
}

function rainbowWord(context, text, x, y, size, angle, font) {
  context.save();
  context.translate(x, y);
  context.rotate(angle);
  context.font = `900 ${size}px ${font}`;
  context.lineJoin = 'round';
  context.lineWidth = 12;
  context.strokeStyle = '#171717';
  context.shadowColor = '#080008';
  context.shadowOffsetX = 8;
  context.shadowOffsetY = 10;
  context.shadowBlur = 5;
  context.strokeText(text, 0, 0);
  const rainbow = context.createLinearGradient(0, -size, context.measureText(text).width, 0);
  ['#ff20ac', '#ffed00', '#78ff00', '#00eaff', '#ff20ac'].forEach((colour, index) => rainbow.addColorStop(index / 4, colour));
  context.fillStyle = rainbow;
  context.fillText(text, 0, 0);
  context.restore();
}

function makeLogo() {
  const canvas = makeCanvas(1000, 250);
  const context = canvas.getContext('2d');
  rainbowWord(context, "SANTA'S", 140, 100, 105, -0.035, '"Comic Sans MS", cursive');
  rainbowWord(context, 'BUG DELIVERY', 85, 212, 89, 0.015, 'Papyrus, fantasy');
  glitter(context, 815, 65, 40);
  glitter(context, 82, 122, 25, '#fff600');
  return canvas.toDataURL('image/png');
}

function makePoster(game) {
  const canvas = makeCanvas(1000, 700);
  const context = canvas.getContext('2d');
  const background = context.createLinearGradient(0, 0, 1000, 650);
  ['#ff00a8', '#ffef00', '#55ff00', '#00f3ea', '#fb00c4'].forEach((colour, index) => background.addColorStop(index / 4, colour));
  context.fillStyle = background;
  context.fillRect(0, 0, 1000, 700);
  disco(context, 850, 270, 125);
  disco(context, 160, 490, 140);
  context.imageSmoothingEnabled = false;
  const sprite = (name, x, y, width, angle = 0) => {
    const source = game.textures.get(name).getSourceImage();
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.shadowColor = '#ff00b8';
    context.shadowBlur = 24;
    context.drawImage(source, 0, 0, width, width * source.height / source.width);
    context.restore();
  };
  sprite('santa', 210, 310, 650, -0.12);
  sprite('reindeer', 570, 540, 340, 0.04);
  sprite('gift', 50, 235, 95, -0.3);
  sprite('gift', 835, 580, 110, 0.3);
  sprite('duck', 85, 610, 95, -0.15);
  rainbowWord(context, 'WOW!', 740, 450, 70, -0.24, '"Comic Sans MS", cursive');
  rainbowWord(context, 'HO HO OH NO', 195, 648, 42, -0.05, '"Courier New", monospace');
  for (let index = 0; index < 35; index += 1) {
    const x = (index * 137 + 35) % 960 + 20;
    const y = (index * 83 + 270) % 660 + 20;
    glitter(context, x, y, 7 + index % 4 * 5, index % 3 ? '#fff' : '#ffef00');
  }
  return canvas.toDataURL('image/png');
}

export function showSplash(game, bindControl, unlockAudio = () => {}) {
  const splash = document.getElementById('splash');
  document.getElementById('splash-art').src = makePoster(game);
  document.getElementById('splash-logo').src = makeLogo();
  splash.close();
  document.getElementById('menu-play').focus({ preventScroll: true });
  splash.showModal();
  const enter = document.getElementById('splash-enter');
  enter.setAttribute('aria-disabled', 'false');
  enter.focus({ preventScroll: true });
  let exiting = false;
  const dismiss = async () => {
    if (exiting) return;
    exiting = true;
    unlockAudio();
    enter.setAttribute('aria-disabled', 'true');
    splash.dataset.still = document.documentElement.dataset.still || 'false';
    splash.dataset.closing = 'true';
    await Promise.allSettled(splash.getAnimations().map(animation => animation.finished));
    splash.style.transitionDuration = '0s';
    splash.close();
  };
  bindControl('splash-enter', dismiss);
  splash.addEventListener('cancel', event => { event.preventDefault(); void dismiss(); });
  splash.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    void dismiss();
  });
}