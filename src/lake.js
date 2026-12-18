import * as T from 'three'
import {layers,dist2} from './survey.ts'

// Reflect the real scene, including the arch soffits, audience, willow branches
// and sky. A coarser wind lobe breaks the reflection differently along each bank.
export function makeLake(scene,vertexShader,noise,sky,shared,projection,texture){
 /** @type {T.Mesh} */
 let water
 scene.traverse(n=>{if(n.isMesh&&n.material.name==='南湖 · 水域')water=n})
 const ripple=water.material.map
 water.material.dispose()
 const weight={value:0}
 water.material=new T.ShaderMaterial({
  name:'南湖 · 倒影',
  uniforms:{...shared,proj:projection,reflection:{value:texture},weight,ripple:{value:ripple}},
  vertexShader,
  fragmentShader:`
   uniform float dark,weight;
   uniform sampler2D reflection,ripple;
   uniform mat4 proj;
   varying vec3 pos;
   ${noise}
   ${sky}
   vec2 ripples(vec2 p,float t){
     // Wind pushes along a slightly diagonal line across the east side.
     vec2 u=vec2(.88*p.x+.48*p.y,.88*p.y-.48*p.x);
     float gust=valueNoise(u*.029+t*.018);
     u+=.58*vec2(valueNoise(u*.83),valueNoise(u*.51))+.38*sin(u.yx*.37+vec2(.53,.2)*t);
     float a=sin(u.x*2.21+t*1.52+sin(u.y*.9+t*.81));
     float b=sin(u.y*6.7+u.x*8.1-t*3.04+.61*a);
     float c=valueNoise(u*vec2(3.3,8.8)-t*.58)-.5;
     vec2 flecks=texture2D(ripple,u*.057-vec2(.002,.013)*t).gb-vec2(.26,.301);
     float d=sin(u.y*19.1-t*5.+u.x*2.7+.75*b);
     return (vec2(.52*a+.27*b+c,.65*b+.37*d+.78*c)+flecks*1.93)*(.52+gust*.67);
   }
   void main(){
     vec3 toEye=cameraPosition-pos;
     float distanceM=length(toEye);
     vec3 view=toEye/distanceM;
     vec2 w=ripples(pos.xz,cloudTime);
     float drift=1.-smoothstep(60.,375.,distanceM);
     vec3 N=normalize(vec3(w.x*.043,1.,w.y*.05)*vec3(drift,1.,drift));
     vec3 light=reflect(-view,N);
     vec3 wash=mix(vec3(.027,.11,.119),vec3(.003,.019,.028),dark);
     wash*=.85+.42*valueNoise(pos.xz*.067+cloudTime*.04);
     float fresnel=.2+.67*pow(1.-max(0.,dot(view,N)),3.);
     vec4 samplePos=proj*vec4(pos,1.);
     vec2 uv=samplePos.xy/max(.001,samplePos.w)*.5+.5;
     uv+=vec2(.0029,.012)*w*drift*(.72+.28*sin(cloudTime*.57));
     vec2 margin=.5-abs(uv-.5);
     float inside=smoothstep(0.,.047,min(margin.x,margin.y))*weight;
     vec3 fallback=dome(normalize(vec3(light.x,abs(light.y),light.z)));
     vec3 reflected=texture2D(reflection,clamp(uv,.002,.998),.49+.65*abs(w.y)).rgb;
     reflected=mix(fallback,reflected,inside);
     float sparkle=pow(max(0.,dot(light,solar)),950.);
     vec3 sun=mix(vec3(1.2,1.1,.97),vec3(1.12,.52,.215),warmth);
     vec3 color=mix(wash,reflected*vec3(.87,.94,.97),fresnel);
     color+=sun*sparkle*4.5*(1.-evening)*smoothstep(-.08,.1,solar.y);
     color=mix(color,horizon*.89,smoothstep(125.,477.,distanceM));
     gl_FragColor=vec4(color,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 })
 const shores=layers.water.map(l=>l.poly)
 let x=Infinity,y=Infinity,nearest=Infinity
 function visible(e,n,h,market){
   if(Math.abs(x-e)+Math.abs(y-n)>5){
    x=e;y=n;nearest=Infinity
    for(const coast of shores)for(let j=0,k=coast.length-1;j<coast.length;k=j++){
      nearest=Math.min(nearest,dist2(e,n,coast[k],coast[j]))
    }
   }
   weight.value=market?0:(1-T.MathUtils.smoothstep(Math.sqrt(nearest),93,166))*(1-T.MathUtils.smoothstep(h,52,90))
   return weight.value>.001
 }
 return {visible, display(flag){water.visible=flag}}
}

// Put the near plane exactly on the water to keep submerged road triangles
// and the underside of the ground out of the reflection. Oblique plane
// projection after Eric Lengyel, in Three.js WebGL clip convention.
const plane=new T.Plane(),up=new T.Vector3(0,1,0),clip=new T.Vector4(),opposite=new T.Vector4()
export function mirrorPlane(camera,height){
 plane.set(up,-height).applyMatrix4(camera.matrixWorldInverse)
 clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
 const p=camera.projectionMatrix.elements
 opposite.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14])
 const scale=clip.dot(opposite)
 if(scale<.0001)return
 clip.multiplyScalar(2/scale)
 p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
