"""Compatibility entrypoint for the normal-speed UI acceptance run."""
import pathlib
import runpy
import sys
if len(sys.argv) > 1 and sys.argv[1] != '1':
    raise SystemExit('Use rc_run.py [fast slow browser silent hidden mobile]; acceptance runs use real speed 1.')
runner = pathlib.Path(__file__).with_name('rc_run.py')
sys.argv = [str(runner), 'fast']
runpy.run_path(str(runner), run_name='__main__')
