import { readFile, writeFile, readdir, unlink, rm } from 'node:fs/promises'
import { gzipSync, gunzipSync } from 'node:zlib'
import { resolve, join } from 'node:path'
import sharp from 'sharp'

const dist = resolve('dist')
const mb = n => (n / 1e6).toFixed(2)
const totals = new Map()
function report(group, src, out) {
  const pair = totals.get(group) ?? [0, 0]
  pair[0] += src
  pair[1] += out
  totals.set(group, pair)
}

// Keep geometry, UVs, material names and vertex attributes byte-for-byte intact.
// A .bin suffix prevents static hosts from implicitly decoding gzip a second time.
async function model(name) {
  const file = join(dist, name)
  const raw = await readFile(file)
  const packed = gzipSync(raw, { level: 9 })
  if (!gunzipSync(packed).equals(raw)) throw Error('Model verification failed: ' + name)
  await writeFile(file + '.bin', packed)
  await unlink(file)
  report('Models', raw.length, packed.length)
}

async function texture(name) {
  const file = join(dist, 'surface', name)
  const raw = await readFile(file)
  if (raw.length < 150000) return
  const image = sharp(raw)
  const { width, height, hasAlpha } = await image.metadata()
  const sign = name.startsWith('xy_print_')
  // Preserve independent shader channels. Chroma subsampling would mix light,
  // roughness and visibility data. Keep small lookup tables at native resolution.
  const field = /^(sky_|xy_ambient|xy_roadwork|xy_lobe|xy_spill|court_.*light|woodlot_light)/.test(name)
  const limit = sign ? 3072 : field ? 2816 : hasAlpha ? 1792 : 1280
  const scale = Math.min(1, limit / Math.max(width, height))
  if (field && scale === 1) return
  if (scale < 1) image.resize(Math.round(width * scale), Math.round(height * scale), { fit: 'fill' })
  const options = field ? { lossless: true, effort: 4 } : {
    quality: sign ? 88 : /normal|^hob_|^cook_/.test(name) ? 86 : 81,
    alphaQuality: 100, effort: 4, smartSubsample: true,
  }
  const result = await image.webp(options).toBuffer()
  const output = result.length < raw.length ? result : raw
  if (output !== raw) await writeFile(file, output)
  report(sign ? 'Signage' : field ? 'Light & sky' : 'Materials', raw.length, output.length)
}

// Optional developer-only GPU caches are larger than the originals.
await rm(join(dist, 'gpu'), { recursive: true, force: true })
for (const file of await readdir(dist)) if (file.endsWith('.glb')) await model(file)
for (const file of await readdir(join(dist, 'surface'))) if (file.endsWith('.webp')) await texture(file)
for (const [group, [before, after]] of totals) console.log(group, mb(before), '→', mb(after), 'MB')
