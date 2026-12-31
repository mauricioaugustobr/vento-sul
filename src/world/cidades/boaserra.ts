import { cidade } from './extremoNorte.ts';

export default cidade({
  id:'boaserra', nome:'Boa Serra', uf:'RR', regiao:3,
  praca:['asas_lavrado','Asas do Lavrado',[
    'As penas do monumento ganham tons de cobre no fim do dia. Olhe para o oeste entre as duas asas.',
    'The feathers turn copper at sunset. Look west between the two wings.',
    'Las plumas se tiñen de cobre al atardecer. Mira hacia el oeste entre las dos alas.']],
  passeio:['mesa_serra','Mesa da Serra',[
    'Aqui o campo aberto termina junto aos paredões de pedra. A trilha contorna a base da mesa.',
    'The open grassland ends at the cliffs. A path skirts the foot of the plateau.',
    'La sabana se acaba junto a los acantilados. Un sendero rodea la base de la meseta.']],
  parque:[700,-10], trilha:'Mirante do Buriti', rio:'Rio de Areia', feira:'Feira do Lavrado',
  ponte:'Ponte do Vento Norte', tipo:'losango', altura:82, nivel:812,
  ruas:['Rua do Sol','Rua das Araras','Rua do Buriti','Avenida das Asas','Rua dos Cavalos','Avenida das Pedras','Rua do Rio'],
  vias:['Rua das Palmeiras','Rua do Horizonte','Rua do Rancho','Avenida do Lavrado','Avenida das Serras','Rua do Lago','Rua do Norte','Rua dos Sabiás'],
  vizinhos:['Barra do Boto','Linha do Sol','AM','AP'], comida:['Peixe com damurida','Paçoca de banana'],
  leito:[[-1446,669],[-1180,586],[-937,674],[-640,642],[-400,544],[-195,500],[30,500],[196,500],[336,508],[517,545],[700,614],[1002,532],[1458,693]],
  volta:[[1440,916],[1082,797],[796,842],[576,827],[336,755],[153,693],[-93,717],[-360,756],[-540,802],[-734,914],[-1135,798],[-1444,903]],
  grade:(x,z)=>[x*(1+.00031*z),z+31*(1-Math.cos(x/214))*Math.cos(z/256)],
  xs:[-456,-319,-181,-66,66,181,312,451], zs:[-311,-192,-91,54,166,274,384],
  paleta:[0xf7dcc6,0x94b5b8,0xd39d70,0xb25343,0xd9b287,0xc5cfa5,0xe2b26f],
  clima:{limpo:.57,nublado:.18,chuva:.14,temporal:.08,neblina:.03}, folhagem:[1.12,1,.74],
  rua:['palm_a','arv_d','arv_e'], mata:[['arv_f',2.4],['arv_d',2],['palm_a',1.6],['arv_b',.6]], densidade:.31,
});
