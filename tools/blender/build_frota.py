"""blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/blender/build_frota.py -- br001 br002"""
import os
import sys
import time
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
if os.environ.get('VS_SITE'): sys.path.extend(os.environ['VS_SITE'].split(os.pathsep))
import build_vehicles
from catalogo_br import FROTA

if not os.environ.get('VS_BLENDER_EXACT'):
    import carlib
    from recortes_br import recorte
    carlib.boolean = recorte

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
errors = []
for id in args or FROTA:
    t = time.time()
    print('Iniciando',id,flush=True)
    try:
        build_vehicles.export_car(id)
        print('Pronto',id,round(time.time()-t,1),flush=True)
    except Exception:
        errors.append(id)
        traceback.print_exc()
if errors: raise RuntimeError(errors)
