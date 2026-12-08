import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { winterEffectIds } from '../src/winter-effects.js';

const output = fileURLToPath(new URL('../public/pixelfx/', import.meta.url));
const renderer = fileURLToPath(new URL('../node_modules/pixelfx/tools/render.mjs', import.meta.url));
const result = spawnSync(process.execPath, [renderer, ...winterEffectIds, '--sheet', '--no-actor', '--bg', 'none', '--fps', '12', '--seed', '42', '--out', output], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error('PixelFX atlas generation failed');
winterEffectIds.forEach(id => rmSync(join(output, id, 'contact.png'), { force: true }));