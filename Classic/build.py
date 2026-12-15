import json,base64
from pathlib import Path
def embed(file):return base64.b64encode(Path(file).read_bytes()).decode()
import os
os.chdir(Path(__file__).resolve().parent)
icons=json.load(open('assets/icons.json'))
src=Path('index.html').read_text(encoding='utf-8').replace('INLINE_CSS',Path('style.css').read_text(encoding='utf-8')).replace('HEADING_FONT',embed('assets/heading.woff2')).replace('TEXT_FONT',embed('assets/text.woff2')).replace('PAINTING',embed('portrait.png'))
js='\n'.join(Path(i+'.js').read_text(encoding='utf-8') for i in ('catalog','engine','sheet','tree','app','edit','compare','armoury','init'))
src=src.replace('SCRIPT_HERE','const DATA='+Path('atlas.json').read_text(encoding='utf-8').replace('</','<\\/')+', ICONS='+json.dumps(icons)+';\n'+js)
src=src.replace('LICENSES','\n'.join(p.read_text(encoding='utf-8') for p in sorted(Path('assets').glob('*.txt'))).replace('--','—'))
Path('dist').mkdir(exist_ok=True)
Path('dist/index.html').write_bytes(src.encode('utf-8'))
