// Projetos originais do Vento Sul. Os identificadores são permanentes nos saves.
// Cada linha combina o conjunto motriz com o chassi e a aerodinâmica do modelo.
import { FROTA } from './frota.ts';

type Motor = 'aspirado' | 'turbo' | 'boxer' | 'hibrido' | 'eletrico';
type Projeto = [
  id:string, nome:string, ano:number, preco:number, peso:number,
  m:number, hp:number, top:number, drv:'a'|'r', gears:number,
  motor:Motor, cyl:number, litros:number, red:number, v1:number,
  wf:number, mu:number, cda:number, df:number, freq:number, encosto:number,
];
const projetos:Projeto[]=[
  // Leves, do roadster de entrada à berlineta de motor central.
  ['sp01','Arpoador S',2026,59000,145,1080,188,222,'r',6,'aspirado',4,2,7600,59,.51,1.08,.61,.12,1.76,23],
  ['sp02','Cascavel R',2026,72000,130,1256,237,235,'r',6,'boxer',4,2.4,7500,62,.53,1.10,.60,.18,1.81,24],
  ['sp03','Jandaia 280',2025,99000,103,1144,280,258,'r',7,'turbo',4,1.8,7000,65,.44,1.13,.57,.27,1.88,25],
  ['sp04','Cobalto GT',2026,118000,92,1535,410,272,'r',6,'turbo',6,3,7000,70,.54,1.14,.66,.31,1.86,23],
  ['sp05','Gávea 3.0',2026,126000,88,1498,442,281,'r',8,'turbo',6,3,7300,66,.51,1.16,.61,.42,1.92,24],
  ['sp06','Gavião MR',2026,157000,82,1378,405,289,'r',7,'turbo',6,3.5,7480,74,.41,1.18,.60,.53,2.06,26],
  // Coupés de rua, motores dianteiros, centrais e traseiros.
  ['sp07','Estalo CS',2026,172000,78,1667,538,301,'r',8,'turbo',6,3,7250,63,.52,1.17,.67,.55,1.98,23],
  ['sp08','Ferro Negro',2026,149000,75,1789,510,269,'r',6,'aspirado',8,5,7500,77,.55,1.12,.76,.34,1.83,22],
  ['sp09','Araponga T',2026,221000,64,1484,485,309,'r',8,'boxer',6,3,7500,69,.39,1.19,.58,.48,2.01,24],
  ['sp10','Curva RS',2026,312000,37,1437,532,315,'r',7,'boxer',6,4,9140,82,.38,1.29,.73,1.19,2.29,26],
  ['sp11','Camburi Spyder',2026,245000,56,1561,475,295,'r',8,'turbo',6,3,7200,71,.49,1.15,.65,.36,1.89,24],
  ['sp12','Candeia V8',2026,280000,49,1695,668,327,'r',8,'turbo',8,4,7150,77,.50,1.21,.69,.67,2.05,24],
  // Gran turismo, esportivos de pista e elétrico de longa distância.
  ['sp13','Costa Azul',2027,337000,43,1732,652,321,'r',8,'turbo',8,3.9,7650,79,.49,1.19,.63,.49,1.94,23],
  ['sp14','Imperial 12',2026,495000,27,1802,843,344,'r',8,'aspirado',12,6.5,9500,88,.48,1.24,.67,.82,2.08,25],
  ['sp15','Lince 63',2026,345000,38,1887,628,317,'a',9,'turbo',8,4,7100,64,.54,1.18,.70,.48,1.96,23],
  ['sp16','Pantera R',2025,378000,32,1448,647,329,'r',7,'aspirado',10,5.2,8720,84,.42,1.26,.68,.98,2.22,27],
  ['sp17','Atlântico HX',2026,426000,33,1712,716,326,'a',8,'hibrido',6,3.6,7620,76,.40,1.25,.65,.78,2.05,24],
  ['sp18','Horizonte E',2026,292000,39,2218,801,285,'a',1,'eletrico',0,0,17800,285,.49,1.18,.54,.38,1.87,23],
  // Motor central, com assistência elétrica em três dos seis projetos.
  ['sp19','Garça V6',2026,408000,32,1489,698,326,'r',8,'hibrido',6,3,8530,82,.42,1.24,.62,.79,2.15,27],
  ['sp20','Mistral S',2026,487000,26,1403,763,336,'r',7,'turbo',8,4,8450,85,.42,1.27,.64,.92,2.17,27],
  ['sp21','Corisco Z',2026,454000,24,1680,791,342,'r',8,'aspirado',8,5.5,8870,91,.41,1.29,.73,1.30,2.26,27],
  ['sp22','Guará 880',2026,588000,20,1549,880,339,'r',8,'hibrido',6,3,8860,88,.41,1.31,.69,1.35,2.28,28],
  ['sp23','Tempestade',2027,637000,18,1741,934,346,'a',8,'hibrido',8,4,10000,90,.43,1.28,.68,.97,2.16,26],
  ['sp24','Quimera 12',2026,759000,14,1764,834,351,'a',8,'aspirado',12,6.5,9340,94,.43,1.26,.71,1.10,2.18,28],
  // Baixa produção, elétricos de alto desempenho e hipercarros.
  ['sp25','Íon XR',2026,815000,12,2044,1235,354,'a',1,'eletrico',0,0,19500,354,.46,1.28,.61,.89,2.08,26],
  ['sp26','Fúria 1050',2027,872000,11,1665,1050,361,'a',8,'hibrido',8,4,8640,89,.44,1.30,.70,1.18,2.22,28],
  ['sp27','Lótus de Fogo',2026,958000,9,1952,1480,368,'a',1,'eletrico',0,0,20600,368,.45,1.31,.63,1.33,2.26,27],
  ['sp28','Conde LM',2026,1150000,7,1450,1210,356,'a',8,'hibrido',6,3,9200,87,.42,1.36,.78,1.91,2.42,28],
  ['sp29','Tormenta Uno',2027,1370000,6,1528,1280,363,'r',8,'hibrido',8,4,9130,99,.41,1.35,.73,1.63,2.37,28],
  ['sp30','Raio Boreal',2027,1620000,4,2165,1870,402,'a',1,'eletrico',0,0,22000,402,.47,1.37,.65,1.59,2.31,28],
];

export const ESPORTIVOS=projetos.map(([id,nome,ano,preco,peso,m,hp,top,drv,gears,motor,cyl,litros,red,v1,wf,mu,cda,df,freq,encosto])=>({
  id,nome,ano,tipo:'esportivo' as const,preco,peso,m,hp,top,drv,gears,motor,cyl,litros,red,v1,wf,mu,cda,df,freq,encosto,
}));
// As pinças usam a mesma pintura no mundo e nas imagens da loja.
export const COR_PINCA: Readonly<Record<string, number | undefined>> = {
  forja:0xd52d21, dupla:0xf1ae26, turbina:0x4ce2c4, trama:0xdc361b, vetor:0xf49029,
};

export const FROTA_COMPLETA=[...FROTA,...ESPORTIVOS];
