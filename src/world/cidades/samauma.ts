import { cidade } from './extremoNorte.ts';

export default cidade({
  id:'samauma', nome:'Rio da Samaúma', uf:'AC', regiao:0,
  praca:['palacio_borracha','Palácio da Borracha',[
    'Os arcos verdes emolduram o centro antigo. À tarde a escadaria vira arquibancada.',
    'Green arches frame the old centre. At dusk people gather on the steps.',
    'Los arcos verdes enmarcan el casco antiguo. Al atardecer la escalinata se llena de gente.']],
  passeio:['poronga','Parque da Poronga',[
    'Na trilha dos seringueiros, uma lamparina do tamanho de uma casa marca o ponto de encontro.',
    'On the rubber tappers’ path a lamp as tall as a house marks the meeting place.',
    'En la senda de los caucheros, una lámpara tan alta como una casa marca el punto de encuentro.']],
  parque:[695,20], trilha:'Mirante da Mata', rio:'Rio da Samaúma', feira:'Mercado das Castanhas',
  ponte:'Passarela do Seringal', tipo:'pensil', altura:51, nivel:798,
  ruas:['Ramal da Onça','Avenida do Avião','Rua dos Seringueiros','Avenida das Acácias','Rua dos Canoeiros','Rua Castanha','Rua da Gameleira'],
  vias:['Rua da Andiroba','Rua do Algodão','Rua das Famílias','Avenida do Palácio','Rua das Mangueiras','Rua do Mercado','Rua do Tucumã','Rua dos Pássaros'],
  vizinhos:['Porto dos Trilhos','Barra do Boto','RO','AM'], comida:['Baixaria com carne','Suco de cupuaçu'],
  leito:[[-1448,688],[-1050,586],[-798,522],[-580,561],[-401,527],[-205,500],[-55,500],[191,500],[336,506],[475,543],[704,637],[972,581],[1436,542]],
  volta:[[1440,762],[1026,818],[805,852],[523,807],[336,746],[105,691],[-181,696],[-495,789],[-850,717],[-1109,806],[-1443,901]],
  grade:(x,z)=>[x+z*.084+20*Math.sin((x+z)/252),z+18*Math.sin(x/153)-x*.048],
  xs:[-448,-307,-177,-64,65,202,335,468], zs:[-301,-195,-85,55,166,278,387],
  paleta:[0xe9cb8e,0x96bfaf,0xb0cec4,0xe9a16d,0xf3dfab,0xa1c4c8,0xda8075],
  clima:{limpo:.38,nublado:.24,chuva:.23,temporal:.10,neblina:.05}, folhagem:[.88,1,.8],
  rua:['arv_c','palm_a','arv_f'], mata:[['arv_a',3.5],['arv_c',2],['banana',1],['palm_a',1.2],['arv_b',1.4]], densidade:.98,
});
