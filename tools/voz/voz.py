"""Brazilian Portuguese speech for the game, rendered offline with Kokoro-82M (Apache 2.0) and espeak-ng phonemes.

VOZ=<folder with kokoro/ and, to check the result, whisper/>; see docs/VOZES.md for where to get them.
"""
import os, re, unicodedata, zlib, numpy as np, onnxruntime as ort
import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper
from phonemizer.backend import EspeakBackend
EspeakWrapper.set_library(espeakng_loader.get_library_path()); EspeakWrapper.set_data_path(espeakng_loader.get_data_path())
S = os.environ['VOZ']; TH = int(os.environ.get('THREADS', 2)); SR = 24000
tok = {}
for l in open(S + '/kokoro/tokens.txt', encoding='utf8'):
    l = l.rstrip('\n'); k, v = l.rsplit(' ', 1); tok[k if k else ' '] = int(v)
B = EspeakBackend(language='pt-br', preserve_punctuation=True, with_stress=True, tie='^', language_switch='remove-flags')
E2M = [('a^ɪ', 'I'), ('a^ʊ', 'W'), ('d^z', 'ʣ'), ('d^ʒ', 'ʤ'), ('e^ɪ', 'A'), ('o^ʊ', 'O'), ('ə^ʊ', 'Q'), ('s^s', 'S'), ('t^s', 'ʦ'), ('t^ʃ', 'ʧ'), ('ɔ^ɪ', 'Y')]
VOW = 'aeiouyɐæɛɔʊɪAIOWYQəœø'
# how a few words are really said
SAY = {'Pix': 'Pics', 'GPS': 'gê pê ésse', 'X-caboquinho': 'Xis caboquinho', 'Oxente': 'Ochente', 'Vixe': 'Viche', 'Oxe': 'Oche', 'tchê': 'tchê', 'Bah': 'Bá', 'reggae': 'régui', 'Jeep': 'gípe', 'Uai': 'Uái', 'uai': 'uái', 'Ó paí, ó': 'Ó paí ó', 'Nó!': 'Nó!'}

def accent(p, kind):
    """n = Northeast (hard t and d, open vowels), c = Rio, Belém, Manaus and Florianópolis (s like sh), r = countryside (curled r)"""
    if 'n' in kind:
        p = p.replace('ʧy', 'ti').replace('ʤy', 'di').replace('ʧ', 't').replace('ʤ', 'd'); p = re.sub(r'ˌe(?=[^ ]*ˈ)', 'ˌɛ', p); p = re.sub(r'ˌo(?=[^ ]*ˈ)', 'ˌɔ', p)
    if 'c' in kind:
        p = re.sub(r's(?=[ptkfʃʧ])', 'ʃ', p); p = re.sub(r's(?=[ ,.!?;:]|$)', 'ʃ', p); p = re.sub(r'z(?=[bdgvmnlʒʤ])', 'ʒ', p); p = re.sub(r'(?<=[%s])z(?=[ ,.!?;:]|$)' % VOW, 'ʃ', p)
    if 'r' in kind:
        p = re.sub(r'ɾ(?=[bdfgklmnpstvzʃʒʧʤ ,.!?;:]|$)', 'ɹ', p); p = re.sub(r'x(?=[bdfgklmnpstvzʃʒʧʤ ,.!?;:]|$)', 'ɹ', p)
    return p

def phon(t, acc=''):
    for a, b in SAY.items(): t = re.sub(r'(?<!\w)' + re.escape(a) + r'(?!\w)', b, t)
    t = re.sub(r'(?<!\w)([Ôô])(?!\w)', r'\1h', t); t = re.sub(r'(?<!\w)([Éé])(?=[?!.,])', r'\1h', t)   # a letter on its own would be spelled out
    t = t.replace('…', '...').replace('—', ',').replace('"', '').replace('“', '').replace('”', ''); p = B.phonemize([t])[0].strip()
    for a, b in E2M: p = p.replace(a, b)
    return accent(p.replace('^', '').replace('-', '').replace('tʃ', 'ʧ').replace('dʒ', 'ʤ'), acc)

_m = None
def model():
    global _m
    if _m is None: o = ort.SessionOptions(); o.intra_op_num_threads = TH; _m = ort.InferenceSession(S + '/kokoro/model.onnx', o)
    return _m
VO = np.fromfile(S + '/kokoro/voices.bin', np.float32).reshape(-1, 510, 256)
NAMES = 'af_alloy,af_aoede,af_bella,af_heart,af_jessica,af_kore,af_nicole,af_nova,af_river,af_sarah,af_sky,am_adam,am_echo,am_eric,am_fenrir,am_liam,am_michael,am_onyx,am_puck,am_santa,bf_alice,bf_emma,bf_isabella,bf_lily,bm_daniel,bm_fable,bm_george,bm_lewis,ef_dora,em_alex,ff_siwis,hf_alpha,hf_beta,hm_omega,hm_psi,if_sara,im_nicola,jf_alpha,jf_gongitsune,jf_nezumi,jf_tebukuro,jm_kumo,pf_dora,pm_alex,pm_santa'.split(',')
def style(mix): return sum(VO[NAMES.index(n)] * w for n, w in mix.items()) / sum(mix.values())
def synth(t, mix, speed=1.0, acc=''):
    m = model(); ids = [tok[c] for c in phon(t, acc) if c in tok][:508]; st = style(mix)[len(ids)][None]; I = m.get_inputs()
    return m.run(None, {I[0].name: np.array([[0, *ids, 0]], np.int64), I[1].name: st.astype(np.float32), I[2].name: np.array([speed], np.float32)})[0].squeeze()

# ---- cast: blend of voices, speed, accent, pitch in semitones
CAST = {
    'teo': ({'pf_dora': .6, 'af_heart': .4}, 1.07, '', 0), 'zefa': ({'pf_dora': .55, 'bf_emma': .45}, .95, 'n', -2.0), 'maresia': ({'pf_dora': .55, 'bf_emma': .45}, .95, 'n', -2.0), 'iara': ({'pf_dora': .5, 'ef_dora': .5}, 1.03, 'c', -.8),
    'nando': ({'pm_alex': .5, 'im_nicola': .3, 'pm_santa': .2}, 1.05, 'n', -.9),
    'binho': ({'pm_alex': .55, 'am_puck': .45}, 1.14, 'c', .4), 'kenji': ({'pm_alex': .5, 'jm_kumo': .5}, .97, '', -1.2), 'valadares': ({'pm_santa': .5, 'im_nicola': .5}, .98, '', -1.4), 'brito': ({'pm_santa': .55, 'am_onyx': .45}, 1.03, 'r', -2.0),
    'guarda': ({'pm_alex': .45, 'am_fenrir': .55}, 1.08, '', -.8), 'piloto': ({'pf_dora': .5, 'af_bella': .5}, 1.08, '', .3), 'povo': ({'pm_alex': .6, 'am_michael': .4}, 1.08, 'c', .4), 'pai': ({'pm_santa': .5, 'bm_george': .5}, .96, '', -.6), 'contador': ({'pm_alex': .55, 'bm_daniel': .45}, 1.1, '', 1.0),
    'cobrador': ({'pm_santa': .5, 'am_fenrir': .5}, 1.04, 'c', -1.0), 'nico': ({'pm_alex': .5, 'am_eric': .5}, 1.06, 'r', .8), 'cliente': ({'pf_dora': .5, 'if_sara': .5}, 1.1, 'c', .6), 'torre': ({'pm_alex': .5, 'bm_lewis': .5}, 1.1, '', 0),
    'elevador': ({'pf_dora': .7, 'af_heart': .3}, .96, '', .4), 'porteiro': ({'pm_alex': .5, 'pm_santa': .3, 'am_michael': .2}, 1.0, 'n', -1.2), 'liso': ({'pm_alex': .5, 'am_fenrir': .5}, 1.2, 'c', .3), 'xepee': ({'pm_santa': .45, 'am_puck': .55}, 1.18, 'n', .6), 'vizinha': ({'pf_dora': .5, 'if_sara': .5}, 1.06, 'r', -.6), 'vizinho': ({'pm_santa': .6, 'am_eric': .4}, 1.08, 'c', .2),
    'neusa': ({'pf_dora': .45, 'bf_emma': .25, 'ff_siwis': .3}, 1.02, 'r', -1.8),
    'ura': ({'pf_dora': .65, 'af_heart': .35}, 1.0, '', .6), 'jurema': ({'pf_dora': .6, 'bf_emma': .4}, .98, 'r', -1.0), 'valdir': ({'pm_santa': .6, 'am_onyx': .4}, .98, 'r', -1.6), 'cleiton': ({'pm_alex': .6, 'am_puck': .4}, 1.1, 'c', .5),
    'aeroporto': ({'pf_dora': .6, 'af_sarah': .4}, .99, '', .6), 'passageira': ({'pf_dora': .5, 'ff_siwis': .5}, 1.1, '', .4), 'passageiro': ({'pm_santa': .5, 'im_nicola': .5}, 1.08, 'c', -.4),
}
F = ['af_heart', 'bf_emma', 'ef_dora', 'if_sara', 'af_bella', 'ff_siwis', 'af_kore', 'bf_isabella', 'af_nova', 'hf_alpha']; M = ['am_puck', 'am_fenrir', 'am_michael', 'im_nicola', 'em_alex', 'bm_george', 'bm_fable', 'am_eric', 'hm_omega', 'am_onyx', 'jm_kumo']
LAND = {**{k: 'n' for k in 'MA PI CE RN PB PE AL SE BA ba pe'.split()}, **{k: 'c' for k in 'RJ PA AM AP SC rj pa'.split()}, **{k: 'r' for k in 'MG GO MT MS TO PR RO mg go'.split()}}
OLD = {'AP', 'AC', 'PR', 'RS', 'PA', 'MA', 'GO', 'MG'}
def part(l, retry=0):
    """voice, speed, accent and pitch of a line; other blends when a take was not understood"""
    w = l['who']; h = zlib.crc32((w + ('' if len(w) == 2 else l['text'])).encode()) + retry * 7
    if w in CAST:
        m, s, a, p = CAST[w]
        if retry: base = max(m, key=m.get); m = {**m, base: m[base] + .15 * retry}; s *= 1 - .03 * retry
        return m, s, a if retry < 3 else '', p
    base = 'pf_dora' if l['woman'] else ('pm_alex', 'pm_santa')[h % 2]; other = (F if l['woman'] else M)[(h // 3) % (len(F) if l['woman'] else len(M))]; k = .5 + (h // 40 % 3) * .06 + .1 * retry
    acc = LAND.get(l['terra']) if l['terra'] else ('', 'c', 'n', 'r', '')[h // 100 % 5]; old = l['terra'] in OLD; sp = (1.0 if old else 1.06) + (h // 700 % 5) * .015; pitch = (-1.8 if old else -1 + (h // 900 % 7) * .4)
    if l.get('order'): sp = 1.12; pitch -= .4
    return {base: k, other: 1 - k}, sp, (acc or '') if retry < 3 else '', pitch

# ---- finishing
def trim(a):
    e = np.convolve(np.abs(a), np.ones(240) / 240, 'same'); on = np.flatnonzero(e > max(.006, e.max() * .022))
    if not len(on): return a
    i, j = max(0, on[0] - 360), min(len(a), on[-1] + 1900); a = a[i:j].copy(); n = min(240, len(a) // 4); a[:n] *= np.linspace(0, 1, n); m = min(1400, len(a) // 3); a[-m:] *= np.linspace(1, 0, m) ** 1.5; return a
def shift(a, st):
    """Pitch and vocal tract together (like a slightly larger or smaller person), length restored by overlap-add."""
    if abs(st) < .05: return a
    import subprocess; r = 2 ** (st / 12); p = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'asetrate={round(SR * r)},aresample={SR},atempo={1 / r:.5f}', '-f', 'f32le', '-'], input=a.astype(np.float32).tobytes(), capture_output=True, check=True); return np.frombuffer(p.stdout, np.float32)
def master(a, loud=-18.5):
    """rumble out, gentle compression, equal loudness, soft peak"""
    from scipy.signal import butter, sosfilt
    a = sosfilt(butter(2, 75, 'high', fs=SR, output='sos'), a); a = a + .22 * sosfilt(butter(1, 3200, 'high', fs=SR, output='sos'), a); e = np.sqrt(np.convolve(a * a, np.ones(480) / 480, 'same') + 1e-9); on = e > e.max() * .1; r = np.sqrt((a[on] ** 2).mean()) + 1e-9; a = a / r * .12; e = e / r * .12
    g = np.where(e > .1, (e / .1) ** -.42, 1.); g = np.convolve(g, np.ones(600) / 600, 'same'); a = a * g; r = np.sqrt((a[on] ** 2).mean()) + 1e-9; a = a / r * 10 ** (loud / 20); return np.tanh(a * 1.15) / 1.15 * .985

# ---- checking
_r = None
def hear(a, sr=SR):
    global _r
    import sherpa_onnx
    if _r is None: _r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=S + '/whisper/small-encoder.int8.onnx', decoder=S + '/whisper/small-decoder.int8.onnx', tokens=S + '/whisper/small-tokens.txt', language='pt', task='transcribe', num_threads=TH)
    s = _r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(2400, np.float32), a.astype(np.float32), np.zeros(4800, np.float32)])); _r.decode_stream(s); return s.result.text.strip()
N1 = 'zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(); N10 = '- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(); N100 = '- cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos'.split()
def words(n): return N1[n] if n < 20 else N10[n // 10] + (' e ' + N1[n % 10] if n % 10 else '') if n < 100 else ('cem' if n == 100 else N100[n // 100] + (' e ' + words(n % 100) if n % 100 else '')) if n < 1000 else ('' if n < 2000 else words(n // 1000) + ' ') + 'mil' + (' e ' + words(n % 1000) if n % 1000 else '') if n < 1000000 else str(n)
def norm(t): t = re.sub(r'(\d+)h(\d+)', r'\1 e \2', t).replace('°C', ' graus').replace('.000', '000'); t = re.sub(r'\d+', lambda m: words(int(m[0])), t); t = unicodedata.normalize('NFD', t.lower()); t = ''.join(c for c in t if not unicodedata.combining(c)); return ''.join(re.sub(r'[^a-z0-9 ]', ' ', t).split())
def cer(a, b):
    a, b = norm(a), norm(b); d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
