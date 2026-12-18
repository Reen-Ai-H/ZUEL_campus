"""BC7 mip chains for large campus surfaces. Originals are always retained.

python -m pip install --target tools/.render/texture_tools ispc-texcomp==1.0.1 texture2ddecoder==1.0.6 numpy pillow opencv-python-headless
python -B -X utf8 tools/texture_blocks.py
"""
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import sys,os,json,hashlib,gzip,math,argparse,re,time
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools/.render/texture_tools'))
from PIL import Image
import numpy as np,cv2
import ispc_texcomp as bc
import texture2ddecoder as decoder
SRC=ROOT/'public/surface'
DEST=ROOT/'public/gpu'
REPORT=ROOT/'tools/.render/texture_stats'
# Shader lookup tables, food and volumetric densities stay full precision.
def eligible(name):
    return bool(re.search(r'_(albedo|normal|roughness|fold|spray)$|^xy_print_\d$|^xy_ambient(_return)?$|^court_static_light$|^woodlot_light$|^xy_roadwork$',name))
def original_rows(name):
    return name.endswith(('_spray','_fold','_light')) or name.startswith('xy_ambient')
def srgb(name):
    return name.endswith(('_albedo','_spray')) or name.startswith('xy_print_')
def shrink(rgb,is_srgb,transparent):
    h,w=rgb.shape[:2]
    size=(max(1,w//2),max(1,h//2))
    if not is_srgb:return cv2.resize(rgb,size,interpolation=cv2.INTER_AREA)
    # Filter light in linear space. Avoid dark outlines on cutout leaves.
    data=rgb.astype('f')/255.
    c=data[:,:,:3]
    data[:,:,:3]=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
    if transparent:data[:,:,:3]*=data[:,:,3:4]
    data=cv2.resize(data,size,interpolation=cv2.INTER_AREA)
    c=data[:,:,:3]
    if transparent:c/=np.maximum(data[:,:,3:4],.00001)
    data[:,:,:3]=np.where(c<.0031308,12.92*c,1.055*c**(1/2.4)-.055)
    return np.clip(data*255+.5,0,255).astype('uint8')
def encode(arg):
    path,level,force=arg
    cv2.setNumThreads(1)
    name=path.stem
    src_hash=hashlib.sha256(path.read_bytes()).hexdigest()
    dest=DEST/(name+'.bc7.gz')
    report=REPORT/(name+'.json')
    if not force and dest.exists() and report.exists():
        p=json.loads(report.read_text())
        if p['hash']==src_hash and p['profile']==level and p['version']==3 and p['bytes']==dest.stat().st_size:return p
    img=Image.open(path)
    w,h=img.size
    if w%4 or h%4:raise ValueError((path,img.size))
    alpha=img.mode=='RGBA' and img.getchannel('A').getextrema()!=(255,255)
    rgb=np.asarray(img.convert('RGBA'))
    keep=original_rows(name)
    if not keep:rgb=np.ascontiguousarray(rgb[::-1])
    profile=('alpha_' if alpha else '')+level
    setting=bc.BC7EncSettings.from_profile(profile)
    blocks=[];stats=[]
    while True:
        rows,cols=rgb.shape[:2]
        padded=cv2.copyMakeBorder(rgb,0,(-rows)%4,0,(-cols)%4,cv2.BORDER_REPLICATE)
        y,x=padded.shape[:2]
        src=bc.RGBASurface(padded.tobytes(),x,y)
        chain=bc.compress_blocks_bc7(src,setting)
        assert len(chain)==x*y,(len(chain),x*y)
        blocks.append(chain)
        # Check independently decoded blocks, not compressor-estimated distortion.
        decoded=np.frombuffer(decoder.decode_bc7(chain,x,y),'uint8').reshape(y,x,4)[:rows,:cols,::]
        delta=decoded[::3,::3][:,:,[2,1,0,3]].astype('f')-rgb[::3,::3]
        if not alpha:delta=delta[:,:,:3]
        err=float(np.mean(np.square(delta)))
        stats.append(round(10*math.log10(255**2/max(err,.0000001)),3))
        if rows==cols==1:break
        rgb=shrink(rgb,srgb(name),alpha)
    raw=b''.join(blocks)
    data=gzip.compress(raw,compresslevel=5,mtime=0)
    stage=dest.with_suffix('.tmp')
    stage.write_bytes(data);stage.replace(dest)
    row=dict(name=path.name,version=3,hash=src_hash,profile=level,width=w,height=h,
      flipped=not keep,srgb=srgb(name),alpha=alpha,psnr=stats,raw=len(raw),bytes=len(data))
    report.write_text(json.dumps(row,indent=1))
    print(name,w,h,stats[0],round(len(data)/1e6,2),'MB',flush=True)
    return row
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--workers',type=int,default=4)
    ap.add_argument('--profile',choices=['fast','basic','slow'],default='basic')
    ap.add_argument('--match',default='.')
    ap.add_argument('--force',action='store_true')
    opt=ap.parse_args();t=time.perf_counter()
    DEST.mkdir(exist_ok=True);REPORT.mkdir(exist_ok=True,parents=True)
    names=[p for p in SRC.glob('*.webp')if eligible(p.stem)and re.search(opt.match,p.name)]
    names.sort(key=lambda p:-p.stat().st_size)
    with ProcessPoolExecutor(opt.workers)as pool:
        entries=list(pool.map(encode,[(n,opt.profile,opt.force)for n in names]))
    existing=DEST/'manifest.json'
    items=json.loads(existing.read_text())if existing.is_file()else {}
    for r in entries:
        items[r['name']]=[r[x] for x in ('width','height','flipped','srgb','hash','bytes')]
    existing.write_text(json.dumps(items,separators=(',',':'),sort_keys=True))
    summary=dict(seconds=round(time.perf_counter()-t,2),files=len(entries),
       bytes=sum(r['bytes'] for r in entries),resident=sum(r['raw'] for r in entries),
       min_psnr=sorted((r['psnr'][0],r['name']) for r in entries)[:7])
    print(summary)
    (REPORT/'summary.json').write_text(json.dumps(summary,indent=1))
