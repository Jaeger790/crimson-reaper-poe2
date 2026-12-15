// The same Rust binary runs in the hosted app and offline export.
const core=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob('RUST_BINARY'),c=>c.charCodeAt(0)))).exports;
function vector(n,ptr){return Array.from(new Float64Array(core.memory.buffer,ptr,n))}
const encoder=new TextEncoder(),decoder=new TextDecoder();
function screenHtml(...args){
 const data=encoder.encode(args.map(v=>String(v??'').replaceAll('\0','�')).join('\0'));
 const p=core.begin_view(data.length);
 new Uint8Array(core.memory.buffer,p,data.length).set(data);
 const out=core.render();
 return decoder.decode(new Uint8Array(core.memory.buffer,out,core.view_size()))
}
