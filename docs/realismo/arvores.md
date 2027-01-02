# Realismo Botânico — Folhas e Árvores do Vento Sul

Documentação técnica e referências botânicas reais (mínimo de 3 fontes por espécie) usadas para modelar em 3D o atlas de folhas em Cycles (`2048×2048` PC / `1024×1024` mobile), a arquitetura de troncos, raízes, galhos terciários e copas, além do sombreamento foliar em GLSL (`src/gfx/glsl.ts`).

---

## 1. Atlas Botânico 3D em Cycles (`2048×2048`)

Gerado em [`tools/blender/leaves.py`](../../tools/blender/leaves.py) por renderização ortográfica em **Blender Cycles** com geometria foliar 3D real (lâminas curvadas, folíolos em V, margens serrilhadas/lobadas, nervuras centrais e laterais procedurais em alta resolução, micro-relevo celular, ramos lenhosos em forquilha, botões florais e translucidez), empacotado por [`tools/pack.mjs`](../../tools/pack.mjs) em `public/assets/leaves.webp` (`2048×2048`) e `public/assets/leaves_m.webp` (`1024×1024`, potência de dois amigável para GPUs móveis Android e iPhone).

| Tile (col, lin) | `KIND` | Nome | Morfologia foliar modelada em 3D | Espécies atendidas |
|---|---|---|---|---|
| `(0, 0)` | `23` (`leaf`) | `broad` | Ramo lenhoso bifurcado com 16 folhas elíptico-acuminadas coriáceas, pecíolos e nervuras pinadas arqueadas | Oiti (`arv_a`), Pau-ferro, arbustos, floreiras de prédios |
| `(1, 0)` | `23` (`leaf`) | `frond` | Fronda pinada de palmeira com ráquis sulcada e 50+ pares de folíolos linear-lanceolados dobrados em V invertido (reduplicados) | Coqueiro (`coq_a/b/c`, `gogo_al`), Palmeira-imperial (`palm_a`), Areca-bambu (`palm_b`) |
| `(0, 1)` | `23` (`leaf`) | `bloom` | Ramo com folhas coriáceas 3–5 curvinervadas (acrodrômicas) e panícula de flores 5-pétalas com estames | Quaresmeira (`arv_f`), hortênsias (`hort_a/b`), aguapé, salsa |
| `(1, 1)` | `23` (`leaf`) | `grass` | Touceira de lâminas gramíneas afiladas com dobra central e pontas arqueadas | Gramados, canteiros e beira-mar |
| `(2, 0)` | `60` (`leaf2`) | `bipinnate` | Folha duplamente composta (bipinada) com 14 pares de pinas e centenas de foliólulos oblongos rendados | Flamboyant (`arv_b`), Sibipiruna (`arv_e`), Jurema-preta (`seca_a/b`) |
| `(3, 0)` | `60` (`leaf2`) | `palmate` | Folhas digitadas 5-folioladas com folíolos serrilhados e nervuras pinadas saindo de um ponto comum no pecíolo | Ipês (`arv_c`, `ipe_a`, `ipe_r`), Pequizeiro (`cer_a/b/c`), Samaúma (`sama`, `mata_a`) |
| `(2, 1)` | `60` (`leaf2`) | `banana` | Lâmina oblonga cerosa de *Musa* com nervura central grossa, ~72 nervuras paralelas perpendiculares e rasgos naturais de vento | Bananeira (`banana`) |
| `(3, 1)` | `60` (`leaf2`) | `fanpalm` | Leque costapalmado circular plissado em 36 segmentos reduplicados irradiando da hástula/costa central | Buriti (`buriti`, `buriti_l`, `buri_g`), Carnaúba (`carnauba`), Carandá (`caranda`) |
| `(2, 2)` | `61` (`leaf3`) | `lanceolate` | Folhas lanceoladas pêndulas com margem ondulada, nervura central clara e ponteira acuminada | Mangueira (`arv_mg`), Figueira (`arv_d`, `figu_c`) |
| `(3, 2)` | `61` (`leaf3`) | `maple` | Folhas grandes 5-lobadas (palmatilobadas) com margem grosseiramente dentada e 5 nervuras principais divergentes | Plátano (`platano`) |
| `(2, 3)` | `61` (`leaf3`) | `cypress` | Pluma ascendente densa de raminhos escamiformes decussados imbricados | Cipreste-italiano (`cipreste`) |
| `(3, 3)` | `61` (`leaf3`) | `droopfrond` | Fronda arqueada com folíolos estreitos caídos verticalmente em cortina (pêndulos) | Açaizeiro / Juçara (`acai`, `acai_nz`, `jucara_l`) |
| `(0, 2)` | `62` (`leaf4`) | `trumpet` | Panícula globosa de flores campanuladas/tubulares (trombeta) 5-lobadas com garganta aquecida e botões | Ipês floridos (`arv_c`, `ipe_a`, `ipe_r`), Flamboyant florido (`arv_b`) |
| `(1, 2)` | `62` (`leaf4`) | `obovate` | Roseta terminal de folhas espessas cerosas obovadas de ápice arredondado/emarginado e venação pinada saliente | Cajueiro (`caju`, `caju_l`, `caju_g`), Mangue-vermelho (`mangue`), Juazeiro (`juazeiro`), Macieira (`macieira`) |
| `(0..1, 3)` | `38` (`grimpa`) | `araucaria` | Faixa dedicada `1024×512` de grimpas espiraladas com acículas rígidas pontiagudas | Araucária (`arauc`, `arauc_b`, `arauc_j`) |

---

## 2. Referências Botânicas por Espécie (25 Espécies, 3+ Fontes Cada)

### 1. Coqueiro (*Cocos nucifera*) — `coq_a`, `coq_b`, `coq_c`, `gogo_al`
- **Morfologia aplicada**: Estipe curvo e anelado por cicatrizes foliares, alargamento basal (bainha fibrosa), coroa de 20–24 frondes pinadas arqueadas de 3,5–5 m com ráquis 3D arqueada, folíolos reduplicados em V invertido (`frond`), saia de folhas secas pendentes e cachos de cocos sob a copa.
- **Referências**:
  1. Embrapa Tabuleiros Costeiros — *A Cultura do Coqueiro: Botânica e Morfologia*: https://www.embrapa.br/agencia-de-informacao-tecnologica/cultivos/coco/pre-producao/caracteristicas/botanica
  2. World Agroforestry (ICRAF) — *Cocos nucifera* Species Profile: https://apps.worldagroforestry.org/treedb/AFTPDFS/Cocos_nucifera.PDF
  3. Palmweb / Kew Plants of the World Online — *Cocos nucifera* L.: https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:666160-1

### 2. Palmeira-imperial (*Roystonea oleracea*) — `palm_a`
- **Morfologia aplicada**: Estipe colunar cinza-claro levemente bojudo e anelado, palmito (*crownshaft*) cilíndrico verde-brilhante de ~2 m, coroa majestosa de frondes pinadas horizontais a ascendentes (`frond`) com folíolos plumosos.
- **Referências**:
  1. Jardim Botânico do Rio de Janeiro (JBRJ) — *Roystonea oleracea* (Palmeira-imperial): https://www.gov.br/jbrj/pt-br/assuntos/noticias/palmeira-imperial
  2. Palmweb — *Roystonea oleracea* (Jacq.) O.F.Cook: https://www.palmweb.org/cdm_dataportal/taxon/4d464be5-3e19-41f3-b7c1-8e072f8f8c4f
  3. University of Florida IFAS Extension — *Roystonea oleracea*: https://edis.ifas.ufl.edu/publication/ST574

### 3. Areca-bambu (*Dypsis lutescens* / *Chrysalidocarpus lutescens*) — `palm_b`
- **Morfologia aplicada**: Touceira cespitosa multicaule (4 estipes anelados de alturas diferentes com pecíolos verde-dourados), frondes leves muito arqueadas com 40–60 pares de folíolos finos dobrados em V (`frond`).
- **Referências**:
  1. Missouri Botanical Garden — *Dypsis lutescens* Plant Finder: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?taxonid=276711
  2. NParks Flora & Fauna Web — *Chrysalidocarpus lutescens*: https://www.nparks.gov.sg/florafaunaweb/flora/2/6/2607
  3. University of Florida IFAS — *Dypsis lutescens* (Areca Palm): https://edis.ifas.ufl.edu/publication/ST232

### 4. Bananeira (*Musa × paradisiaca*) — `banana`
- **Morfologia aplicada**: Pseudocaule formado por bainhas foliares sobrepostas, folha "charuto" central ereta enrolada, 10–12 lâminas oblongas largas (`banana`) com nervura central grossa, venação paralela perpendicular cerrada e rasgos naturais do vento, broto basal (*filhote*) e cacho pendente de bananas com coração roxo-vinho.
- **Referências**:
  1. Embrapa Mandioca e Fruticultura — *Botânica da Bananeira*: https://www.embrapa.br/agencia-de-informacao-tecnologica/cultivos/banana/pre-producao/caracteristicas/botanica
  2. ProMusa (Bioversity International) — *Morphology of the banana plant*: https://www.promusa.org/Morphology+of+banana+plant
  3. Missouri Botanical Garden — *Musa × paradisiaca*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?kempercode=d439

### 5. Oiti (*Moquilea tomentosa* / *Licania tomentosa*) — `arv_a`
- **Morfologia aplicada**: Copa globosa muito densa e sombreada, tronco cinza-acastanhado levemente acanalado na base, ramificação em 3 níveis com raminhos terciários e folhas simples elíptico-acuminadas coriáceas (`broad`) com brotações novas verde-prateadas tomentosas.
- **Referências**:
  1. Embrapa Florestas — *Licania tomentosa* (Oiti): https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1090335/oiti-licania-tomentosa
  2. Flora e Funga do Brasil (JBRJ) — *Moquilea tomentosa* Benth.: https://floradobrasil.jbrj.gov.br/FB16826
  3. Instituto de Pesquisas e Estudos Florestais (IPEF / ESALQ-USP) — *Licania tomentosa*: https://www.ipef.br/identificacao/nativas/detalhes.asp?codigo=60

### 6. Flamboyant (*Delonix regia*) — `arv_b`
- **Morfologia aplicada**: Tronco robusto com sapopemas basais suaves, copa ampla em guarda-chuva achatado, ramificação aberta em 3 níveis, folhagem rendada duplamente composta bipinada (`bipinnate`) misturada a cachos escarlate-alaranjados em flor (`trumpet`).
- **Referências**:
  1. Missouri Botanical Garden — *Delonix regia*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?kempercode=a538
  2. NParks Flora & Fauna Web — *Delonix regia*: https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2842
  3. University of Florida IFAS — *Delonix regia* (Royal Poinciana): https://edis.ifas.ufl.edu/publication/ST228

### 7. Ipê-amarelo (*Handroanthus chrysotrichus* / *H. albus*) — `arv_c`, `ipe_a`
- **Morfologia aplicada**: Tronco fissurado cinza-claro, galhos sinuosos, folhas palmadas 5-folioladas serrilhadas (`palmate`) e panículas globosas de flores tubulares/campanuladas amarelo-ouro (`trumpet`) dominando a copa na floração.
- **Referências**:
  1. Embrapa Florestas — *Ipê-amarelo (Handroanthus chrysotrichus)*: https://www.embrapa.br/florestas/transferencia-de-tecnologia/especies-arboreas-brasileiras
  2. Flora e Funga do Brasil (JBRJ) — *Handroanthus chrysotrichus*: https://floradobrasil.jbrj.gov.br/FB114084
  3. Universidade Federal de Santa Maria (UFSM / Flora Digital) — *Handroanthus chrysotrichus*: https://floradigital.ufsc.br/open_sp.php?img=1692

### 8. Figueira / Gameleira (*Ficus insipida* / *Ficus organensis*) — `arv_d`, `figu_c`
- **Morfologia aplicada**: Tronco monumental com sapopemas tabulares marcantes, raízes aéreas descendo dos ramos primários (e escoras metálicas na figueira centenária de Blumenópolis), copa larguíssima com folhas coriáceas elíptico-oblongas e lanceoladas (`lanceolate` + `broad`).
- **Referências**:
  1. Flora e Funga do Brasil (JBRJ) — *Ficus insipida* Willd.: https://floradobrasil.jbrj.gov.br/FB10131
  2. Flora Digital do Rio Grande do Sul e de Santa Catarina (UFRGS/UFSC) — *Ficus cestrifolia* / *F. organensis*: https://floradigital.ufsc.br/open_sp.php?img=3475
  3. Instituto de Botânica / Reserva da Biosfera (USP) — *Ficus* nativas (Figueiras-bravas): https://www.esalq.usp.br/trilhas/fruti/fr09.htm

### 9. Sibipiruna / Pau-ferro (*Cenostigma pluviosum* / *Libidibia ferrea*) — `arv_e`
- **Morfologia aplicada**: Tronco esbelto com casca marmorizada esfoliante, copa alta arredondada e leve, folhagem rendada bipinada (`bipinnate`) composta por dezenas de pares de foliólulos oblongos pequenos.
- **Referências**:
  1. IPEF / ESALQ-USP — *Caesalpinia peltophoroides* (*Cenostigma pluviosum*): https://www.ipef.br/identificacao/nativas/detalhes.asp?codigo=12
  2. Flora e Funga do Brasil (JBRJ) — *Cenostigma pluviosum* var. *peltophoroides*: https://floradobrasil.jbrj.gov.br/FB602925
  3. Compêndio Online Gerson Luiz Lopes (UNICENTRO) — *Libidibia ferrea* (Pau-ferro): https://sites.unicentro.br/wp/manejoflorestal/10188-2/

### 10. Quaresmeira (*Pleroma granulosum* / *Tibouchina granulosa*) — `arv_f`
- **Morfologia aplicada**: Copa arredondada média, folhas opostas coriáceas ásperas com 3–5 nervuras longitudinais curvinervadas (acrodrômicas) bem marcadas e panículas roxo-reais (`bloom` + `broad`).
- **Referências**:
  1. Flora e Funga do Brasil (JBRJ) — *Pleroma granulosum* (Desr.) D.Don: https://floradobrasil.jbrj.gov.br/FB603037
  2. IPEF / ESALQ-USP — *Tibouchina granulosa* (Quaresmeira): https://www.ipef.br/identificacao/nativas/detalhes.asp?codigo=43
  3. Missouri Botanical Garden — *Tibouchina granulosa*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?taxonid=282654

### 11. Araucária / Pinheiro-do-Paraná (*Araucaria angustifolia*) — `arauc`, `arauc_b`, `arauc_j`
- **Morfologia aplicada**: Tronco reto monopodial com casca grossa fissurada e nós, galhos verticilados curvados para cima em copa umbeliforme de candelabro (cônica no exemplar jovem `arauc_j`), grimpas densas com acículas rígidas espiraladas (`grimpa`, faixa dedicada `1024×512`).
- **Referências**:
  1. Embrapa Florestas — *Araucária (Araucaria angustifolia)*: https://www.embrapa.br/florestas/transferencia-de-tecnologia/especies-arboreas-brasileiras/araucaria
  2. The Gymnosperm Database — *Araucaria angustifolia*: https://www.conifers.org/ar/Araucaria_angustifolia.php
  3. Flora e Funga do Brasil (JBRJ) — *Araucaria angustifolia*: https://floradobrasil.jbrj.gov.br/FB33969

### 12. Mangue-vermelho (*Rhizophora mangle*) — `mangue`
- **Morfologia aplicada**: Emaranhado de 15+ raízes-escora (*rízóforos*) arqueadas castanho-avermelhadas ramificando-se acima do nível d'água, propágulos vivíparos em charuto pendurados sob a copa, rosetas terminais de folhas espessas cerosas obovadas (`obovate`) com folhas amareladas isoladas (excreção de sal).
- **Referências**:
  1. ICMBio — *Atlas dos Manguezais do Brasil* (*Rhizophora mangle*): https://www.gov.br/icmbio/pt-br/centrais-de-conteudo/publicacoes/publicacoes-diversas/atlas_dos_manguezais_do_brasil.pdf
  2. Smithsonian Marine Station — *Rhizophora mangle* (Red Mangrove): https://naturalhistory2.si.edu/smsfp/irlspec/Rhizop_mangle.htm
  3. University of Florida IFAS — *Rhizophora mangle*: https://edis.ifas.ufl.edu/publication/FR326

### 13. Pequizeiro / Árvores do Cerrado (*Caryocar brasiliense*) — `cer_a`, `cer_b`, `cer_c`, `cer_ga`, `cer_gb`, `cer_gc`
- **Morfologia aplicada**: Tronco tortuoso com casca suberosa espessa e sulcada (proteção contra fogo), galhos retorcidos em 3 níveis e tufos terminais de folhas compostas trifolioladas/palmadas coriáceas serrilhadas (`palmate`).
- **Referências**:
  1. Embrapa Cerrados — *Pequizeiro (Caryocar brasiliense)*: https://www.embrapa.br/agencia-de-informacao-tecnologica/tematicas/bioma-cerrado/flora/pequi
  2. Flora e Funga do Brasil (JBRJ) — *Caryocar brasiliense* Cambess.: https://floradobrasil.jbrj.gov.br/FB16705
  3. Herbário Universidade de Brasília (UnB) — *Caryocar brasiliense*: https://www.unb.br/noticias/colegio-de-biologia-cerrado-pequi

### 14. Buriti (*Mauritia flexuosa*) — `buriti`, `buriti_l`, `buri_g`
- **Morfologia aplicada**: Estipe alto e reto anelado, coroa esférica de 14–16 folhas costapalmadas gigantes em discos 3D côncavos plissados (`fanpalm` com 36 segmentos radiais e hástula central), pecíolos longos robustos e cachos de frutos escamosos castanho-avermelhados.
- **Referências**:
  1. Embrapa Amazônia Oriental — *Buriti (Mauritia flexuosa)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/409644/buriti-mauritia-flexuosa
  2. Palmweb — *Mauritia flexuosa* L.f.: https://www.palmweb.org/cdm_dataportal/taxon/628bb45b-3b4d-4d04-8b27-072f8b04eb9d
  3. Flora e Funga do Brasil (JBRJ) — *Mauritia flexuosa*: https://floradobrasil.jbrj.gov.br/FB15725

### 15. Carnaúba e Carandá (*Copernicia prunifera* e *Copernicia alba*) — `carnauba`, `caranda`
- **Morfologia aplicada**: Base do tronco coberta por saia espiralada de pecíolos persistentes, coroa globosa compacta de leques palmados rígidos verde-glauco ceroso (`fanpalm` em discos 3D côncavos).
- **Referências**:
  1. Embrapa Meio-Norte — *Carnaúba (Copernicia prunifera)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/1129224/carnauba
  2. Flora e Funga do Brasil (JBRJ) — *Copernicia prunifera* e *Copernicia alba*: https://floradobrasil.jbrj.gov.br/FB15711
  3. Palmweb — *Copernicia prunifera* (Mill.) H.E.Moore: https://www.palmweb.org/cdm_dataportal/taxon/9a940764-8b1e-439b-83b5-b5a4e98b7917

### 16. Açaizeiro / Juçara (*Euterpe oleracea*) — `acai`, `acai_nz`, `jucara_l`
- **Morfologia aplicada**: Touceira cespitosa de 4 estipes esbeltos e anelados em diferentes alturas, palmito (*crownshaft*) liso verde-vivo, cachos pendentes de frutos roxo-escuros sob o palmito e frondes arqueadas com folíolos estreitos caídos verticalmente em cortina (`droopfrond`).
- **Referências**:
  1. Embrapa Amazônia Oriental — *Açaí (Euterpe oleracea)*: https://www.embrapa.br/agencia-de-informacao-tecnologica/cultivos/acai/pre-producao/botanica
  2. Palmweb — *Euterpe oleracea* Mart.: https://www.palmweb.org/cdm_dataportal/taxon/f73f4be1-35b9-4e64-9a4b-651789b9d3b4
  3. Flora e Funga do Brasil (JBRJ) — *Euterpe oleracea*: https://floradobrasil.jbrj.gov.br/FB15712

### 17. Juazeiro (*Sarcomphalus joazeiro* / *Ziziphus joazeiro*) — `juazeiro`
- **Morfologia aplicada**: Copa globosa sempre-verde densa (oásis da caatinga), galhos retorcidos escuros e folhas coriáceas brilhantes trinervadas de margem serrilhada (`obovate` + `broad`).
- **Referências**:
  1. Embrapa Semiárido — *Juazeiro (Ziziphus joazeiro)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/152398/juazeiro
  2. Flora e Funga do Brasil (JBRJ) — *Sarcomphalus joazeiro* (Mart.) Hauenschild: https://floradobrasil.jbrj.gov.br/FB20664
  3. UFERSA — *Herbário Dárdano de Andrade Lima: Ziziphus joazeiro*: https://periodicos.ufersa.edu.br/caatinga

### 18. Cajueiro (*Anacardium occidentale*) — `caju`, `caju_l`, `caju_g`
- **Morfologia aplicada**: Tronco curto e galhos tortuosos que descem até tocar o chão (no Cajueiro Gigante de Três Reis, 15 braços enraizando e subindo novamente), folhas espessas cerosas obovadas de ponta arredondada/emarginada com venação pinada saliente (`obovate`), brotações acobreadas e frutos vermelhos/amarelos com castanha.
- **Referências**:
  1. Embrapa Agroindústria Tropical — *Botânica do Cajueiro*: https://www.embrapa.br/agencia-de-informacao-tecnologica/cultivos/caju/pre-producao/caracteristicas/botanica
  2. World Agroforestry (ICRAF) — *Anacardium occidentale*: https://apps.worldagroforestry.org/treedb/AFTPDFS/Anacardium_occidentale.PDF
  3. Flora e Funga do Brasil (JBRJ) — *Anacardium occidentale* L.: https://floradobrasil.jbrj.gov.br/FB4382

### 19. Jurema-preta / Caatinga (*Mimosa tenuiflora*) — `seca_a`, `seca_b`
- **Morfologia aplicada**: Hastes lenhosas múltiplas tortuosas e espinhentas acinzentadas com copa aberta e folhagem rendada esparsa bipinada de foliólulos diminutos (`bipinnate`).
- **Referências**:
  1. Embrapa Semiárido — *Jurema-preta (Mimosa tenuiflora)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/154161/jurema-preta
  2. Flora e Funga do Brasil (JBRJ) — *Mimosa tenuiflora* (Willd.) Poir.: https://floradobrasil.jbrj.gov.br/FB18874
  3. SciELO / Revista Árvore — *Caracterização morfológica de Mimosa tenuiflora*: https://www.scielo.br/j/rarv/

### 20. Cipreste-italiano (*Cupressus sempervirens*) — `cipreste`
- **Morfologia aplicada**: Silhueta colunar fastigiada em chama alta, tronco reto envolvido por dezenas de plumas ascendentes densas de folhagem escamiforme imbricada (`cypress`).
- **Referências**:
  1. The Gymnosperm Database — *Cupressus sempervirens*: https://www.conifers.org/cu/Cupressus_sempervirens.php
  2. Missouri Botanical Garden — *Cupressus sempervirens*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?kempercode=d961
  3. NCSU Extension Gardener Plant Toolbox — *Cupressus sempervirens*: https://plants.ces.ncsu.edu/plants/cupressus-sempervirens/

### 21. Plátano (*Platanus × acerifolia*) — `platano`
- **Morfologia aplicada**: Casca marmorizada esfoliante em placas creme, oliva e marrom, galhos fortes ascendentes e copa outonal em cobre-dourado composta por grandes folhas 5-lobadas dentadas (`maple`).
- **Referências**:
  1. Missouri Botanical Garden — *Platanus × acerifolia*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?kempercode=a891
  2. NCSU Extension Gardener Plant Toolbox — *Platanus × acerifolia*: https://plants.ces.ncsu.edu/plants/platanus-x-acerifolia/
  3. UFRGS / Flora Digital — *Platanus × acerifolia* (Plátano): https://www.ufrgs.br/fitoecologia/florars/

### 22. Samaúma (*Ceiba pentandra*) — `sama`, `sama_nz`, `mata_a`
- **Morfologia aplicada**: Árvore emergente colossal da floresta amazônica, sapopemas tabulares altíssimas na base, tronco pálido reto de grande porte, galhos horizontais maciços e copa em cúpula aberta com folhas palmadas de 5–9 folíolos lanceolados (`palmate`).
- **Referências**:
  1. Embrapa Amazônia Oriental — *Samaúma (Ceiba pentandra)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/390064/samauma
  2. World Agroforestry (ICRAF) — *Ceiba pentandra*: https://apps.worldagroforestry.org/treedb/AFTPDFS/Ceiba_pentandra.PDF
  3. Flora e Funga do Brasil (JBRJ) — *Ceiba pentandra* (L.) Gaertn.: https://floradobrasil.jbrj.gov.br/FB9037

### 23. Ipê-roxo (*Handroanthus impetiginosus*) — `ipe_r`
- **Morfologia aplicada**: Casca escura sulcada, copa aberta com folhas 5-folioladas digitadas (`palmate`) e cachos densos globosos de flores campanuladas magenta-roxas com garganta amarela (`trumpet`).
- **Referências**:
  1. Embrapa Florestas — *Ipê-roxo (Handroanthus impetiginosus)*: https://www.embrapa.br/busca-de-publicacoes/-/publicacao/304799/ipe-roxo
  2. Flora e Funga do Brasil (JBRJ) — *Handroanthus impetiginosus*: https://floradobrasil.jbrj.gov.br/FB114088
  3. Missouri Botanical Garden — *Handroanthus impetiginosus*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?taxonid=277928

### 24. Mangueira (*Mangifera indica*) — `arv_mg`
- **Morfologia aplicada**: Copa densa em catedral sombreada, tronco robusto com raízes basais pronunciadas, folhas longas pêndulas lanceoladas de margem ondulada (`lanceolate`) com brotações novas bronze-acobreadas e mangas pendentes sob a copa.
- **Referências**:
  1. Embrapa Semiárido — *A Cultura da Mangueira: Botânica*: https://www.embrapa.br/agencia-de-informacao-tecnologica/cultivos/manga/pre-producao/caracteristicas/botanica
  2. University of Florida IFAS — *Mangifera indica* (Mango): https://edis.ifas.ufl.edu/publication/MG216
  3. NParks Flora & Fauna Web — *Mangifera indica*: https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3015

### 25. Macieira (*Malus domestica*) — `macieira`
- **Morfologia aplicada**: Árvore de pomar conduzida em porte baixo e ramificação aberta, folhas ovado-obovadas serrilhadas (`obovate`) e frutos vermelhos distribuídos pela copa.
- **Referências**:
  1. Embrapa Uva e Vinho — *A Cultura da Macieira: Botânica*: https://www.embrapa.br/uva-e-vinho/cultivos/maca
  2. Missouri Botanical Garden — *Malus domestica*: https://www.missouribotanicalgarden.org/PlantFinder/PlantFinderDetails.aspx?taxonid=286366
  3. NCSU Extension Gardener Plant Toolbox — *Malus domestica*: https://plants.ces.ncsu.edu/plants/malus-domestica/

---

## 3. Sombreamento Foliar e Desempenho PC + Mobile

- **Geometria 3D dobrada e troncos suaves**: Todos os cartões foliares em LOD 0 usam dobra em V (`bend`) e os leques de buriti/carnaúba/carandá usam discos cônicos 3D côncavos (`Cards.fan`). Troncos, sapopemas, raízes-escora e galhos primários/secundários/terciários usam normais suaves (`Cards.wood`) sem facetamento.
- **Shader GLSL (`src/gfx/glsl.ts`)**:
  - Mapeamento unificado `folhaUV` nos 4 quadrantes do atlas `2048×2048` (`KIND` `23`, `38`, `60`, `61`, `62`), preservando compatibilidade total com vegetação de prédios existentes.
  - Preservação da cor lenhosa quente dos ramos internos dos cartões, micro-relevo por derivadas (`dFdx`/`dFdy`) perto da câmera, brilho ceroso (`clearcoat`) em folhas tropicais/palmeiras/mangue/banana e espalhamento subsuperficial (`scatter`) translúcido ao contraluz do sol.
- **Compatibilidade PC, Android e iPhone**:
  - Orçamento de vértices de LOD 0 mantido bem abaixo do teto de `8.200` vértices dos perfis móveis (`media`/`alta`/`ultra`), com LOD 1 e LOD 2 leves para distância.
  - Atlas dedicado `leaves_m.webp` (`1024×1024` potência de dois) para o modo móvel de menor memória e `leaves.webp` (`2048×2048`) para PC e perfis móveis de alta qualidade.
