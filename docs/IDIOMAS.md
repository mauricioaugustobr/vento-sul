# Traduzir o Vento Sul

As falas são sempre em português do Brasil. Menus e legendas aparecem no idioma escolhido pelo jogador.

Português, inglês e espanhol ficam no próprio código, lado a lado: `T('Mapa', 'Map', 'Mapa')`. Os outros idiomas são dicionários em `public/i18n`, em que a chave é o texto em português.

## Melhorar uma tradução

Abra `public/i18n/<idioma>.json`, mude o texto da direita e confira:

```bash
node tools/i18n/dicionarios.mjs
```

O comando avisa se falta algum texto, se sobrou algum ou se um marcador se perdeu.

## Criar um idioma novo

1. Gere o arquivo com os textos em inglês, prontos para trocar (aqui, turco):

   ```bash
   node tools/i18n/dicionarios.mjs --novo tr
   ```

2. Traduza os textos da direita em `public/i18n/tr.json`.
3. Acrescente o idioma à lista `LANGS`, em `src/core/i18n.ts`, com o nome escrito no próprio idioma.
4. Confira com o comando acima, rode `npm test` e abra `http://localhost:5173/?idioma=tr`.

## Cuidados

- Marcadores como `{n}`, `{frente}` e `{pular}` ficam exatamente iguais: o jogo troca pelo número ou pela tecla.
- Nomes de pessoas, lugares, veículos e pratos não se traduzem.
- Prefira textos curtos: os botões são estreitos.
- Legendas soam melhor como fala do que como tradução literal.
- O nome da aba *Jogo* e da dificuldade *História* aparece dentro de outras frases. Use a mesma palavra.
