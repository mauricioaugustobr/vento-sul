"""blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/blender/build_esportivos.py [-- sp01 sp02 ...]
Then pack with ASSETS=assets-src/esportivos node tools/pack.mjs v.
"""
import os
import sys
import time
from pathlib import Path
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
sys.path.extend(os.environ.get('VS_SITE', str(here.parents[1] / 'assets-src/deps')).split(os.pathsep))

import build_vehicles
import carlib
from esportivos import DESIGN

if not os.environ.get('VS_BLENDER_EXACT'):
    from recortes_br import recorte
    carlib.boolean = recorte

dest = Path(os.environ.get('VS_SPORTS_OUT', here.parents[1] / 'assets-src/esportivos/v'))
dest.mkdir(parents=True, exist_ok=True)
build_vehicles.OUT = str(dest)
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for code in args or DESIGN:
    t = time.time()
    print('Iniciando', code, flush=True)
    build_vehicles.export_car(code)
    print('Pronto', code, round(time.time() - t, 2), flush=True)
