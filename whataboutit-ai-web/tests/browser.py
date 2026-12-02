from pathlib import Path
import runpy
for filename in ['browser_increment02.py','browser_increment03.py']:
    runpy.run_path(str(Path(__file__).with_name(filename)), run_name='__main__')
