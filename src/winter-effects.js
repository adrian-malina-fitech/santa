export const winterEffectIds = [
  'weather/snow', 'weather/blizzard', 'ice/blizzard-vortex', 'ice/frost-breath',
  'ice/ice-lance', 'ice/ice-shatter', 'ice/snowflake-burst', 'ice/frost-nova',
];

export function preloadWinterEffects(scene) {
  winterEffectIds.forEach(id => {
    const name = id.split('/').at(-1);
    const key = `pixelfx-${name}`;
    if (scene.textures.exists(key)) return;
    const path = `${import.meta.env?.BASE_URL ?? '/'}pixelfx/${id}/${name}`;
    scene.load.atlas(key, `${path}.png`, `${path}.json`);
  });
}

export class WinterEffects {
  constructor(scene, moving, enabled = () => true) {
    this.scene = scene;
    this.moving = moving;
    this.enabled = enabled;
    this.motionPreference = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.entries = new Set();
    scene.events.on('postupdate', this.update, this);
    scene.events.once('shutdown', this.destroy, this);
  }

  play(name, x, y, options = {}) {
    const key = `pixelfx-${name}`;
    if (!this.scene.textures.exists(key) || this.entries.size >= 32) return null;
    const texture = this.scene.textures.get(key);
    const metadata = texture.customData.meta.pixelfx;
    const names = texture.getFrameNames();
    if (!this.scene.anims.exists(key)) {
      this.scene.anims.create({ key, frames: names.map(frame => ({ key, frame })), frameRate: metadata.fps, repeat: metadata.loop ? -1 : 0 });
    }
    const sprite = this.scene.add.sprite(x, y, key)
      .setOrigin(metadata.pivot[0] / metadata.frameSize[0], metadata.pivot[1] / metadata.frameSize[1])
      .setScale(options.scale ?? 1).setDepth(options.depth ?? 18).setAlpha(options.alpha ?? 0.7)
      .setFlipX(options.flip ?? false).play(key);
    const entry = { sprite, follow: options.follow, followScale: options.followScale, visible: options.visible ?? (() => true), offsetX: options.offsetX ?? 0, offsetY: options.offsetY ?? 0, staticFrame: names[Math.floor(names.length / 4)], timer: null };
    this.entries.add(entry);
    if (!metadata.loop) entry.timer = this.scene.time.delayedCall(metadata.frames / metadata.fps * 1000, () => sprite.destroy());
    sprite.once('destroy', () => { entry.timer?.remove(); this.entries.delete(entry); });
    this.update();
    return sprite;
  }

  weather(name, depth, alpha, visible) {
    return this.play(name, 0, 0, { depth, alpha, visible })?.setOrigin(0, 0).setDisplaySize(1100, 650);
  }

  update() {
    const enabled = this.enabled();
    const moving = enabled && this.moving() && !this.motionPreference?.matches;
    this.entries.forEach(entry => {
      const { sprite, follow } = entry;
      if (follow && (!follow.active || !follow.scene)) { sprite.destroy(); return; }
      if (follow) sprite.setPosition(follow.x + entry.offsetX, follow.y + entry.offsetY);
      if (follow && entry.followScale) sprite.setScale(follow.scaleX * entry.followScale, follow.scaleY * entry.followScale);
      sprite.setVisible(enabled && entry.visible() && (!follow || follow.visible));
      if (moving) sprite.anims.resume();
      else {
        sprite.anims.pause();
        sprite.setFrame(entry.staticFrame);
      }
    });
  }

  destroy() {
    this.scene.events.off('postupdate', this.update, this);
    this.entries.forEach(({ sprite }) => sprite.destroy());
    this.entries.clear();
  }
}