// The production HTML supplies a small table of content IDs, including the phone
// versions generated at build time. Local tools and the dev server use plain paths.
let ids: Record<string, string> | undefined;
export function arquivo(path: string) {
  if (!ids) {
    const tabela = typeof document === 'undefined' ? null : document.getElementById?.('vs-arquivos');
    ids = tabela?.textContent ? JSON.parse(tabela.textContent) : {};
  }
  const id = ids![path];
  return id ? path + '?v=' + id : path;
}
