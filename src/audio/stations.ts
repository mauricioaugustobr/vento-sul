// Radio stations of São Telmo and their songs, one corner of Brazil at a time. Every tune was written for the game; see tools/audio.
import type { Txt } from '../core/i18n.ts';
import REGIONAL from './regionais.json' with { type: 'json' };
export interface Song { file: string; title: string; by: string; uf?: string }
export interface RegionalSong extends Song { uf: string; radio: string; estilo: string; bpm: number; duracaoAlvo: number }
export interface Station { id: string; name: string; tag: Txt; songs: Song[] }
const BASE: Station[] = [
  { id: 'maresia', name: 'Maresia da Gafieira', tag: ['Choro, samba e jazz na cozinha da Dona Zefa', 'Choro, samba and jazz from Dona Zefa’s kitchen', 'Choro, samba y jazz en la cocina de Dona Zefa'], songs: [{ file: 'maresia1', uf: 'RJ', title: 'Rede na Varanda', by: 'Trio Pé na Areia' }, { file: 'maresia2', uf: 'RJ', title: 'Café das Seis', by: 'Nair do Cais' }, { file: 'maresia3', uf: 'RJ', title: 'Curva da Enseada', by: 'Quarteto do Trapiche' }] },
  { id: 'batida', name: 'Baile da Laje', tag: ['Funk, hip-hop e eletrônica no embalo do baile', 'Brazilian funk, hip-hop and electronic dance beats', 'Funk, hip-hop y electrónica al ritmo del baile'], songs: [{ file: 'batida1', uf: 'RJ', title: 'Luz de Poste', by: 'Zona Neutra' }, { file: 'batida2', uf: 'PA', title: 'Treme no Trapiche', by: 'Lívia 303' }, { file: 'batida3', uf: 'RJ', title: 'Farol na Laje', by: 'Baile do Mirante' }] },
  { id: 'sertao', name: 'Fole de Feira', tag: ['Forró, xote e baião do Nordeste', 'Forró, xote and baião from Northeast Brazil', 'Forró, xote y baião del Nordeste brasileño'], songs: [{ file: 'sertao1', title: 'Poeira na Sanfona', by: 'Zé do Fole e os Compadres' }, { file: 'sertao2', title: 'Lampião de Feira', by: 'Banda de Pífanos do Umbuzeiro' }, { file: 'sertao3', title: 'Dois Passos na Feira', by: 'Trio Mandacaru' }] },
  { id: 'dub', name: 'Radiola do Mangue', tag: ['Reggae, dub e fusões brasileiras', 'Reggae, dub and Brazilian fusions', 'Reggae, dub y fusiones brasileñas'], songs: [{ file: 'dub1', uf: 'MA', title: 'Maré Mansa', by: 'Radiola do Boqueirão' }, { file: 'dub2', uf: 'PE', title: 'Caranguejo Elétrico', by: 'Sistema Mangue' }] },
  { id: 'folia', name: 'Cortejo Popular', tag: ['Ritmos de festa do Brasil, do boi ao carnaval', 'Brazilian festival rhythms from Boi to Carnival', 'Ritmos de fiesta de Brasil, del boi al carnaval'], songs: [{ file: 'festa1', uf: 'PE', title: 'Sombrinha no Ar', by: 'Orquestra Passo de Rua' }, { file: 'festa2', uf: 'BA', title: 'Ladeira do Tambor', by: 'Bloco Batuque da Ladeira' }, { file: 'festa3', uf: 'PA', title: 'Banho de Igarapé', by: 'Mestre Curió' }] },
  { id: 'estrada', name: 'Viola de Estrada', tag: ['Viola caipira, sertanejo e rock na estrada', 'Viola caipira, sertanejo and rock on the road', 'Viola caipira, sertanejo y rock en la carretera'], songs: [{ file: 'estrada1', title: 'Porteira Aberta', by: 'Tião e Mineirinho' }, { file: 'estrada2', uf: 'RS', title: 'Galope na Coxilha', by: 'Os Guris do Vanerão' }] },
];
/** Keep station indices (saved in localStorage) and append approved songs in catalogue order. */
export function stationsWith(regional: readonly RegionalSong[]): Station[] {
  return BASE.map((s) => {
    const extra = regional.filter((r) => r.radio === s.id).map(({ file, title, by, uf }) => ({ file, title, by, uf }));
    return { ...s, songs: [...s.songs, ...extra] };
  });
}
export const STATIONS = stationsWith(REGIONAL);
export const SCORE = ['abertura', 'acao', 'corrida', 'tensao', 'voo', 'chefe'] as const;
