"""Records the lines of the friends in the other cities with VoxCPM2, an open model (Apache 2.0), always with the same voices:
   python tools/voz/aberta.py lines.json takes-dir [--so key,key…] [--refaz] [--semente n] [--nova who]
Every voice was invented from a description (`voz` in elenco-aberto.json) and is kept as one short recording in ref/; --nova invents another one for a character."""
import json, os, subprocess, sys, tempfile, zlib
import numpy as np, soundfile as sf
AQUI = os.path.dirname(os.path.abspath(__file__)); E = json.load(open(AQUI + '/elenco-aberto.json', encoding='utf8')); A = sys.argv[1:]
def opt(n, d=None): return A[A.index(n) + 1] if n in A else d
def mp3(y, sr, f): sf.write(f + '.wav', y, sr); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '192k', f], check=True); os.remove(f + '.wav')
def main():
    import torch
    from voxcpm import VoxCPM
    m = VoxCPM.from_pretrained(E['modelo'], load_denoiser=False); sr = getattr(m.tts_model, 'sample_rate', 48000); s0 = int(opt('--semente', '0'))
    def fala(texto, semente, **k): torch.manual_seed(semente); np.random.seed(semente); return m.generate(text=texto, cfg_value=2.0, inference_timesteps=10, **k)
    if '--nova' in A: q = opt('--nova'); V = E['vozes'][q]; mp3(fala(f"({V['voz']}){V['frase']}", 101 + s0), sr, f"{AQUI}/{V['ref']}"); return print('voz nova de', q)
    L, out, so = json.load(open(A[0], encoding='utf8')), A[1], set(filter(None, (opt('--so') or '').split(','))); os.makedirs(out, exist_ok=True)
    with tempfile.TemporaryDirectory() as T:
        ref = {}
        for l in L:
            q, f = l['who'], f"{out}/{l['k']}.mp3"
            if q not in E['vozes'] or (so and l['k'] not in so) or (os.path.exists(f) and '--refaz' not in A): continue
            V = E['vozes'][q]
            if q not in ref: ref[q] = f'{T}/{q}.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-i', f"{AQUI}/{V['ref']}", ref[q]], check=True)
            tom = E['tom'].get(l['text']); semente = zlib.crc32(l['k'].encode()) % 100000 + 7919 * (1 + s0)
            # with a tone the voice is only imitated; without one the line goes on from the reference, which sounds more natural. The model simply joins the two texts:
            # without the space at the end of the first it reads "caiu ponto cheguei"
            y = fala(f"({tom}){l['text']}", semente, reference_wav_path=ref[q]) if tom else fala(l['text'], semente, prompt_wav_path=ref[q], prompt_text=V['frase'].rstrip() + ' ')
            mp3(y, sr, f); print(l['k'], q, '%.1f s' % (len(y) / sr), l['text'][:60], flush=True)
if __name__ == '__main__': main()
