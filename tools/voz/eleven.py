"""Renders the lines with ElevenLabs: python tools/voz/eleven.py lines.json takes-dir [--limite credits] [--so key,key…] [--refaz]
Only what is missing. The key never passes through here: the environment adds the header xi-api-key to requests to api.elevenlabs.io.
elenco.json holds the cast, the tone of every line and how a few words are said. Stops by itself at the credit limit or when the plan runs out."""
import json, os, re, subprocess, sys, threading, zlib
from concurrent.futures import ThreadPoolExecutor
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d; L = json.load(open(A[0], encoding='utf8')); D = A[1]; os.makedirs(D, exist_ok=True); LIM = int(opt('--limite', 1500)); SO = set((opt('--so') or '').split(',')) - {''}
E = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'elenco.json'), encoding='utf8')); DIR = {k: t for t, ks in E['direcao'].items() for k in ks.split()}; gasto = 0; para = ''; trava = threading.Lock()

def voz(l):
    w = l['who']; n = zlib.crc32(l['text'].encode())
    if w in E['papeis']: return E['papeis'][w]
    if l.get('woman'): return E['mulheres'][(zlib.crc32(w.encode()) if len(w) == 2 else n) % len(E['mulheres'])]
    if l.get('terra') in E['nordeste']: return E['nordestino']
    return E['homens'][(zlib.crc32(w.encode()) if len(w) == 2 else n) % len(E['homens'])]
def fala(l):
    t = l['text'].replace('…', '...').replace('“', '').replace('”', '').replace('"', '')
    for a, b in E['diz'].items(): t = re.sub(r'(?<!\w)' + re.escape(a) + r'(?!\w)', b, t)
    tom = DIR.get(l['k']) or E['gritos'].get(l.get('grupo', '')) or E['tom'].get(l['who'], ''); return (f'[{tom}] ' if tom and '--seco' not in A else '') + t
def grava(l):
    global gasto, para
    f = f"{D}/{l['k']}.mp3"
    if para or (os.path.exists(f) and '--refaz' not in A): return
    if gasto >= LIM: para = para or f'limite de {LIM} créditos'; return
    v = voz(l); q = dict(text=fala(l), model_id=E['modelo'], language_code='pt', seed=int(opt('--semente', 7)))
    for tent in range(4):
        r = subprocess.run(['curl', '-sS', '-m', '90', '-o', f + '.part', '-D', f + '.h', '-w', '%{http_code}', '-X', 'POST', f"https://api.elevenlabs.io/v1/text-to-speech/{E['vozes'][v]}?output_format=mp3_44100_128", '-H', 'Content-Type: application/json', '--data-binary', '@-'], input=json.dumps(q), capture_output=True, text=True); c = r.stdout[-3:]
        if c == '200':
            k = sum(int(x.split(':')[1]) for x in open(f + '.h') if x.lower().startswith('character-cost'))
            with trava: gasto += k
            os.replace(f + '.part', f); os.remove(f + '.h'); return
        m = open(f + '.part', 'rb').read()[:400].decode('utf8', 'replace') if os.path.exists(f + '.part') else r.stderr
        if c == '429' or c.startswith('5'): threading.Event().wait(2 + 3 * tent); continue
        with trava: para = para or f'{c} em {l["k"]} ({v}): {m}' if c in ('401', '402', '403') or 'quota' in m else para; print('falhou', l['k'], v, c, m[:200], flush=True)
        return
with ThreadPoolExecutor(3) as P: list(P.map(grava, [l for l in L if not SO or l['k'] in SO]))
print('gravadas', len([1 for l in L if os.path.exists(f"{D}/{l['k']}.mp3")]), 'de', len(L), '| créditos agora', gasto, '|', para or 'completo')
