import {Batch,skipLayout,rand,pick,TAU} from './batch'
import kerbs from '../market/kerbs.json' with { type: 'json' }
import {paving} from '../market/pavement.js'

export function ground(b: Batch) {
  // Keep the existing layout stream and save-file coordinates unchanged.
  skipLayout(2362726)
  paving(b.group)
}

export function tree(b: Batch, x: number, z: number, s: number, planter = true) {
  ;(b.group.userData.solids??=[]).push({x,z,r:planter?.52:.185*s})
  ;(b.group.userData.saplings??=[]).push({x,z,s})
  if (planter) {
    b.box(x, 0.133, z, 1.16, 0.266, 1.077, '#b3a18b')
    b.box(x, 0.269, z, 1.219, 0.107, 1.105, '#d1bfa0')
    b.box(x, 0.323, z, 1.06, 0.013, 0.952, '#554638')
    b.pool(x, z, 2.5, 1.75)
  }
  if(!planter)skipLayout(300)
  else for(let i=0;i<6;i++){
    const a=(TAU*(i+rand()*.4))/6
    skipLayout(49)
    b.leaf(x+.39*Math.cos(a)*s,.376,z+.313*Math.sin(a)*s,.25,.264,.28,pick(['#738837','#668a44','#526f39']))
  }
}
// Store descriptors on the owning block. Mirrored rows and the transverse lane
// acquire their final transforms only after construction.
export function bicycle(b: Batch, x: number, z: number, c: string) {
  ;(b.group.userData.parking??=[]).push({x,z,yaw:-Math.PI/2,red:c.startsWith('#e')})
}

export function details(b:Batch,side:'west'|'east'){
  const ledger=kerbs[side]
  const solids=(b.group.userData.solids??=[])
  for(const [x,z,s,tall]of ledger.trees){
    solids.push({x,z,r:.499})
    ;(b.group.userData.saplings??=[]).push({x,z,s,tall})
  }
  for(const [x,z]of ledger.poles)solids.push({x,z,r:.142})
  for(const x of ledger.lamps)solids.push({x,z:-6.96,r:.178})
  for(const [x,z]of ledger.bins)solids.push({x,z,r:.313})
  for(const [x,kind]of ledger.storage)
    solids.push({x,z:-7.462,r:String(kind).startsWith('stool')?.236:.305})
  // Move one existing parking berth in each row into the side passage.
  // Keep the original source order. A previously parked bike's id must not change.
  for(const [i,x]of ledger.cycles.entries()){
    const bay=side==='west'&&i===3?[-19.344,-13.488,.032]:side==='east'&&i===1?[11.738,-14.109,-.04]:null
    if(bay)(b.group.userData.parking??=[]).push({x:bay[0],z:bay[1],yaw:bay[2],red:false})
    else bicycle(b,x,-7.295,i%2?'#28aaa2':'#e4b22f')
  }
  skipLayout(1950)
}
