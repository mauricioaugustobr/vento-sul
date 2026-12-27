// The story in ten chapters. Each one takes the couple to another city and brings back what São Telmo needs; every mission opens the next.
import { ATO1 } from './ato1.ts';
import { ATO2 } from './ato2.ts';
import { ATO3 } from './ato3.ts';
import type { Def } from './run.ts';
import { BARRA_DO_BOTO } from './viagens/barradoboto.ts';
import { CANDANGOPOLIS } from './viagens/candangopolis.ts';
import { JUA_DO_SERTAO } from './viagens/juadosertao.ts';
import { PONTA_DOS_VENTOS } from './viagens/pontadosventos.ts';
import { PORTO_TUIUIU } from './viagens/portotuiuiu.ts';
import { NOVA_NEBLINA } from './viagens/novaneblina.ts';
import { OURO_ALTO } from './viagens/ouroalto.ts';
import { SANTA_LADEIRA } from './viagens/santaladeira.ts';
import { SAO_GAROA } from './viagens/saogaroa.ts';

const [m1, m2, m3, m4] = ATO1, [m5, m6, m7] = ATO2, [m8, m9, m10] = ATO3;
export const MISSIONS: Def[] = [m1, OURO_ALTO, m2, CANDANGOPOLIS, m3, SAO_GAROA, m4, SANTA_LADEIRA, m5, BARRA_DO_BOTO, m6, NOVA_NEBLINA, m7, JUA_DO_SERTAO, m8, PORTO_TUIUIU, m9, m10, PONTA_DOS_VENTOS];
MISSIONS.forEach((m, i) => { m.need = i ? [MISSIONS[i - 1].id] : []; });
