import { copyFile, mkdir } from 'node:fs/promises';
const dir = 'public/vendor/';
await mkdir(dir, { recursive: true });
for (const src of ['three.module.min.js', 'three.core.min.js'])
  await copyFile('node_modules/three/build/' + src, dir + src);
await copyFile('node_modules/three/LICENSE', dir + 'three.LICENSE.txt');
