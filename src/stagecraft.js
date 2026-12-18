import * as T from 'three'
import {contact,surface} from './surfaces.js'
import {beat,first} from './rhythm.js'

const v=(...a)=>new T.Vector3(...a),smooth=T.MathUtils.smoothstep
const clamp=(x)=>T.MathUtils.clamp(x,0,1)
// Coordinates are relative to the concert lawn. The same lighting rig is visible
// from the public path; nothing here needs a change of scene to start performing.
export function stagecraft(site,guests){
 const fx=new T.Group()
 site.add(fx)
 const audience=guests.filter(a=>a.g.body.userData.showGuest)
 const band=guests.filter(a=>a.g.body.userData.performer)
 const floor=new T.Mesh(new T.BoxGeometry(9.42,.024,4.12),new T.MeshStandardMaterial({
    ...surface('oak_veneer_01',.18),color:0xb29488,roughness:.74
 }))
 floor.position.set(0,.573,-8.65);floor.receiveShadow=true
 fx.add(floor)
 const guitar=site.getObjectByName('舞台吉他')
 const house=[]
 site.traverse(o=>{if(o.isPointLight&&o.parent.name==='露天舞台')house.push({o,intensity:o.intensity})})
 const spriteCanvas=document.createElement('canvas');spriteCanvas.width=spriteCanvas.height=96
 const ctx=spriteCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [t,a]of [[0,1],[.073,.82],[.149,.34],[.355,.115],[.76,.021],[1,0]])gradient.addColorStop(t,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96)
 const haze=new T.CanvasTexture(spriteCanvas)
 const line=new T.Group()
 fx.add(line)
 const lamps=[]
 for(let i=0;i<5;i++)for(const s of [-1,1]){
   const m=new T.SpriteMaterial({map:haze,blending:T.AdditiveBlending,depthWrite:false,color:i%2?0xff9143:0xffcf7a})
   const sprite=new T.Sprite(m)
   sprite.position.set(s*(4.3-i*.723),.753,-6.49)
   sprite.scale.setScalar(1)
   line.add(sprite)
   lamps.push({m,sprite,i})
 }
 const rays=[]
 for(const sign of [-1,1]){
  for(let i=0;i<2;i++){
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     uniforms:{alpha:{value:0},tint:{value:new T.Color(i?0x77dcca:0xffb35a)}},
     vertexShader:`varying vec2 st;varying vec3 N,E;
       void main(){st=uv;vec4 eye=modelViewMatrix*vec4(position,1.);E=normalize(-eye.xyz);N=normalMatrix*normal;gl_Position=projectionMatrix*eye;}`,
     fragmentShader:`uniform vec3 tint;uniform float alpha;varying vec2 st;varying vec3 N,E;
       void main(){float edge=abs(dot(normalize(N),normalize(E)));float fog=smoothstep(.04,.92,st.y);
       gl_FragColor=vec4(tint,alpha*fog*pow(edge,2.2));}`
    })
   const parent=new T.Group()
   parent.position.set(sign*(i?3.96:2.73),4.67,-9.34)
   fx.add(parent)
   const ray=new T.Mesh(new T.CylinderGeometry(.068,1.063,5,26,1,true),mat)
   ray.position.y=-2.5
   parent.add(ray)
   const spot=new T.Mesh(new T.CylinderGeometry(.136,.176,.316,16),new T.MeshStandardMaterial({color:0x1d2226}))
   parent.add(spot)
   const bloom=new T.Sprite(new T.SpriteMaterial({map:haze,color:i?0x73e7e4:0xffbd76,depthWrite:false,blending:T.AdditiveBlending}))
   bloom.scale.setScalar(1.34);bloom.position.set(0,-.21,0)
   parent.add(bloom)
   rays.push({sign,i,parent,bloom,mat})
  }
 }
 const rhythm=new T.Group()
 rhythm.name='草地光环'
 rhythm.position.set(0,.056,-4.82)
 site.add(rhythm)
 function ring(inside,outside,y,color){
   const obj=new T.Mesh(new T.RingGeometry(inside,outside,96),new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,side:T.DoubleSide}))
   obj.rotation.x=-Math.PI/2
   obj.position.y=y
   obj.renderOrder=4
   rhythm.add(obj);return obj
 }
 const target=ring(.776,.815,0,0xffdf90),cue=ring(.766,.824,.009,0xfff2b6),echo=ring(.65,.8,.012,0x95ffdc)
 const glow=new T.Mesh(new T.PlaneGeometry(3.74,3.74),new T.MeshBasicMaterial({map:haze,transparent:true,depthWrite:false,color:0xffc14d,blending:T.AdditiveBlending}))
 glow.rotation.x=-Math.PI/2
 rhythm.add(glow)
 const gold=new T.Color(0xffc060),mint=new T.Color(0x9affe3)
 for(const singer of band)contact(singer.g.body,0,.023,0,1.44,1.14,.75,1)
 for(const friend of audience)contact(friend.g.body,0,.042,0,1.26,1,.73,1)
 contact(fx,0,.042,-8.65,11,5.3,.83,.51)
 const down=v(0,-1,0),toHand=v(),wrist=v()
 function reach(p,side,target){
   const arm=p.children[side<0?2:4]
   toHand.copy(target).sub(arm.position)
   arm.scale.y=Math.min(1.49,Math.max(.79,toHand.length()/.289))
   arm.quaternion.setFromUnitVectors(down,toHand.normalize())
 }
 let beatTime=0,joining=0,departAt=-1,playing=false,clock=1086,sunset=0
 let shine=0,energy=0,remaining=20
 function start(){
    playing=true;departAt=-1
    shine=energy=beatTime=0
    remaining=20
 }
 function active(time,left,response){
    beatTime=time
    remaining=left
    energy=response
 }
 function end(){playing=false;departAt=0}
 function hour(h,sky){clock=h;sunset=sky}
 function draw(t,dt){
  const performing=playing||clock>=1101&&clock<1200&&departAt<0
  if(departAt>=0){departAt+=dt;if(departAt>110)departAt=-1}
  joining=clamp(joining+(performing?1:-1)*dt*.107)
  guitar.visible=performing||joining>.2||departAt>=0&&departAt<9
  const elapsed=playing?beatTime:t
  const phase=(elapsed-first)/beat,bounce=Math.pow(.5+.5*Math.cos(phase*Math.PI*2),3.6)
  const active=playing?1:joining
  const chorus=playing&&(elapsed>48&&elapsed<81||elapsed>112&&elapsed<142||elapsed>157&&elapsed<187)
  const glowLevel=Math.max(playing?.74:0,sunset)
  shine=playing?energy:0
  for(const a of audience){
   const b=a.g.body,side=Math.sign(a.x),idx=(a.i*31)%13
   const attendance=clamp((joining-idx*.023)*1.48)
   b.visible=attendance>.017
   if(!b.visible)continue
   const moving=smooth(1-attendance,0,1)
   b.position.set(a.x+side*9.6*moving,0,a.z+moving*(.5+idx*.54))
   b.rotation.y=attendance<.98?Math.atan2(side*(performing?-1:1),performing?-.32:.32):a.rot
   a.g.pose(elapsed+idx*.21,moving>.01?1:0)
   if(playing&&attendance>.95){
      const p=b.children[0]
      const step=Math.cos((phase-a.i*.027)*Math.PI*2)
      p.position.y=(.032+(chorus?.089:.031)+.122*shine)*Math.max(0,step)
      p.rotation.z=.084*Math.sin(phase*1.57+a.i)
   }
   if(b.userData.wave&&attendance>.9){
     const arm=b.children[0].children[2]
     arm.rotation.x=-2.67-.31*shine
     arm.rotation.z=-.43+.45*Math.sin(a.i+phase*1.57)
   }
  }
  for(const a of band){
   a.g.body.visible=performing||joining>.2||departAt>=0&&departAt<9
   a.g.pose(elapsed*.72+a.i,0,true)
   const p=a.g.body.children[0]
   p.rotation.z=.043*Math.sin(phase*Math.PI+a.i)
   p.position.y=.022*bounce
   const head=p.children[1]
   head.rotation.x=.066+.056*Math.sin(phase*Math.PI)
   const rightHand=Math.sin(phase*Math.PI*2)
   const parent=a.g.body.parent
   // Animate from each instrument in stage space, then bring the wrist into
   // the performer's local space so the guitar never moves through the hand.
   if(a.x< -1){
     guitar.rotation.z=.384+.026*Math.sin(phase*Math.PI)
     guitar.position.y=1.234+.017*bounce
     for(const s of [-1,1]){
       if(s===-1)wrist.set(.013+.019*rightHand,.073+.068*rightHand,.158)
       else wrist.set(.59+.061*Math.sin(.5*phase),.012,.049)
       p.worldToLocal(guitar.localToWorld(wrist))
       reach(p,s,wrist)
     }
   }else if(a.x>1){
     for(const s of [-1,1]){
       const press=(s*rightHand+1)*.5
       wrist.set(2.203+s*.25+.137*Math.sin(phase*.764+s),1.50+.053*press,.372)
       p.worldToLocal(parent.localToWorld(wrist))
       reach(p,s,wrist)
     }
   }else{
     head.rotation.x=-.018+.035*Math.sin(phase*Math.PI)
     head.rotation.y*=.62
     reach(p,1,wrist.set(.21,.89,.378))
     const wave=Math.sin(.62*phase)
     reach(p,-1,wrist.set(-.457-.106*wave,.745+.128*wave,.23))
   }
  }
  for(const {o,intensity}of house)o.intensity=intensity*(.14+glowLevel*(.64+.16*bounce+.42*shine))
  line.visible=glowLevel>.08
  rhythm.visible=playing
  if(playing){
    const k=clamp(remaining/1.09)
    target.material.opacity=.58+.36*shine
    cue.visible=remaining<1.09&&remaining>-.19
    cue.material.opacity=Math.min(1,(1-k)*4)
    cue.material.color.copy(mint).lerp(gold,1-smooth(k,.005,.196))
    cue.scale.setScalar(1+k*1.03)
    echo.scale.setScalar(1+(1-shine)*.9)
    echo.material.opacity=shine*.79
    glow.material.opacity=.42+.58*shine
  }
  for(const {m,i,sprite}of lamps){
    const progress=1-clamp(remaining/1.07)
    const step=playing&&remaining<1.07&&remaining>-.16?smooth(progress*5.32-i,0,.7):0
    m.opacity=glowLevel*(.28+.19*bounce+.65*step+.39*shine)
    m.color.copy(gold).lerp(mint,shine)
    sprite.scale.setScalar(.72+step*.51+shine*.77)
  }
  for(const {sign,i,parent,bloom,mat}of rays){
    parent.rotation.x=-.365-.13*Math.sin(elapsed*.43+i*2.7)
    parent.rotation.z=-sign*(.12+.28*i+.21*Math.cos(elapsed*.54+i))
    mat.uniforms.alpha.value=glowLevel*active*(.105+(chorus?.076:.021)+.09*shine)
    bloom.material.opacity=glowLevel*active*(.66+.118*bounce+.219*shine)
  }
 }
 return {start,active,end,hour,draw}
}
