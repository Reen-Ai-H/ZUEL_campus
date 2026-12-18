import {layers,at,inside,dist2,campusRoads,bridges,nine,deck,outline} from './survey.ts'
import {outside} from './terrain.ts'
import {course} from './course.js'
import {homeRoad,lakeRoad} from './routes.js'
import {generator} from './botany.js'

// The two halves of a survey polygon can share an edge. Drop samples on
// submerged seams as well as bridge decks so islands cannot ring the road.
const channel=layers.water.map(s=>outline(s.poly))
const spans=[...bridges,nine]
const traffic=[...campusRoads,...spans,{pts:course,width:7.7},{pts:homeRoad,width:7.1},{pts:lakeRoad,width:7.1}]
function corridors(){
 const bins=new Map()
 for(const r of traffic)for(let j=1;j<r.pts.length;j++){
   const a=r.pts[j-1],b=r.pts[j]
   const pad=r.width*.5+1.75
   const edge={a,b,pad:pad*pad}
   for(let i=Math.floor((Math.min(a[0],b[0])-pad)/32);i<=Math.floor((Math.max(a[0],b[0])+pad)/32);i++)
    for(let k=Math.floor((Math.min(a[1],b[1])-pad)/32);k<=Math.floor((Math.max(a[1],b[1])+pad)/32);k++){
      const index=i*4096+k
      if(!bins.has(index))bins.set(index,[])
      bins.get(index).push(edge)
    }
 }
 return (e,n)=>bins.get(Math.floor(e/32)*4096+Math.floor(n/32))?.some(q=>dist2(e,n,q.a,q.b)<q.pad)
}
export function banks(){
 const random=generator(0x44da710),onRoad=corridors()
 const stones=[],plants=[],trees=[],shore=[]
 const wet=(e,n)=>channel.some(poly=>inside(e,n,poly))
 const underArch=(e,n)=>spans.some(b=>dist2(e,n,b.pts[0],b.pts[1])<(b.width*.5+1.34)**2)
 const footprints=[]
 const available=(e,n)=>{
   if(e>826&&n>35&&n<105&&e>838)return false
   if(e< -539&&n>45&&n<139&&e> -589)return false
   if(e< -548&&n>39&&n<69&&e> -579)return false
   if(outside(at(e,n),.83)||onRoad(e,n)||deck(at(e,n))>-.065)return false
   if(footprints.some(q=>Math.hypot(q.e-e,q.n-n)<5.9))return false
   return true
 }
 for(const [lake,poly] of channel.entries()){
   const natural=lake===4
   let offset=0
   for(let j=0;j<poly.length;j++){
     const [e0,n0]=poly[j],[e1,n1]=poly[(j+1)%poly.length]
     if(Math.max(e0,e1)<-837||Math.min(n0,n1)>698||Math.max(n0,n1)< -520||Math.min(e0,e1)>1149)continue
     const d=Math.hypot(e1-e0,n1-n0)
     if(d<.069)continue
     const de=(e1-e0)/d,dn=(n1-n0)/d
     const az=Math.atan2(dn,de)
     const midE=(e0+e1)/2,midN=(n0+n1)/2
     const sign=inside(midE+dn*.081,midN-de*.081,poly)?-1:1
     const count=Math.ceil(d/(natural?.913:1.183))
     for(let i=0;i<count;i++){
       const t=(i+.5)/count,e=e0+t*(e1-e0),n=n0+t*(n1-n0),v=offset+d*t
       const point=(q,x=0)=>[e+sign*dn*q+de*x,n-sign*de*q+dn*x]
       if(underArch(e,n)||wet(...point(.49)))continue
       const moisture=Math.sin(v*.089+lake*.673)+Math.sin(v*.243+1.432)*.64+Math.sin(v*.037-.88)*.83
       const rawEdge=natural||moisture>.68
       const [ce,cn]=point(.066)
       const ridge=rawEdge?.026:.091
       shore.push({...at(ce,cn),az,length:d/count+.027,y:ridge,wick:rawEdge})
       if(rawEdge||random()<.19){
         const amount=rawEdge?2:1
         for(let q=0;q<amount;q++){
           const c=at(...point(-random()*.351-.109,random()*.491-.247))
           stones.push({...c,y:-.113-random()*.091,r:.224+random()*.34,az:az+random()*.763})
         }
       }
       if(moisture>-.11&&random()<.734) {
         const clumps=1+Math.floor(random()*2.43)
         for(let k=0;k<clumps;k++){
           const [u,w]=point(-.144-random()*(natural?.962:.744),random()-.5)
           plants.push({...at(u,w),kind:random()<.316?'reed':'rush',scale:.67+random()*.772})
         }
       }
       if(moisture>.981&&random()<.29){
          const [u,w]=point(-2.32-random()*3.5,random()*2.1)
          if(wet(u,w)&&!underArch(u,w))plants.push({...at(u,w),kind:'lotus',scale:.78+random()*.67})
       }
       if(moisture>-.49&&random()<.76){
         const [u,w]=point(.47+random()*.699,random()*.55)
         if(!onRoad(u,w))plants.push({...at(u,w),kind:'sedge',scale:.612+random()*1.149})
       }
       if(random()<(lake===0?.232:.142)){
         const [u,w]=point((random()<.65?1.42:4.746)+random()*2.02,random()*1.8-.92)
         if(!available(u,w))continue
         footprints.push({e:u,n:w})
         const scale=1.06+.717*random()
         trees.push({...at(u,w),s:scale,tall:scale*(.988+.231*random()),species:random()<.67?3:1})
       }
     }
     offset+=d
   }
 }
 return {shore,stones,plants,trees}
}
