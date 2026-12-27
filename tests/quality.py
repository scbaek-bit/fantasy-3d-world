"""Fast UI suite. Add --game to include the port 3000 combat playthrough."""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

root = Path(__file__).resolve().parents[1]
checks = ['bag.cjs', 'hud-joy.cjs', 'sheets.py', 'results.py', 'hud.py', 'bag-layout.py']
if '--game' in sys.argv:
    checks.append('combat.py')

def run(name):
    cmd = ['node' if name.endswith('.cjs') else sys.executable, 'tests/'+name]
    result = subprocess.run(cmd, cwd=root, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    print(name, result.stdout.strip() if result.returncode else result.stdout.strip().splitlines()[-1], flush=True)
    return result.returncode

with ThreadPoolExecutor(max_workers=2) as pool:
    sys.exit(int(any(list(pool.map(run, checks)))))
