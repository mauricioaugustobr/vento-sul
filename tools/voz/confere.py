"""Listens to the recordings with Whisper and compares them with the text: VOZ=<folder> python confere.py lines.json takes-dir [part/parts] [--so key,…]   → takes-dir/ouvido<part>.jsonl"""
import glob, json, os, subprocess, sys, time, numpy as np
from voz import hear, cer, SR
A = sys.argv[1:]; L = json.load(open(A[0], encoding='utf8')); D = A[1]; a, n = (int(x) for x in (A[2] if len(A) > 2 and '/' in A[2] else '0/1').split('/')); SO = set(A[A.index('--so') + 1].split(',')) if '--so' in A else None; log = f'{D}/ouvido{a}.jsonl'; ja = set()
if SO is None:
    for f in glob.glob(f'{D}/ouvido*.jsonl'): ja |= {(q['k'], q['m']) for q in map(json.loads, open(f))}
out = open(log, 'a')
for i, l in enumerate(L):
    f = f"{D}/{l['k']}.mp3"
    if i % n != a or not os.path.exists(f) or (SO is not None and l['k'] not in SO): continue
    m = int(os.path.getmtime(f))
    if (l['k'], m) in ja: continue
    w = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32); h = hear(w); e = cer(l['text'], h); out.write(json.dumps(dict(k=l['k'], m=m, who=l['who'], cer=round(float(e), 3), secs=round(len(w) / SR, 2), text=l['text'], heard=h), ensure_ascii=False) + '\n'); out.flush()
