// Walking into buildings: the front opens when somebody comes near, the storey one is on really stands there with its furniture and people, and the lift really travels.
import { BufferAttribute, BufferGeometry, CanvasTexture, LinearFilter, Matrix4, Mesh, NoColorSpace, ShaderMaterial, Vector3, type Vector4 } from 'three';
import { Buckets, clamp, damp, lerp, sat, smooth } from '../core/math.ts';
import { tr, type Txt } from '../core/i18n.ts';
import { outfit, someone, zoneOf } from '../actors/looks.ts';
import type { Loop } from '../actors/motion.ts';
import type { Person } from '../actors/person.ts';
import { animarABordo } from './convivas.ts';
import type { Geo } from '../gfx/glb.ts';
import { U, mats } from '../gfx/materials.ts';
import type { Pipeline } from '../gfx/pipeline.ts';
import { Placas } from '../gfx/placas.ts';
import { Props } from '../gfx/props.ts';
import { LAYER, RAPIER, yawQ, type Sim, type Vec } from '../physics/world.ts';
import { PREFABS, type Inst } from '../world/layout.ts';
import { VIVA, ZEFA, local, type Lar } from '../world/lares.ts';
import { PlantaLar, mobiliar } from '../world/plantaLar.ts';
import { Vestiario } from './vestiario.ts';
import { Salao } from './salao.ts';
import { Treino } from './treino.ts';
import { aparelho } from '../world/academia.ts';
import { Descanso } from './descanso.ts';
import { bar, mercado, roupas } from './shops.ts';
import { district } from '../world/map.ts';
import type { Porta } from '../world/obra.ts';
import { CAB, Planta, type Acao, type Nivel, type Papel, type Ponto } from '../world/plantas.ts';
import { PREDIOS, nomeDe, teto, type Predio } from '../world/predios.ts';
import { PISCINA, guardaNavio, meiaBoca } from '../world/casco.ts';
import { NAVIO, PlantaNavio } from '../world/navio.ts';
import type { Outfit } from '../gfx/crowd.ts';
import type { Line } from '../story/run.ts';
import { abordo } from './abordo.ts';
import type { Game } from './game.ts';
import type { PianoScene } from './piano.ts';

const T = (a: string, b: string, c: string): Txt => [a, b, c];
export const MOVEIS = new Set([...Object.keys(PREFABS).filter((n) => PREFABS[n].g === 'casa' || PREFABS[n].g === 'mobilia'), 'cadeira', 'guardasol', 'mesa']);
/** A building with a front door that works. */
export interface Casa { lar?: Lar; i: Inst; p: Predio; nome: string; /** the door on the pavement */ x: number; z: number; y0: number }
type Fase = 'parado' | 'abre' | 'fecha' | 'anda';
interface Folha { d: Porta; n: number; k: number }
const PERTO = 19, LONGE = 27, M = new Matrix4(), V = new Vector3();
const GENTE: Record<Papel, string[]> = { zefa: ['zefa'], porteiro: ['guard'], recepcao: ['p_office', 'p_suit', 'p_blouse'], morador: ['p_tee', 'p_shirt', 'p_old', 'p_lady', 'p_dress', 'p_blouse', 'p_crop'], hospede: ['p_florida', 'p_beach', 'p_crop', 'p_dress', 'p_shirt', 'p_lady'], firma: ['p_office', 'p_suit', 'p_blouse', 'p_shirt'], cafe: ['p_worker'], marujo: ['p_shirt'], capitao: ['p_suit'], maquinista: ['p_worker'], garcom: ['p_shirt', 'p_blouse'], cozinheiro: ['p_tee'], pianista: ['p_suit'], cantora: ['p_dress'], danca: ['p_dress', 'p_crop'], plateia: ['p_florida', 'p_dress', 'p_shirt', 'p_lady', 'p_old', 'p_suit'], crianca: ['p_tee', 'p_crop'], vendedor: ['p_blouse'], camareira: ['p_blouse'], atleta: ['p_run', 'p_crop'], massagista: ['p_tee'], banhista: ['p_beach', 'p_florida', 'p_crop', 'p_beach'], dj: ['p_tee'] };
/** Uniforms: colour of top, bottom and shoes. */
const FARDA: Partial<Record<Papel, Outfit>> = { marujo: { 12: 0xf6f6f2, 13: 0x17365c, 14: 0x1c1c20 }, capitao: { 12: 0xf6f6f2, 13: 0xf6f6f2, 14: 0xf0f0ec }, garcom: { 12: 0xf6f6f2, 13: 0x1c1c20, 14: 0x1c1c20 }, cozinheiro: { 12: 0xf6f6f2, 13: 0x3a3f45, 14: 0x1c1c20 }, pianista: { 12: 0x1c1c20, 13: 0x1c1c20, 14: 0x1c1c20 }, cantora: { 12: 0xb3262d, 13: 0xb3262d }, danca: { 12: 0xf2b52a, 13: 0x1f9fb3 }, vendedor: { 12: 0xf1e6d4, 13: 0x2b2b30 }, camareira: { 12: 0xdfe9ec, 13: 0x24506b }, massagista: { 12: 0xf1f4ee, 13: 0xf1f4ee } };
/** How far away people of a long deck come and go. */
const GENTE_VEM = 34, GENTE_VAI = 46, /** and how many there are at most */ GENTE_N = 22;
/** Who answers the bell. */
const RESPOSTAS: Line[] = [
  ['vizinha', 'Se for cobrança, eu me mudei!', 'If it’s a bill, I’ve moved out!', '¡Si es una cobranza, ya me mudé!'], ['vizinho', 'Já vai, já vai! Tô de toalha!', 'Coming, coming! I’m in a towel!', '¡Ya voy, ya voy! ¡Estoy en toalla!'], ['vizinha', 'Enzo, atende a porta! Enzo!', 'Enzo, get the door! Enzo!', '¡Enzo, abre la puerta! ¡Enzo!'], ['vizinho', 'Não quero comprar nada, não. Obrigado!', 'I’m not buying anything. Thanks!', 'No quiero comprar nada. ¡Gracias!'],
  ['vizinha', 'Deixa a encomenda aí no tapete, meu bem.', 'Leave the parcel on the mat, dear.', 'Deja el paquete ahí en el tapete, cariño.'], ['vizinho', 'A furadeira não sou eu. É o três zero dois!', 'The drill isn’t me. It’s flat three-oh-two!', 'El taladro no soy yo. ¡Es el tres cero dos!'], ['vizinha', 'Tem bolo de fubá, mas é só pra quem é do prédio.', 'There’s cornmeal cake, but only for residents.', 'Hay torta de maíz, pero solo para los del edificio.'],
];
const PORTEIRO: Line[] = [
  ['porteiro', 'Opa! Pode subir. O elevador tá bom hoje.', 'Hey! Go on up. The lift’s behaving today.', '¡Hola! Puede subir. El ascensor anda bien hoy.'], ['porteiro', 'Boa! Vai em qual apartamento?', 'Hello! Which flat are you visiting?', '¡Buenas! ¿A qué apartamento va?'], ['porteiro', 'Cuidado com o piso, que acabei de passar pano.', 'Mind the floor, I’ve just mopped it.', 'Cuidado con el piso, que lo acabo de trapear.'], ['porteiro', 'O elevador de serviço? Volta semana que vem. Falaram isso em 2019.', 'The service lift? Back next week. That’s what they said in 2019.', '¿El ascensor de servicio? Vuelve la semana que viene. Eso dijeron en 2019.'],
];
/** Lift small talk of the couple. */
const CONVERSAS: Line[][] = [
  [['teo', 'Por que todo mundo fica quieto no elevador?', 'Why does everybody go quiet in a lift?', '¿Por qué todo el mundo se calla en el ascensor?'], ['nando', 'É respeito. Ninguém confia no cabo.', 'Respect. Nobody trusts the cable.', 'Es respeto. Nadie confía en el cable.']],
  [['nando', 'Se cair, a gente pula na hora certa.', 'If it falls, we jump at the right moment.', 'Si se cae, saltamos en el momento justo.'], ['teo', 'Isso não funciona, Nando. Nunca funcionou.', 'That doesn’t work, Nando. It never has.', 'Eso no funciona, Nando. Nunca funcionó.']],
  [['teo', 'Tira a mão do espelho, vai deixar marca.', 'Hands off the mirror, you’ll leave marks.', 'Saca la mano del espejo, vas a dejar marca.'], ['nando', 'Tô só vendo se eu continuo bonito.', 'Just checking I’m still handsome.', 'Solo estoy viendo si sigo guapo.']],
  [['nando', 'Um dia a gente compra um desses.', 'One day we’ll buy one of these.', 'Un día compramos uno de estos.'], ['teo', 'O apartamento ou o elevador?', 'The flat or the lift?', '¿El apartamento o el ascensor?'], ['nando', 'Com a nossa sorte, a parcela do elevador.', 'With our luck, one instalment of the lift.', 'Con nuestra suerte, una cuota del ascensor.']],
  [['teo', 'Essa musiquinha gruda, né?', 'This little tune sticks, doesn’t it?', 'Esta musiquita se pega, ¿no?'], ['nando', 'Já tô com ela até terça.', 'I’ll have it until Tuesday.', 'Ya la tengo hasta el martes.']],
];
const SEM_LUZ: Line = ['elevador', 'Faltou luz. Vou parar no próximo andar. Se der.', 'Power failure. I will stop at the next floor. If I can.', 'Se fue la luz. Pararé en el próximo piso. Si puedo.'];
const AVISO = { sobe: ['elevador', 'Subindo.', 'Going up.', 'Subiendo.'] as Line, desce: ['elevador', 'Descendo.', 'Going down.', 'Bajando.'] as Line, terreo: ['elevador', 'Andar térreo.', 'Ground floor.', 'Planta baja.'] as Line, topo: ['elevador', 'Cobertura. Cuidado com o vento.', 'Rooftop. Mind the wind.', 'Azotea. Cuidado con el viento.'] as Line };

export class Predios implements Sim {
  kind = 'predio'; g: Game; casas: Casa[] = []; /** the cruise ship, when there is one */ navio: Casa | null = null; private bordo: PlantaNavio | null = null; private obraT = 0; private grid = new Buckets<Casa>(48); /** the building that is open right now */ casa: Casa | null = null; planta!: Planta; nivel!: Nivel; private t = 0; private foraT = 0; /** time inside, and whether the porter has said hello */ private dentroT = 0; private oi = new Set<string>(); private papoN = 0;
  // lift: height of the cabin floor in the world, speed, storey it stands at or goes to, doors 0..1
  y = 0; private yy = 0; v = 0; em = 0; destino = 0; fase: Fase = 'parado'; porta = 0; private pT = 0; private esperaT = 0; readonly plataforma = { y: 0, v: 0 }; corpo: RAPIER.RigidBody | null = null; private folhaC: RAPIER.Collider | null = null; private folhaH: RAPIER.Collider | null = null; private solo: RAPIER.Collider | null = null; private lente: RAPIER.Collider | null = null;
  /** what the audio needs to know */ som = { dentro: 0, motor: 0, musica: 0 }; private gente: Person[] = []; /** steps until the people of this storey may come: the floor has to be there first */ private vazio = 0; /** on the ship: who stands at which place of the deck right now */ private vagas: (Person | null)[] = []; private vagaT = 0; private folhas: Folha[] = []; private pecas: number[] = []; private cab = -1; private cabE = -1; private fe: number[] = []; private fc: number[] = []; private fh: number[] = []; props: Props; private malha: Mesh | null = null; private vidro: Mesh | null = null; private letras: Mesh | null = null; private placas: Placas | null = null; private c = 1; private s = 0;
  private visores: Mesh[] = []; private vcv: HTMLCanvasElement | null = null; private vtex: CanvasTexture | null = null; private vis = '';
  readonly lares: Casa[] = [];
  readonly descanso: Descanso;
  readonly treino: Treino;
  readonly salao: Salao;
  readonly vestiario: Vestiario;
  private entrada: { trajeto: { x: number; z: number; speed: number }; ate: number; fila: Vec[] } | null = null;
  entrarZefa() { this.entrar(ZEFA); }
  entrarViva() { this.entrar(VIVA); }
  private entrar(id: string) {
    const g = this.g, P = g.player, c = this.lares.find(q => q.lar?.id === id);
    if (!c || P.auto || P.me.down || g.dir?.run || this.entrada || !P.control) return;
    if (this.casa !== c) this.abre(c);
    const fila: Vec[] = [], portao = c.lar?.portao;
    if (portao) {
      fila.push(this.W(portao[0], c.y0, portao[1] - .81));
      fila.push(this.W(this.nivel.xd, c.y0, c.p.porta[3] + 1.27));
    }
    fila.push(this.W(this.nivel.xd, c.y0, c.p.porta[3] - 1.3));
    const w = fila.shift()!, trajeto = { x: w.x, z: w.z, speed: 2.2 };
    P.script = trajeto; P.control = false;
    this.entrada = { trajeto, fila, ate: g.time + (portao ? 7 : 3.2) };
    g.cam.snap(c.i.r + Math.PI);
  }
  constructor(g: Game, lib: Map<string, Geo>) {
    this.g = g;
    this.descanso = new Descanso(g);
    this.treino = new Treino(g);
    this.salao = new Salao(g);
    this.vestiario = new Vestiario(g);
    for (const lar of g.lay.lares) {
      const { i, p, y0, nome } = lar;
      const { x, z } = local(i, (p.porta[0] + p.porta[1]) / 2, y0, p.porta[3]);
      const c = { i, p, y0, nome, x, z, lar };
      this.lares.push(c); this.grid.add(x, z, c);
    }
    for (let l = 0; l < 3; l++) { /* the lamps of the cabin are inside it, which the exporter cannot know */ const c = lib.get('elev_cab.' + l)?.col; if (c) for (let n = 3; n < c.length; n += 4) c[n] = Math.round(150 + c[n] * 0.41); } // the same cabin seen in its mirror: left for right, and so with its faces turned over
    const L2 = new Map(lib), names = new Set(MOVEIS).add('elev_cab_e'); for (let l = 0; l < 3; l++) { const c = lib.get('elev_cab.' + l); if (!c) continue; const pos = c.pos.slice(), nor = c.nor.slice(), idx = c.idx.slice(), col = c.col.slice(); for (let n = 2; n < pos.length; n += 3) pos[n] = -pos[n]; for (let n = 2; n < nor.length; n += 4) nor[n] = -nor[n]; for (let n = 0; n < idx.length; n += 3) { const t = idx[n]; idx[n] = idx[n + 1]; idx[n + 1] = t; } for (let n = 3; n < col.length; n += 4) col[n] = Math.round(col[n] * 0.9); L2.set('elev_cab_e.' + l, { name: 'elev_cab_e', lod: c.lod, nv: c.nv, ni: c.ni, ex: c.ex, pos, nor, idx, col, pbr: c.pbr, cx: c.cx, cy: c.cy, cz: -c.cz, r: c.r }); }
    this.props = new Props(L2, names, 460, mats.movel()); if (g.pipe) this.liga(g.pipe);
    for (const i of g.lay.inst) { const p = PREDIOS[i.n]; if (!p) continue; const xd = (p.porta[0] + p.porta[1]) / 2, face = p.est === 'pilotis' ? 2.535 : p.zc + p.d / 2 + (p.uso === 'firma' ? 1.5 : 0), c = Math.cos(i.r), s = Math.sin(i.r), at = (a: number, b: number): [number, number] => [i.x + (a * c + b * s) * i.s, i.z + (-a * s + b * c) * i.s]; let gd = -9; for (const a of [-0.9, 0, 0.9]) { const [x, z] = at(xd + a, face + 0.45); gd = Math.max(gd, (g.lay.ground(x, z) - i.y) / i.s); } const y0 = Math.max(0.04, gd + 0.02); if (p.porta[2] - y0 < 2.36) continue; const [x, z] = at(xd, face), k: Casa = { i, p, x, z, y0, nome: nomeDe(i.n, i.x, i.z, i.seed) }; this.casas.push(k); this.grid.add(x, z, k); }
    { const i = g.lay.inst.find((q) => q.n === 'navio'); if (i) { /* for the building code the port side is the front */ const v = { ...i, r: i.r + Math.PI / 2 }, x = i.x + (13 * Math.cos(i.r) + 4 * Math.sin(i.r)), z = i.z + (-13 * Math.sin(i.r) + 4 * Math.cos(i.r)); this.navio = { i: v, p: NAVIO, x, z, y0: 4.2, nome: 'Rainha do Atlântico' }; this.casas.push(this.navio); this.grid.add(x, z, this.navio); { const c = Math.cos(i.r), s = Math.sin(i.r); g.phys.bloco(guardaNavio().map(([a, y, b, hx, hy, hz, yaw]) => [i.x + a * c + b * s, i.y + y, i.z - a * s + b * c, hx, hy, hz, i.r + (yaw ?? 0)]), undefined, LAYER.guarda, LAYER.body | LAYER.rag); } g.sea.tanques.push({ x: i.x, z: i.z, r: i.r, hx: PISCINA.hx, hz: PISCINA.hz, y: i.y + PISCINA.y }); } }
  }
  /** Puts the meshes into the picture. */
  private liga(p: Pipeline) {
    const m = mats.casa(), e = new ShaderMaterial({ uniforms: m.uniforms, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, defines: { ...m.defines, SHQ: 0, NPL: 0, NSL: 0, PROBE: 1 } }); delete e.defines.ENVMAP; this.placas = new Placas();
    const mk = (q: ShaderMaterial) => { const w = new Mesh(new BufferGeometry(), q); w.frustumCulled = false; w.matrixAutoUpdate = false; w.visible = false; return w; }; this.malha = mk(m); this.vidro = mk(mats.glass()); this.letras = mk(mats.sign({ uAtlas: { value: this.placas.tex } })); p.add(this.malha, { depth: mats.depth(), env: e }); p.add(this.letras, {}); p.add(this.vidro, {}, 3); this.props.attach(p);
    // little screens with the number of the storey, in the cabin and above the door of the hall
    this.vcv = document.createElement('canvas'); this.vcv.width = 128; this.vcv.height = 56; this.vtex = new CanvasTexture(this.vcv); this.vtex.flipY = false; this.vtex.colorSpace = NoColorSpace; this.vtex.generateMipmaps = false; this.vtex.minFilter = this.vtex.magFilter = LinearFilter; const q = new BufferGeometry(); q.setAttribute('position', new BufferAttribute(new Float32Array([-0.16, -0.07, 0, 0.16, -0.07, 0, 0.16, 0.07, 0, -0.16, 0.07, 0]), 3)); q.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); q.setAttribute('uv', new BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2)); q.setAttribute('aE', new BufferAttribute(new Float32Array([2, 2, 2, 2]), 1)); q.setIndex([0, 1, 2, 0, 2, 3]); const vm = mats.sign({ uAtlas: { value: this.vtex } }); for (let n = 0; n < 2; n++) { const w = new Mesh(q, vm); w.frustumCulled = false; w.matrixAutoUpdate = false; w.visible = false; p.add(w, {}); this.visores.push(w); }
  }
  private mostra() { const c = this.vcv, s = (this.fase === 'anda' ? (this.destino > this.em ? '▲ ' : '▼ ') : '') + this.visor; if (!c || s === this.vis) return; this.vis = s; const g = c.getContext('2d')!; g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 128, 56); g.fillStyle = '#ffb04a'; g.font = '700 50px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 64, 31); this.vtex!.needsUpdate = true; }

  // ---- places
  /** From the building to the world. */
  W(x: number, y: number, z: number, o: Vec = { x: 0, y: 0, z: 0 }): Vec { const i = this.casa!.i, k = i.s; o.x = i.x + (x * this.c + z * this.s) * k; o.y = i.y + y * k; o.z = i.z + (-x * this.s + z * this.c) * k; return o; }
  /** From the world to the building. */
  L(p: Vec): Vec { const i = this.casa!.i, k = i.s, x = (p.x - i.x) / k, z = (p.z - i.z) / k; return { x: x * this.c - z * this.s, y: (p.y - i.y) / k, z: x * this.s + z * this.c }; }
  private naCabine(q: Vec): boolean { const p = this.casa!.p; return Math.abs(q.x - p.xk) < 0.86 && Math.abs(q.z - (p.zk - CAB.r)) < 0.82 && Math.abs(q.y - (this.y - this.casa!.i.y) / this.casa!.i.s) < 1.3; }
  /** The player stands in the cabin of the lift. */
  get cabine(): boolean { return !!this.corpo && !!this.casa && !this.g.player.auto && this.naCabine(this.L(this.g.player.walker.p)); }
  /** Mantém a câmera e seu plano de corte dentro da cabine, até com o elevador em movimento. */
  limitaOlhos(q: Vec) {
    const { p, i } = this.casa!, a = this.L(q), z = p.zk - CAB.r, margem = .17 / i.s;
    const w = this.W(clamp(a.x, p.xk - CAB.w + margem, p.xk + CAB.w - margem), 0,
      clamp(a.z, z - CAB.d + margem, z + CAB.d - margem));
    q.x = w.x; q.z = w.z;
    const piso = lerp(this.yy, this.y, this.g.phys.alpha);
    q.y = clamp(q.y, piso + .25, piso + CAB.h * i.s - .22);
  }
  /** Somewhere within the walls, on a balcony or on the roof. */
  get dentro(): boolean { const k = this.casa; if (!k) return false; const q = this.L(this.g.player.pos), p = k.p, m = p.uso === 'firma' && q.y < p.h0 ? 1.5 : 0.1, bal = this.nivel.k > 0 && q.y > this.nivel.y - 0.6 ? 2.4 : 0; return Math.abs(q.x) < p.w / 2 + m && q.z < p.zc + p.d / 2 + Math.max(m, bal) && q.z > p.zc - p.d / 2 - m && q.y > -1 && q.y < teto(p) + 12; }
  /** Deck of the ship the player is on, -1 when elsewhere. */
  get conves(): number { return this.casa && this.casa === this.navio && this.dentro ? this.nivel.k : -1; }
  recital: PianoScene | null = null;
  /** Use the actual seat of the interactive piano, never the theatre or buffet pianist. */
  pianoDoSaguao() {
    if (!this.casa || this.conves !== 0) return null;
    const point = this.nivel.pontos.find(q => q.a === 'piano');
    if (!point) return null;
    const n = this.nivel.gente.findIndex(q => q.papel === 'pianista' && Math.hypot(q.x - point.x, q.z - point.z) < 2);
    if (n < 0) return null;
    const q = this.nivel.gente[n];
    // The streaming pass may not have run yet on the first frame after boarding.
    const pianist = this.vagas[n] ??= this.chega(q.papel, q.x, q.y, q.z, q.r, 'toca');
    return { origin: this.W(q.x, q.y, q.z), yaw: this.casa.i.r + q.r, pianist };
  }
  /** Under a roof: no rain, no sun, no street noise. */
  get abrigo(): boolean { if (!this.casa) return false; const c = this.g.cam.pos, d = this.L(c), N = this.nivel; if (this.casa === this.navio) return this.cabine || !!this.salaDe(d); const [a, z0, b, z1] = N.sala; return (this.cabine || (d.x > a - 0.2 && d.x < b + 0.2 && d.z > z0 - (this.casa.lar ? .1 : 3.4) && d.z < z1 + 0.05)) && d.y > N.y - 1 && (this.fase === 'anda' || d.y < N.y + N.h + 0.3); }

  acessivel(k: Casa) {
    return !k.lar || k.lar.id === ZEFA || k.lar.id === VIVA || !!this.g.dir?.save?.imoveis?.[k.lar.id];
  }
  get moradia(): string | undefined {
    if (!this.casa) return;
    if (this.casa.lar) return this.casa.lar.id;
    const im = this.g.lay.imoveis.find(q => q.predio === this.casa!.i);
    if (im && this.nivel.k === 1 && this.g.dir?.save.imoveis[im.id]) return im.id;
  }
  /** Reabrir antes de consultar o chão evita que o teto seja usado como ponto de retorno. */
  restaurar(id?: string): boolean {
    if (this.casa && !this.acessivel(this.casa)) this.fecha();
    if (!id) return false;
    const im = this.g.lay.imoveis.find(q => q.id === id);
    const c = im && this.g.dir?.save.imoveis[id] ? this.casas.find(k => k.i === im.predio) : this.lares.find(k => k.lar?.id === id);
    if (!c || !this.acessivel(c)) return false;
    this.abre(c);
    if (im) this.monta(1);
    return true;
  }
  abre(k: Casa) {
    if (!this.acessivel(k)) return;
    const g = this.g, i = k.i; this.fecha(); this.casa = k; this.c = Math.cos(i.r); this.s = Math.sin(i.r); this.planta = k.lar ? new PlantaLar(k.lar) : k === this.navio ? (this.bordo ??= new PlantaNavio(i.n, k.p, i.seed, k.nome, k.y0)) : new Planta(i.n, k.p, i.seed, k.nome, k.y0); if (k !== this.navio) g.phys.abre(i, true); const r = Math.abs(Math.sin(i.x * 12.9 + g.env.day * 3.7 + i.z)); this.em = this.destino = k.lar || r < 0.5 ? 0 : 1 + Math.floor((r - 0.5) * 2 * Math.min(8, k.p.n)); this.fase = 'parado'; this.porta = 0; this.v = 0; this.y = this.yy = this.W(0, this.planta.y(this.em), 0).y; this.foraT = 0; this.dentroT = 0;
    if (k.lar) { this.monta(0); return; }
    // the cabin: a body that only follows orders
    const R = RAPIER, q = i.s, o = this.W(k.p.xk, 0, k.p.zk - CAB.r), b = (this.corpo = g.phys.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(o.x, this.y, o.z).setRotation(yawQ(i.r)))), B = (l: number[][]) => g.phys.bloco(l.map((e) => e.map((v) => v * q)), b), w = CAB.w, d = CAB.d, h = CAB.h, v = CAB.v; g.phys.kinds.set(B([[0, -0.06, 0, w, 0.06, d], [0, h + 0.05, 0, w, 0.05, d], [w + 0.03, h / 2, 0, 0.03, h / 2, d], [-w - 0.03, h / 2, 0, 0.03, h / 2, d], [0, h / 2, -d - 0.03, w, h / 2, 0.03], [(w + v) / 2, h / 2, d + 0.03, (w - v) / 2, h / 2, 0.03], [-(w + v) / 2, h / 2, d + 0.03, (w - v) / 2, h / 2, 0.03]]).handle, 'metal'); this.folhaC = B([[0, 1.05, d + 0.05, v + 0.05, 1.05, 0.04]]); g.phys.sims.add(this);
    this.cab = this.props.alloc('elev_cab', 0xffffff, 0xffffff, 60); this.cabE = this.props.alloc('elev_cab_e', 0xffffff, 0xffffff, 60); for (const l of [this.fc, this.fh, this.fe]) for (let n = 0; n < 2; n++) l.push(this.props.alloc('elev_folha', 0xffffff, 0xffffff, 60)); this.monta(0);
  }
  fecha() {
    const g = this.g, k = this.casa; if (!k) return; this.desmonta(); if (this.corpo) { for (let n = 0; n < this.corpo.numColliders(); n++) g.phys.kinds.delete(this.corpo.collider(n).handle); g.phys.w.removeRigidBody(this.corpo); } this.corpo = this.folhaC = null; g.phys.sims.delete(this); g.phys.abre(k.i, false); g.phys.oco = null; g.player.walker.plataforma = null; for (const n of [this.cab, this.cabE, ...this.fc, ...this.fh, ...this.fe]) this.props.free(n); this.cab = this.cabE = -1; this.fc = []; this.fh = []; this.fe = []; g.crowd.espelha([]); this.casa = null; (U.uInQ.value as Vector4).set(0, 0, 0, 0); (U.uHoQ.value as Float32Array).fill(0); this.som.dentro = this.som.motor = this.som.musica = 0; if (g.par?.posto) g.par.posto = null; if (g.hud?.pages.top?.id === 'elevador') g.hud.pages.pop();
  }
  private desmonta() { this.descanso.levantar(); this.treino.parar(); this.salao.levantar(); this.vestiario.sair(); const g = this.g; for (const n of this.pecas) this.props.free(n); this.pecas = []; for (const f of this.folhas) this.props.free(f.n); this.folhas = []; for (const p of this.gente) if (!p.gone) g.dismiss(p); this.gente = []; for (const c of [this.solo, this.folhaH, this.lente]) if (c) g.phys.w.removeCollider(c, false); this.solo = this.folhaH = this.lente = null; for (const m of [this.malha, this.vidro, this.letras]) if (m) { m.visible = false; m.geometry.dispose(); } for (const m of this.visores) m.visible = false; }
  /** Builds a storey: walls, furniture, people. */
  monta(k: number) {
    const g = this.g, C = this.casa!, i = C.i, q = i.s, P = g.phys; this.desmonta(); const nv = C === this.navio, N = (this.nivel = this.planta.nivel(k)), o = N.o, B: number[][] = [], add = (b: number[]) => { const w = this.W(b[0], b[1], b[2]); B.push([w.x, w.y, w.z, b[3] * q, b[4] * q, b[5] * q, i.r + (b[6] ?? 0)]); }; for (const b of N.casca) add(b); for (const b of o.caixas) add(b); if (!C.lar) add([C.p.xk, N.y - 0.1, C.p.zk - 0.11, CAB.v + 0.05, 0.1, 0.115, 0]);
    for (const m of o.moveis) { const w = this.W(m.x, m.y, m.z), n = this.props.alloc(m.n, m.c1, m.c2, 46); if (n < 0) continue; if (m.sx) this.props.put(n, M.makeRotationY(i.r + m.r).scale(V.set(q * m.s * m.sx, q * m.s, q * m.s)).setPosition(w.x, w.y, w.z)); else this.props.set(n, w.x, w.y, w.z, i.r + m.r, q * m.s); this.pecas.push(n); if (m.livre) continue; const c = Math.cos(m.r), s = Math.sin(m.r); for (const [cx, cy, cz, hx, hy, hz, yaw] of PREFABS[m.n]?.col ?? []) { const e = m.sx ?? 1; add([m.x + (cx * e * c + cz * s) * m.s, m.y + cy * m.s, m.z + (-cx * e * s + cz * c) * m.s, hx * e * m.s, hy * m.s, hz * m.s, m.r + (yaw ?? 0)]); } }
    this.solo = P.bloco(B);
    if (!C.lar && this.moradia) mobiliar(N);
    else if (k === 1 && g.lay.imoveis.some(im => im.predio === C.i)) N.pontos = N.pontos.filter(e => e.a !== 'cama');
    if (!C.lar) { const w = this.W(C.p.xk, N.y + 1.05, C.p.zk - 0.075); this.folhaH = P.bloco([[w.x, w.y, w.z, (CAB.v + 0.05) * q, 1.05 * q, 0.035 * q, i.r]]); this.folhaH.setEnabled(this.em !== k || this.porta < 0.5); }
    if (N.vidraca) { const v = N.vidraca, e = this.W(v[0], v[1], v[2]); this.lente = P.bloco([[e.x, e.y, e.z, v[3] * q, v[4] * q, v[5] * q, i.r]], undefined, LAYER.lente); }
    for (const d of o.portas) this.folhas.push({ d, n: this.props.alloc(d.n, d.c1, d.c2, 60), k: 0 }); const [a, z0, b, z1] = N.sala, face = C.p.zc + C.p.d / 2 + (C.p.uso === 'firma' ? 1.5 : 0); if (nv) this.vagas = N.gente.map(() => null); if (nv) P.oco = null; else if (k <= 0) { const m = this.W((a + b) / 2, N.y + N.h / 2, (z0 - 2.4 + face) / 2); P.oco = { ...m, c: this.c, s: this.s, hx: ((b - a) / 2 + 0.05) * q, hy: (N.h / 2 + 2.2) * q, hz: ((face - z0 + 2.4) / 2) * q }; } else P.oco = null; this.furos();
    if (this.malha) { const e = i.s, X = M.set(this.c * e, 0, this.s * e, i.x, 0, e, 0, i.y, -this.s * e, 0, this.c * e, i.z, 0, 0, 0, 1); this.malha.geometry = o.malha(); const v = o.vidros(); if (v) this.vidro!.geometry = v; this.letras!.geometry = this.placas!.malha(o.placas); this.malha.visible = this.letras!.visible = true; this.vidro!.visible = !!v; for (const m of [this.malha, this.vidro!, this.letras!]) { m.matrix.copy(X); m.matrixWorldNeedsUpdate = true; } }
    if (N.academia) this.vestiario.preparar();
    this.vazio = 3; this.caixaDeLuz(); this.folhasVao(0);
  }
  private chega(papel: Papel, x: number, y: number, z: number, r: number, loop: Loop): Person | null {
    const g = this.g; if (g.crowd.left < 6) return null; const w = this.W(x, y, z), L = GENTE[papel], id = L.length ? g.pick(L) : someone(zoneOf(district(this.casa!.i.x, this.casa!.i.z)), g.rnd), p = g.person(id, w.x, w.y, w.z, this.casa!.i.r + r, papel === 'zefa' ? {} : { ...outfit(id, g.rnd), ...FARDA[papel] }); const d = g.peds?.add(p); if (d) { d.st = 'parado'; d.loop = loop; d.stay = true; d.t = 1e6; } p.an.loop = loop; p.an.ease(0); p.name = papel; p.andar = w.y; this.gente.push(p); return p;
  }
  /** Life on the ship: the deck one stands on is the one that is built, and its people are there only where somebody can see them. */
  private aBordo(dt: number, q: Vec) {
    const g = this.g, N = this.nivel; if (this.vazio > 0) this.vazio--; if (this.fase !== 'anda' && !this.cabine) { let k = 0; for (let n = 0; n < 6; n++) if (q.y > this.planta.y(n) - 0.55) k = n; const nada = g.player.walker.p; if (g.sea.tanque(nada.x, nada.y, nada.z)) k = 4; /* half way up the stairs the next deck takes over */ const d = q.y - this.planta.y(k), go = k === N.k ? k : N.k < k ? (d > -0.5 ? k : N.k) : k; const alvo = go === N.k && N.k < 5 && this.escadaria(q) && q.y > (this.planta.y(N.k) + this.planta.y(N.k + 1)) / 2 - 0.1 ? N.k + 1 : go < N.k && this.escadaria(q) && q.y > (this.planta.y(N.k) + this.planta.y(N.k - 1)) / 2 - 0.3 ? N.k : go; if (alvo !== N.k) { this.monta(alvo); return; } }
    if (this.vazio > 0 || (this.vagaT -= dt) > 0) return; this.vagaT = 0.25; const q0 = this.salaDe(q), L = N.gente.map((e, n) => { const w = this.W(e.x, e.y, e.z), s = this.salaDe(e); /* those of the same room before those behind a wall */ return { n, d: Math.hypot(w.x - g.player.x, w.z - g.player.z) + (s === q0 || !s || !q0 || (s[0] < q0[2] && s[2] > q0[0] && s[1] < q0[3] && s[3] > q0[1]) ? 0 : 12) }; }).sort((a, b) => a.d - b.d); let novos = 0;
    L.forEach(({ n, d }, i) => { const p = this.vagas[n]; if (p && (d > GENTE_VAI || i >= GENTE_N + 6)) { this.vagas[n] = null; this.gente.splice(this.gente.indexOf(p), 1); g.dismiss(p); } });
    for (let i = 0; i < Math.min(GENTE_N, L.length) && novos < 3; i++) {
      const { n, d } = L[i], e = N.gente[n];
      if (this.vagas[n] || d > GENTE_VEM) continue;
      const novo = this.chega(e.papel, e.x, e.y, e.z, e.r, e.loop as Loop);
      if (!novo) break;
      this.vagas[n] = novo; novos++;
      if (e.papel !== 'pianista') animarABordo(novo, N, n);
    }
  }
  /** In one of the two stair wells of the ship. */
  private escadaria(q: Vec): boolean { return q.z > 5.8 && q.z < 9.4 && ((q.x < -24.2 && q.x > -29.8) || (q.x > 26.2 && q.x < 31.8)); }
  /** The room of the open level that a point lies in. */
  private salaDe(d: Vec, m = 0.2): number[] | null { for (const s of this.nivel.salas ?? []) if (d.x > s[0] - m && d.x < s[2] + m && d.z > s[1] - m && d.z < s[3] + m && d.y > s[4] - 0.6 && d.y < s[4] + s[5] + 0.3) return s; return null; }
  /** What is cut out of the building for this storey. */
  private furos() { if (this.casa === this.navio) { (U.uHoQ.value as Float32Array).fill(0); return; } const A = U.uHoP.value as Float32Array, B = U.uHoQ.value as Float32Array, q = this.casa!.i.s; B.fill(0); this.nivel.furos.slice(0, 2).forEach((f, n) => { const w = this.W((f[0] + f[1]) / 2, (f[2] + f[3]) / 2, (f[4] + f[5]) / 2); A.set([w.x, w.y, w.z, this.c], n * 4); B.set([((f[1] - f[0]) / 2) * q, ((f[3] - f[2]) / 2) * q, ((f[5] - f[4]) / 2) * q, this.s], n * 4); }); }
  /** Where the light of the rooms rules instead of the sky; on the move that is only the shaft. */
  private caixaDeLuz() { const N = this.nivel, p = this.casa!.p, q = this.casa!.i.s, go = this.fase === 'anda'; if (this.casa === this.navio && !go) { this.luzDoConves(); return; } const [a, z0, b, z1] = N.sala, X0 = Math.min(go ? 1e9 : a, p.xk - 1.95) - 0.1, X1 = Math.max(go ? -1e9 : b, p.xk + 1.95) + 0.1, Z0 = Math.min(go ? 1e9 : z0, this.casa!.lar ? z0 : p.zk - 3.35) - 0.05, Z1 = go || N.k > p.n ? p.zk - 0.015 : z1 + 0.09, Y0 = go ? -1 : N.k > 0 ? N.y - 0.35 : -1.5, Y1 = go ? teto(p) + 4 : N.y + N.h + 0.35, w = this.W((X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2); (U.uInP.value as Vector4).set(w.x, w.y, w.z, this.c); (U.uInQ.value as Vector4).set(((X1 - X0) / 2) * q, ((Y1 - Y0) / 2) * q, ((Z1 - Z0) / 2) * q, this.s); }

  /** On the ship the light box covers the closed part of the deck; of the two houses on the pool deck, the one the camera is nearer to. */
  private luzDoConves() {
    const k = this.nivel.k, y = this.nivel.y, u = this.L(this.g.cam.pos).x, X = k === 4 ? (u < 1 ? [-58, -23.95] : [26, 84]) : k === 5 ? (u < -35 ? [-52.9, -40] : u < 1 ? [-29.7, -24.35] : [26.35, 31.7]) : [-58, 84], m = [12.75, 10.92, 10.36, 11.36, 12.12, k === 5 && u < -35 ? 12.36 : 0][k], Z = m ? [-m, m] : [5.95, 9.25], y0 = k === 0 ? 1.9 : k === 1 ? 4.1 : y - 0.3, y1 = k === 0 ? 10.4 : k === 5 ? y + 3.3 : y + this.nivel.h + 0.35, w = this.W((X[0] + X[1]) / 2, (y0 + y1) / 2, (Z[0] + Z[1]) / 2); (U.uInP.value as Vector4).set(w.x, w.y, w.z, this.c); (U.uInQ.value as Vector4).set((X[1] - X[0]) / 2, (y1 - y0) / 2, (Z[1] - Z[0]) / 2, this.s);
  }

  // ---- no electricity
  /** This building is in the dark part of town. */
  get escuro(): boolean { return !!this.casa && this.casa !== this.navio && this.g.apagao.escuro(this.casa.x, this.casa.z); }
  private negado() { const g = this.g; g.audio?.at('elev_botao', g.player.x, g.player.y + 1.1, g.player.z, 0.35); g.hud?.toast(T('O elevador está sem luz', 'The lift has no power', 'El ascensor está sin luz'), T('Vá pela escada, ou ligue para a ELEN.', 'Take the stairs, or call ELEN.', 'Usa la escalera, o llama a ELEN.'), 'raio'); }
  /** The power fails: a cabin on its way stops at the storey it is passing. */
  semLuz() { if (!this.casa || !this.escuro || this.fase !== 'anda') return; const p = this.planta, i = this.casa.i, y = (this.y - i.y) / i.s, up = this.destino > this.em; let k = this.destino; for (let n = 0; n <= p.topo; n++) { const e = p.y(n) - y; if (up ? e > 1.2 && n < k : e < -1.2 && n > k) k = n; } if (this.cabine) this.g.papo.say([SEM_LUZ], { elevador: null }); if (k === this.destino) return; this.destino = k; if (this.cabine) { this.monta(k); this.caixaDeLuz(); } }
  /** Up or down on foot: twelve steps, a landing, twelve steps. */
  escada(k: number) {
    const g = this.g, P = g.player, C = this.casa; if (!C) return; k = clamp(Math.round(k), 0, this.planta.topo); const n = Math.abs(k - this.nivel.k); if (!n) return; P.busy = 1.9; g.hud?.fade(1, 0.45); const pas = (i: number) => g.combat.after(0.35 + i * 0.24, () => g.audio?.step('concreto', P.x, P.y, P.z, 0.7)); for (let i = 0; i < 5; i++) pas(i);
    g.combat.after(0.7, () => { if (this.casa !== C) return; this.monta(k); const w = this.W(C.p.xk - 0.75, this.nivel.y, C.p.zk + 0.9), par = g.par; P.walker.place(w.x, w.y + 0.05, w.z, C.i.r); if (par && !par.away && !par.stay && !par.p.auto && !par.p.down) { const o = this.W(C.p.xk + 0.75, this.nivel.y, C.p.zk + 0.9); par.beside(o.x, o.y + 0.02, o.z, C.i.r); } g.env.setTime(g.env.time + n * 0.012); g.hud?.fade(0, 0.8); if (n > 5) g.hud?.toast(tr(T('{n} andares de escada', '{n} floors on foot', '{n} pisos por la escalera'), { n }), T('A academia saiu de graça.', 'Free workout.', 'Gimnasio gratis.'), 'raio'); });
  }

  // ---- the lift
  /** The button in the hall. */
  chama() { if (!this.casa || this.fase === 'anda') return; if (this.escuro) { this.negado(); return; } this.g.audio?.at('elev_botao', this.g.player.x, this.g.player.y + 1.1, this.g.player.z, 0.5); if (this.em === this.nivel.k) { if (this.porta < 1) this.fase = 'abre'; this.esperaT = 0; return; } this.destino = this.nivel.k; this.fase = this.porta > 0 ? 'fecha' : 'anda'; }
  /** A button in the cabin. */
  vai(k: number) { if (!this.casa || this.fase === 'anda') return; if (this.escuro) { this.negado(); return; } k = clamp(Math.round(k), 0, this.planta.topo); this.g.audio?.at('elev_botao', this.g.player.x, this.g.player.y + 1.1, this.g.player.z, 0.5); if (k === this.em) { this.fase = 'abre'; return; } this.destino = k; this.fase = 'fecha'; this.pT = 0; const g = this.g, q = g.par; if (q && !q.stay && !q.away && !q.p.auto && !q.p.down && Math.hypot(q.p.p.x - g.player.x, q.p.p.z - g.player.z) < 9 && Math.abs(q.p.p.y - g.player.y) < 1.5) { const c = this.casa.p, w = this.W(c.xk + (this.L(g.player.pos).x > c.xk ? -0.48 : 0.48), 0, c.zk - CAB.r - 0.36); q.posto = { x: w.x, z: w.z, yaw: this.casa.i.r }; } }
  /** Label of the storey the cabin is passing. */
  get visor(): string { if (!this.casa) return ''; const y = (this.y - this.casa.i.y) / this.casa.i.s, p = this.planta; let b = 0, d = 1e9; for (let k = 0; k <= p.topo; k++) { const e = Math.abs(p.y(k) - y); if (e < d) { d = e; b = k; } } return p.rotulo(b); }
  pre(h: number) {
    this.yy = this.y; this.plataforma.y = this.y; if (this.fase !== 'anda' || !this.casa) { this.v = 0; this.plataforma.v = 0; return; } const goal = this.W(0, this.planta.y(this.destino), 0).y, d = goal - this.y, vm = this.casa.p.v, a = vm > 4 ? 1.7 : 1.15, want = Math.sign(d) * Math.min(vm, Math.sqrt(2 * a * 0.92 * Math.abs(d)) + 0.02); this.v += clamp(want - this.v, -a * h * 1.25, a * h); let s = this.v * h; if (Math.abs(d) < 0.006 || Math.sign(d - s) !== Math.sign(d)) { s = d; this.v = 0; } this.y += s; this.plataforma.v = s / h; this.plataforma.y = this.y; const t = this.corpo!.translation(); this.corpo!.setNextKinematicTranslation({ x: t.x, y: this.y, z: t.z }); if (Math.abs(goal - this.y) < 1e-5) this.chegou();
  }
  private chegou() { const g = this.g, w = this.W(this.casa!.p.xk, 0, this.casa!.p.zk); this.em = this.destino; this.v = 0; this.fase = 'abre'; this.esperaT = 0; g.audio?.at('elev_ding', w.x, this.y + 2, w.z, 0.6, 1, 34); this.caixaDeLuz(); if (this.cabine && this.casa !== this.navio && (this.em === 0 || this.em === this.planta.topo)) g.papo.say([this.em ? AVISO.topo : AVISO.terreo], { elevador: null }); }
  /** Everyone in the cabin goes along with it; called between physics and drawing. */
  leva() {
    this.recital?.pose(); this.descanso.pose(); this.treino.pose(); this.salao.pose(); this.vestiario.atualizar();
    if (this.casa?.lar) return;
    const g = this.g; if (!this.casa) return; const W = g.player.walker, on = this.cabine; W.plataforma = on ? this.plataforma : null; const y = lerp(this.yy, this.y, g.phys.alpha), i = this.casa.i, p = this.casa.p, c = this.W(p.xk, 0, p.zk - CAB.r); if (this.fase === 'anda') for (const q of [...(g.par && !g.par.away ? [g.par.p] : []), ...this.gente]) if (!q.gone && !q.down && Math.hypot(q.p.x - c.x, q.p.z - c.z) < 1.15 * i.s && Math.abs(q.p.y - y) < 1.4) q.p.y = y;
    this.props.set(this.cab, c.x, y, c.z, i.r, i.s); const e = smooth(0, 1, this.porta) * (2 * CAB.v - 0.42), ly = this.W(0, this.nivel.y, 0).y, here = this.em === this.nivel.k && this.fase !== 'anda' ? 1 : 0; [-1, 1].forEach((s, n) => { const a = this.W(p.xk + s * (0.255 + e), 0, p.zk - 0.17), b = this.W(p.xk + s * (0.255 + e * here), 0, p.zk - 0.085); this.props.set(this.fc[n], a.x, y, a.z, i.r, i.s * 0.99); this.props.set(this.fh[n], b.x, ly, b.z, i.r, i.s * 0.99); }); if (this.visores.length) { this.mostra(); const put = (m: Mesh, x: number, yy: number, z: number, f: number) => { const w = this.W(x, 0, z), e = i.s; m.matrix.set(this.c * e * f, 0, this.s * e * f, w.x, 0, e, 0, yy, -this.s * e * f, 0, this.c * e * f, w.z, 0, 0, 0, 1); m.matrixWorldNeedsUpdate = true; m.visible = true; }; put(this.visores[0], p.xk, y + 2.205 * i.s, p.zk - CAB.r + CAB.d - 0.012, -1); put(this.visores[1], p.xk, ly + (CAB.porta + 0.2) * i.s, p.zk + 0.027, 1); }
  }
  private portasDoElevador(dt: number) {
    const g = this.g, w = this.W(this.casa!.p.xk, 0, this.casa!.p.zk), was = this.porta; this.pT += dt;
    if (this.fase === 'abre') { if (this.porta === 0) g.audio?.at('elev_porta', w.x, this.y + 1.2, w.z, 0.5, 1, 30); this.porta = Math.min(1, this.porta + dt / 1.15); if (this.porta === 1) { this.fase = 'parado'; this.esperaT = 0; if (g.par?.posto) g.par.posto = null; } }
    else if (this.fase === 'fecha') {
      const q = this.L(g.player.pos), z = this.casa!.p.zk, blocked = (v: Vec) => Math.abs(v.x - this.casa!.p.xk) < 0.62 && v.z > z - 0.42 && v.z < z + 0.34 && Math.abs(v.y - this.nivel.y) < 1.2, par = g.par, wait = par?.posto && !this.naCabine(this.L(par.p.p)); if (blocked(q) && !g.player.auto) { this.fase = 'abre'; this.destino = this.em; return; }
      if (wait && this.pT < 2.6) return; if (par?.posto && wait) { const o = this.W(this.casa!.p.xk, 0, z - CAB.r - 0.36); par.beside(o.x, this.y, o.z, this.casa!.i.r); } if (this.porta === 1) g.audio?.at('elev_porta', w.x, this.y + 1.2, w.z, 0.5, 0.94, 30); this.porta = Math.max(0, this.porta - dt / 1.15); if (this.porta === 0) { if (this.destino === this.em) this.fase = 'parado'; else this.parte(); }
    } else if (this.fase === 'parado' && this.porta > 0) { this.esperaT += dt; const q = this.L(g.player.pos), near = Math.abs(q.x - this.casa!.p.xk) < 1.6 && Math.abs(q.z - this.casa!.p.zk) < 1.9 && Math.abs(q.y - this.nivel.y) < 2; if (this.esperaT > 6 && !near) { this.fase = 'fecha'; this.destino = this.em; } }
    if ((was < 0.5) !== (this.porta < 0.5) || !this.folhaC!.isEnabled()) { const shut = this.porta < 0.5; this.folhaC!.setEnabled(shut); this.folhaH?.setEnabled(shut || this.em !== this.nivel.k); }
  }
  /** Doors shut: off it goes. With the player inside, the other storey is built while nobody can look. */
  private parte() {
    const g = this.g; this.fase = 'anda'; if (!this.cabine) { this.folhaH?.setEnabled(true); return; } const up = this.destino > this.em, par = g.par; if (par && !par.away && !par.p.auto && !this.naCabine(this.L(par.p.p)) && Math.hypot(par.p.p.x - g.player.x, par.p.p.z - g.player.z) < 60) par.hide(); this.monta(this.destino); this.caixaDeLuz(); g.papo.say([up ? AVISO.sobe : AVISO.desce], { elevador: null }); if (Math.abs(this.destino - this.em) > 3 && par && !par.away && this.naCabine(this.L(par.p.p)) && g.rnd() < 0.7 && !g.papo.falou('elevador')) g.papo.say(CONVERSAS[this.papoN++ % CONVERSAS.length]);
  }

  // ---- nobody is lost at sea
  /** last firm spot on board, whether that was the last ground touched at all, and time spent where nobody should be */ private firme: Vec | null = null; private aBordoJa = false; private caido = 0;
  /** Whoever ends up in the bilge, or in the water after a step or a blow on board, is brought back by the crew. */
  private salva(dt: number) {
    const g = this.g, P = g.player, W = P.walker, i = this.navio!.i; if (P.auto || !W.enabled || W.mode === 'preso' || W.mode === 'escalando') return; const p = W.p, c = Math.cos(i.r), s = Math.sin(i.r), dx = p.x - i.x, dz = p.z - i.z, z = -(dx * c - dz * s), x = dx * s + dz * c, y = p.y - i.y; if (Math.abs(z) > 125 || Math.abs(x) > 60) { this.aBordoJa = false; return; }
    const dentro = z > -92.9 && z < 92 && Math.abs(x) < meiaBoca(z, clamp(y, 0, 10.8)) + (y > 17 ? 1.8 : 0) - 0.05, rampa = x > 12 && x < 16.3 && Math.abs(z - 4) < 1.5 && y > 3; if (W.mode === 'chao') { if ((dentro && y > 2.05) || rampa) { this.aBordoJa = true; if (dentro && !this.cabine) this.firme = { x: p.x, y: p.y, z: p.z }; } else if (y > 1.9) this.aBordoJa = false; }
    const porao = dentro && y < 1.4 && y > -12, mar = W.mode === 'agua' && this.aBordoJa && !this.g.sea.tanque(p.x, p.y, p.z); this.caido = porao || mar ? this.caido + dt : 0; if (this.caido < (porao ? 0.12 : 1.5) || !this.firme) return; const f = this.firme; this.caido = -3;
    const volta = () => { P.warp(f.x, f.y + 0.05, f.z, W.yaw); const q = g.par; if (q && !q.away && !q.stay && !q.p.auto && !q.p.down) q.beside(f.x + 0.8, f.y + 0.02, f.z, W.yaw); }; if (porao) { volta(); return; } g.hud?.fade(1, 0.4); g.combat.after(0.6, () => { volta(); g.hud?.fade(0, 0.8); g.hud?.toast(T('Homem ao mar!', 'Man overboard!', '¡Hombre al agua!'), T('A tripulação te puxou de volta para o convés.', 'The crew pulled you back on deck.', 'La tripulación te subió de vuelta a cubierta.'), 'navio'); });
  }

  // ---- every frame
  update(dt: number) {
    if (this.entrada) {
      const { trajeto, ate } = this.entrada, p = this.g.player;
      if (p.script !== trajeto || this.g.time > ate || p.me.down || Math.hypot(p.x - trajeto.x, p.z - trajeto.z) < .19) {
        if ((!p.script || p.script === trajeto) && !p.me.down && this.g.time <= ate && this.entrada.fila.length) {
          const prox = this.entrada.fila.shift()!;
          trajeto.x = prox.x; trajeto.z = prox.z; p.script = trajeto;
        } else {
          if (!p.script || p.script === trajeto) { p.script = null; p.control = true; }
          this.entrada = null;
        }
      }
    }
    this.descanso.atualizar(dt);
    this.treino.atualizar(dt);
    if (this.navio) this.salva(dt);
    { const nv = this.navio, p = this.g.player.pos; if (nv && Math.hypot(p.x - nv.i.x, p.z - nv.i.z) < 260 && (this.obraT -= dt) < 0) { /* the decks of the ship are planned room by room while somebody comes near */ this.obraT = 0.07; (this.bordo ??= new PlantaNavio(nv.i.n, nv.p, nv.i.seed, nv.nome, nv.y0)).adianta(); } }
    const g = this.g, P = g.player; if ((this.t -= dt) <= 0) { this.t = 0.2; this.procura();
      if (this.casa?.lar?.id === ZEFA && !this.vazio) {
        const dona = this.gente.find(p => p.name === ZEFA);
        const emCena = g.people.some(p => p.id === ZEFA && p !== dona && !p.gone && !p.hidden);
        if (dona && emCena) { g.dismiss(dona); this.gente.splice(this.gente.indexOf(dona), 1); }
        if (!dona && !emCena) this.vazio = 1;
      }
     } if (!this.casa) return; const N = this.nivel, q = this.L(P.pos), ins = this.dentro; if (this.casa === this.navio) this.aBordo(dt, q); else if (this.vazio > 0 && Math.abs(q.y - N.y) < 7 && --this.vazio === 0) for (const e of N.gente) {
      if (e.papel === ZEFA && g.people.some(p => p.id === ZEFA && !p.gone && !p.hidden)) continue;
      this.chega(e.papel, e.x, e.y, e.z, e.r, e.loop as Loop);
    }
    this.dentroT = ins ? this.dentroT + dt : 0; if (this.corpo) this.portasDoElevador(dt); if (this.fase === 'anda' && this.v === 0 && this.em !== this.destino && Math.abs(this.W(0, this.planta.y(this.destino), 0).y - this.y) < 1e-4) this.chegou();
    // out on the street again: the ground floor comes back
    if (this.casa !== this.navio && !ins && !P.auto && N.k !== 0 && this.fase !== 'anda' && q.y < 3) { if ((this.foraT += dt) > 0.5) { this.foraT = 0; this.monta(0); } } else this.foraT = 0;
    if (this.lente && this.nivel.vidraca) this.lente.setEnabled(q.z < this.nivel.vidraca[2] + 0.02); if (ins && !P.auto) this.fala(q); this.folhasVao(dt); this.luz();
    const ab = this.abrigo, k = damp(5, dt); this.som.dentro += ((ab ? 1 : 0) - this.som.dentro) * k; this.som.motor += ((this.fase === 'anda' && Math.abs(P.y - this.y) < 30 ? (this.cabine ? 1 : 0.35) * sat(Math.abs(this.v) / 1.5) : 0) - this.som.motor) * k; this.som.musica += ((this.cabine ? 1 : ins && this.porta > 0.3 && Math.hypot(q.x - this.casa.p.xk, q.z - this.casa.p.zk) < 3 && Math.abs(q.y - N.y) < 2 ? 0.25 : 0) - this.som.musica) * k;
  }
  /** The building whose door is closest, while the player walks or drives slowly. */
  private procura() {
    const g = this.g, P = g.player, k = this.casa, p = P.pos, sp = P.auto ? P.auto.v.speedAbs : 0, nv = this.navio; if (nv && !P.me.down) { /* the ship is open as soon as somebody is on it or at the gangway, at whatever height they arrive */ const c = Math.cos(nv.i.r), s = Math.sin(nv.i.r), dx = p.x - nv.i.x, dz = p.z - nv.i.z, u = dx * c - dz * s, v = dx * s + dz * c, ali = Math.abs(u) < 104 && Math.abs(v) < 42 && p.y < 44 && sp < 16; if (k === nv) { if (Math.abs(u) > 118 || Math.abs(v) > 56 || p.y > 64) this.fecha(); else if (this.nivel.k >= 4) this.caixaDeLuz(); return; } if (ali && this.fase !== 'anda') { this.abre(nv); return; } } if (k) { const d = Math.hypot(k.x - p.x, k.z - p.z); if (this.dentro || (d < LONGE && Math.abs(p.y - k.i.y) < 60 && this.fase === 'anda')) return; if (d > LONGE || sp > 14 || p.y - k.i.y > teto(k.p) + 40) { this.fecha(); return; } let b = d - 5; let n: Casa | null = null; this.grid.near(p.x, p.z, PERTO, (c) => { if (!this.acessivel(c)) return; const e = Math.hypot(c.x - p.x, c.z - p.z); if (e < b && Math.abs(c.i.y + c.y0 - p.y) < 5) { b = e; n = c; } }); if (n) this.abre(n); return; }
    if (sp > 6 || P.me.down) return; let b = PERTO, n: Casa | null = null; this.grid.near(p.x, p.z, PERTO, (c) => { if (!this.acessivel(c)) return; const e = Math.hypot(c.x - p.x, c.z - p.z); if (e < b && Math.abs(c.i.y + c.y0 - p.y) < 5) { b = e; n = c; } }); if (n) this.abre(n);
  }
  /** The porter says hello once a day. */
  private fala(q: Vec) { const g = this.g, k = this.casa!, id = `${k.i.x | 0},${k.i.z | 0},${g.env.day}`; if (this.dentroT < 1 || this.nivel.k !== 0 || this.oi.has(id) || g.papo.talking || k.p.uso !== 'lar' || g.police?.level) return; const p = this.gente.find((e) => e.name === 'porteiro' && !e.gone && !e.down); if (!p) return; const d = Math.hypot(p.p.x - g.player.x, p.p.z - g.player.z); if (d > 4.2) return; this.oi.add(id); g.papo.say([PORTEIRO[Math.floor(g.rnd() * PORTEIRO.length)]], { porteiro: p }); g.hud?.toast(T('Edifício ' + k.nome, 'Edifício ' + k.nome, 'Edificio ' + k.nome), T('Chame o elevador para subir', 'Call the lift to go up', 'Llame al ascensor para subir'), 'lugar'); void q; }
  /** Doors that open for whoever comes close. */
  private folhasVao(dt: number) {
    const g = this.g, i = this.casa!.i, near = (x: number, z: number, r: number, y: number) => { const w = this.W(x, y, z); let b = Math.hypot(g.player.x - w.x, g.player.z - w.z) < r && Math.abs(g.player.y - w.y) < 2 && !g.player.auto; for (const p of g.people) if (!b && !p.gone && !p.auto && p.dist < 12 && Math.hypot(p.p.x - w.x, p.p.z - w.z) < r * 0.7 && Math.abs(p.p.y - w.y) < 1.5 && Math.hypot(p.v.x, p.v.z) > 0.2) b = true; return b; };
    for (const f of this.folhas) { const d = f.d; let k = 0; if (d.tipo !== 'trancada') { const open = near(d.mx, d.mz, d.tipo === 'corre' ? 2.5 : 1.45, d.y); const was = f.k; f.k = clamp(f.k + (open ? dt * (d.tipo === 'corre' ? 1.5 : 2.2) : -dt * 1.1), 0, 1); if (dt && was === 0 && f.k > 0 && (d.tipo === 'giro' || d.ate > 0)) { const w = this.W(d.mx, d.y + 1, d.mz); g.audio?.at(d.tipo === 'corre' ? 'porta_auto' : 'porta_casa', w.x, w.y, w.z, 0.45, 1, 32); } k = smooth(0, 1, f.k) * d.ate; } const c = Math.cos(d.r), s = Math.sin(d.r), w = this.W(d.x + (d.tipo === 'corre' ? c * k : 0), d.y, d.z - (d.tipo === 'corre' ? s * k : 0)); this.props.set(f.n, w.x, w.y, w.z, i.r + d.r + (d.tipo === 'giro' ? k : 0), i.s); }
  }
  /** Colour and strength of the light indoors: the eye gets used to it, so that it looks the same by day and by night. */
  private luz() {
    const g = this.g, E = g.env, r = g.apagao.claridade(this.casa!.x, this.casa!.z), e = (0.76 / Math.max(0.3, g.expo)) * r, dia = 1 - E.night, f = this.casa!.p.uso === 'firma' ? 0.8 : 0.35 + 0.25 * dia, c = [1, lerp(0.93, 0.985, f), lerp(0.8, 1, f)]; U.uInA.value.set(c[0] * e, c[1] * e, c[2] * e); if (!this.abrigo && !this.dentro && Math.hypot(this.casa!.x - g.player.x, this.casa!.z - g.player.z) > 14) return; const p = g.player.pos, L = this.nivel.o.lampadas.map((l) => { const w = this.W(l.x, l.y, l.z); return { l, w, d: (w.x - p.x) ** 2 + (w.y - p.y) ** 2 * 3 + (w.z - p.z) ** 2 }; }).sort((a, b) => a.d - b.d).slice(0, 4), k = r < 1 ? 0 : 1.5 * e; if (r < 1) { /* the emergency lamp over the lift */ const w = this.W(this.casa!.p.xk, this.nivel.y + this.nivel.h - 0.35, this.casa!.p.zk + 0.5), v = 0.5 / Math.max(0.3, g.expo); g.fx.light(w.x, w.y, w.z, 7, v * 0.9, v, v * 1.1, 3); } if (k) for (const { l, w } of L) g.fx.light(w.x, w.y, w.z, 4.6, l.c[0] * k * l.k, l.c[1] * k * l.k, l.c[2] * k * l.k, 0.6); if (this.cabine && k) { const w = this.W(this.casa!.p.xk, 0, this.casa!.p.zk - CAB.r); g.fx.light(w.x, this.y + 2.1, w.z, 3.4, 2 * e, 1.85 * e, 1.6 * e, 9); }
  }

  // ---- things to do
  /** What the action key does here. */
  offer(): { name: Txt | null; use: () => void; alt: { name: Txt; use: () => void } | null } | null {
    if (this.descanso.uso) return this.descanso.oferta();
    if (this.treino.serie) return this.treino.oferta();
    const g = this.g, P = g.player; if (!this.casa || P.auto || P.me.down || !P.control || P.locked || g.cam.free || this.fase === 'anda' || P.walker.mode !== 'chao') return null; const q = this.L(P.pos), p = this.casa.p, N = this.nivel, o = (name: Txt, use: () => void) => ({ name, use, alt: null }); if (this.cabine && this.escuro) return this.porta > 0.9 ? null : o(T('Abrir a porta', 'Open the door', 'Abrir la puerta'), () => { this.fase = 'abre'; }); if (this.cabine) return this.fase === 'fecha' && this.destino !== this.em ? null : o(T('Escolher o andar', 'Choose a floor', 'Elegir el piso'), () => g.hud?.open('elevador')); if (Math.abs(q.y - N.y) > 1.5) return null;
    if (this.corpo && this.escuro && Math.abs(q.x - p.xk) < 1.5 && q.z > p.zk && q.z < p.zk + 1.6) return o(T('Ir pela escada', 'Take the stairs', 'Ir por la escalera'), () => g.hud?.open('escada'));
    if (this.corpo && Math.abs(q.x - p.xk) < 1 && q.z > p.zk && q.z < p.zk + 1.25 && !(this.em === N.k && this.porta > 0.6)) return this.destino === N.k && this.em !== N.k && this.v !== 0 ? null : o(T('Chamar o elevador', 'Call the lift', 'Llamar al ascensor'), () => this.chama());
    let b: Ponto | null = null, bd = Infinity;
    for (const e of N.pontos) {
      const d = Math.hypot(e.x - q.x, e.z - q.z);
      if (d < bd && d < (e.raio ?? 1.05)) { bd = d; b = e; }
    }
    if (!b) return null; const e: Ponto = b; return this.podem(e.a) ? o(VERBO[e.a], () => this.usa(e)) : null;
  }
  private podem(a: Acao): boolean { const g = this.g, P = g.player; if (a === 'manicure' && P.me.id !== 'teo') return false; return (aparelho(a) || a === 'vestiario' || a === 'cabelo' || a === 'manicure' || a === 'televisao' || a === 'armario' || a === 'balcaoZefa') ? !g.dir?.run && !g.police?.level && !(P.busy > 0) : a === 'campainha' ? !g.papo.talking : a === 'paraquedas' ? !P.chute : a === 'cama' ? !g.dir?.run && !g.police?.level : a === 'cafe' || a === 'agua' ? P.me.hp < P.me.max : !g.police?.level && !(P.busy > 0); }
  private usa(e: Ponto) {
    const g = this.g, P = g.player, m = P.me, w = this.W(e.x, e.y + 1, e.z);
    if (e.a === 'vestiario') { this.vestiario.trocar(); return; }
    if (e.a === 'cabelo' || e.a === 'manicure') { this.salao.abrir(e); return; }
    if (aparelho(e.a)) { this.treino.iniciar(e); return; }
    if (e.a === 'compras' && g.dir) { g.hud?.open('loja', mercado(g)); return; }
    if (e.a === 'balcaoZefa' && g.dir) { g.hud?.open('loja', bar(g, g.dir, true)); return; }
    if (e.a === 'armario' && g.dir) { g.hud?.open('loja', roupas(g, g.dir, true)); return; }
    if (e.a === 'televisao' || (e.a === 'cama' && this.moradia)) { this.descanso.iniciar(e); return; }
    if (abordo(g, e.a, w)) return; if (e.a === 'campainha') { g.audio?.at('campainha_casa', w.x, w.y, w.z, 0.7); m.an.play('porta'); g.combat.after(1.3, () => { if (this.casa) { const l = RESPOSTAS[Math.floor(g.rnd() * RESPOSTAS.length)]; g.papo.say([l], { [l[0]]: null }); } }); return; }
    if (e.a === 'paraquedas') { P.chute = true; g.audio?.at('pega', w.x, w.y, w.z, 0.8); g.hud?.toast(T('Paraquedas', 'Parachute', 'Paracaídas'), T('Pule do prédio e abra no ar', 'Jump off the building and open it in the air', 'Salta del edificio y ábrelo en el aire'), 'lugar'); return; }
    if (e.a === 'cama') { g.hud?.fade(1, 0.6); P.busy = 1.6; g.combat.after(0.9, () => { g.env.setTime(g.env.time + 8); m.hp = m.max; g.dir?.store(false); g.hud?.fade(0, 1.4); }); return; }
    m.hp = Math.min(m.max, m.hp + (e.a === 'cafe' ? 25 : 12)); m.an.play('porta'); g.audio?.at(e.a === 'cafe' ? 'cafe' : 'agua_copo', w.x, w.y, w.z, 0.8);
  }
  /** The mirror at the back of the cabin: whoever is in there stands behind the glass once more, as long as the camera is on this side of it. */
  private espelho() {
    const g = this.g, p = this.casa!.p, i = this.casa!.i, zm = p.zk - CAB.r - CAB.d + 0.012, c = this.L(g.cam.pos), on = c.z > zm + 0.02 && c.z < zm + 5 && Math.abs(c.x - p.xk) < 2.6 && Math.abs(c.y - (this.y - i.y) / i.s) < 3.5 && (this.cabine || this.porta > 0.05); if (!on) { for (const n of [this.cabE, ...this.fe]) this.props.hide(n); g.crowd.espelha([]); return; }
    const y = lerp(this.yy, this.y, g.phys.alpha), w = this.W(p.xk, 0, zm), nx = this.s, nz = this.c; U.uEsp.value.set(nx, 0, nz, w.x * nx + w.z * nz); const at = this.W(p.xk, 0, 2 * zm - (p.zk - CAB.r)); this.props.set(this.cabE, at.x, y, at.z, i.r, i.s); const e = smooth(0, 1, this.porta) * (2 * CAB.v - 0.42); [-1, 1].forEach((s, n) => { const q = this.W(p.xk + s * (0.255 + e), 0, 2 * zm - (p.zk - 0.17)); this.props.set(this.fe[n], q.x, y, q.z, i.r, i.s * 0.99); });
    const L: number[] = [], add = (q: Person | null | undefined) => { if (q && !q.gone && q.slot >= 0 && (q === g.player.me || !q.hidden) && this.naCabine(this.L(q.p)) && L.length < 4) L.push(q.slot); }; add(g.player.me); if (!g.par?.away) add(g.par?.p); for (const q of this.gente) add(q); g.crowd.espelha(L);
  }
  touch() { if (this.corpo) this.espelho(); this.props.touch(); }
}
const VERBO: Record<Acao, Txt> = {
  vestiario: T('Trocar roupa de treino', 'Change gym outfit', 'Cambiar ropa de entrenamiento'),
  compras: T('Fazer compras', 'Go shopping', 'Hacer compras'),
  esteira: T('Correr na esteira', 'Run on the treadmill', 'Correr en la cinta'),
  bici_e: T('Pedalar', 'Ride the exercise bike', 'Pedalear'),
  halteres: T('Treinar com halteres', 'Lift dumbbells', 'Entrenar con mancuernas'),
  cabelo: T('Cortar o cabelo', 'Get a haircut', 'Cortarse el pelo'),
  manicure: T('Fazer as unhas', 'Get a manicure', 'Hacerse la manicura'),
  balcaoZefa: T('Fazer o pedido', 'Order food', 'Hacer el pedido'),
  armario: T('Trocar de roupa', 'Change clothes', 'Cambiarse de ropa'),
  televisao: T('Assistir à TV', 'Watch TV', 'Ver televisión'),
  cafe: T('Tomar um cafezinho', 'Have a coffee', 'Tomar un cafecito'), agua: T('Beber água', 'Drink some water', 'Beber agua'), cama: T('Dormir um pouco', 'Get some sleep', 'Dormir un poco'), campainha: T('Tocar a campainha', 'Ring the bell', 'Tocar el timbre'), paraquedas: T('Pegar o paraquedas', 'Take the parachute', 'Tomar el paracaídas'),
  piano: T('Tocar piano', 'Play piano', 'Tocar el piano'), karaoke: T('Cantar no karaokê', 'Sing karaoke', 'Cantar en el karaoke'),
  prato: T('Ver o cardápio', 'See the menu', 'Ver el menú'), drinque: T('Pedir no bar', 'Order at the bar', 'Pedir en el bar'), fliper: T('Jogar uma ficha', 'Play a round', 'Jugar una ficha'), cantar: T('Cantar uma', 'Sing a song', 'Cantar una'), massagem: T('Fazer uma massagem', 'Get a massage', 'Recibir un masaje'), roupas: T('Ver as roupas', 'See the clothes', 'Ver la ropa'), lembranca: T('Ver as lembranças', 'See the souvenirs', 'Ver los recuerdos'), viagem: T('Escolher um destino', 'Choose a destination', 'Elegir un destino'), leme: T('Tocar a buzina do navio', 'Sound the ship’s horn', 'Tocar la bocina del barco') };
