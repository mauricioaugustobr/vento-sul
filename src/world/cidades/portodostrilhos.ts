import { cidade } from './extremoNorte.ts';

export default cidade({
  id:'portodostrilhos', nome:'Porto dos Trilhos', uf:'RO', regiao:2,
  praca:['caixas_trilhos','Praça das Três Caixas',[
    'As três caixas d’água de aço eram a primeira coisa que se via do cais.',
    'The three steel water tanks were the first sight from the quay.',
    'Los tres depósitos de agua de acero eran lo primero que se veía desde el muelle.']],
  passeio:['estacao_trilhos','Estação dos Trilhos',[
    'Do lado de lá da plataforma há um trem a vapor para o Armazém da Mata.',
    'A steam train to the forest warehouse stops across the platform.',
    'Al otro lado del andén para el tren de vapor del Almacén del Bosque.']],
  parque:[704,80], trilha:'Mirante do Apito', rio:'Rio dos Cedros', feira:'Mercado do Cais',
  ponte:'Ponte dos Trilhos', tipo:'ferro', altura:64, nivel:746,
  ruas:['Avenida Norte','Rua da Estiva','Rua dos Oficiais','Avenida do Trilho','Rua dos Remadores','Rua do Cais','Rua dos Botes'],
  vias:['Rua das Seringueiras','Rua do Apito','Rua dos Cajueiros','Avenida dos Maquinistas','Rua das Caixas','Rua dos Armazéns','Rua do Cedro','Rua de Ferro'],
  vizinhos:['Rio da Samaúma','Cuiabrasa','AC','MT'], comida:['Peixe na telha','Creme de buriti'],
  leito:[[-1460,595],[-1094,616],[-805,591],[-661,582],[-475,541],[-200,500],[-55,500],[185,500],[336,513],[550,504],[781,550],[1060,533],[1454,602]],
  volta:[[1467,826],[1079,734],[845,746],[619,711],[336,695],[125,671],[-92,723],[-287,730],[-507,710],[-715,778],[-914,791],[-1060,812],[-1455,821]],
  grade:(x,z)=>[x+z*.103-12*Math.sin(x/139),z-x*.09+19*Math.sin(x/162)],
  xs:[-439,-305,-186,-63,64,199,330,470], zs:[-315,-195,-79,54,166,276,384],
  paleta:[0xe6c396,0xc6b493,0xeda46f,0xd58663,0xa8c3a0,0x84bead,0xc9816e],
  clima:{limpo:.45,nublado:.19,chuva:.21,temporal:.09,neblina:.06}, folhagem:[.86,1,.83],
  rua:['arv_e','palm_a','arv_b'], mata:[['arv_f',2],['arv_a',3.3],['arv_c',.9],['banana',1.3],['palm_b',1.5]], densidade:.93,
});
