// Every line that somebody says aloud, with the pack it goes to: node tools/voz/linhas.mjs > lines.json
import { readFileSync } from 'node:fs'; import { collect } from '../i18n/extract.mjs'; import { key } from '../../src/audio/dub.ts'; import { RUA, ORDEM } from '../../src/actors/falas.ts'; import { SABORES } from '../../src/world/brasil.ts'; import { PREGAO, VALEU, VENDE } from '../../src/game/pregao.ts'; import { CAIXA, CAOS, COMERCIAL, FESTA, GRITOS, LOCUTOR, NA_FILA, RELAMPAGO } from '../../src/game/locutor.ts';
import { GRAVADAS } from '../../src/game/plantao.ts';
const VOZES = JSON.parse(readFileSync(new URL('../../public/vozes/index.json', import.meta.url), 'utf8')).l, gravada = (who, t) => key(who, t) in VOZES;
export const lines = [], DE_CASA = new Set(['teo', 'nando', 'zefa', 'kenji', 'iara', 'binho', 'brito', 'valadares', 'maresia', 'povo', 'guarda', 'pai']);
/** until a line is recorded the game shows its subtitle alone */ const espera = (who, t) => (gravada(who, t) ? {} : { aguarda: true });
const out = lines, seen = new Set(), add = (pack, who, text, extra = {}) => { const k = key(who, text); if (seen.has(k)) return; seen.add(k); out.push({ k, pack, who, text, ...extra }); };
for (const l of collect().lines) { if (!/[ .!?…]/.test(l.t[0])) continue; const v = /story\/viagens\/(\w+)/.exec(l.at)?.[1], f = v ? 'c_' + v : /story\/(ato\d)/.exec(l.at)?.[1] ?? 'atividades'; /* the people of São Telmo keep the voice they have: their lines on the trips are still to be recorded */ add(f, l.who, l.t[0], (v || l.at.startsWith('game/desafios')) && (DE_CASA.has(l.who) || !gravada(l.who, l.t[0])) && !gravada(l.who, l.t[0]) ? { aguarda: true } : {}); }
const taxi = collect().texts.filter((q) => q.at.startsWith('game/activities.ts')); const say = taxi.find((q) => q.t[0].startsWith('Bom dia! Toca')).at;
for (const q of taxi) if (q.at === say || q.t[0].startsWith('Quem te deu essa carteira')) for (const who of ['passageira', 'passageiro']) add('atividades', who, q.t[0]);
for (const s of SABORES) { const woman = /^(Dona|Baiana)/.test(s.nome); add('sabores', s.uf, s.fala[0], { woman, terra: s.uf }); add('sabores', s.uf, 'Bom apetite!', { woman, terra: s.uf }); }
for (const who of VENDE) { for (const l of PREGAO) add('gelados', who, l[0], { woman: who === 'vendedora', grupo: 'pregao', ...espera(who, l[0]) }); for (const l of VALEU) add('gelados', who, l[0], { woman: who === 'vendedora', ...espera(who, l[0]) }); }
// the supermarket of Guanabela: the man with the microphone and the clerks at the tills
for (const l of [...LOCUTOR, ...Object.values(FESTA), ...Object.values(COMERCIAL), ...CAOS, ...RELAMPAGO.map((o) => o.grito)]) add('guanabelo', 'locutor', l[0], espera('locutor', l[0])); for (const l of CAIXA) add('guanabelo', 'caixa', l[0], { woman: true, ...espera('caixa', l[0]) }); for (const l of [...NA_FILA, ...GRITOS]) for (const who of ['freguesa', 'fregues']) if (who === 'freguesa' || !l[0].includes('marido')) add('guanabelo', who, l[0], { woman: who === 'freguesa', ...espera(who, l[0]) });
// the emergency clinic every city has
for (const [who, t] of GRAVADAS) add('upa', who, t, { woman: !['enfermeiro', 'motorista', 'fregues'].includes(who), ...espera(who, t) });
for (const [grupo, L] of [...Object.entries(RUA), ...Object.entries(ORDEM)]) for (const l of L) for (const g of ['f', 'm']) add('rua', g, l[1], { woman: g === 'f', terra: l[0], order: Object.values(ORDEM).includes(L), grupo });
if (process.argv[1]?.endsWith('linhas.mjs')) console.log(JSON.stringify(out, null, 1));
