"""Records the songs of musicas.json with ElevenLabs Music: python tools/audio/eleven.py out-dir [--so name,name] [--refaz] [--limite credits] [--semente n]
The words are ours; the prompts name no artist, song or label, which the terms forbid. The key never passes through here: the environment adds the header xi-api-key to requests to api.elevenlabs.io. A second costs about 12.5 credits; it stops at the limit or when the plan runs out."""
import json, os, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor
A = sys.argv[1:]; opt = lambda n, d=None: A[A.index(n) + 1] if n in A else d; D = A[0]; os.makedirs(D, exist_ok=True); M = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'musicas.json'), encoding='utf8')); SO = [q for q in (opt('--so') or ','.join(M)).split(',') if q]; LIM = float(opt('--limite', 2000)); gasto = 0.; para = ''; trava = threading.Lock()
unknown = sorted(set(SO) - M.keys())
if unknown:
    sys.exit('Faixas fora do catálogo da ElevenLabs (musicas.json): ' + ', '.join(unknown))
def pedido(m):
    P = []
    for p in m['partes']:
        voz = bool(p['l']); P.append(dict(text=f"[{p['t']}]" + ('\n' + p['l'] if voz else ''), duration_ms=int(p['s'] * 1000), positive_styles=[f"{m['bpm']} BPM", *m['estilo'], *p['e']], negative_styles=['spoken word', 'English lyrics', 'European Portuguese'] if voz else ['vocals', 'singing', 'fade out'] if m.get('loop') and m['bpm'] != 132 else ['vocals', 'singing'] if m['bpm'] != 132 else ['fade out']))
    return dict(model_id='music_v2_5', composition_plan=dict(chunks=P))
def grava(n):
    global gasto, para
    f = f'{D}/{n}.mp3'; c = sum(p['s'] for p in M[n]['partes']) * 12.5
    if para or os.path.exists(f) and '--refaz' not in A: return
    with trava:
        if gasto + c > LIM: para = para or f'limite de {LIM:.0f} créditos'; return
        gasto += c
    q = pedido(M[n])
    for tent in range(3):
        r = subprocess.run(['curl', '-sS', '-m', '280', '-o', f + '.part', '-w', '%{http_code}', '-X', 'POST', 'https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', '-H', 'Content-Type: application/json', '--data-binary', '@-'], input=json.dumps(q), capture_output=True, text=True); k = r.stdout[-3:]
        if k == '200': os.replace(f + '.part', f); print('gravada', n, round(c), 'créditos', flush=True); return
        m = open(f + '.part', 'rb').read()[:500].decode('utf8', 'replace') if os.path.exists(f + '.part') else r.stderr
        if k == '429' or k.startswith('5'): threading.Event().wait(5 + 6 * tent); continue
        break
    with trava:
        gasto -= c
        if k in ('401', '402', '403') or 'quota' in m: para = para or f'{k}: {m}'
    print('falhou', n, k, m[:400], flush=True)
with ThreadPoolExecutor(2) as T: list(T.map(grava, SO))
print('prontas', len([n for n in M if os.path.exists(f'{D}/{n}.mp3')]), 'de', len(M), '| gasto agora', round(gasto), '|', para or 'ok')
