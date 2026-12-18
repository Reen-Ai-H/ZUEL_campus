import * as T from 'three'
import {generator,vector as v,Stream} from './botany.js'
import {at} from './survey.ts'

// Residential towers beyond the campus boundary. The profiles and spacing are
// a reconstruction from distant photographs, not surveyed building footprints.
// Positions are in metres. Both lake and street cameras see the same parallax.
export function district(scene,light){
 const rand=generator(1053669),g=new Stream(),tone=new T.Color()
 const addresses=[]
 const palette=[0xd4d1bf,0xbda999,0xb2b6b3,0xcab59c,0xb8a89b,0xa8bac4]
 function building(e,n,a,levels,variant,cw){
   const {x,z}=at(e,n),sn=Math.sin(a),cs=Math.cos(a)
   const rotate=(i,j,h)=>v(x+cs*i+sn*j,h,z+cs*j-sn*i)
   const h=levels*3.075,seed=rand()
   const depth=14+rand()*6.3,width=cw+rand()*4
   tone.setHex(palette[variant%palette.length]).multiplyScalar(.83+seed*.33)
   function volume(dx,dz,w,d,bottom,top,k,glazed=false){
     const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([s,t])=>[dx+s*w/2,dz+t*d/2])
     const flat=v(0,1,0)
     for(let side=0;side<4;side++){
       const u=corners[side],p=corners[(side+1)%4]
       const start=rotate(...u,bottom),end=rotate(...p,bottom)
       const nn=end.clone().sub(start).cross(flat).normalize()
       for(let i=0;i<4;i++)addresses.push(Math.round(seed*3901)+side*7907)
       const count=glazed?Math.round((side%2?w:d)/3.315):0
       const lift=glazed?Math.round((top-bottom)/3.075):0
       const id=g.p.length/3
       for(const [j,b] of [[0,0],[1,0],[1,1],[0,1]]){
        const pt=(j?end:start).clone().setY(b?top:bottom)
        g.vertex(pt,nn,j*count,b*lift,tone,k)
       }
       g.index.push(id,id+1,id+2,id+2,id+3,id)
     }
     const start=g.p.length/3
     addresses.push(0,0,0,0)
     for(const u of corners)g.vertex(rotate(...u,top),flat,0,0,tone,k*.92)
     g.index.push(start,start+1,start+2,start+2,start+3,start)
   }
   volume(0,0,width,depth,-6.15,h,.815,true)
   const piers=variant%3===1?3:2
   for(let j=0;j<piers;j++){
    const mx=((j+.5)/piers-.5)*width
    for(const side of [-1,1]){
      const ledge=side*(depth/2+.72)
      volume(mx,ledge,width/piers*.51,1.77,-6.15,h-2.74,variant===2?.68:1,true)
      volume(mx,ledge,width/piers*.55,2.43,h-3.65,h-2.54,.916)
    }
    volume(mx-.574,0,width/piers*.357,depth*.495,h,h+2+seed*2.7,.78)
   }
   if(variant>1)volume(0,0,width+.87,depth+.77,h-1.24,h+.67,.87)
   if(variant===4||variant===1)volume(0,0,width*.38,depth*.744,h,h+5.5,.92)
   if(variant===0||variant===5){
     volume(width*.42,0,width*.211,depth*.786,h,h+6.55,.85)
     volume(width*.42,0,width*.211+.71,depth*.786+.8,h+6.38,h+7.27,.49)
   }
 }
 function estate(e,n,a,blocks,rows,storeys,step=58){
   const variant=Math.floor(rand()*6),cw=22+rand()*16
   for(let i=0;i<blocks;i++)for(let j=0;j<rows;j++){
     const along=i*step+(j%2)*step*.43+Math.sin(i*2.13)*step*.118,across=j*(66+step*.39)+rand()*32
     const E=e+along*Math.cos(a)-across*Math.sin(a)
     const N=n+along*Math.sin(a)+across*Math.cos(a)
     const h=Math.round(storeys*(.822+rand()*.224)+j*3)
     building(E,N,-a+.084,h,variant,cw)
   }
 }
 // Leave gaps between estates, especially in the view west across Nanhu.
 for(const group of [
  [1453,-629,1.44,6,2,26],[1495,-142,1.66,4,2,23],[1666,88,1.82,5,2,30],
  [1579,594,1.68,7,2,34],[1185,853,.82,5,2,22],
  [498,1118,-.142,9,2,32],[12,1370,-.387,6,2,29],[-1086,1467,.15,10,1,33,62],
  [-2202,745,.518,7,3,35,72],[-1941,-202,1.69,8,2,32,73],
  [-1714,-832,1.34,7,2,27],[-1317,-459,1.68,4,1,23],
  [-896,-1033,.18,9,2,26],[-223,-864,.163,5,1,31],
  [158,-983,-.155,8,2,22],[764,-911,.06,5,2,31],[1032,-1045,-.38,4,1,29]
 ])estate(...group)
 const geometry=g.finish()
 geometry.setAttribute('address',new T.Float32BufferAttribute(addresses,1))
 const m=new T.ShaderMaterial({
   vertexColors:true,
   uniforms:{solar:{value:light.skyDir},horizon:{value:light.horizon},haze:{value:light.haze},warmth:light.warmth,evening:light.evening,lamps:light.dark},
   vertexShader:`
    attribute float address;
    varying vec3 worldPos,facing,albedo;
    varying vec2 bay;
    varying float homeKey;
    void main(){
     homeKey=address;
     worldPos=position;facing=normal;albedo=color;
     bay=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     // The normal camera has a small far plane for depth precision in the
     // kitchen. Reserve the tail of the buffer only for the city silhouette.
     float d=length(position-cameraPosition);
     float end=1.-.000031*(1.-min(d/4300.,.999));
     gl_Position.z=min(gl_Position.z,end*gl_Position.w);
    }`,
   fragmentShader:`
    varying vec3 worldPos,facing,albedo;
    varying vec2 bay;
    varying float homeKey;
    uniform float warmth,evening,lamps;
    uniform vec3 solar,horizon,haze;
    float h2(vec2 v){
     vec3 q=fract(v.xyx*vec3(.123,.213,.193));
     q+=dot(q,q.zxy+13.64);
     return fract((q.x+q.z)*q.y);
    }
    void main(){
     vec3 ray=worldPos-cameraPosition;
     float d=length(ray);
     vec2 p=abs(fract(bay)-.5);
     vec2 fw=clamp(fwidth(bay)*.46,.001,.47);
     vec2 rect=1.-smoothstep(vec2(.321,.297)-fw,vec2(.321,.297)+fw,p);
     float windowMask=rect.x*rect.y*step(.01,bay.x);
     float id=floor(homeKey+.5);
     float seed=h2(floor(bay)+vec2(mod(id,391.),mod(id,137.)));
     float direct=clamp(dot(facing,solar),.0,1.);
     vec3 light=mix(vec3(.94,.97,1.),vec3(1.16,.674,.422),warmth);
     vec3 face=albedo*(vec3(.183,.224,.275)+direct*.715*light);
     face=mix(face,face*vec3(.05,.068,.127),evening);
     face*=1.-windowMask*.67;
     float occupation=smoothstep(.75,.8,seed)*(.53+.47*seed);
     vec3 tint=mix(vec3(1.47,.765,.274),vec3(.496,.647,.87),step(.927,seed));
     vec3 c=face*(.61+.39*smoothstep(0.,79.,worldPos.y));
     float amount=1.-exp(-max(.1,d)*.000907);
     vec3 air=mix(haze,horizon,.216)*(1.+.19*warmth);
     c=mix(c,air,amount*.845);
     c+=tint*lamps*lamps*windowMask*occupation*exp(-d*.00139);
     float backlight=pow(max(0.,dot(normalize(ray),solar)),9.);
     c+=vec3(.392,.17,.083)*warmth*backlight;
     c=mix(c,horizon*(1.56-.26*evening),smoothstep(2170.,3290.,d));
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 })
 const outer=new T.Mesh(geometry,m)
 outer.name='武汉 · 湖外住宅天际线（据照片推绘）'
 outer.renderOrder=900
 outer.frustumCulled=false
 scene.add(outer)
 return outer
}
