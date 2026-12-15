from pathlib import Path
import subprocess,os,base64
root=Path(__file__).resolve().parent
cmd=['rustc','--edition=2021','--crate-type=cdylib','--target=wasm32-unknown-unknown','-Copt-level=s','-Cpanic=abort','-Cstrip=symbols','-Clto=fat']
if os.getenv('WASM_LD'):cmd+=['-Clinker='+os.environ['WASM_LD']]
subprocess.run(cmd+['lib.rs','-o','engine.wasm'],cwd=root,check=True)
