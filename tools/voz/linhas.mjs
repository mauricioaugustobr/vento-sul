// Every line that somebody says aloud, with the pack it goes to: node tools/voz/linhas.mjs > lines.json
import { collect } from '../i18n/extract.mjs'; import { key } from '../../src/audio/dub.ts'; import { RUA, ORDEM } from '../../src/actors/falas.ts'; import { SABORES } from '../../src/world/brasil.ts'; import { PREGAO, VALEU, VENDE } from '../../src/game/pregao.ts';
export const lines = [];
const out = lines, seen = new Set(), add = (pack, who, text, extra = {}) => { const k = key(who, text); if (seen.has(k)) return; seen.add(k); out.push({ k, pack, who, text, ...extra }); };
for (const l of collect().lines) { if (!/[ .!?…]/.test(l.t[0])) continue; const f = /story\/(ato\d)/.exec(l.at)?.[1] ?? 'atividades'; add(f, l.who, l.t[0]); }
const taxi = collect().texts.filter((q) => q.at.startsWith('game/activities.ts')); const say = taxi.find((q) => q.t[0].startsWith('Bom dia! Toca')).at;
for (const q of taxi) if (q.at === say || q.t[0].startsWith('Quem te deu essa carteira')) for (const who of ['passageira', 'passageiro']) add('atividades', who, q.t[0]);
for (const s of SABORES) { const woman = /^(Dona|Baiana)/.test(s.nome); add('sabores', s.uf, s.fala[0], { woman, terra: s.uf }); add('sabores', s.uf, 'Bom apetite!', { woman, terra: s.uf }); }
// aguarda: not recorded yet, the game shows the subtitle alone
for (const who of VENDE) { for (const l of PREGAO) add('gelados', who, l[0], { woman: who === 'vendedora', grupo: 'pregao', aguarda: true }); for (const l of VALEU) add('gelados', who, l[0], { woman: who === 'vendedora', aguarda: true }); }
for (const [grupo, L] of [...Object.entries(RUA), ...Object.entries(ORDEM)]) for (const l of L) for (const g of ['f', 'm']) add('rua', g, l[1], { woman: g === 'f', terra: l[0], order: Object.values(ORDEM).includes(L), grupo });
if (process.argv[1]?.endsWith('linhas.mjs')) console.log(JSON.stringify(out, null, 1));
