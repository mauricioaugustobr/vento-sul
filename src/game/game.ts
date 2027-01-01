// Ties everything together: the simulated city, whoever lives in it, the camera and what gets drawn. Also runs without a screen for the tests.
import { Mundo } from './mundo.ts';
import { PerspectiveCamera, Vector2, Vector3 } from 'three';
import { Arsenal } from '../actors/arsenal.ts';
import { Empina, PIPAS } from './empina.ts';
import { GUNS, ORDER } from './weapons.ts';
import { Combat } from '../actors/combat.ts';
import { Auto, type Role } from '../actors/auto.ts';
import { Peds } from '../actors/peds.ts';
import { Contatos } from '../actors/contato.ts';
import { Solto } from '../actors/solto.ts';
import { Rodas } from '../actors/roda.ts';
import { Person } from '../actors/person.ts';
import { B as Bone } from '../actors/rig.ts';
import type { Par } from './par.ts';
import { Player } from '../actors/player.ts';
import type { Fighter } from '../actors/fighter.ts';
import { Police } from '../actors/police.ts';
import { Traffic } from '../actors/traffic.ts';
import type { Assets } from '../core/assets.ts';
import type { Audio } from '../core/audio.ts';
import type { Input } from '../core/input.ts';
import { clamp, lerp, sat } from '../core/math.ts';
import type { Look as Preset, Settings } from '../core/settings.ts';
import { Crowd, type Outfit } from '../gfx/crowd.ts';
import { Guarda } from '../gfx/guarda.ts';
import { Fleet, painel } from '../gfx/fleet.ts';
import type { Car } from '../physics/car.ts';
import { Contact } from '../gfx/contact.ts';
import { Fx } from '../gfx/fx.ts';
import { LOD } from '../gfx/batch.ts';
import { U, mats } from '../gfx/materials.ts';
import { Bracadas, waterlines } from '../gfx/mar.ts';
import { Beacon } from '../gfx/beacon.ts';
import type { Pipeline } from '../gfx/pipeline.ts';
import { Props } from '../gfx/props.ts';
import { Debris, STUFF, type Piece } from '../physics/debris.ts';
import { MODEL } from '../physics/specs.ts';
import { Vehicle, type Crash } from '../physics/vehicle.ts';
import { LAYER, Phys, mask, type Vec } from '../physics/world.ts';
import { Env } from '../world/env.ts';
import { PREFABS, type Inst, type Layout } from '../world/layout.ts';
import type { RoadNet } from '../world/roads.ts';
import { Sea } from '../world/sea.ts';
import type { Terrain } from '../world/terrain.ts';
import { LOOSE, type WorldView } from '../world/view.ts';
import type { Hud } from '../ui/hud.ts';
import { Cam } from './camera.ts';
import type { Director } from './director.ts';
import { Apagao } from './apagao.ts';
import { Tempestade } from './tempestade.ts';
import { VooLivre } from './voolivre.ts';
import { Entregas } from './entregas.ts';
import { Escadas } from './escada.ts';
import { Frota } from './frota.ts';
import { Juvenal } from './juvenal.ts';
import { Caes } from './caramelo.ts';
import { Papo } from './papo.ts';
import { CIDADE } from '../world/map.ts';
import { Trem } from './trem.ts';
import { Bichos } from './bichos.ts';
import { Brinquedos } from './brinquedos.ts';
import { futebol, type Futebol } from './gol.ts';
import { dancas, type Dancas } from './danca.ts';
import { Lancamento } from './foguete.ts';
import { BarcoDeFogo } from './barcofogo.ts';
import { Quadrilha } from './quadrilha.ts';
import { Mercado } from './mercado.ts';
import { Salas } from './salas.ts';
import { Anuncios } from './anuncios.ts';
import { Upa } from './upa.ts';
import { Aurora } from './aurora.ts';
import { Teleferico } from './teleferico.ts';
import { Predios } from './predios.ts';
import { Voos } from './voos.ts';

export type Crime = 'tiro' | 'agressao' | 'morte' | 'atropelamento' | 'roubo' | 'vandalismo' | 'explosao' | 'ameaca' | 'batida' | 'policial' | 'invasao' | 'velocidade';
export interface World { net: RoadNet; ter: Terrain; lay: Layout; view: WorldView; assets: Assets }
export const THINGS = new Set([...Object.keys(STUFF), 'expo_b', 'porta_gb', ...ORDER.map((k) => GUNS[k].prop), 'chave', 'celular', 'lanterna_m', 'sacola', 'carretilha', 'guaravila', 'jesuino', ...PIPAS.map((q) => q.m), 'drive', 'paraquedas', 'velame_br', 'velame_calcadao', 'velame_bandeirinhas', 'velame_onca', 'velame_frevo', 'velame_chao', 'asa_delta', 'urubu', 'alvo', 'caixa_ceu', 'bondinho', 'rampa', 'gerador', 'servidor', 'antena', 'bandeira', 'canoa', 'barraca', 'boia', 'pacote', 'cavalete', 'container', 'pallet', 'biruta', 'cadeira', 'guardasol', 'vaso', 'escada_b', 'escada_v', 'maria_f', 'vagao', 'diesel_p', 'vagao_p', 'garca_v', 'tuiuiu_v', 'arara_v', 'asa_e', 'asa_d', 'guara_v', 'asa_ge', 'asa_gd', 'boi_m', 'boi_n', 'boi_o', 'eolica_h', 'altar_c', 'jacare', 'boto_v', 'cad_t', 'cabo_t', 'gond_g', 'bonde_a', 'bonde_b', 'bonec_a', 'bonec_b', 'bonec_c', 'bonec_d', 'sombr_p', 'mangaf_nz', 'quati', 'gralha_v', 'asa_ze', 'asa_zd'].filter((n) => n in PREFABS));
/** Everything that moves in the city of the day: what the whole game uses and the carriages, boats, dancers, fruit and cable cars that only this city has. */
export const moveis = (lay: Layout): Set<string> => new Set([...THINGS, ...[CIDADE.trem, ...(CIDADE.trens ?? [])].flatMap((q) => q?.carros ?? []), ...(CIDADE.bichos ?? []).flatMap((q) => [...(q.quem ?? []), ...(q.ave ?? [])]), ...(CIDADE.brinquedos ?? []).flatMap((q) => (q.tipo === 'montanha' ? q.carros : q.tipo === 'roda' ? [q.aro, q.gondola] : q.areia ? [q.areia] : [])), ...(CIDADE.mangas ? [CIDADE.mangas[1]] : []), ...(CIDADE.quatis?.quem ? [CIDADE.quatis.quem] : []), ...(CIDADE.foguete ? [CIDADE.foguete.modelo] : []), ...(CIDADE.mercado ? ['carr_gb', 'carr_gc'] : []), ...(CIDADE.caravanas ?? []).flatMap((q) => q.quem), ...(CIDADE.pesca ? ['tarr_b'] : []), ...lay.figuras.flatMap((f) => [f.chapeu ?? '', f.veste ?? '']), ...(CIDADE.fogo ? [CIDADE.fogo.modelo] : []), lay.cabo?.modelo ?? ''].filter((n) => n in PREFABS));
const A: Vec = { x: 0, y: 0, z: 0 }, B: Vec = { x: 0, y: 0, z: 0 };

export class Game {
  set: Settings; input: Input; net: RoadNet; ter: Terrain; lay: Layout; view: WorldView; sea: Sea; env: Env; phys!: Phys; debris!: Debris; pipe: Pipeline | null; crowd: Crowd; /** the clothes of the couple */ guarda: Guarda; fleet: Fleet; props: Props; fx: Fx; cam: Cam; combat!: Combat; arsenal!: Arsenal; player!: Player; preset: Preset;
  people: Person[] = []; autos: Auto[] = []; fighters: Fighter[] = []; private byVehicle = new Map<Vehicle, Auto>(); /** who is to blame for the damage of a vehicle */ blame = new Map<Auto, Person>(); eye: Vec = { x: 0, y: 0, z: 0 }; time = 0; frame = 0; speed = 1; /** loudness of the storm sirens around the city, 0..1 */ siren = 0; paused = false; seed = 20261222; private frustum = new Vector3();
  audio: Audio | null = null; hud: Hud | null = null; traffic: Traffic | null = null; peds: Peds | null = null; police: Police | null = null; dir: Director | null = null; escadas!: Escadas; papo!: Papo; /** who talks to whom */ rodas!: Rodas; /** the horse on the bicycle */ juvenal!: Juvenal; /** the dogs of the street */ caes: Caes | null = null; /** the delivery trucks */ entregas!: Entregas; /** power cuts and the men who mend them */ apagao!: Apagao; /** lightning when it rains */ tempestade!: Tempestade; /** parachutes, wings and everything that falls */ voo!: VooLivre; empina!: Empina; /** aircraft on the apron, bicycles in the racks */ frota!: Frota; voos!: Voos; /** the building somebody is about to enter or inside */ predios!: Predios; /** exposure of the last picture */ expo = 1;
  mundo!:Mundo;
  get rotaBrasil() { return this.dir?.way?.viagem; }
  entered: ((a: Auto) => void) | null = null; exited: ((a: Auto) => void) | null = null; private slotOf = new Map<Inst, number>(); private jets: { x: number; y: number; z: number; t: number }[] = []; garage = new Set<Auto>(); timing = { phys: 0, sim: 0, draw: 0 }; contact = new Contact(); private shade = 0; private shadeW = 0; shotAt = -99; ticks: ((dt: number) => void)[] = [];

  private constructor(w: World, pipe: Pipeline | null, set: Settings, input: Input, preset: Preset) {
    this.set = set; this.input = input; this.preset = preset; this.pipe = pipe; this.net = w.net; this.ter = w.ter; this.lay = w.lay; this.view = w.view; this.sea = new Sea(w.ter); this.env = new Env(this.sea); this.view.setSea(this.sea); const cm = mats.crowd((pipe?.samples ?? 0) > 0); this.crowd = new Crowd(w.assets.people, cm, 96); this.guarda = new Guarda(this.crowd, cm); this.fleet = new Fleet(w.assets.cars, 100); this.props = new Props(w.assets.world, moveis(w.lay), 160); this.fx = new Fx(pipe, preset.q.shq === 0 ? 0.5 : 1); this.fx.detail = preset.q.shq === 0 ? 0.6 : 1; this.cam = new Cam(this, pipe ? pipe.cam : new PerspectiveCamera(60, 1.6, 0.3, 7000)); LOD.scale = preset.lod; LOD.plants = preset.plants;
    if (pipe) { pipe.add(this.contact.mesh); for (const m of [this.crowd, this.guarda]) pipe.add(m, { depth: mats.depth('SKIN'), far: false }); this.fleet.attach(pipe); this.props.attach(pipe); } this.view.solidRef.forEach((i, k) => { if (LOOSE.has(i.n) && !i.firme) this.slotOf.set(i, k); });
  }
  static async create(w: World, pipe: Pipeline | null, set: Settings, input: Input, preset: Preset): Promise<Game> {
    const g = new Game(w, pipe, set, input, preset); g.phys = await Phys.create(w.ter, w.view.ground, w.lay, LOOSE); g.phys.setRate(preset.hz); g.mundo = new Mundo(g); g.debris = new Debris(g.phys, g.sea); g.combat = new Combat(g); g.arsenal = new Arsenal(g); const D = g.debris; g.fx.spark.floor = (x, z) => g.ter.y(x, z) + 0.16;
    D.onBreak = (n, x, y, z, v, l) => { g.hideInst(l.inst, true); const s = STUFF[n].snd; g.audio?.at(s === 'metal' ? 'metal' : s === 'vidro' ? 'vidro' : s === 'madeira' ? 'madeira' : s === 'bola' ? 'bola' : 'plastico', x, y + 0.5, z, sat(0.3 + v / 14)); if (n === 'hidrante') g.jets.push({ x, y, z, t: 26 }); if (n === 'poste_s' || n === 'lanterna') { g.view.lampOff?.(x, z, true); g.fx.sparks(x, y + 5, z, 24, 6); } if (v > 4 && s === 'metal') g.fx.sparks(x, y + 0.4, z, 8, 5); };
    D.onHeal = (l) => { g.hideInst(l.inst, false); if (l.inst.n === 'poste_s' || l.inst.n === 'lanterna') g.view.lampOff?.(l.inst.x, l.inst.z, false); }; D.gone = (p: Piece) => { if (p.draw >= 0) g.props.free(p.draw); }; g.traffic = new Traffic(g); g.peds = new Peds(g); g.police = new Police(g); g.escadas = new Escadas(g); g.papo = new Papo(g); g.rodas = new Rodas(g); g.juvenal = new Juvenal(g); g.caes = new Caes(g); g.entregas = new Entregas(g); g.apagao = new Apagao(g); g.tempestade = new Tempestade(g); g.voo = new VooLivre(g); g.empina = new Empina(g); g.frota = new Frota(g); g.voos = new Voos(g); g.predios = new Predios(g, w.assets.world); for (const q of [CIDADE.trem, ...(CIDADE.trens ?? [])]) if (q) { const t = new Trem(g, q); g.trem ??= t; g.trens.push(t); g.ticks.push((dt) => t.update(dt)); } if (CIDADE.brinquedos) { const q = (g.brinquedos = new Brinquedos(g, CIDADE.brinquedos)); g.ticks.push((dt) => q.update(dt)); } if ((g.futebol = futebol(g))) g.ticks.push((dt) => g.futebol!.update(dt)); if ((g.dancas = dancas(g))) g.ticks.push((dt) => g.dancas!.update(dt)); if (CIDADE.foguete) { const q = (g.foguete = new Lancamento(g, CIDADE.foguete)); g.ticks.push((dt) => q.update(dt)); } if (CIDADE.fogo) { const q = (g.fogo = new BarcoDeFogo(g, CIDADE.fogo)); g.ticks.push((dt) => q.update(dt)); } if (CIDADE.mercado) { const q = (g.mercado = new Mercado(g, CIDADE.mercado)); g.ticks.push((dt) => q.update(dt)); } { const i = g.lay.inst.find((e) => e.n === 'upa'); if (i) { const q = (g.upa = new Upa(g, i)); g.ticks.push((dt) => q.update(dt)); } } if (g.lay.midia.length) { const q = (g.anuncios = new Anuncios(g)); g.ticks.push((dt) => q.update(dt)); } if (CIDADE.salas) { const q = new Salas(g); g.ticks.push(() => q.update()); } if (CIDADE.arraial) { const q = (g.quadrilha = new Quadrilha(g, CIDADE.arraial)); g.ticks.push((dt) => q.update(dt)); } if (CIDADE.aurora) { const q = (g.aurora = new Aurora(g, CIDADE.aurora)); g.ticks.push((dt) => q.update(dt)); } if (CIDADE.mangas || CIDADE.nevoa || CIDADE.quatis || CIDADE.bichos || CIDADE.caravanas) { const b = (g.bichos = new Bichos(g)); g.ticks.push((dt) => b.update(dt)); } if (g.lay.cabo) { const c = (g.cabo = new Teleferico(g, g.lay.cabo)); g.ticks.push((dt) => c.update(dt)); }
    if (CIDADE.id === 'guanabela' && g.lay.spots.prefeitura) {
      const { Passeata } = await import('./passeata.ts');
      const passeata = new Passeata(g);
      g.ticks.push((dt) => passeata.update(dt));
    }
    return g;
  }
  rnd = (): number => { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; };
  pick<T>(l: readonly T[]): T { return l[(this.rnd() * l.length) | 0]; }
  range(a: number, b: number) { return a + (b - a) * this.rnd(); }
  hideInst(i: Inst, on: boolean) { const k = this.slotOf.get(i); if (k === undefined || !this.view.solid) return; this.view.solid.hidden[this.view.slot[k]] = on ? 1 : 0; this.view.signOff(i, on); }

  // ---- people and vehicles
  /** the other half of the couple */ par: Par | null = null; /** the steam train, in cities that have one */ trem: Trem | null = null; /** every ride of the city: trains, trams, river boats, the bus on its own lane */ trens: Trem[] = []; /** sits in one of them */ get embarcado() { return this.trens.some((t) => !!t.vou) || !!this.brinquedos?.vou; } /** the amusement park */ brinquedos: Brinquedos | null = null; /** the football stadium */ futebol: Futebol | null = null; /** forró, with whoever is by one's side */ dancas: Dancas | null = null; /** the rocket on its rail */ foguete: Lancamento | null = null; /** the fire boat on its wire */ fogo: BarcoDeFogo | null = null; /** the square dance */ quadrilha: Quadrilha | null = null; /** the great supermarket */ mercado: Mercado | null = null; /** the emergency clinic */ upa: Upa | null = null; /** what hangs on billboards and screens */ anuncios: Anuncios | null = null; /** the first sunrise */ aurora: Aurora | null = null; /** animals that move about */ bichos: Bichos | null = null; /** the chairlift */ cabo: Teleferico | null = null;
  spawnPlayer(id: string, x: number, y: number, z: number, yaw: number, outfit: Outfit = {}) { this.player = new Player(this, id, x, y, z, yaw, outfit); this.cam.snap(yaw); return this.player; }
  person(id: string, x: number, y: number, z: number, yaw = 0, outfit: Outfit = {}, tag = 'civil'): Person { if (this.crowd.left < 1) { const k = this.people.filter((p) => p.tag === 'civil' && !p.auto).sort((a, b) => b.dist - a.dist)[0]; if (k) this.dismiss(k); } const p = new Person(this, id, x, y, z, yaw, outfit); p.tag = tag; this.people.push(p); return p; }
  dismiss(p: Person | null | undefined) { if (!p || p.gone) return; if (this.par && p === this.par.p) { this.par.hide(); return; } p.remove(); const i = this.people.indexOf(p); if (i >= 0) this.people.splice(i, 1); }
  auto(id: string, x: number, y: number, z: number, yaw: number, o: { c1?: number; c2?: number; role?: Role; kit?: string; box?: boolean; asleep?: boolean; tag?: string } = {}): Auto { const a = new Auto(this, id, x, y, z, yaw, o); if (o.tag) a.tag = o.tag; this.autos.push(a); this.byVehicle.set(a.v, a); if (a.kit === 'escada') this.escadas.mount(a); return a; }
  scrap(a: Auto | null | undefined) { if (!a || a.gone) return; for (const p of a.people) if (p === this.player?.me) this.player.leave(true); else this.dismiss(p); a.remove(); const i = this.autos.indexOf(a); if (i >= 0) this.autos.splice(i, 1); this.byVehicle.delete(a.v); this.blame.delete(a); this.garage.delete(a); }
  autoOf(v: Vehicle | null | undefined): Auto | null { return v ? this.byVehicle.get(v) ?? null : null; }
  owned(a: Auto) { return this.garage.has(a) || a.tag === 'missao' || a.tag === 'meu'; }
  /** Closest vehicles or people to a point. */
  near<T extends { gone: boolean }>(l: T[], x: number, z: number, r: number, at: (t: T) => Vec): T[] { const o: [number, T][] = []; for (const t of l) { if (t.gone) continue; const p = at(t), d = Math.hypot(p.x - x, p.z - z); if (d < r) o.push([d, t]); } return o.sort((a, b) => a[0] - b[0]).map((v) => v[1]); }
  /** Nothing solid between two points. */
  sees(a: Vec, b: Vec, ha = 1.6, hb = 1.2): boolean { const dx = b.x - a.x, dy = b.y + hb - a.y - ha, dz = b.z - a.z, l = Math.hypot(dx, dy, dz); if (this.arsenal.nuvens.length && this.arsenal.encobre({ x: a.x, y: a.y + ha, z: a.z }, { x: b.x, y: b.y + hb, z: b.z })) return false; return l < 0.5 || !this.phys.ray(a.x, a.y + ha, a.z, dx / l, dy / l, dz / l, l - 0.4); }
  /** Whether a point is inside the picture (used to spawn and remove things unseen). */
  onScreen(x: number, y: number, z: number, r = 2): boolean { const e = this.eye, d = this.cam.dir, dx = x - e.x, dy = y - e.y, dz = z - e.z, l = Math.hypot(dx, dy, dz); if (l < 6) return true; return (dx * d.x + dy * d.y + dz * d.z) / l > Math.cos(Math.min(1.45, (this.cam.c.fov * Math.max(1, this.cam.c.aspect) * Math.PI) / 360 + 0.12 + r / l)); }
  /** Out of the picture, or behind something solid. */
  unseen(x: number, y: number, z: number, r = 2): boolean { if (!this.onScreen(x, y, z, r)) return true; const e = this.eye; for (const h of [0.2, 1.4]) { const dx = x - e.x, dy = y + h - e.y, dz = z - e.z, l = Math.hypot(dx, dy, dz); if (!this.phys.ray(e.x, e.y, e.z, dx / l, dy / l, dz / l, l - 1, mask(0xffff, LAYER.world))) return false; } return true; }
  roomRag(p: Person) { const l = this.people.filter((q) => q.rag && q !== this.player?.me && q !== p); if (l.length < 6) return; l.sort((a, b) => (b.dead ? 100 : 0) + b.dist * 0.5 + b.downT - ((a.dead ? 100 : 0) + a.dist * 0.5 + a.downT)); l[0].freeze(); }

  // ---- things that happen
  step = (p: Person, side: number, speed: number) => {
    if (p.dist > 22 || !this.audio || p.hidden || p.auto || p.boarding) return;
    const me = p === this.player.me, w = this.player.walker, { x, y, z } = p.p;
    if (me && w.mode !== 'chao' && w.mode !== 'escada') return;
    const ground = me ? w.depth > .045 ? 'agua' : w.surf : y < 2.2 && !this.lay.blockAt(x, z) ? 'areia' : 'calcada';
    this.soundAtLimb(p, side ? Bone.footR : Bone.footL, ground, speed, 0);
    if (me && ground === 'areia' && w.speed > 5) this.fx.puff(x, y + 0.05, z, 1, 0.3, [0.85, 0.76, 0.6], 0.2, 0.4, 0.6, 0.4);
  };
  private bracadas = new Bracadas();
  stroke = (p: Person, side: number, speed: number) => {
    if (p.dist > 22 || p.hidden || p.auto || p.boarding) return;
    const me = p === this.player.me, w = this.player.walker;
    if (me && w.mode !== 'agua') return;
    const depth = me ? w.depth : 1.42;
    if (depth < 1.73) {
      const pose = p.an.r.P, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
      for (let i = 0; i < 2; i++) {
        if (side >= 0 && side !== i) continue;
        const j = (i ? Bone.handR : Bone.handL) * 3;
        const x = p.p.x + c * pose[j] + s * pose[j + 2];
        const z = p.p.z + c * pose[j + 2] - s * pose[j];
        this.bracadas.tocar(x, z, this.time, speed);
      }
    }
    if (this.audio) this.soundAtLimb(p, side < 0 ? null : side ? Bone.handR : Bone.handL, 'bracada', speed, depth);
  };
  /** Both callbacks run before the rig's world transform is updated. Project the
   * current pose at this frame's position rather than the last frame's root. */
  private soundAtLimb(p: Person, bone: number | null, surface: string, speed: number, depth: number) {
    const P = p.an.r.P, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    const dx = bone === null ? 0 : P[bone * 3], dz = bone === null ? .72 : P[bone * 3 + 2];
    const x = p.p.x + c * dx + s * dz, z = p.p.z + c * dz - s * dx;
    if (surface === 'bracada') this.audio!.stroke(p, x, p.p.y + Math.min(depth, 1.42), z, speed, depth);
    else this.audio!.step(surface, x, p.p.y, z, speed, p);
  }
  harmed(p: Person, d: number, by: Person | null, how: string) { this.peds?.hurt(p, by, how); this.police?.hurt(p, by, how); if (by === this.player.me && p !== by && how !== 'soco') this.crime(p.tag === 'policia' ? 'policial' : how === 'carro' ? 'atropelamento' : 'agressao', by, p.p.x, p.p.z); this.dir?.harmed(p, d, by); if (p !== this.player.me && how !== 'fogo') this.audio?.voice(p, 'dor'); }
  died(p: Person, by: Person | null, how: string) { this.peds?.died(p, by); if (by === this.player.me && p !== by) { this.player.stats.mortes++; this.crime(p.tag === 'policia' ? 'policial' : 'morte', by, p.p.x, p.p.z); } this.dir?.died(p, by, how); this.arsenal.cai(p); }
  /** Something loud: who hears it reacts. */
  noise(x: number, z: number, r: number, by: Person | null) { if (by === this.player?.me) this.shotAt = this.time; this.peds?.noise(x, z, r, by); this.caes?.susto(x, z, r); this.police?.noise(x, z, r, by); this.dir?.noise(x, z, r, by); }
  crime(k: Crime, by: Person | null, x?: number, z?: number) { if (by && by === this.player?.me) this.police?.report(k, x ?? by.p.x, z ?? by.p.z); }
  /** People the aim assist may stick to. */
  hostile(p: Person): boolean { return p.tag === 'inimigo' || (p.tag === 'policia' && !!this.police && this.police.level > 0) || !!this.peds?.angry(p); }
  threat(p: Person, dt: number) { this.peds?.threat(p, dt); if (p.tag === 'civil' || p.tag === 'policia') this.crime('ameaca', this.player.me); }
  explosion(x: number, y: number, z: number, s: number, by: Person | null, from: Auto | null) { if (from) for (const p of from.people) { if (p === this.player.me) this.player.leave(true); else from.empty(p); p.hurt(400, by, 'explosao', this.rnd() - 0.5, this.rnd() - 0.5); } this.combat.blast(x, y, z, s, by, from); }
  /** Pulls whoever is at the wheel out of a vehicle. */
  eject(a: Auto, seat: number, by: Person) { const q = a.who[seat]; if (!q || q === by) return; a.empty(q); const d = a.door(seat, A), y = this.phys.floor(d.x, d.z, d.y + 1.4), o = Math.atan2(d.x - a.v.b.p.x, d.z - a.v.b.p.z); q.place(d.x + Math.sin(o) * 0.5, y, d.z + Math.cos(o) * 0.5, o); q.fall(Math.sin(o) * 2.4 + a.v.b.v.x, 0.9, Math.cos(o) * 2.4 + a.v.b.v.z, 2, 0.9); a.brain = null; this.peds?.adopt(q, by); if (by === this.player.me) { this.crime('roubo', by); this.audio?.voice(q, 'susto'); } }
  /** Somebody comes off a motorbike or a bicycle. */
  toss(a: Auto) {
    const q = a.driver, b = a.v.b, me = this.player.me; if (!q || q === me) return; const by = this.blame.get(a) ?? null, v = { x: b.v.x, z: b.v.z }; a.empty(q); if (a.brain) { this.traffic?.J.free(a.n); a.brain = null; } if (a.role === 'transito') { a.role = 'parado'; this.traffic?.loose.add(a); } const y = this.phys.floor(b.p.x, b.p.z, b.p.y + 1.4); q.place(b.p.x, y + 0.35, b.p.z, b.yaw()); q.fall(v.x * 0.85, 2, v.z * 0.85, 2.2, 0.85); if (a.dist < 60) this.audio?.voice(q, 'susto');
    if (q.tag === 'civil') { this.peds?.add(q); if (by === me && this.player.auto?.driver === me && this.player.auto.v.speedAbs > 6) this.crime('atropelamento', me, q.p.x, q.p.z); }
  }
  crashed(a: Auto, c: Crash) {
    const p = c.p, me = a === this.player?.auto, o = c.other instanceof Vehicle ? this.autoOf(c.other) : null; if (a.dist < 160) { if (this.time - a.bangT > 0.14 || c.dv > a.bang * 1.4) { a.bangT = this.time; a.bang = c.dv; this.audio?.at(c.dv > 4 ? 'batidao' : 'batida', p.x, p.y, p.z, sat(0.18 + c.dv / 9), 0.9 + this.rnd() * 0.2, 160); } if (c.dv > 0.9) this.fx.sparks(p.x, p.y, p.z, Math.min(26, 4 + c.dv * 3), 3 + c.dv * 0.6, -c.dir.x, 0.4, -c.dir.z); if (c.dv > 4.5) this.fx.puff(p.x, p.y, p.z, 5, 0.8, [0.6, 0.58, 0.55], 0.35, 0.8, 1, 1.5); }
    if (c.dv > 9 && a.ladder) this.escadas.fling(a, -c.dir.x * c.dv * 0.25, 2.2, -c.dir.z * c.dv * 0.25);
    // Passengers feel the impact, but only the driver can provoke a confrontation.
    const hit = me ? o : o && o === this.player?.auto ? a : null, by = this.player?.auto?.driver;
    if (me) { this.cam.shake(Math.min(1.1, c.dv * 0.1)); this.input.rumble(c.dv / 8, c.dv / 10, 90 + c.dv * 14); if (c.dv > 9.5) this.player.me.hurt((c.dv - 9) * 3.2, null, 'carro'); }
    if (hit && by) {
      this.blame.set(hit, by);
      if (by === this.player.me && c.dv > (me ? 1.4 : 1.6)) {
        this.traffic?.bumped(hit, c.dv);
        if (hit.kit === 'patrol') this.crime('batida', by);
      }
    }
    this.dir?.crashed(a, o, c.dv);
  }
  foam(a: Auto, w: number) {
    const b = a.v.b, m = a.v.model;
    // Start under the stern. The ribbon controls its own spacing by distance.
    this.fx.wake(a.n, b.at(0, 0, -m.L * .29, A), m.W * (.42 + w * .27), w, b.v);
  }

  private contatos = new Contatos(); private solto = new Solto();

  // ---- contact between people and moving vehicles
  private bodies(dt: number) {
    const P = this.player; for (const p of this.people) {
      if (p.gone || p.auto || p.down || p.hidden || p.age < 0.1) continue; const me = p === P.me; if (me && (P.enter?.stage || !P.walker.enabled)) continue; const w = me ? P.walker.p : p.p;
      for (const a of this.autos) {
        if (a.gone || p.boarding?.a === a) continue; /* nobody is run over by the vehicle they are getting into */ const b = a.v.b, m = a.v.model, dx = w.x - b.p.x, dy = w.y + 0.9 - b.p.y, dz = w.z - b.p.z, R = m.L / 2 + 0.8; if (dx * dx + dz * dz > R * R || dy > 5 || dy < -2) continue; const sp = a.v.speedAbs; if (me && (sp < 0.35 || P.walker.groundCar === a.v)) continue; A.x = dx; A.y = dy; A.z = dz; b.loc(A, A); const hx = Math.min(m.W, a.kind === 'aviao' || a.kind === 'heli' ? 1.5 : 2.6) / 2, hz = m.L / 2, r = 0.27, low = a.kind === 'carro' && !['circular', 'estradeiro', 'carreto', 'jangada'].includes(a.id) && Math.abs(A.z) > hz * 0.55 ? m.H * 0.62 : m.H; if (A.y + 0.9 < 0.2 || A.y - 0.9 > low - 0.12) continue;
        const nx = clamp(A.x, -hx, hx), nz = clamp(A.z, -hz, hz); let ex = A.x - nx, ez = A.z - nz, d = Math.hypot(ex, ez), pen: number; if (d > r) continue; if (d < 1e-4) { const px = hx - Math.abs(A.x), pz = hz - Math.abs(A.z); if (px < pz) { ex = Math.sign(A.x) || 1; ez = 0; pen = px + r; } else { ex = 0; ez = Math.sign(A.z) || 1; pen = pz + r; } } else { ex /= d; ez /= d; pen = r - d; }
        const wx = b.l.x * ex + b.f.x * ez, wz = b.l.z * ex + b.f.z * ez, v = me ? P.walker.v : p.v; b.vel({ x: w.x, y: w.y + 0.6, z: w.z }, B); const rel = (B.x - v.x) * wx + (B.z - v.z) * wz; if (rel > (a.kind === 'moto' ? 2.6 : 3.2) && B.x * wx + B.z * wz > 1.2) { /* whoever runs into a parked bicycle just bumps into it */ this.runOver(p, a, rel, wx, wz); break; }
        // slow contact: step aside
        const k = Math.min(pen, 0.06 + dt * 6); w.x += wx * k; w.z += wz * k; if (me) { const q = v.x * wx + v.z * wz, t = Math.max(0, B.x * wx + B.z * wz); if (q < t) { v.x += wx * (t - q); v.z += wz * (t - q); } } else if (sp > 1) this.peds?.nudge(p, a);
      }
    }
  }
  private runOver(p: Person, a: Auto, rel: number, nx: number, nz: number) {
    const me = p === this.player.me, by = a.driver ?? null, b = a.v.b, dmg = 0.42 * Math.pow(rel, 1.9) * (a.kind === 'moto' ? 0.7 : 1) * (me && this.set.level === 'historia' ? 0.5 : 1), h = Math.min(m0(a), 1), up = 1.2 + rel * (0.16 + 0.12 * (1 - h)); this.audio?.at('atropela', p.p.x, p.p.y + 0.8, p.p.z, sat(0.3 + rel / 14)); if (me) this.player.tumble(0, 0, 0, 3); else p.fall(0, 0, 0, 3, 1); const R = p.rag; if (R) { const k = 0.78; R.kick(b.v.x * k + nx * rel * 0.25, up, b.v.z * k + nz * rel * 0.25, 2.5); R.push(7, b.v.x * 3, 0, b.v.z * 3); R.push(9, b.v.x * 3, 0, b.v.z * 3); }
    b.b.applyImpulse({ x: -nx * rel * 45, y: 0, z: -nz * rel * 45 }, true); if (rel > 8) { a.v.dent({ x: p.p.x - nx * 0.3, y: p.p.y + 0.8, z: p.p.z - nz * 0.3 }, 0.05); a.v.damage(rel * 1.2); } p.hurt(dmg, by, 'carro', nx, nz); if (a === this.player.auto) { this.cam.shake(0.25); this.input.rumble(0.5, 0.3, 90); if (p.tag === 'policia') this.crime('policial', by); }
  }

  // ---- one frame
  update(real: number) {
    const I = this.input, P = this.player, t0 = now(); I.poll(); this.frame++;
    if (this.paused) { this.cam.update(0); I.end(); return; } const dt = Math.min(real, 0.1) * this.speed; this.time += dt; this.contatos.inicio(this); this.fx.begin();
    if(this.mundo.atualizar(dt)){ I.end();return; }
    this.dir?.update(dt);
    for (const f of this.ticks) f(dt); this.escadas.think(dt); P.think(dt); if (this.par) { if (!this.mundo.bilhete && I.hits('trocar')) this.par.swap(); else if (I.hits('chamar') && !this.dir?.run?.film) this.par.call(); this.par.tick(dt); } this.papo.update(dt); this.juvenal.update(dt); this.caes?.tick(); this.caes?.update(dt); this.entregas.update(dt); this.apagao.update(dt); this.frota.update(dt); this.voos.update(dt); this.predios.update(dt); this.traffic?.update(dt); this.peds?.update(dt); this.police?.update(dt); for (let i = this.fighters.length - 1; i >= 0; i--) { const f = this.fighters[i]; if (f.p.gone) this.fighters.splice(i, 1); else f.tick(dt); } for (let i = this.autos.length - 1; i >= 0; i--) this.autos[i]?.brain?.tick(dt);
    const W = this.env, a = this.phys;
    W.update(dt, this.time, this.mundo.origem);
    a.wet = W.wet; a.ar = W.ar;
    a.wind.x = W.ar.dx * W.ar.velocidade; a.wind.z = W.ar.dz * W.ar.velocidade;
    this.debris.vento(dt, P.x, P.z);
    const t1 = now(); a.step(dt, this.preset.hz > 60 ? 12 : 7); const t2 = now(); this.timing.phys += (t2 - t1 - this.timing.phys) * 0.05;
    this.rodas.update(dt); this.bodies(dt); this.combat.tick(dt); this.arsenal.tick(dt); this.contatos.resolver(this, dt); this.solto.tick(this, dt); P.follow(dt); this.predios.leva(); for (let i = this.autos.length - 1; i >= 0; i--) this.autos[i]?.tick(dt, a.alpha); for (let i = this.people.length - 1; i >= 0; i--) this.people[i]?.tick(dt); this.predios.treino.maos(); this.escadas.draw(dt); this.props.sync(this.debris, a.alpha); this.jet(dt); this.voo.update(dt); this.empina.update(dt); this.voo.pele(); this.cam.update(dt); const e = this.eye; this.fx.cam.x = e.x; this.fx.cam.y = e.y; this.fx.cam.z = e.z;
    this.tempestade.update(dt); if (this.frame % 90 === 0) this.debris.tidy(e.x, e.z, 95); this.audio?.update(dt); this.hud?.update(dt); I.end(); this.timing.sim += (now() - t0 - this.timing.sim) * 0.05;
  }
  private beacon: Beacon | null = null;
  draw(dt: number) {
    const p = this.pipe; if (!p) return;
    const driven = this.player.auto, current = driven?.v;
    const inside = driven?.kind === 'carro' && this.cam.dentro && !this.cam.shot && !this.cam.free;
    p.retrovisor(inside ? driven.M : null, inside ? driven.v.model.L : 0);
    painel(current?.spec.evBase || current?.spec.esportivo ? current as Car : null, this.set.units);
    const t0 = now(), c = p.cam, px = (2 * Math.tan((c.fov * Math.PI) / 360)) / p.size.y, f = this.player.pos, air = this.player.auto && (this.player.auto.kind === 'aviao' || this.player.auto.kind === 'heli'); p.focus.set(f.x, f.y, f.z); if (this.cam.shot || this.cam.free) p.focus.set(c.position.x + this.cam.dir.x * 8, c.position.y, c.position.z + this.cam.dir.z * 8); p.probePos.set(f.x, f.y + (air ? 2 : 1.6), f.z); this.view.update(this.time, dt, px); (this.beacon ??= new Beacon(this)).update(); this.fx.update(dt, px, this.env.rain * (this.cam.under ? 0 : 1), this.cam.vel); this.crowd.touch(); this.fleet.touch(); this.props.touch(); this.predios.touch(); this.ground(dt); p.lamp = this.view.hero(p.focus.x, p.focus.y, p.focus.z, this.env.night);
    const u = p.final.uniforms, me = this.player.me, G = u.uG.value as { z: number; w: number }; G.z = this.cam.under; const low = this.player.me.dead ? 1 : sat((28 - me.hp) / 28); G.w += (low * 0.75 - G.w) * 0.08; p.render((this.expo = this.env.exposure * (1 + 0.3 * this.shade * (1 - this.env.night))), this.ter.shore(p.cam.position.x, p.cam.position.z)); this.timing.draw += (now() - t0 - this.timing.draw) * 0.05;
  }
  /** Contact shadows under everyone and everything that moves, and how much the eye has got used to the shade. */
  private ground(dt: number) {
    waterlines(this.autos);
    U.uBracadas.value = this.bracadas.pontos;
    const w = this.player.walker, swim = !this.player.auto && w.mode === 'agua';
    U.uNadador.value.set(w.p.x, w.p.z, swim ? sat((1.97 - w.depth) * 3.6) : 0, Math.min(1, w.speed / 3));
    this.view.grass?.contato(this.time, this.player, this.people, this.autos);
    const C = this.contact, e = this.eye, T = this.ter, soft = 0.62 + 0.38 * this.env.night, under = 0.8 + 0.14 * this.env.night; C.begin();
    for (const p of this.people) { if (p.gone || p.hidden || p.auto || p.dist > 70) continue; const me = p === this.player.me, q = p.p; if (me && this.player.walker.mode !== 'chao') continue; let nx = 0, nz = 0; if (Math.abs(q.y - T.y(q.x, q.z)) < 0.35) { nx = (T.y(q.x - 0.5, q.z) - T.y(q.x + 0.5, q.z)); nz = (T.y(q.x, q.z - 0.5) - T.y(q.x, q.z + 0.5)); } const k = soft * sat((70 - p.dist) / 20); if (p.down || p.dead) C.add(q.x, q.y, q.z, 0.25, 0.25, 0, 0.75, 0.6 * k, nx, nz); else C.add(q.x, q.y, q.z, 0.14, 0.1, p.yaw, 0.42, 0.78 * k, nx, nz); }
    for (const a of this.autos) { if (a.gone || a.kind === 'barco' || a.dist > 130 || !a.v.ground) continue; const m = a.M.elements, u = m[5]; if (u < 0.6) continue; const M = a.v.model, k = under * sat((130 - a.dist) / 30), air = a.kind === 'aviao' || a.kind === 'heli', big = a.kind === 'moto' ? 0.1 : air ? 0.7 : M.W / 2 - 0.12; C.add(m[12], m[13], m[14], big, M.L / 2 - (air ? M.L * 0.2 : 0.16), Math.atan2(m[8], m[10]), a.kind === 'moto' ? 0.32 : 0.42, (a.kind === 'moto' ? 0.7 : 1) * k, m[4] / u, m[6] / u, M); }
    this.caes?.sombras((x, y, z, hx, hz, yaw, s, k) => C.add(x, y, z, hx, hz, yaw, s, k * soft));
    C.flush(); if (this.frame % 5 === 0 && this.player) { const s = U.uSun.value, p = this.player.pos; this.shadeW = this.env.night > 0.5 || this.env.wet > 0.5 ? 0 : this.phys.ray(p.x, p.y + 1.5, p.z, s.x, s.y, s.z, 160, mask(0xffff, LAYER.world)) ? 1 : 0; } this.shade = lerp(this.shade, this.shadeW, Math.min(1, dt * 0.9)); void e;
  }
  /** Broken hydrants gush for a while. */
  private jet(dt: number) { for (let i = this.jets.length - 1; i >= 0; i--) { const j = this.jets[i]; if ((j.t -= dt) <= 0) { this.jets.splice(i, 1); continue; } if (Math.hypot(j.x - this.eye.x, j.z - this.eye.z) > 120) continue; const k = Math.min(1, j.t / 4); for (let n = 0; n < 2; n++) this.fx.smoke.add({ x: j.x + (this.rnd() - 0.5) * 0.2, y: j.y + 0.2, z: j.z + (this.rnd() - 0.5) * 0.2, vx: (this.rnd() - 0.5) * 1.6, vy: 9.5 * k + this.rnd() * 2, vz: (this.rnd() - 0.5) * 1.6, life: 1.7, s0: 0.14, s1: 0.8, r: 0.92, g: 0.97, b: 1, a: 0.4, drag: 0.25, grav: 9, wind: 0.4 }); const p = this.player; if (!p.auto && Math.hypot(p.x - j.x, p.z - j.z) < 0.8 && p.walker.mode === 'chao') { p.walker.v.y = 8 * k; p.walker.mode = 'ar'; } } }
}
const m0 = (a: Auto) => (MODEL[a.id].H - 0.4) / 1.6, now = () => (typeof performance !== 'undefined' ? performance.now() : 0);
export { LAYER, mask, Vector2 };
