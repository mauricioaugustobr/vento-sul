"""Renders the lines: python tools/voz/gravar.py lines.json takes-dir [part of parts]   (only what is missing). Each take is transcribed and repeated with another blend when it was not understood."""
import json, os, sys, time, numpy as np
from voz import *
HARD = os.environ.get('MAIS') == '1'   # MAIS=1: ten takes of the lines that are missing, the best one stays
L = json.load(open(sys.argv[1])); D = sys.argv[2]; os.makedirs(D, exist_ok=True); a, n = (int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '0/1').split('/')); t0 = time.time(); log = open(f'{D}/log{a}.jsonl', 'a')
for i, l in enumerate(L):
    p = f"{D}/{l['k']}.npy"
    if i % n != a or os.path.exists(p): continue
    best = None
    for k in range(10 if HARD else 4):
        mix, sp, acc, pit = part(l, k % 4); sp *= (1, .94, 1.05, .9, .97)[k % 5] if HARD else 1; w = master(shift(trim(synth(l['text'], mix, sp, acc)), pit)); h = hear(w); e = cer(l['text'], h)
        if best is None or e < best[0]: best = (e, w, h, k)
        if e <= (.12 if len(l['text']) > 14 else .25): break
    np.save(p, best[1].astype(np.float32)); log.write(json.dumps(dict(k=l['k'], who=l['who'], text=l['text'], cer=round(best[0], 3), take=best[3], heard=best[2], secs=round(len(best[1]) / SR, 2)), ensure_ascii=False) + '\n'); log.flush()
print('done', a, round(time.time() - t0), 's')
