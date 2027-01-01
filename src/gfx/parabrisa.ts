import type { PoolItem } from './batch.ts';
import type { Dados, Geo } from './glb.ts';

/** The driver and the rest of the traffic use the same sweep. Integrating
 * phase keeps the blades moving smoothly when the shower changes strength.
 * At the end of a shower the last stroke goes all the way home. */
export function varredura(phase: number | undefined, dt: number, rain: number, speed: number) {
  const active = rain > .06;
  if (!active && phase === undefined) return;
  const hz = active ? .38 + rain * .83 + Math.min(.19, Math.abs(speed) * .006) : .82;
  const next = (phase ?? 0) + dt * hz;
  return !active && next >= 1 ? undefined : next % 1;
}

// Single-arm cars use a longer stroke. See carkit.wipers in the mesh builders.
const single = new Set(['hum', 'relampago', 'sp03', 'sp06', 'sp16', 'sp19', 'sp20',
  'sp21', 'sp22', 'sp23', 'sp24', 'sp25', 'sp26', 'sp27', 'sp28', 'sp29', 'sp30']);

// A panoramic roof, a side window and the screen may share a draw, but
// not an edge. Take a majority vote over each connected piece so a bevel
// cannot pull the wiper around a corner or onto a sunroof. Reuse scratch.
let groups = new Int32Array(0), votes = new Int32Array(0);
function prepararGrupos(nv: number, initial: number) {
  if (groups.length < nv) {
    groups = new Int32Array(nv);
    votes = new Int32Array(nv);
  }
  votes.fill(initial, 0, nv);
  for (let i = 0; i < nv; i++) groups[i] = i;
}
function root(i: number) {
  while (groups[i] !== i) { groups[i] = groups[groups[i]]; i = groups[i]; }
  return i;
}
function componentes(nv: number, idx: Dados['idx'], filter = false) {
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i+1], c = idx[i+2];
    // In a detailed car, less than 1% of the vertices are usually near
    // these fittings. Don't build trees for seats, chassis, wheels etc.
    if (filter && votes[a] < 0 && votes[b] < 0 && votes[c] < 0) continue;
    const x = root(a), y = root(b), z = root(c);
    if (filter) votes[x] = votes[x] < 0 || votes[y] < 0 || votes[z] < 0 ?
      -1 : Math.max(votes[x], votes[y], votes[z]);
    groups[y] = groups[z] = x;
  }
  for (let i = 0; i < nv; i++) groups[i] = root(i);
}

interface Moldura { base: number; front: number; width: number }

/** Unwrap the inclined front pane once at upload. Glass has its own shader
 * with constant roughness and no metal, so these two bytes can hold UVs.
 * No extra attributes, per-car textures or copies of the decoded meshes.
 * The fourth component was 0 on cabin glass, 255 on headlight covers. */
export function prepararParabrisa(id: string, g: Geo): Moldura | undefined {
  if (g.name !== 'glass' && !(g.name === 'bodyglass' &&
      (id === 'circular' || id === 'estradeiro' || id === 'apressado'))) return;
  const { pos, pbr, nor, nv, idx } = g;
  prepararGrupos(nv, 0);
  componentes(nv, idx);
  let centre = Infinity, front = -Infinity;
  const facesFront = (i: number) => pbr[4*i+3] < 128 && nor[4*i+2] > 19 && Math.abs(nor[4*i]) < 97;
  for (let i = 0; i < nv; i++) if (facesFront(i)) front = Math.max(front, pos[3*i+2]);
  // The buggy has no vertices in the middle of its windscreen. The bus
  // has an extra sheet of glass further back on the entrance door.
  for (let i = 0; i < nv; i++) {
    const hit = facesFront(i) && pos[3*i+2] > front - (g.name === 'bodyglass' ? .7 : 1.42);
    votes[groups[i]] += hit ? 1 : -1;
    if (hit) centre = Math.min(centre, Math.abs(pos[3*i]));
  }
  const pane = (i: number) => votes[groups[i]] > 0;
  let base = Infinity, bottom = Infinity, top = -Infinity, z0 = 0, z1 = 0, width = 0;
  for (let i = 0; i < nv; i++) if (pane(i)) {
    const x = Math.abs(pos[3*i]), y = pos[3*i+1], z = pos[3*i+2];
    width = Math.max(width, x);
    bottom = Math.min(bottom, y);
    if (x > centre + .12) continue;
    if (y < base) { base = y; z0 = z; }
    if (y > top) { top = y; z1 = z; }
  }
  if (width < .28 || top - base < .16) return;
  const dy = top - base, dz = z1 - z0, length2 = dy*dy + dz*dz;
  const tag = single.has(id) ? 96 : 64;
  for (let i = 0; i < nv; i++) if (pane(i)) {
    const x = pos[3*i] / width;
    const h = ((pos[3*i+1]-base)*dy + (pos[3*i+2]-z0)*dz) / length2;
    // The foot of a curved windscreen recedes towards the A pillars.
    const y = h - .12*x*x*Math.max(0, 1-h);
    pbr[4*i] = Math.round((x*.5+.5)*255);
    pbr[4*i+1] = Math.round(Math.min(1, Math.max(0, y))*255);
    pbr[4*i+3] = tag;
  }
  return { base: bottom, front, width };
}

// In the existing vehicle files the parked arms and mirrors share the
// body / door batches. Restrict tags to whole connected pieces that match
// both the material and the physical mounting area in carkit.py.
function acabamentos({pos, nor, pbr, col, idx}: Dados, frame: Moldura, side: number) {
  const nv = pos.length / 3, { base, front, width } = frame;
  const truck = width > .94;
  const limit = truck ? width*.96 : Math.min(.715, width*.98);
  prepararGrupos(nv, -1);
  for (let i = 0; i < nv; i++) {
    const k = 4*i, j = 3*i;
    if (pbr[k+2] !== 0 || (pbr[k] !== 41 && pbr[k] !== 115 && pbr[k] !== 13)) continue;
    const chrome = pbr[k] === 41 && pbr[k+1] === 255 && col[k] === 217 && col[k+1] === 220;
    const trim = pbr[k] === 115 && pbr[k+1] === 0 && col[k] === 13 && col[k+1] === 14;
    const x = Math.abs(pos[j]), y = pos[j+1] - base, z = pos[j+2] - front;
    const mirror = side ? chrome && Math.abs(nor[k]) >= 14 && Math.abs(nor[k]) <= 20 && nor[k+2] <= -120 :
      x < .14 && y > .08 && pbr[k] === 13 && pbr[k+1] === 255 && col[k] === 207 && col[k+1] === 213;
    // A few bonnet scoops protrude above the screen's foot. The original
    // surface projection can catch one end of an arm on that scoop.
    // Require a real anchor at the glass before accepting the whole arm.
    const blade = !side && (trim || chrome) && x < limit &&
      y > (truck ? -.054 : -.009) && y < .155 && z > -.26 && z < 1.;
    if (mirror) votes[i] = 51;
    else if (blade) votes[i] = z < .06 && y > .01 ? 52 : 0;
  }
  componentes(nv, idx, true);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < nv; i++) {
    const tag = votes[groups[i]];
    if (tag === 52) {
      pbr[4*i+2] = tag;
      // Re-seat a misplaced pivot at the curved base. Keep the parked
      // geometry, including its original thickness, when the rain stops.
      const z = 3*i+2;
      if (pos[z] > front + .07) pos[z] = front + .009 - .11*(pos[3*i]/width)**2;
    }
    if (tag !== 51) continue;
    const x = pos[3*i], y = pos[3*i+1];
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // Skip chrome trim and handles even if they happen to face rearwards.
  if (x1-x0 < .072 || x1-x0 > .28 || y1-y0 < .029 || y1-y0 > .31) return;
  for (let i = 0; i < nv; i++) if (votes[groups[i]] === 51) {
    pbr[4*i] = Math.round(255*(pos[3*i]-x0)/(x1-x0));
    pbr[4*i+1] = Math.round(255*(pos[3*i+1]-y0)/(y1-y0));
    pbr[4*i+2] = 51;
    pbr[4*i+3] = side > 0 ? 255 : side < 0 ? 0 : 128;
  }
}

/** Only the finest cabin has the 3D blades and mirror inserts. All
 * windscreens, including the smaller mobile set, get glass coordinates. */
export function prepararCabines(solid: PoolItem[], clear: PoolItem[]) {
  const frames = new Map<string, Moldura>();
  for (const { key, g } of clear) {
    const id = key.slice(0, key.indexOf('/'));
    const frame = prepararParabrisa(id.startsWith('@') ? id.slice(1) : id, g);
    if (frame && g.lod === 0) frames.set(id, frame);
  }
  for (const item of solid) {
    const { g, key } = item;
    if (g.lod !== 0 || !(g.name === 'body' || g.name === 'doorL' || g.name === 'doorR')) continue;
    const frame = frames.get(key.slice(0, key.indexOf('/')));
    if (!frame) continue;
    const side = g.name === 'doorL' ? 1 : g.name === 'doorR' ? -1 : 0;
    item.prepare = d => acabamentos(d, frame, side);
  }
}

export const CHUVA_VIDRO = /* glsl */ `
#ifdef GLASS
// x = replenished water, y = blade and arm, z = bright edge of the arm.
// Both sides of the windscreen see the same blade in glass coordinates.
vec3 palheta(vec2 uv,float phase,float amplitude,float sweep,float aa) {
  float angle=.067+amplitude*sweep;
  vec2 axis=vec2(-cos(angle),sin(angle));
  float along=dot(uv,axis), side=dot(uv,vec2(axis.y,-axis.x));
  float blade=1.-smoothstep(.004,.009+aa,abs(side)-min(0.,min(along-.11,.855-along)));
  float beam=side-.026*sin(clamp(along*6.54,0.,PI));
  float arm=1.-smoothstep(.006,.011+aa,abs(beam)-min(0.,min(along,.49-along)));
  float edge=arm*smoothstep(.002,.009,beam)+blade*smoothstep(.004,.010,side);
  // Time since the last pass, including the return stroke. The water
  // builds up progressively within each rotor's arc, not across the HUD.
  float theta=atan(max(.0001,uv.y),-uv.x);
  float r=length(uv);
  float arc=smoothstep(.085,.116,r)*(1.-smoothstep(.851,.873,r))*
            (1.-smoothstep(amplitude+.057,amplitude+.095,theta));
  float hit=acos(clamp(1.-2.*(theta-.067)/amplitude,-1.,1.))*.159155;
  float age=min(fract(phase-hit),fract(phase+hit));
  float film=mix(1.,smoothstep(.018,.60,age)*.88,arc);
  return vec3(film,max(arm,blade),min(1.,edge));
}

void chuvaVidro(inout vec3 color,inout float alpha,float dist,bool front) {
  float rain=max(.11*uAtm.z,uRainRate);
  bool running=front&&vLv.y>=2.;
  if((rain<.018&&!running)||dist>=8.) return;
  float nearGlass=1.-smoothstep(4.,8.,dist);
  float wet=rain*nearGlass, blade=0., edge=0.;
  if(running){
    vec2 uv=vec2(vB.x*2.-1.,vB.y);
    float aa=clamp(length(fwidth(uv))*.6,.0005,.02);
    float phase=vLv.y-2., sweep=.5-.5*cos(phase*2.*PI);
    bool singleArm=vB.w>.32;
    vec3 a=palheta(uv-vec2(singleArm?.36:.74,.025),phase,singleArm?2.07:1.29,sweep,aa);
    if(!singleArm){
      vec3 b=palheta(uv-vec2(-.082,.012),phase,1.47,sweep,aa);
      a=vec3(min(a.x,b.x),max(a.yz,b.yz));
    }
    wet*=a.x;
    blade=a.y*nearGlass;
    edge=a.z;
  }
  // Independent droplets run down sloped glass. At a distance the tiny
  // highlights fade before they can flicker across moving traffic.
  if(wet>.012){
    vec2 uv=vec2(front?vLp.x:vLp.z+vLp.x*.4,vLp.y-(front?vLp.z*.61:0.))*32.;
    float px=length(fwidth(uv));
    float seed=h21(floor(uv)+.5);
    float life=fract(seed*9.2+uTime*(.27+seed*.69));
    vec2 p=fract(uv)-.5-(fract(seed*vec2(62.74,78.12))-.5)*vec2(.72,.34);
    float travel=smoothstep(.41,.97,life);
    p.y+=.51*travel-.15;
    p.y*=.96-.39*travel;
    float size=fract(seed*32.42);
    float radius=.041+.093*size*size, r=length(p);
    float bead=1.-smoothstep(radius*.57,radius+.46*px,r);
    bead*=wet*(1.-smoothstep(.12,.42,px))*smoothstep(0.,.18,life)*(1.-smoothstep(.83,1.,life));
    float shine=smoothstep(-.16,.55,p.y/radius);
    vec3 sky=uAmbT*.73+uSunC*.085+uAmbS*.24;
    float layer=bead*(.42+.45*shine);
    color=mix(color,sky*(.06+1.58*shine),layer);
    alpha=mix(alpha,1.,layer);
  }
  vec3 rubber=(uAmbS+uSunC*.1)*(.011+.078*edge);
  color=mix(color,rubber,blade);
  alpha=mix(alpha,1.,blade);
}
#endif
`;
