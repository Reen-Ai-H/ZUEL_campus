// Validate that the mip chain still belongs to the artist's source file.
// A modified or missing asset always falls back to the matching WebP.
import {existsSync,readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
const fingerprint=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
export function textureIndex(){
 const path='public/gpu/manifest.json'
 const usable={}
 if(!existsSync(path)||process.env.NANHU_RAW==='1')return usable
 const all=JSON.parse(readFileSync(path,'utf8'))
 for(const [name,[w,h,flip,srgb,hash,len]] of Object.entries(all)){
  const src='public/surface/'+name,dst='public/gpu/'+name.replace(/\.webp$/,'.bc7.gz')
  if(!existsSync(src)||!existsSync(dst)||statSync(dst).size!==len||fingerprint(src)!==hash)continue
  usable[name]=[w,h,flip,srgb]
 }
 return usable
}
