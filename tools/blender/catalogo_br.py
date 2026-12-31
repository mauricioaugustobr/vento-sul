"""Fonte única da frota. Medidas de desenho em cm, valores de jogo em milhares."""
import csv
import json
from pathlib import Path

HERE = Path(__file__).parent
with (HERE / 'frota.csv').open(encoding='utf-8') as f:
    FROTA = {r['id']: r for r in csv.DictReader(f, delimiter=';')}


def catalogo():
    # Somente dados necessários ao jogo. Referências e instruções de modelagem ficam no CSV.
    linhas = []
    for k, r in FROTA.items():
        dados = [k, r['nome'], int(r['ano']), r['categoria'], int(r['preco']) * 1000, int(r['peso']),
                 int(r['massa']), int(r['potencia']), int(r['velocidade']), r['cambio'][0], int(r['cambio'][1:])]
        linhas.append('  ' + json.dumps(dados, ensure_ascii=False) + ',')
    (HERE.parents[1] / 'src/physics/frota.ts').write_text("""// Gerado por python tools/blender/catalogo_br.py a partir de frota.csv.
export type CategoriaBR = 'compacto' | 'sedan' | 'suv' | 'picape' | 'perua' | 'van' | 'classico';
type Linha = [string, string, number, CategoriaBR, number, number, number, number, number, 'a' | 'r' | 'f', number];
const linhas: Linha[] = [
""" + '\n'.join(linhas) + """
];
export const FROTA = linhas.map(([id, nome, ano, tipo, preco, peso, m, hp, top, drv, gears]) =>
  ({ id, nome, ano, tipo, preco, peso, m, hp, top, drv, gears }));
""", encoding='utf-8')


if __name__ == '__main__':
    catalogo()
