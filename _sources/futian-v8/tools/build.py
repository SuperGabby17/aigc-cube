"""Build a byte-preserving network bundle and a self-contained offline page."""
from pathlib import Path
import argparse
import os
import base64
import gzip
import hashlib
import json
import re
import struct
import subprocess
import zlib

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description="Build the static site and the standalone offline page.")
parser.add_argument('--output', type=Path, default=ROOT/'dist', help="A new output directory")
opts = parser.parse_args()
modules = ROOT/'node_modules'
esbuild = modules/'.bin'/('esbuild.cmd' if os.name=='nt' else 'esbuild')
if not esbuild.is_file() or not (modules/'pako/dist/pako_inflate.min.js').is_file():
    parser.error("Install the pinned build dependencies with npm ci first.")
dest = opts.output.resolve()
if dest.exists():
    parser.error("Choose a new directory with --output to keep the previous build.")
src = ROOT/'web'
out = dest/'site'
local = dest/'offline.html'
out.mkdir(parents=True)
pako = (modules/'pako/dist/pako_inflate.min.js').read_text(encoding="utf-8")
def save(path, data):
    with path.open('xb') as f: f.write(data.encode() if isinstance(data,str) else data)
def b64(raw): return base64.b64encode(raw).decode()
def crc(raw): return hashlib.sha256(raw).hexdigest()[:14]
def obj(value): return json.dumps(value,ensure_ascii=False,separators=(',',':'))
def script(code): return '<script>\n' + re.sub(r'</script',lambda m:'<\\/script',code,flags=re.I) + '\n</script>'
def mini(code, *options):
    return subprocess.check_output([str(esbuild),*(options or ('--minify',)),'--target=es2020','--charset=utf8','--legal-comments=inline'],input=code.encode()).decode()
def once(s,before,after):
    assert s.count(before)==1, before
    return s.replace(before,after)

bank = bytearray()
entries, checks = [], []
def insert(raw, transformed=None, runs=None):
    start = len(bank)
    bank.extend(raw if transformed is None else transformed)
    entries.append([start,len(raw),runs])
    checks.append(hashlib.sha256(raw).hexdigest())
    return len(entries)-1
def lz4(source):
    out = bytearray()
    pos = 0
    def length(n):
        nonlocal pos
        if n == 15:
            while True:
                extra = source[pos]; pos += 1; n += extra
                if extra != 255: break
        return n
    while pos < len(source):
        mode=source[pos];pos+=1
        n=length(mode>>4);out.extend(source[pos:pos+n]);pos+=n
        if pos >= len(source):break
        back=source[pos]+256*source[pos+1];pos+=2
        for _ in range(4+length(mode&15)):out.append(out[-back])
    return bytes(out)
def cheapest_run(raw,width,lanes):
    # Select the best lossless predictor per mesh stream at build time.
    count=len(raw)//(width*lanes)
    vals=raw if width==1 else struct.unpack('<'+'H'*(count*lanes),raw)
    options=[(raw,[len(raw),0,0,0])]
    for delta in (0,1):
        packed=bytearray()
        for lane in range(lanes):
            col=vals[lane::lanes]
            pred=[(v-(col[i-1] if i and delta else 0)) & ((1<<(8*width))-1) for i,v in enumerate(col)]
            for b in range(width): packed.extend((v>>(8*b))&255 for v in pred)
        options.append((packed,[len(raw),width,lanes,delta]))
    return min(options,key=lambda opt:len(zlib.compress(opt[0],7)))

def car(source, raw):
    parts=json.loads(re.search(r'parts:(\[.*?\]),data:',source)[1])
    runs=[];packed=bytearray()
    for part in parts:
        offset=part['off']
        assert offset==len(packed)
        for count,width,lanes in [(part['n'],2,3),(part['n'],1,3),(part['n'],1,1),(part['f']//3,2,3)]:
            length=count*width*lanes
            block, mode=cheapest_run(raw[offset:offset+length],width,lanes)
            packed.extend(block);runs.append(mode);offset+=length
    assert len(packed)==len(raw)
    return insert(raw,packed,runs)
def varint(n):
    n=2*n if n>=0 else -2*n-1
    while n>=128:
        bank.append(128+n%128);n>>=7
    bank.append(n)
number=r'-?\d+(?:\.\d{1,2})?'
pair=rf'\[{number},{number}\]'
ring_pattern=re.compile(rf'\[{pair}(?:,{pair})+\]')
ring_cache={}
def path_code(match):
    literal = match[0]
    if literal in ring_cache:return ring_cache[literal]
    points=json.loads(literal)
    coords=[[round(p*100) for p in pt] for pt in points]
    if any(v/100!=p or abs(v)>2**29 for pt,vs in zip(points,coords) for p,v in zip(pt,vs)):
        return literal
    start=len(bank);last=[0,0]
    for pt in coords:
        for axis in (0,1):varint(pt[axis]-last[axis])
        last=pt
    result=f'FutianWire.path({start},{len(points)})'
    ring_cache[literal]=result
    return result
data_files={'brand.js','concept-car.js','summit-statue.js','priority-architecture.js','park-elevation.js','tower-youth-finish.js','shelter-geometry.js'}
map_files={'geodata.js','skyline-data.js','west-skyline.js','park-elevation.js'}
asset_literal=re.compile(r'''(["'])([A-Za-z0-9+/=]{48,})\1''')
def map_table(code, name):
    # Property names repeat across thousands of OSM records. Save each record
    # shape once. Coordinate rings reuse the existing centimetre/delta stream.
    start=code.index('window.'+name+'=')+len('window.'+name+'=')
    model, length=json.JSONDecoder().raw_decode(code[start:])
    shapes, shape_ids, rings, ring_ids, layers = [], {}, [], {}, {}
    def ring(points):
        pointer=path_code(re.match(r'.+',obj(points))) if len(points)>=2 else ''
        ref=re.fullmatch(r'FutianWire\.path\((\d+),(\d+)\)',pointer)
        if not ref:return points
        key=tuple(map(int,ref.groups()))
        if key not in ring_ids:
            ring_ids[key]=len(rings)
            rings.append(key)
        return ring_ids[key]
    for key, values in model.items():
        if not isinstance(values,list) or not values or not all(isinstance(v,dict) for v in values):continue
        rows=[]
        for record in values:
            shape=tuple(record)
            if shape not in shape_ids:
                shape_ids[shape]=len(shapes)
                shapes.append(shape)
            row=[shape_ids[shape]]
            for field,value in record.items():
                if field in ('points','outer'):value=ring(value)
                elif field=='holes':value=[ring(points) for points in value]
                row.append(value)
            rows.append(row)
        model[key]=None
        layers[key]=rows
    # Ring offsets are in traversal order. Encode their short differences,
    # including the occasional backwards reference into a shared ring.
    previous=0
    for i,(offset,count) in enumerate(rings):
        rings[i]=[offset-previous,count]
        previous=offset
    packed=obj([model,shapes,layers,rings]).encode()
    idx=insert(packed)
    return code[:start]+'readMapTable('+str(idx)+')'+code[start+length:]

map_reader="""function readMapTable(id) {
    const [model, shapes, layers, rings] = JSON.parse(new TextDecoder().decode(FutianWire.bytes(id)));
    let offset=0;
    for (const ring of rings) {offset+=ring[0];ring[0]=offset;}
    function points(value) {
        return typeof value === 'number' ? FutianWire.path(...rings[value]) : value;
    }
    for (const [key, rows] of Object.entries(layers)) {
        model[key] = rows.map(row => {
            const keys = shapes[row[0]], record = {};
            for (let i=0;i<keys.length;i++) {
                const field=keys[i], v=row[i+1];
                record[field]=field==='outer'||field==='points' ? points(v) : field==='holes' ? v.map(points) : v;
            }
            return record;
        });
    }
    return model;
}
"""
def transform(name,code):
    if name in ('geodata.js','skyline-data.js'):
        code=map_table(code,'MetricGeo' if name=='geodata.js' else 'MetricSkyline')
    if name in map_files: code=ring_pattern.sub(path_code,code)
    if name=='walk-circuits.js':
        # Bake the survey's base64 routes into the same binary as the meshes.
        # The runtime only reads their unsigned deltas, never their text form.
        pattern=r"(\['[a-zA-Z]+',)'([A-Za-z0-9+/=]+)'"
        code,count=re.subn(pattern,lambda m:m[1]+str(insert(base64.b64decode(m[2],validate=True))),code)
        assert count>0
        code=once(code,'const bytes = atob(payload)','const bytes = FutianWire.bytes(payload)')
        code=once(code,'bytes.charCodeAt(index++)','bytes[index++]')
    if name in data_files:
        def atom(match):
            raw=base64.b64decode(match[2],validate=True)
            if name=='concept-car.js':idx=car(code,raw)
            elif name in ('brand.js','priority-architecture.js'):idx=insert(lz4(raw))
            else:idx=insert(raw)
            return str(idx)
        code=asset_literal.sub(atom,code)
    if name=='brand.js':
        lo=code.index('    const data=atob(packed)')
        hi=code.index('    const mask=document',lo)
        code=code[:lo]+'    const alpha=FutianWire.bytes(packed);\n'+code[hi:]
    if name=='priority-architecture.js':
        lo=code.index('function unpack(block)');hi=code.index('function geometry(',lo)
        code=code[:lo]+'function unpack(block){return FutianWire.bytes(block.bytes);}\n'+code[hi:]
    if name=='streets.js':code=once(code,'Uint8Array.from(atob(source.data),v=>v.charCodeAt(0))','FutianWire.bytes(source.data)')
    if name=='mountain.js':code=once(code,'Uint8Array.from(atob(data.samples),ch=>ch.charCodeAt(0))','FutianWire.bytes(data.samples)')
    if name=='shelter.js':code=once(code,'Uint8Array.from(atob(s),c=>c.charCodeAt(0))','typeof s==="number"?FutianWire.bytes(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))')
    if name=='tower-youth.js':code=once(code,'const s = atob(base64)','const s = typeof base64==="number"?FutianWire.string(base64):atob(base64)')
    if name=='summit-statue.js':
        code=once(code,'buffer=atob(packed)','buffer=FutianWire.string(packed)')
        code=once(code,'bytes=atob(data),channel=new Uint8Array(bytes.length);','channel=FutianWire.bytes(data);')
        code=once(code,'  for(let i=0;i<bytes.length;i++)channel[i]=bytes.charCodeAt(i);','')
    return code

html=(src/'index.html').read_text(encoding="utf-8")
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+mini((src/m[1]).read_text(encoding="utf-8"),'--loader=css','--minify')+'</style>',html)
names=re.findall(r'<script src="([^"]+)"></script>',html)
start,end=html.index('<script src='),html.rindex('</script>')+9
engine=(src/'three.min.js').read_text(encoding="utf-8")
code={name:transform(name,(src/name).read_text(encoding="utf-8")) for name in names if name!='three.min.js'}
wire=(ROOT/'tools/model-wire.js').read_text(encoding="utf-8")
table=obj(entries)
wire_start=wire+'\nconst FutianWire=makeFutianWire(raw,'+table+');\n'+map_reader
encoded=gzip.compress(bank,compresslevel=9,mtime=0)
data_name='city-data-'+crc(encoded)+'.bin'
save(out/data_name,encoded)
save(out/'three.min.js',engine)
for name in ('futian.webmanifest','futian-icon-192.png','futian-icon-512.png'):
    save(out/name,(src/name).read_bytes())
fallback='inflate-'+crc(pako.encode())+'.js'
save(out/fallback,pako)
music=(src/'rain-on-the-roof.mp3').read_bytes()
save(out/'rain-on-the-roof.mp3',music)
images={}
image_names={}
def recompress_png(data):
    # Only re-deflate IDAT. Dimensions, decoded scanlines, colour profile,
    # EXIF and every other ancillary chunk are retained byte-for-byte.
    start=8
    chunks=[]
    compressed=[]
    while start < len(data):
        size,kind=struct.unpack_from('>I4s',data,start)
        end=start+size+12
        assert end<=len(data)
        chunks.append((kind,data[start:end]))
        if kind==b'IDAT':compressed.append(data[start+8:end-4])
        start=end
    scanlines=zlib.decompress(b''.join(compressed))
    optimized=zlib.compress(scanlines,9)
    assert zlib.decompress(optimized)==scanlines
    checksum=zlib.crc32(b'IDAT'+optimized)
    idat=struct.pack('>I',len(optimized))+b'IDAT'+optimized+struct.pack('>I',checksum)
    result=[data[:8]]
    for kind,chunk in chunks:
        if kind!=b'IDAT':result.append(chunk)
        elif idat:result.append(idat);idat=None
    encoded=b''.join(result)
    return encoded if len(encoded)<len(data) else data
def image_uri(name, data):
    return 'data:image/'+('png' if name.endswith('.png') else 'webp')+';base64,'+b64(data)
for name in ['asphalt.webp','account.png','opc-wechat41.png','weather-lite.webp','panorama-lite.webp','lobbies.webp','futian-storm-clouds.webp','jintian-neon-reflection.webp','asphalt-hd.webp','rong-atrium41-lobby.webp','rong-living-wall40.webp',*(path.name for path in sorted(src.glob('curtain-hi-*.webp')))]:
    raw=(src/name).read_bytes()
    if name in ('account.png','opc-wechat41.png'):
        raw=recompress_png(raw)
        optimized_name=Path(name).stem+'-'+crc(raw)+'.png'
        image_names[name]=optimized_name
        name=optimized_name
    images[name]=image_uri(name,raw);save(out/name,raw)
def extract(m):
    raw=base64.b64decode(m[1]);name='facade-'+crc(raw)+'.webp'
    if not (out/name).exists():save(out/name,raw)
    return name
def program(offline):
    core=wire_start+'\n;\n'.join(v for k,v in code.items() if k!='viewer.js')
    if not offline:core=re.sub(r'data:image/webp;base64,([A-Za-z0-9+/=]+)',extract,core)
    # Preserve the normal entry point for same-camera instrumented render tests.
    # Use whitespace/syntax minification only on the viewer so closure locals
    # referenced by its existing diagnostics retain their names.
    viewer=code['viewer.js']
    for old,new in image_names.items():
        core=core.replace(old,new)
        viewer=viewer.replace(old,new)
    return '(function ftrun(raw){\n'+mini(core)+'\n;\n'+mini(viewer,'--minify-whitespace')+'\n})'

def loader(asset,fallback):
    return '''window.futianBinary=(async()=>{
      const r=await fetch(%s);if(!r.ok)throw new Error('城市模型载入失败');
      let stream;
      if(typeof DecompressionStream==="function"&&r.body){
        try{stream=new DecompressionStream("gzip");}catch{}
      }
      if(stream)return new Response(r.body.pipeThrough(stream)).arrayBuffer();
      await new Promise((ok,fail)=>{const s=document.createElement("script");s.src=%s;s.onload=ok;s.onerror=fail;document.head.appendChild(s);});
      return pako.ungzip(new Uint8Array(await r.arrayBuffer())).buffer;
    })();window.futianBinary.catch(()=>{});'''%(obj(asset),obj(fallback))
error="""e=>{console.error(e);showFutianLoadError('街区资源加载失败，请重新载入');}"""
district_code='window.futianBinary.then('+program(False)+').catch('+error+');'
district='district-city43-'+crc(district_code.encode())+'.js'
save(out/district,district_code)
page=html[:start]+'<script defer src="three.min.js"></script><script defer src="'+district+'"></script>'+html[end:]
# Start the compressed map and both scripts as soon as the phone reads the head.
early=script(loader(data_name,fallback))+''.join(
    '<link rel="preload" as="script" href="'+name+'">' for name in ('three.min.js',district))
save(out/'index.html',once(page,'<meta charset="utf-8">','<meta charset="utf-8">'+early))
credits=(ROOT/'licenses/city-base.txt').read_text(encoding="utf-8")+'\nThe 24-second type performance is original. Background music for this edition is the supplied recording Rain on the Roof. The wordmark is the supplied AIGC 先鋒學會 artwork.\nMobile edition: revised bicycle rigging and original e-scooter courier models. Delivery equipment reference: https://page.peisong.meituan.com/intelligentEquipment . High-resolution curtain-wall crops and the asphalt material derive from the photography and textures credited above.\nNight lighting edition: local LED irradiance, depth-limited atmospheric scattering, and multiscale bloom.\nNorth forecourt and performance are an original interpretation of the Shenzhen Book City evening reading culture. Reference: Shenzhen Municipal Planning and Natural Resources Bureau, Shenzhen Gazetteer, https://pnr.sz.gov.cn/attachment/1/1285/1285348/10537364.pdf . Vehicle shells and wheel assemblies are authored for this edition.\nRongchao Mansion (4036 Jintian Road): entrance, lobby, atrium and lift hall recreated from the public location photographs at https://www.rongchaodasha.cn/ and the mapped footprint. Upper floors follow a level-based height estimate. Interior dimensions, six-door visitor hall, receptionist, OPC welcome and 17F event graphics are a scene interpretation, not a surveyed plan. Local light probes are original renders of this model.\nThe MOCAUP invitation is an original fictional in-scene design. Museum architecture reference: https://coop-himmelblau.cn/projects/museum-of-contemporary-art-planning-exhibition-mocape/ . Hospital site reference: https://www.sz.gov.cn/hospital/ssyy/szetyy/content/post_9384153.html . Perimeter detailing and night lighting are interpreted for the scene.\nStreet section reference: Shenzhen Municipal Transport Bureau, Futian Central Area pedestrian and bicycle network plan, fig. 5-125 (https://jtys.sz.gov.cn/attachment/0/295/295769/5564061.pdf#page=90). The compact 0.50m planted separator, planting and twin-arm street lights are designed for this interpretation.\nLossless DEFLATE fallback: pako.\n'+(modules/'pako/LICENSE').read_text(encoding="utf-8")
credits += '\nRongchao Tower ground floor: the entrance, left visitor desk and right Luckin kiosk are modelled from the visitor’s photographs. The wall art and vegetation use small rectified crops of those references. Both bank wings have opaque interior film. The full-height central entrance frontage is transparent. The rear door bay is also clear. China Construction Bank is behind the right living wall. The left bank is labelled generically. Dimensions and rear doorway details are estimated. The entrance and lift hall were further revised from first-floor photography at https://h61889.com/xinwen82.html . Supplementary references: https://www.rongchaodasha.cn/ and https://www.rongchao.net/commercialofficebuildings/info_itemid_35.html .\n'
credits += '\nOriginal city show: 24-second performance, repeated every 40 seconds. The walkable city includes contact-aware free-roam jumps and an original synthesized rain soundscape.\n'
credits += '\nOriginal Civic Square portrait studies, tree seating and pedestrian and bicycle circuit layouts. Device orientation is processed locally during handheld walking.\n'
save(out/'CREDITS-city43.txt',credits)
# file:// runs with no server, no connection and no DecompressionStream.
# Inflate locally and use a normal classic script; no eval or external URLs.
offline_code='window.LOCAL_TEXTURES='+obj(images)+';\n'+engine+'\n;('+program(True)+')(window.futianOfflineBytes);'
def packed_text(data):
    return b64(gzip.compress(data,compresslevel=9,mtime=0))
bootstrap='''(function(){
    function bytes(b){if(Uint8Array.fromBase64)return Uint8Array.fromBase64(b);const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u;}
    window.futianOfflineBytes=pako.ungzip(bytes(%s)).buffer;
    const source=new TextDecoder().decode(pako.ungzip(bytes(%s)));
    const s=document.createElement('script');s.text=source;document.body.appendChild(s);s.remove();delete window.futianOfflineBytes;
  })();'''%(obj(b64(encoded)),obj(packed_text(offline_code.encode())))
# The downloaded standalone file uses no network resources or install manifest.
offline_head=re.sub(r'<link rel="(?:manifest|apple-touch-icon)" href="[^"]+">','',html[:start])
save(local,offline_head+'<!--\n'+credits.replace('--','—')+'\n-->\n'+'<script type="application/octet-stream" id="offline-score">'+b64(music)+'</script>'+script("window.FUTIAN_SCORE_SRC=()=> 'data:audio/mpeg;base64,'+document.getElementById('offline-score').textContent;")+script(pako)+script(bootstrap)+html[end:])
print('Model bytes',len(bank),'gzip',len(encoded),'mapped rings',len(ring_cache),'JS gzip',len(gzip.compress((out/district).read_bytes())),'offline',local.stat().st_size)
