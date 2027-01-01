// Runs the story and everything around it: mission offers, the running script, failure and success, places to use, messages and saving.
import type { Gun, Own } from './weapons.ts';
import { sat } from '../core/math.ts';
import { fmt, money, tr, type Txt } from '../core/i18n.ts';
import { fresh, SAVE_ERROR, storeGame, type Save, type SavedCar } from '../core/save.ts';
import type { Auto } from '../actors/auto.ts';
import type { Person } from '../actors/person.ts';
import { SPEC, priceOf } from '../physics/specs.ts';
import { CAST } from '../story/cast.ts';
import { vestir } from './roupas.ts';
import type { Colete } from './weapons.ts';
import { CIDADE } from '../world/map.ts';
import type { Spot } from '../world/layout.ts';
import type { Imovel } from '../world/imoveis.ts';
import { terrestre } from './garagem.ts';
import { ANUNCIOS } from './classificados.ts';
import { avisoDeBoleto, TAG } from './pedagio.ts';
import { desembarca, type PontoGPS } from './viagem.ts';
import { MISSIONS } from '../story/missions.ts';
import { destino } from '../world/cidades/index.ts';
import { Run, type Def, type Mark, type MarkKind } from '../story/run.ts';
import { SIDES, Pipas } from './activities.ts';
import { visitas } from '../core/visitas.ts';
import type { Game } from './game.ts';
import { places, type Place } from './shops.ts';
import { Compras } from './compras.ts';
import { Ambulantes } from './bebidas.ts';
import { Sabores } from './sabores.ts';
import { DICO, Taxi } from './taxi.ts';
import { Par, other, type Hero } from './par.ts';

const FEE = 0.08;
const RITMO:Txt=['Ritmo','Speed','Ritmo'];
export class Director {
  readonly taxi: Taxi;
  g: Game; run: Run | null = null; save: Save = fresh(); places: Place[] = []; pipas: Pipas; sabores: Sabores; ambulantes: Ambulantes; compras: Compras; /** place or offer the player could use right now */ near: { name: Txt; use: () => void } | null = null; private t = 0; private deadT = 0; private left: { p?: Person; a?: Auto; t: number }[] = []; private savedT = 0; private prompting = false; ending: 'falhou' | null = null; free = true; /** where the free roam continues after a replay */ private back: { x: number; y: number; z: number; yaw: number; time: number } | null = null; quiet = false; onPass: ((d: Def) => void) | null = null; way: PontoGPS | null = null;
  constructor(g: Game) { this.g = g; this.taxi = new Taxi(g); this.places = places(g, this); g.entered = (a) => this.retira(a); g.exited = (a) => this.devolverTeste(a); this.pipas = new Pipas(g, this); this.sabores = new Sabores(g, this); this.ambulantes = new Ambulantes(g, this); this.compras = new Compras(g, this); if (g.police) g.police.onBusted = () => this.arrested(); }

  /** Forgets the running session before another saved game is loaded. */
  reset() { this.taxi.reset(); this.g.escadas.clear(); this.mine = null; for (const a of this.owned.values()) if (!a.gone) this.g.scrap(a); this.owned.clear(); this.g.garage.clear(); this.way = null; this.near = null; this.back = null; this.ending = null; this.deadT = 0; }

  // ---- save game
  /** Applies a stored game to the freshly built city. */
  load(s: Save) {
    this.g.env.regiao=undefined;
    const g = this.g, P = g.player; if (this.owned.size || this.taxi.atual) this.reset(); this.save = s; this.saveFailed = false; this.diaVisto = -1; s.imoveis ??= {}; g.empina.clear(); P.money = s.money; P.poe({ guns: Object.entries(s.guns) as [Gun, Own][], gun: s.gun, coletes: s.coletes, colete: s.colete, coisas: s.coisas }); P.chute = s.chute;
    // Loading a different game in this tab must not carry over counters that an older save lacks.
    for (const k of Object.keys(P.stats) as (keyof typeof P.stats)[]) P.stats[k] = 0;
    Object.assign(P.stats, s.stats); g.env.day = s.dia ?? 0; g.env.setTime(s.time); g.env.set(s.weather, true); const aqui = !s.chega && s.cidade === CIDADE.id; g.predios.descanso.levantar(); g.predios.treino.parar(); g.predios.salao.levantar(); g.predios.vestiario.sair();
    const emCasa = g.predios.restaurar(aqui ? s.moradia : undefined);
    if (aqui) P.warp(s.x, emCasa ? g.predios.W(0, g.predios.nivel.y, 0).y + .04 : g.phys.floor(s.x, s.z, s.y + 1.5) + 0.05, s.z, s.yaw);
    else desembarca.poe(g, s); if (g.pipe || g.par) this.couple(s.hero ?? 'teo'); else this.arruma(); this.pipas.refresh(); this.sabores.reset(); this.ambulantes.reset(); this.compras.retoma(); if (!aqui) desembarca.saida(g, s);
    g.mundo.restaurar(s);
    this.reporGaragens();
  }
  /** Dresses one of the couple in what the saved game says. Whoever is being played also shows the vest, or the one being tried on. */
  arruma(p: Person = this.g.player.me, colete: Colete | '' = p === this.g.player.me ? this.g.player.colete : '') { const q = p.id as Hero, s = this.save; if (s.veste[q]) { vestir(p, s.veste[q], s.camisas[q], colete); p.visual(s.cortes?.[q] ?? 0, s.esmalte ?? 0); } }
  /** New garments for the wardrobe. */
  ganha(ids: string[]) { for (const id of ids) if (!this.save.armario.includes(id)) this.save.armario.push(id); }
  /** Brings the couple of a saved game into the city: one to be played, the other one at their side. */
  couple(hero: Hero) {
    const g = this.g, P = g.player, at = { x: P.x, y: P.y, z: P.z, yaw: P.me.yaw }; if (P.me.id !== hero) { if (g.par?.id === hero) { const a = g.par; g.par = null; const old = P.me; P.adopt(a.p); a.drop(); g.dismiss(old); } else { const old = P.me, p = g.person(hero, P.x, P.y, P.z, old.yaw); P.adopt(p); g.dismiss(old); } P.warp(at.x, at.y, at.z, at.yaw); P.me.show(!P.me.hidden); }
    const id = other(hero); if (!g.par || g.par.id !== id || g.par.p.gone) { g.par?.remove(); g.par = new Par(g, id, P.x, P.y, P.z, P.me.yaw); } this.save.hero = hero; this.arruma(P.me); this.arruma(g.par.p); g.par.stay = false; g.par.join(); g.hud?.duo();
  }
  /** Capture the current position and inventory without committing a pending trip. */
  snapshot(): Save {
    // The title is a live scene. Its temporary player does not own the save slot.
    if (this.quiet) return this.save;
    const g = this.g, P = g.player, s = this.save; if (g.par) s.hero = P.me.id as Hero; s.money = P.money; if (!this.run) { const c = P.carga(); s.guns = Object.fromEntries(c.guns); s.gun = c.gun; s.coletes = c.coletes; s.colete = c.colete; s.coisas = c.coisas; s.armor = P.me.armor; s.chute = P.chute; s.stats = { ...P.stats }; s.time = g.env.time; s.dia = g.env.day; s.weather = g.env.weather;
      if (!P.auto && !P.me.down && P.walker.mode === 'chao') {
        const pos = g.predios.descanso.uso || g.predios.treino.serie || g.predios.salao.sessao ? P.walker.p : P.pos;
        s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = P.me.yaw;
        s.moradia = g.predios.dentro ? g.predios.moradia : undefined;
      } else if (P.auto && P.auto.kind !== 'barco') { s.moradia = undefined; const b = P.auto.v.b.p, f = g.phys.floor(b.x, b.z, b.y); if (b.y - f < 3) { const l = g.net.nearestLane(b.x, b.z); if (l && l.d < 60) { const e = g.net.laneAt(l.lane, l.s); s.x = e[0] + e[4] * 5; s.z = e[2] - e[3] * 5; s.y = g.lay.ground(s.x, s.z); } } } }
    g.mundo.gravar(s);
    return s;
  }
  private diaVisto = -1;
  private lembrete() {
    const g=this.g;
    if(g.env.day===this.diaVisto||!g.hud||g.player.me.down)return;
    this.diaVisto=g.env.day;
    const v=avisoDeBoleto(this.save,g.env.day);
    if (!v.pendentes) return;
    g.audio?.ui('mensagem');
    const frase:Txt=v.atrasadas
      ? ['Tag bloqueada. Pague {n} no celular para reativar.', 'Tag blocked. Pay {n} on your phone to reactivate.', 'Tag bloqueada. Paga {n} en el celular para reactivarla.']
      : ['Boleto disponível no celular · {n}. Vence em {d} dia(s).','Bill on your phone · {n}. Due in {d} day(s).','Factura en el celular · {n}. Vence en {d} día(s).'];
    g.hud.toast([TAG,TAG,TAG],fmt(frase,{ n:money(v.total), d:v.proximo }),'mensagem');
  }
  private saveFailed = false;
  store(silent = true): boolean {
    if (this.quiet) return false;
    const saved = storeGame(this.snapshot());
    if (!silent || (!saved && !this.saveFailed)) this.g.hud?.toast(saved ? ['Jogo salvo', 'Game saved', 'Partida guardada'] : SAVE_ERROR, '', saved ? 'salvo' : 'erro');
    this.saveFailed = !saved;
    return saved;
  }

  // ---- missions
  /** The story, its side jobs and its kites belong to São Telmo. */ get casa() { return CIDADE.id === 'saotelmo'; }
  private aberto(m: Def) { const d = this.save.done; return !d.includes(m.id) && m.need.every((n) => d.includes(n)); }
  /** Chapters that can be played in this city, and those that wait in another one. */
  get offers(): Def[] { return MISSIONS.filter((m) => (m.cidade ?? 'saotelmo') === CIDADE.id && this.aberto(m)); }
  /** The chapter that comes next: in this city, with the metres to it, or in another one. */
  get proximo(): { d: Def; metros: number | null } | null { if (this.run || this.quiet) return null; const a = this.offers[0], l = this.longe[0]; if (a) { const s = this.spotOf(a), P = this.g.player; return { d: a, metros: Math.hypot(s.x - P.x, s.z - P.z) }; } return l ? { d: l, metros: null } : null; }
  get longe(): Def[] { return MISSIONS.filter((m) => (m.cidade ?? 'saotelmo') !== CIDADE.id && this.aberto(m)); }
  spotOf(d: Def): { x: number; y: number; z: number } { const g = this.g; if (typeof d.at === 'string') { const s = g.lay.spots[d.at]; return { x: s.x, y: s.y, z: s.z }; } return { x: d.at[0], y: g.lay.ground(d.at[0], d.at[1]), z: d.at[1] }; }
  start(d: Def, replay = false, stage = 0) {
    const g = this.g; if (this.run) return; g.papo.hush(); g.empina.fim(); if (replay) this.back = { x: g.player.x, y: g.player.y, z: g.player.z, yaw: g.player.me.yaw, time: g.env.time }; g.police?.clear(true); this.ending = null; this.near = null; g.hud?.prompt(null); this.way = null; if (!d.side) { g.hud?.banner(d.title, fmt(['Capítulo {n} · {c}', 'Chapter {n} · {c}', 'Capítulo {n} · {c}'], { n: d.n, c: CIDADE.nome }), 'missao'); g.audio?.ui('missao'); } g.audio?.dub.prepare(d.side ? 'atividades' : d.cidade ? 'c_' + d.cidade : d.n < 5 ? 'ato1' : d.n < 8 ? 'ato2' : 'ato3'); const r = new Run(g, d); r.replay = replay; this.run = r; visitas.anota('missao_inicio', { missao: d.id, nome: d.title[0], tipo: d.side ? 'atividade' : 'historia', de_novo: replay }); if (g.player.me.dead) g.player.revive(g.player.x, g.player.y, g.player.z, g.player.me.yaw); if (d.hour !== undefined) g.env.setTime(d.hour); if (d.weather) g.env.set(d.weather, true); if (!d.side && g.player.me.hp < 100) g.player.me.hp = 100; r.begin(stage);
  }
  private finish() {
    const g = this.g, r = this.run!, d = r.def, s = this.save, P = g.player; d.onPass?.(r); const medal = r.retries ? 1 : r.t <= d.par ? 3 : 2, was = s.best[d.id], first = !s.done.includes(d.id); visitas.anota('missao_fim', { missao: d.id, nome: d.title[0], tipo: d.side ? 'atividade' : 'historia', medalha: medal, segundos: Math.round(r.t), repetiu: r.retries }); if (!d.side) { if (first) s.done.push(d.id); if (!was || medal > was.medal || (medal === was.medal && r.t < was.t)) s.best[d.id] = { t: r.t, medal }; } const pay = d.side ? d.reward + (r.bag.bonus ?? 0) : first ? d.reward : Math.round(d.reward * 0.35); P.money += pay; this.release(r); this.run = null; g.hud?.objective(null); g.hud?.result({ title: tr(d.title), n: d.n, side: !!d.side, pay, medal: d.side ? 0 : medal, t: r.t, par: d.par, gift: d.gift ? tr(d.gift) : '', first }); g.audio?.ui(d.side ? 'ganhou' : 'passou'); g.police?.clear(); if (this.back) { const b = this.back; this.back = null; void b; } if (!d.side && first) this.news(); this.store(); this.onPass?.(d);
  }
  /** Mission people and cars stay around until nobody looks. */
  private release(r: Run) { const g = this.g; for (const a of r.cast.values()) this.left.push({ p: a.p, t: 25 }); for (const f of r.allies.values()) { this.left.push({ p: f.p, t: 25 }); } for (const f of r.foes) this.left.push({ p: f.p, t: 20 }); for (const a of r.cars.values()) if (a.tag !== 'meu') { a.keep = false; if (a !== g.player.auto) this.left.push({ a, t: 40 }); else if (a.tag !== 'teste') a.tag = 'emprestado'; } for (const a of r.cast.values()) { a.goal = null; a.p.an.loop = a.loop || 'cintura'; } r.cast.clear(); r.allies.clear(); r.foes = []; r.cars.clear(); r.wipe(); }
  retry() { if (!this.run || this.ending !== 'falhou') return; this.ending = null; this.deadT = 0; this.g.hud?.fail(null); this.g.speed = 1; this.run.retry(); }
  skipStage() { if (!this.run || this.ending !== 'falhou') return; this.ending = null; this.deadT = 0; this.g.hud?.fail(null); this.g.speed = 1; this.run.jump(); }
  quit() { const g = this.g, r = this.run; if (!r) return; const d = r.def, P = g.player; this.ending = null; this.deadT = 0; g.speed = 1; g.hud?.fail(null); const c = r.cp; r.wipe(); this.run = null; g.hud?.objective(null); g.police?.clear(true); g.hud?.fade(0, 0.8); const b = this.back, s = d.side && c ? c : this.spotOf(d); this.back = null; if (b) { P.revive(b.x, b.y, b.z, b.yaw); g.env.setTime(b.time); } else if (P.me.dead || !d.side) { const y = g.phys.floor(s.x + 3, s.z + 1, s.y + 1.6); P.revive(s.x + 3, y + 0.03, s.z + 1, 0); } }

  // ---- messages
  /** Somebody writes when there is something new to do. */
  news() { for (const m of [...this.offers, ...this.longe]) { if (this.save.mail.some((q) => q.key === m.id)) continue; this.save.mail.push({ from: m.who, key: m.id, seen: false }); this.g.hud?.toast(CAST[m.who].name, m.brief, 'mensagem'); this.g.audio?.ui('mensagem'); } }

  // ---- everyday
  /** The sky changes by itself while nobody is on a mission: every few hours of the game, as often as the city has each weather. Where it rains every afternoon, it does. */
  private tempo = 0; private chove = false;
  private ceu() {
    const g = this.g, E = g.env; if (this.run || this.ending || E.frozen) return; const h = E.day * 24 + E.time, c = CIDADE.chuvaDaTarde; if (!this.tempo) this.tempo = h + 2 + g.rnd() * 3;
    if (c) { const d = E.time > c[0] && E.time < c[1]; if (d !== this.chove) { this.chove = d; E.set(d ? 'chuva' : 'limpo'); this.tempo = h + 2 + g.rnd() * 3; } if (d) return; }
    if (h > this.tempo || h < this.tempo - 30) { this.tempo = h + 2 + g.rnd() * 3.5; E.random(g.rnd()); }
  }
  update(dt: number) {
    const g = this.g, P = g.player; this.t += dt; this.save.played += dt; this.tidy(dt); this.taxi.update(dt); this.ceu(); this.pipas.update(dt); this.sabores.update(dt); this.ambulantes.update(dt); if (P.me.dead && !this.ending) { this.deadT += dt; if (this.deadT === dt) { g.audio?.ui('morte'); } g.speed = 0.45; if (this.deadT > 1.5) { g.speed = 1; this.deadT = 0; if (this.run) this.lose(this.run.failed ?? (this.g.player.me.id === 'nando' ? ['Nando foi parar no hospital.', 'Nando ended up in hospital.', 'Nando acabó en el hospital.'] : ['Téo foi parar no hospital.', 'Téo ended up in hospital.', 'Téo acabó en el hospital.'])); else this.hospital(); } return; }
    if (this.ending) return; const r = this.run; if (r) { r.tick(dt); if (r.failed) this.lose(r.failed); else if (r.passed) this.finish(); else if (!r.film) this.ladder(); return; } if (this.quiet) return; this.lembrete(); this.compras.update(dt);
    if(g.mundo.noPedagio)return;
    const passageiro=g.mundo.bilhete;
    if(passageiro){
      // Opening the counter hides its prompt, even when still in reach.
      this.near={name:RITMO,use:()=>g.mundo.linha?.acelerar()};
      this.prompting=true;
      g.hud?.prompt(RITMO);
      return;
    }
    this.roam(); if ((this.savedT += dt) > 45 && !g.police?.level && !P.me.down) { this.savedT = 0; this.store(); }
  }
  private lose(why: Txt) { const g = this.g, r = this.run!; if (this.ending) return; this.ending = 'falhou'; r.actualFails++; visitas.anota('missao_falha', { missao: r.def.id, nome: r.def.title[0], etapa: r.stage + 1, motivo: why[0] }); r.calar(); r.failed = why; g.player.control = false; g.hud?.cinema(false); g.hud?.line(null); g.hud?.prompt(null); g.audio?.ui('falhou'); g.hud?.fail({ title: tr(r.def.title), why: tr(why), retry: () => this.retry(), quit: () => this.quit(), skip: r.actualFails >= 2 && !r.def.side ? () => this.skipStage() : null }); }
  /** What can be used within reach while roaming free. */
  private roam() {
    const g = this.g, P = g.player, p = P.pos, me = P.me; let best: { name: Txt; use: () => void } | null = this.taxi.oferta, bd = 1e9; if (!best && !this.taxi.embarcado && !me.down && !g.cam.free && !g.embarcado && !g.cabo?.vou && !(g.police && g.police.level > 0 && P.auto)) {
      const sp = P.auto ? P.auto.v.speedAbs : 0; if (!g.police?.level && sp < 3) for (const d of [...this.offers, ...(this.casa ? SIDES : []).filter((q) => q.need.every((n) => this.save.done.includes(n)))]) { const s = this.spotOf(d), l = Math.hypot(s.x - p.x, s.z - p.z); if (l < (P.auto ? 5.5 : 2.8) && l < bd && Math.abs(s.y - p.y) < 4) { bd = l; best = { name: d.side ? d.title : fmt(['Missão: {t}', 'Mission: {t}', 'Misión: {t}'], { t: d.title }), use: () => this.start(d) }; } }
      for (const q of this.places) {
        if(P.auto ? !q.car || sp>2.5 : q.car===true)continue;
        const l = Math.hypot(q.x - p.x, q.z - p.z);
        if (l >= bd || Math.abs(q.y - p.y) >= 3.5) continue;
        if(l>=q.r)continue;
        if (!q.when || q.when()) {
          bd = l;
          best = { name: typeof q.verb === 'function' ? q.verb() : q.verb, use: q.use };
        }
      }
    }
    this.near = best; if (best) { g.hud?.prompt(best.name); this.prompting = true; if (g.input.hits('interagir') && P.control && !P.locked && !g.cam.free) { g.hud?.prompt(null); best.use(); } } else if (this.prompting) { this.prompting = false; g.hud?.prompt(null); } if (!best && !this.taxi.embarcado) this.ladder();
  }
  /** what the interface shows on behalf of the ladder */ private mine: object | null = null;
  /** The ladder is used wherever nothing else claims the key: also in the middle of a mission. */
  private ladder() {
    const g = this.g, H = g.hud, I = g.input, o = H && H.ask !== this.mine && H.asking ? null : g.trens.map((t) => t.offer()).find((q) => q) ?? g.cabo?.offer() ?? g.brinquedos?.offer() ?? g.futebol?.offer() ?? g.dancas?.offer() ?? g.foguete?.offer() ?? g.fogo?.offer() ?? g.quadrilha?.offer() ?? g.aurora?.offer() ?? g.mercado?.offer() ?? g.upa?.offer() ?? g.bichos?.offer() ?? g.predios.offer() ?? g.arsenal.offer() ?? g.voo.offer() ?? g.entregas.offer() ?? g.caes?.offer() ?? g.escadas.offer() ?? g.anuncios?.offer(); if (!o) { if (this.mine && H?.ask === this.mine) H.prompt(null); this.mine = null; return; } H?.prompt(o.name, false, o.alt?.name ?? null); this.mine = H?.ask ?? null;
    const use = o.name && I.hits('interagir') ? o.use : o.alt && I.hits('recarregar') ? o.alt.use : null; if (use) { H?.prompt(null); this.mine = null; use(); }
  }
  /** Everything that deserves a symbol on the map or in the world. */
  marks(): { x: number; y: number; z: number; kind: MarkKind; far: boolean; r: number; beam: boolean; name: Txt | null; m: Mark | null }[] {
    const o: ReturnType<Director['marks']> = [], r = this.run; if (r) { for (const m of r.marks) { const p = m.at(); o.push({ x: p.x, y: p.y, z: p.z, kind: m.kind, far: true, r: m.r, beam: m.beam, name: null, m }); } return o; } if (this.quiet||this.g.mundo.exterior||this.g.mundo.bilhete) return o; const alvo = this.taxi.alvo; if (alvo) o.push({ x: alvo.x, y: alvo.y, z: alvo.z, kind: this.taxi.embarcado ? 'lugar' : 'carro', far: true, r: 1.5, beam: !this.taxi.embarcado, name: this.taxi.embarcado ? this.taxi.atual!.destino.nome : [DICO, DICO, DICO], m: null }); for (const q of this.g.empina.marks()) o.push({ ...q, kind: 'pipa', far: true, r: 1.6, beam: false, m: null }); for (const q of this.compras.marcas()) o.push({ ...q, kind: 'entrega', far: true, beam: false, m: null }); if (!this.g.police?.level) { for (const d of this.offers) { const s = this.spotOf(d); o.push({ ...s, kind: 'missao', far: true, r: 1.6, beam: true, name: d.title, m: null }); } /* the next chapter is somewhere else: the ways out of town light up */ const l = this.offers.length ? null : this.longe[0]; if (l) for (const k of ['estrada', 'embarque', 'rodoviaria']) { const s = this.g.lay.spots[k]; if (s) o.push({ x: s.x, y: s.y, z: s.z, kind: 'missao', far: true, r: 1.6, beam: true, name: fmt(['Viajar para {c}', 'Travel to {c}', 'Viajar a {c}'], { c: destino(l.cidade ?? 'saotelmo').nome }), m: null }); } } for (const d of this.casa ? SIDES : []) { if (!d.need.every((n) => this.save.done.includes(n))) continue; const s = this.spotOf(d); o.push({ ...s, kind: d.id.startsWith('entrega') ? 'entrega' : 'corrida', far: false, r: 1.4, beam: true, name: d.title, m: null }); } return o;
  }
  private tidy(dt: number) { const g = this.g; for (let i = this.left.length - 1; i >= 0; i--) { const l = this.left[i]; l.t -= dt; const q = l.p ? l.p.p : l.a!.v.b.p, gone = l.p ? l.p.gone : l.a!.gone; if (gone || (l.a && (l.a === g.player.auto || g.garage.has(l.a)))) { this.left.splice(i, 1); continue; } const d = Math.hypot(q.x - g.player.x, q.z - g.player.z); if (l.t < 0 && (d > 90 || (d > 25 && !g.onScreen(q.x, q.y + 1, q.z, 2)))) { this.left.splice(i, 1); if (l.p) g.dismiss(l.p); else g.scrap(l.a); } } }

  // ---- bad days
  /** One wakes up beside a stretcher of the clinic. The visit costs nothing; the medicine they had run out of does. */
  private hospital() { const g = this.g, P = g.player, s = g.upa?.acorda() ?? g.lay.spots.hospital, fee = Math.min(300, Math.round(P.money * FEE * 0.5)), q = g.par; P.stats.upas++; g.hud?.fade(1, 0.01); P.money -= fee; g.police?.clear(true); P.revive(s.x, g.upa ? s.y : g.phys.floor(s.x, s.z, s.y + 1.6) + 0.03, s.z, s.r); if (q && !q.p.down) q.beside(s.x + Math.cos(s.r) * 1.1, s.y, s.z - Math.sin(s.r) * 1.1, s.r); g.env.avanca(5); g.hud?.fade(0, 1.4); g.hud?.toast(['Alta da UPA', 'Discharged from the clinic', 'Alta de la UPA'], fmt(['A consulta foi de graça. O remédio em falta saiu por {n}.', 'The visit was free. The medicine they had run out of cost {n}.', 'La consulta fue gratis. El remedio que faltaba salió {n}.'], { n: money(fee) }), 'hospital'); this.store(); }
  private arrested() {
    const g = this.g, P = g.player, nando = P.me.id === 'nando'; P.stats.prisoes++; P.control = false; P.me.an.loop = 'maos'; g.audio?.ui('preso'); g.hud?.banner(nando ? ['Detido', 'Busted', 'Detenido'] : ['Detida', 'Busted', 'Detenida'], '', 'preso'); g.combat.after(2.2, () => { g.police!.busted = false; P.me.an.loop = ''; if (this.run) { this.lose(nando ? ['Nando foi detido.', 'Nando was arrested.', 'Nando fue detenido.'] : ['Téo foi detida.', 'Téo was arrested.', 'Téo fue detenida.']); return; } const s = g.lay.spots.delegacia, fee = Math.min(900, Math.round(P.money * FEE * 1.5)); g.hud?.fade(1, 0.01); P.money -= fee; g.police!.clear(true); P.revive(s.x, g.phys.floor(s.x, s.z, s.y + 1.6) + 0.03, s.z, s.r); P.control = true; g.env.avanca(5); g.hud?.fade(0, 1.4); g.hud?.toast(['Fiança paga', 'Bail paid', 'Fianza pagada'], money(fee), 'preso'); this.store(); });
  }

  // ---- vehicles that belong to the player
  buyCar(id: string, c1: number, c2: number, kit = ''): boolean {
    const P = this.g.player, m = priceOf(id, kit);
    if (P.money < m) return false;
    const teste = P.auto;
    if (teste?.tag === 'teste' && teste.id === id && !kit) {
      if (teste.gone || teste.v.dead || teste.v.broken) return false;
      this.registra(teste);
      P.money -= m;
      this.g.audio?.ui('caixa');
      this.store();
      return true;
    }
    const garage = this.save.garage, i = garage.length;
    const c: SavedCar = { id, c1, c2, kit, box: false };
    garage.push(c);
    // A sale is only complete once the player can actually take delivery.
    if (!this.fetch(i)) { garage.pop(); return false; }
    P.money -= m; this.g.audio?.ui('caixa'); this.store(); return true;
  }
  owned = new Map<number, Auto>();
  /** Brings an owned vehicle: cars to the closest street, boats to the marina, aircraft to the airfield. */
  fetch(i: number): { x: number; z: number; far: boolean } | null {
    const g = this.g, c = this.save.garage[i]; if (!c || !SPEC[c.id]) return null;
    // A stored car can be located by phone, never moved between properties by the delivery service.
    if (c.vaga) { const p = this.vaga(i); return p ? { x: p.x, z: p.z, far: true } : null; }
    const old = this.owned.get(i), P = g.player.pos, k = SPEC[c.id].kind;
    if (old && !old.gone) {
      if (old === g.player.auto) return { x: P.x, z: P.z, far: false };
      if (!old.v.dead && Math.hypot(old.v.b.p.x - P.x, old.v.b.p.z - P.z) < 60) return { x: old.v.b.p.x, z: old.v.b.p.z, far: false };
      if (old.people.length) return null;
    }
    const nearby = (x: number, z: number) => g.autos.filter((a) => a !== old && Math.hypot(a.v.b.p.x - x, a.v.b.p.z - z) < 5);
    const protectedVehicle = (a: Auto) => g.owned(a) || a === g.player.auto || a.role === 'missao' || a.people.length > 0;
    let x: number, y: number, z: number, r: number, far = false;
    if (!terrestre(c.id)) {
      // Some cities have no marina. At a busy marina try the other berths of the same type.
      const keys = k === 'barco' ? (c.id === 'espuma' ? ['jet0', 'jet1'] : ['lancha0', 'lancha1', 'lancha2', 'lancha3'])
        : [c.id === 'carcara' ? 'jato' : k === 'heli' ? 'heli0' : 'aviao0'];
      const s = keys.map((key) => g.lay.spots[key]).find((p) => p && !nearby(p.x, p.z).some(protectedVehicle));
      if (!s) return null;
      x = s.x; y = s.y + 0.2; z = s.z; r = s.r; far = true;
    } else {
      const p = this.entregaNaRua();
      if (!p) return null;
      ({x, y, z, r} = p);
    }
    const around = nearby(x, z);
    if (around.some(protectedVehicle)) return null;
    for (const a of around) g.scrap(a);
    this.entrega(i, { x, y, z, r }); return { x, z, far };
  }
  /** Keep both purchases and test cars clear of other vehicles on the road. */
  private entregaNaRua(teste = false): Spot | null {
    const g = this.g, P = g.player.pos;
    let menor = Infinity;
    let ponto: Spot | null = null;
    g.traffic?.pts.near(P.x, P.z, teste ? 85 : 160, q => {
      const d = Math.hypot(q.x - P.x, q.z - P.z);
      if (d < (teste ? 4 : 16) || g.autos.some(a => Math.hypot(a.v.b.p.x - q.x, a.v.b.p.z - q.z) < 7)) return;
      const peso = d + (teste || g.unseen(q.x, q.y + .5, q.z, 3) ? 0 : 60);
      if (peso >= menor) return;
      const l = g.net.laneAt(q.lane, q.s), x = q.x - l[4] * 1.1, z = q.z + l[3] * 1.1;
      if (teste && g.people.some(p => !p.auto && Math.hypot(p.p.x - x, p.p.z - z) < 3.5)) return;
      const y = g.phys.floor(x, z, q.y + 1.5) + .15, r = Math.atan2(l[3], l[4]);
      ponto = { x, y, z, r };
      menor = peso;
    });
    return ponto;
  }

  podeTestar(): boolean {
    const g = this.g, p = g.player;
    return !p.auto && !p.enter && !p.me.down && !p.script && p.control &&
      p.walker.mode === 'chao' && !this.quiet && !this.run && !g.police?.level &&
      !g.predios.dentro && !g.embarcado && !g.mundo.exterior && !g.mundo.bilhete;
  }

  /** A demonstrator never takes an ownership slot, even across region changes. */
  testar(id: string): boolean {
    const g = this.g, p = g.player, anuncio = ANUNCIOS[id];
    if (anuncio?.tipo !== 'esportivo' || !this.podeTestar()) return false;
    for (const a of [...g.autos]) if (a.tag === 'teste' && a.locked && !a.people.length) g.scrap(a);
    const local = this.entregaNaRua(true);
    if (!local) return false;
    const [c1,c2] = anuncio.cores;
    const a = g.auto(id, local.x, local.y, local.z, local.r, { c1, c2, role: 'jogador', tag: 'teste' });
    p.sitIn(a, 0, true);
    if (g.par && !g.par.stay && !g.par.away && !g.par.p.boarding && !g.par.p.down && !g.par.p.auto && a.who.length > 1) a.board(g.par.p, 1);
    g.cam.snap(local.r);
    return true;
  }

  /** Stepping out on a highway cannot leave the driver stranded. In town,
   * return the key and let ordinary traffic cleanup remove the parked car. */
  private devolverTeste(a: Auto) {
    if (a.tag !== 'teste' || this.g.mundo.exterior || a.gone) return;
    a.locked = true;
    a.keep = false;
    a.role = 'parado';
    if (this.g.player.lastAuto === a) this.g.player.lastAuto = null;
    this.g.traffic?.loose.add(a);
  }

  /** The caller has already found an empty space. Relocate the live vehicle rather than cloning it. */
  private entrega(i: number, p: Spot): Auto {
    const g = this.g, c = this.save.garage[i], old = this.owned.get(i);
    if (old && !old.gone) {
      if (!old.v.dead && !old.v.broken && (old.kind === 'carro' || old.kind === 'moto')) {
        old.v.place(p.x, p.y, p.z, p.r); old.sync(1); return old;
      }
      g.scrap(old);
    }
    const a = g.auto(c.id, p.x, p.y, p.z, p.r, { c1: c.c1, c2: c.c2, kit: c.kit, box: c.box, role: 'parado', tag: 'meu' });
    if (c.hp !== undefined) a.v.hp = c.hp;
    if (c.dirt !== undefined) a.dirt = c.dirt;
    a.keep = true; g.garage.add(a); this.owned.set(i, a); return a;
  }
  /** Existing save indexes also identify vehicles on road trips. Never renumber them. */
  private registra(a: Auto) {
    let i = this.save.garage.length;
    for (const [n, o] of this.owned) if (o === a) { i = n; break; }
    this.save.garage[i] = { ...this.save.garage[i], id: a.id, c1: a.c1, c2: a.c2, kit: a.kit === 'patrol' ? '' : a.kit, box: a.box, hp: a.v.hp, dirt: a.dirt };
    this.owned.set(i, a); a.tag = 'meu'; a.stolen = false; a.keep = true; this.g.garage.add(a);
    return i;
  }
  /** Services update an owned vehicle without registering a borrowed one or saving a paint preview. */
  saveService(a: Auto) {
    for (const [i, owned] of this.owned) {
      if (a !== owned) continue;
      const c = this.save.garage[i];
      c.hp = a.v.hp; c.dirt = a.dirt;
      this.store(); break;
    }
  }
  /** Registration at the workshop does not park the car. */
  keep(a: Auto): boolean {
    if (a.gone || a.tag === 'teste') return false;
    this.registra(a); this.store(); return true;
  }
  vaga(i: number) {
    const v = this.save.garage[i]?.vaga;
    if (!v || !this.save.imoveis[v.garagem] || !Number.isInteger(v.numero)) return;
    const imovel = this.g.lay.imoveis.find((im) => im.id === v.garagem), p = imovel?.vagas[v.numero - 1];
    if (imovel && p) return { ...p, ...v, imovel };
  }
  /** Keep a real, boardable vehicle at the painted space, including after a collision or a reload. */
  private fixa(a: Auto, p: Spot) {
    const v = a.v, b = v.b.b;
    a.role = 'jogador'; a.age = 0; a.keep = true; v.engineOn = false;
    v.place(p.x, p.y + 0.10, p.z, p.r); a.sync(1);
    b.lockTranslations(true, false); b.lockRotations(true, false); b.sleep();
  }
  private reporGaragens() {
    if (!this.casa) return;
    const usadas = new Set<string>();
    this.save.garage.forEach((c, i) => {
      if (!c.vaga) return;
      const p = this.vaga(i), key = c.vaga.garagem + '/' + c.vaga.numero;
      // If an imported assignment is stale, retain ownership and make it available by phone.
      if (!p || !terrestre(c.id) || this.owned.has(i) || usadas.has(key)) { delete c.vaga; return; }
      usadas.add(key);
      this.fixa(this.entrega(i, p), p);
    });
  }
  /** Entering directly through a door and choosing a vehicle from its garage have the same effect. */
  private retira(a: Auto) {
    for (const [i, carro] of this.owned) {
      if (carro !== a || !this.save.garage[i]?.vaga) continue;
      a.v.b.b.lockTranslations(false, true); a.v.b.b.lockRotations(false, true);
      delete this.save.garage[i].vaga;
      this.store();
      return;
    }
  }
  estaciona(a: Auto, im: Imovel, numero: number, preco: number): boolean {
    const g = this.g, P = g.player, p = im.vagas[numero - 1];
    if (!p || !this.save.imoveis[im.id] || !g.lay.imoveis.includes(im) || P.auto !== a || a.gone || a.tag === 'teste' || P.money < preco) return false;
    if (this.save.garage.some((q) => q.vaga?.garagem === im.id && q.vaga.numero === numero)) return false;
    const junto = g.par?.aboard || g.par?.p.boarding?.a === a;
    P.money -= preco;
    const i = this.registra(a);
    this.save.garage[i].vaga = { garagem: im.id, numero };
    P.leave(true); this.fixa(a, p); P.lastAuto = null;
    const e = im.entrada;
    P.warp(e.x, e.y + 0.08, e.z, e.r + Math.PI);
    if (junto) g.par!.join();
    this.store(); return true;
  }

  // ---- hooks called by the game
  harmed(p: Person, d: number, by: Person | null) { const r = this.run; if (!r) return; if (p === this.g.player.me) r.hurt += d; else if (by === this.g.player.me) r.shots++; void sat; }
  died(_p: Person, _by: Person | null, _how: string) {} noise(_x: number, _z: number, _r: number, _by: Person | null) {} crashed(_a: Auto, _o: Auto | null, _dv: number) {} wanted(_l: number) {}
}
