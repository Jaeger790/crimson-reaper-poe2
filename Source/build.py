import re,json,base64,pathlib,glob
from pathlib import Path
def embed(file):return base64.b64encode(Path(file).read_bytes()).decode()
import os
os.chdir(Path(__file__).resolve().parent)
icons=json.load(open('assets/icons.json'))
src=Path('index.html').read_text(encoding='utf-8').replace('INLINE_CSS',Path('style.css').read_text(encoding='utf-8')+Path('encounter.css').read_text()+Path('polish.css').read_text().replace('SLATE_WEBP',embed('assets/slate.webp'))+Path('portraits.css').read_text()).replace('HEADING_FONT',embed('assets/heading.woff2')).replace('TEXT_FONT',embed('assets/text.woff2'))
js='\n'.join(Path(i+'.js').read_text(encoding='utf-8') for i in ('runtime','catalog','combat','expansion','encounter','engine','sigils','tree','app','edit','compare','armoury','pickup','portraits','transfer','init'))
js=js.replace('ROUTES_FROM_FILES',json.dumps({p.stem.replace('Exsanguinate_DPS_', 'Exsanguinate ').replace('_',' '):json.loads(p.read_text()) for p in sorted(Path('../Routes').glob('*.json'))}))
js=js.replace('PORTRAIT_SHEETS', json.dumps(['data:image/webp;base64,'+embed('assets/portraits-'+str(i)+'.webp') for i in range(4)]))
js=js.replace('RUST_BINARY',embed('rust/engine.wasm'))
js=js.replace('GEM_DATA',Path('gemdb.json').read_text())
src=src.replace('SCRIPT_HERE','const DATA='+Path('atlas.json').read_text(encoding='utf-8').replace('</','<\\/')+', ICONS='+json.dumps(icons)+';\n'+js)
src=src.replace('LICENSES','\n'.join(p.read_text(encoding='utf-8') for p in sorted(Path('assets').glob('*.txt'))).replace('--','—'))
Path('../dist').mkdir(exist_ok=True)
Path('../dist/index.html').write_bytes(src.encode('utf-8'))
