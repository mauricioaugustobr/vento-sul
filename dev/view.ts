// Developer page: renders the static world from any point. Driven by tools/shot.mjs.
import '@fontsource/barlow-condensed/700.css'; import '@fontsource/lobster/400.css'; import '@fontsource/righteous/400.css'; import '@fontsource/alfa-slab-one/400.css'; import '@fontsource/archivo-black/400.css'; import '@fontsource/pacifico/400.css'; import '@fontsource/bungee/400.css'; import '@fontsource/anton/400.css';
import { RoadNet } from '../src/world/roads.ts'; import { Terrain } from '../src/world/terrain.ts'; import { Layout } from '../src/world/layout.ts'; import { WorldView } from '../src/world/view.ts'; import { Sea } from '../src/world/sea.ts'; import { Env, type Weather } from '../src/world/env.ts';
import { Loader, grupos, url } from '../src/core/assets.ts'; import { Pipeline } from '../src/gfx/pipeline.ts'; import { U } from '../src/gfx/materials.ts'; import { detailTexture, leafTexture } from '../src/gfx/textures.ts'; import { STATS } from '../src/gfx/batch.ts';
import { Matrix4 } from 'three';
import { Fleet, Look } from '../src/gfx/fleet.ts';
import { Contact } from '../src/gfx/contact.ts';
import { MODEL } from '../src/physics/specs.ts';
import { CIDADE } from '../src/world/map.ts';
import { abreCidade } from '../src/world/cidades/index.ts';
import { PRESETS } from '../src/core/settings.ts';
const t0 = performance.now(), log = (s: string) => console.log(((performance.now() - t0) | 0) + 'ms ' + s), q = new URLSearchParams(location.search);
if (q.has('cidade')) await abreCidade(q.get('cidade')!);
const net = new RoadNet(), ter = new Terrain(net); log('terrain'); const lay = new Layout(net, ter); log('layout'); const view = new WorldView(net, ter, lay); log('ground tris ' + view.ground.solid.idx.length / 3);
const a = await new Loader().all(grupos(CIDADE.id, CIDADE.dispensa, CIDADE.traz)); log('assets');
const preset = PRESETS[q.get('q') as keyof typeof PRESETS] ?? PRESETS.alta;
const quality = { ...preset.q };
if (q.has('sm')) quality.shadow = Number(q.get('sm'));
if (q.has('shq')) quality.shq = Number(q.get('shq')) as 0 | 1 | 2;
if (q.has('env')) quality.env = q.get('env') !== '0';
if (q.has('msaa')) quality.msaa = Number(q.get('msaa'));
const p = new Pipeline(document.getElementById('c') as HTMLCanvasElement, quality, true);
U.uDet.value = await detailTexture(url('detail.webp'), 8, false); U.uLeaf.value = await leafTexture(url('leaves.webp'), 8); log('textures'); await view.build(p, a.world, p.samplesAt(innerWidth, innerHeight) > 0, preset === PRESETS.baixa); log('batches'); const sea = new Sea(ter), env = new Env(sea); view.setSea(sea); p.resize(innerWidth, innerHeight);
p.r.debug.checkShaderErrors = true; p.r.debug.onShaderError = (gl, prog, vs, fs) => { const S = (s: WebGLShader) => { const l = gl.getShaderInfoLog(s) ?? ''; if (!l.trim()) return ''; const m = /ERROR: \d+:(\d+)/.exec(l), src = gl.getShaderSource(s)!.split('\n'); return l.slice(0, 700) + (m ? '\n>> ' + src[+m[1] - 1].slice(0, 900) : ''); }; console.log('SHADER ' + gl.getProgramInfoLog(prog) + S(vs) + S(fs)); };
// Optional stationary vehicle for reproducible material comparisons on level streets.
function vehicle(id: string) {
  const fleet = new Fleet(a.cars, 4), contact = new Contact(1), m = MODEL[id];
  const car = new Look(fleet, id, parseInt(q.get('paint') ?? 'e7e9eb', 16), 0x222222, { hero: true });
  p.add(contact.mesh); fleet.attach(p);
  return (x: number, z: number, yaw: number) => {
    const y = lay.ground(x, z);
    car.pose(new Matrix4().makeRotationY(yaw).setPosition(x, y, z), { steer: 0, spin: 0, hubs: null, bars: 0, rotor: 0 });
    fleet.touch();
    contact.begin();
    contact.add(x, y, z, m.W / 2 - .12, m.L / 2 - .16, yaw, .42, .8 + .14 * env.night, 0, 0, m);
    contact.flush();
  };
}
const place = q.has('car') ? vehicle(q.get('car')!) : undefined;
(window as any).shot = (o: { x: number; y?: number; z: number; yaw: number; pitch?: number; fov?: number; h?: number; w?: Weather; t?: number; abs?: boolean }) => {
  const time = o.t ?? 12.3;
  env.setTime(o.h ?? 16.2); env.set(o.w ?? 'limpo', true); env.frozen = true;
  env.update(0.016, time);
  const y = o.abs ? o.y! : lay.ground(o.x, o.z) + (o.y ?? 1.7), c = p.cam;
  p.final.uniforms.uG.value.z = sea.isWater(o.x, o.z) && sea.height(o.x, o.z) > y ? 1 : 0;
  c.fov = o.fov ?? 62; c.updateProjectionMatrix(); c.position.set(o.x, y, o.z);
  const f = o.pitch ?? 0, w = o.yaw;
  c.lookAt(o.x + Math.sin(w) * Math.cos(f), y + Math.sin(f), o.z + Math.cos(w) * Math.cos(f));
  p.focus.set(o.x, y, o.z);
  const d = Number(q.get('distance') ?? 5);
  p.probePos.set(o.x + Math.sin(w) * d, y + 1, o.z + Math.cos(w) * d);
  place?.(p.probePos.x, p.probePos.z, w + Number(q.get('turn') ?? 0) * Math.PI / 180);
  const px = (2 * Math.tan((c.fov * Math.PI) / 360)) / p.size.y;
  view.update(time, 1, px);
  const a0 = performance.now(); (p as any).frame = 0; p.render(env.exposure); p.r.getContext().finish();
  return { ms: performance.now() - a0, calls: p.r.info.render.calls, tris: STATS.tris | 0, inst: STATS.inst, y };
};
(window as any).VSW = { net, ter, lay, view, p, env, U }; (window as any).ready = true; log('ready');
