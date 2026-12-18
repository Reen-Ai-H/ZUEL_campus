import * as T from 'three'
import {detailMap} from '../surfaces.js'
import {seed} from './produce.js'
const tau=Math.PI*2
export function sizzle(parent,street=false,serial=0){
 const rng=seed(87519+serial*181),clock={value:0},steamRate={value:0}
 const steam=new T.ShaderMaterial({
  uniforms:{clock,steamRate,streaks:{value:detailMap('hob_vapour.webp')}},
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
    uniform float clock;
    attribute float offset;
    varying float age,band;
    varying vec2 sampleUV;
    void main(){
      age=fract(clock*(.658+.104*sin(offset*49.))+offset);
      band=offset;
      vec3 p=position;
      float a=age+uv.y*.527;
      p.y+=a*(.227+.084*sin(offset*121.));
      p.x+=.027*sin(a*5.1+offset*23.3+clock*.816)*a+.022*a*a;
      p.z+=.019*sin(a*3.73+offset*31.4)*a;
      float width=(uv.x-.5)*(.062+a*.135);
      vec2 lateral=vec2(modelViewMatrix[0].x,modelViewMatrix[2].x);
      p.xz+=width*normalize(lateral+vec2(.00001,0.));
      sampleUV=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `,
  fragmentShader:`
    uniform sampler2D streaks;
    uniform float clock,steamRate;
    varying float age,band;
    varying vec2 sampleUV;
    void main(){
      vec2 uv=sampleUV;
      vec2 p=vec2(uv.x*.391+band*2.51,uv.y*.399-clock*.091+band*4.38);
      vec2 ripple=texture2D(streaks,p*.715+vec2(clock*.026,band)).gr;
      vec3 fine=texture2D(streaks,p*1.38+vec2(ripple.x*.162,.127*ripple.y-.018*clock)).rgb;
      float x=uv.x-.5+(ripple.x-.5)*.419+.177*(fine.g-.5);
      float fade=smoothstep(.0,.133,age)*(1.-smoothstep(.154,.96,age));
      float val=sin(uv.y*3.14159)*exp(-x*x*16.47)*smoothstep(0.,.16,min(uv.x,1.-uv.x));
      float t=smoothstep(.283,.82,ripple.y*.471+.529*fine.x);
      float a=val*fade*steamRate*(.0054+.058*t);
      gl_FragColor=vec4(vec3(.83,.792,.733),a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
 })
 const pts=[],uv=[],offset=[],faces=[]
 for(let k=0;k<(street?9:23);k++){
   const x=(rng()-.5)*.217,z=(rng()-.5)*.154,f=rng()
   for(let j=0;j<=6;j++){
    for(let i=0;i<=1;i++){
      pts.push(x,0,z);uv.push(i,j/6);offset.push(f)
    }
    if(j){const a=pts.length/3-2;faces.push(a-2,a-1,a,a-1,a,a+1)}
   }
 }
 const plume=new T.BufferGeometry()
 plume.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 plume.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 plume.setAttribute('offset',new T.Float32BufferAttribute(offset,1))
 plume.setIndex(faces)
 const vapor=new T.Mesh(plume,steam)
 vapor.name='油水蒸汽 · 沿铁板升起';vapor.position.set(0,1.044,-.351)
 vapor.renderOrder=7;parent.add(vapor)
 plume.boundingSphere=new T.Sphere(new T.Vector3(0,.146,0),.444)
 if(street){
  vapor.visible=false
  return {vapor,draw(t,intensity){clock.value=t;steamRate.value=intensity;vapor.visible=intensity>.005}}
 }
 // Pinprick droplets and a few larger beads only above the oil meniscus.
 const oil=new T.MeshStandardMaterial({color:0x997645,roughness:.113,metalness:.084,transparent:true,opacity:.481,
   envMapIntensity:2.33,depthWrite:false})
 const count=street?70:203
 const sphere=new T.SphereGeometry(1,8,5)
 const drops=new T.InstancedMesh(sphere,oil,count)
 const data=[]
 for(let k=0;k<count;k++){
  const a=rng()*tau,t=.977+.82*rng()**2
  data.push([.124*t*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.617,-.351+.091*t*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.627,.00045+.00237*rng()**3,rng()*tau])
 }
 drops.name='飞溅油珠和冒泡';drops.renderOrder=4
 drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(drops)
 const m=new T.Matrix4()
 function draw(t,heat,bubbles){
  clock.value=t;steamRate.value=heat
  vapor.visible=heat>.002
  const tick=heat>.032?1:.041
  for(const [i,[x,z,w,a]] of data.entries()){
   const life=(a+t*(.92+.671*Math.sin(a*4.31)))%1
   const bead=Math.pow(Math.max(.0,Math.sin(life*Math.PI)),.331)
   const d=w*(.79+.214*Math.sin(4*t+a)*tick)*(.26+.95*bubbles*bead)
   const hop=i%9===0&&bubbles>.57?.016*4*life*(1-life):0
   m.makeScale(d,d*(.483+.354*bubbles),d*.83)
   m.setPosition(x,1.04111+hop,z)
   drops.setMatrixAt(i,m)
  }
  drops.instanceMatrix.needsUpdate=true
 }
 draw(0,0,0)
 return {draw,drops,vapor}
}
