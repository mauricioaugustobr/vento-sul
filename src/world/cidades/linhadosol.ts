import { cidade } from './extremoNorte.ts';

export default cidade({
  id:'linhadosol', nome:'Linha do Sol', uf:'AP', regiao:1,
  praca:['equinocio','Marco do Equinócio',[
    'Repare na sombra dos dois pilares. As marcas no piso formam um enorme relógio solar.',
    'Watch the shadow of the two pillars. The paving marks form a giant sundial.',
    'Mira la sombra de los dos pilares. Las marcas del suelo forman un gran reloj solar.']],
  passeio:['forte_estrela','Forte da Estrela',[
    'Entre pela abertura da muralha. Duas escadas de pedra dão acesso às ameias.',
    'Enter through the gap in the wall. Two flights of stone steps lead to the battlements.',
    'Entra por la abertura del muro. Dos escaleras de piedra llevan a las almenas.']],
  parque:[745,115], trilha:'Colina das Garças', rio:'Braço do Norte', feira:'Feira do Trapiche',
  ponte:'Ponte dos Hemisférios', tipo:'arco', altura:48, nivel:890,
  ruas:['Rua do Caju','Rua do Marabaixo','Rua do Cruzeiro','Avenida do Equador','Rua da Fortaleza','Rua da Maré','Avenida do Trapiche'],
  vias:['Rua do Açaí','Rua das Batucadas','Rua do Artesão','Avenida dos Dois Sóis','Rua da Lua','Rua do Araçá','Rua do Matapi','Rua das Velas'],
  vizinhos:['Nazarém','Boa Serra','PA','RR'], comida:['Camarão no bafo','Açaí na cuia'],
  leito:[[-1460,580],[-1047,628],[-806,603],[-598,555],[-355,591],[-208,500],[-60,500],[188,500],[335,517],[632,546],[801,551],[1031,603],[1464,721]],
  volta:[[1459,1084],[1009,982],[804,959],[614,861],[336,830],[150,850],[-95,972],[-329,1026],[-599,953],[-842,934],[-1048,912],[-1458,883]],
  grade:(x,z)=>[x-z*.054+(x/470)*z*.058,z+x*.067*Math.cos(z/214)],
  xs:[-447,-325,-199,-72,70,210,343,473], zs:[-311,-197,-81,61,174,282,389],
  paleta:[0xffda94,0xe0ad8f,0x96cac2,0xcaca90,0xe9ceaf,0x779fc8,0xd67869],
  clima:{limpo:.42,nublado:.23,chuva:.21,temporal:.11,neblina:.03}, folhagem:[.97,1,.82],
  rua:['palm_b','palm_a','arv_a'], mata:[['arv_e',2],['banana',.7],['palm_a',2.6],['arv_b',1],['palm_b',1.2]], densidade:.81,
});
