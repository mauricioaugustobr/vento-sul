import { cidade } from './extremoNorte.ts';

export default cidade({
  id:'lagodourado', nome:'Lago Dourado', uf:'TO', regiao:4,
  praca:['casa_girassois','Palácio dos Girassóis',[
    'Duas alas de pedra e um átrio de vidro dão para os jardins da avenida.',
    'Two stone wings and a glass atrium overlook the avenue gardens.',
    'Dos alas de piedra y un atrio de vidrio miran a los jardines de la avenida.']],
  passeio:['capim_ouro','Jardim do Capim-dourado',[
    'A roda de fios dourados homenageia as artesãs da feira. O sol atravessa a trama ao entardecer.',
    'A wheel of golden threads honours the market weavers. The sun shines through at dusk.',
    'Una rueda de hilos dorados homenajea a las artesanas de la feria. El sol cruza el tejido al atardecer.']],
  parque:[740,57], trilha:'Mirante das Dunas', rio:'Lago Dourado', feira:'Feira do Capim',
  ponte:'Ponte das Águas', tipo:'saltos', altura:76, nivel:1036,
  ruas:['Alameda Norte','Avenida dos Jardins','Alameda das Artesãs','Avenida dos Girassóis','Alameda das Dunas','Rua do Capim','Avenida do Lago'],
  vias:['Alameda do Ipê','Alameda Oeste','Alameda dos Pássaros','Avenida do Ouro','Avenida das Palmeiras','Alameda Azul','Alameda do Cerrado','Alameda Leste'],
  vizinhos:['Candangópolis','Pequinópolis','GO','DF'], comida:['Arroz com pequi','Biscoito de polvilho'],
  leito:[[-1458,592],[-1047,570],[-913,532],[-714,595],[-441,566],[-212,500],[-54,500],[192,500],[336,525],[579,563],[841,679],[1155,555],[1458,505]],
  volta:[[1459,1083],[1064,957],[835,1008],[610,966],[336,977],[122,932],[-93,865],[-392,910],[-609,975],[-836,909],[-1148,1045],[-1459,985]],
  grade:(x,z)=>[x+8*Math.sin(z/103),z+8*Math.sin(x/108)],
  xs:[-465,-329,-193,-70,70,193,329,465], zs:[-310,-188,-73,72,185,292,396],
  paleta:[0xeac190,0xf5daa1,0xd6bba7,0xca9b7a,0xc9d8d1,0x8ab9b2,0xf5b174],
  clima:{limpo:.58,nublado:.21,chuva:.12,temporal:.07,neblina:.02}, folhagem:[1.09,1,.71],
  rua:['palm_a','palm_b','arv_f'], mata:[['arv_e',1],['arv_a',.6],['arv_f',2],['palm_b',1.65]], densidade:.46,
});
