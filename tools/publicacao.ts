import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const codigo = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 12);

/** Called after Vite has copied public/ and written the lightweight phone models.
 * Replacing one mesh should not force every phone to download the entire city. */
export function publicar(dir: string, sha = '', instante = Date.now()) {
  const entrada = join(dir, 'index.html');
  const html = readFileSync(entrada, 'utf8');
  if (!html.includes('</head>') || html.includes('name="vs-edicao"')) throw new Error('Entrada inválida');
  const arquivos: Record<string, string> = {};
  for (const pasta of ['assets', 'i18n']) {
    const base = join(dir, pasta);
    for (const path of readdirSync(base, { recursive: true, encoding: 'utf8' }).sort()) {
      if (!/\.(?:webp|glb|json|svg|png|jpe?g)$|^mov\.bin$/.test(path)) continue;
      arquivos[pasta + '/' + path.replaceAll('\\', '/')] = codigo(readFileSync(join(base, path)));
    }
  }
  const tabela = JSON.stringify(arquivos).replaceAll('<', '\\u003c');
  const id = /^[0-9a-f]{40}$/.test(sha) ? sha.slice(0, 8) : codigo(html + tabela).slice(0, 8);
  const edicao = instante + '-' + id;
  const cabecalho = '<meta name="vs-edicao" content="' + edicao + '" />\n' +
    '<script id="vs-arquivos" type="application/json">' + tabela + '</script>\n';
  writeFileSync(entrada, html.replace('</head>', () => cabecalho + '</head>'));
  writeFileSync(join(dir, 'versao.json'), JSON.stringify({ edicao }) + '\n');
  return edicao;
}

export const publicacao = (): Plugin => ({
  name: 'versao-do-jogo',
  apply: 'build',
  writeBundle({ dir }, bundle) {
    if (dir && bundle['index.html']) publicar(dir, process.env.GITHUB_SHA);
  },
});
