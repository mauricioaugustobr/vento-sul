// Usage: node tools/shot.mjs out-dir name:x,y,z,yawDeg,pitchDeg,hour,weather[,fov] ...   (needs `vite` running on :5199)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [out, ...list] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: +(process.env.W ?? 1280), height: +(process.env.H ?? 720) } });
pg.on('console', (m) => { const t = m.text(); if (!/GPU stall|GL Driver/.test(t)) console.log('[page]', t.slice(0, 2400)); }); pg.on('pageerror', (e) => console.log('[error]', e.message, (e.stack ?? '').slice(0, 600)));
await pg.goto('http://127.0.0.1:5199/dev/view.html?' + (process.env.Q ?? '')); await pg.waitForFunction('window.ready===true', null, { timeout: 240000 });
for (const s of list) { const [n, v] = s.split(':'), [x, y, z, yaw, pitch, h, w, fov, abs] = v.split(','); const r = await pg.evaluate((o) => window.shot(o), { x: +x, y: +y, z: +z, yaw: (+yaw * Math.PI) / 180, pitch: ((+pitch || 0) * Math.PI) / 180, h: h ? +h : undefined, w: w || undefined, fov: fov ? +fov : undefined, abs: abs === 'abs' }); console.log(n, JSON.stringify(r)); await pg.screenshot({ path: `${out}/${n}.png` }); }
await b.close();
