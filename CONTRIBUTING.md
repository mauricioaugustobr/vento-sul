# Como contribuir

Obrigado por querer ajudar! Vale tudo: contar um erro, corrigir um texto, traduzir, criar uma missão, modelar um carro.

## Contar um problema

Abra uma *issue* dizendo o que aconteceu, o que você esperava, o aparelho, o navegador e a qualidade gráfica escolhida. Uma captura de tela ajuda muito.

## Mexer no código

```bash
npm install
npm run dev
```

Antes de enviar um *pull request*:

```bash
npm run typecheck
```

```bash
npm test
```

Os testes montam a cidade inteira sem tela e jogam as missões, então levam cerca de um minuto.

### Combinados

- TypeScript sem dependências novas sempre que der. O jogo tem só duas: `three` e `rapier`.
- Todo texto que o jogador lê vai em três idiomas no código, `T('português', 'english', 'español')`, e nos outros pelos dicionários. Veja [docs/IDIOMAS.md](docs/IDIOMAS.md).
- As falas são sempre em português do Brasil.
- Nada de marcas, músicas, imagens ou modelos de terceiros sem licença livre. Paródia é bem-vinda.
- Eixos do jogo: `+X` esquerda, `+Y` cima, `+Z` frente, em metros.

## Por onde começar

| Quero... | Olhe em |
| --- | --- |
| mudar como um carro anda | `src/physics/specs.ts` |
| criar um veículo | `tools/blender/cars.py` e [docs/ASSETS.md](docs/ASSETS.md) |
| criar ou mudar uma missão | `src/story/ato1.ts` (as missões são roteiros fáceis de ler) |
| criar uma atividade | `src/game/activities.ts` |
| mudar prédios, ruas e lugares | `src/world/map.ts` e `src/world/layout.ts` |
| mudar nomes de ruas e pratos | `src/world/brasil.ts` |
| mexer na escada | `src/game/escada.ts` |
| mexer na interface | `src/ui` |

## Ferramentas de desenvolvimento

- `dev/people.html` e `dev/view.html`: páginas para ver personagens, carros e a cidade de perto (com `npm run dev` rodando).
- `tools/people.mjs`, `tools/shot.mjs` e `tools/play.mjs`: tiram fotos dessas páginas e do jogo sozinhos. Precisam do Playwright (`npm install --no-save playwright`).
- `tests/bot.ts`: um jogador automático que os testes usam para jogar as missões.
- Endereços úteis: `?idioma=en` abre em outro idioma, `?q=baixa` força uma qualidade, `?direto` pula a tela inicial.

Ao contribuir, você concorda em publicar o seu trabalho sob a licença MIT deste repositório.
