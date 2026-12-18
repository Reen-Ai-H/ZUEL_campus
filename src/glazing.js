// Thin reflective coating over virtual rooms. Each window is a separate
// modelled reveal with local UVs. Intersect the ray with its ceiling/floor,
// side walls and back wall. The classroom lights have their own dimmers.
const varyings=`
varying vec3 facadeWorld;
varying vec2 pane;
varying float classroomId;
`
const shade=`
   vec3 ray=normalize(facadeWorld-cameraPosition);
   vec3 wn=normalize(inverseTransformDirection(normal,viewMatrix));
   vec3 ax=cross(vec3(0.,1.,0.),wn);
   vec3 origin=vec3(.5+.68*(pane.x-.5),.5+.69*(pane.y-.5),0.);
   vec3 dir=vec3(dot(ax,ray)*.68,ray.y,max(.0001,-dot(ray,wn))*.58);
   vec3 farWall=step(vec3(0.),dir);
   vec3 times=(farWall-origin)/mix(dir,vec3(.00001),lessThan(abs(dir),vec3(.00001)));
   float alpha=min(times.x,min(times.y,times.z));
   vec3 p=origin+alpha*dir;
   float side=step(times.x,alpha);
   float floorOrCeil=step(times.y,alpha);
   float ceiling=floorOrCeil*step(.5,p.y);
   float farSide=step(times.z,alpha);
   float roomKey=floor(classroomId+.5);
   float seed=fract(sin(roomKey*78.21+style.x*113.26)*731.86);
   float warmth=fract(sin(roomKey*32.573+4.85)*164.3);
   float shadeLevel=fract(sin(roomKey*27.439+18.769)*611.5);
   vec3 room=mix(vec3(.23,.202,.171),vec3(.22,.264,.303),mix(style.y,warmth,.38));
   room*=.67+.33*ceiling-.34*side;
   float place=mix(p.x,p.z,side);
   float panel=smoothstep(.02,.031,abs(fract(place*4.)-.5));
   room*=.62+.38*panel;
   float desk=step(p.y,.28)*max(side,farSide);
   float board=step(p.y,.69)*step(.34,p.y)*step(.15,p.x)*step(p.x,.85)*farSide;
   room=mix(room,vec3(.041,.035,.026),desk);
   room=mix(room,vec3(.026,.081,.069),board);
   float lamp=step(.895,fract(p.z*3.))*(1.-smoothstep(.128,.164,abs(fract(p.x*2.)-.5)))*ceiling;
   vec3 lampColor=mix(vec3(1.23,.731,.365),vec3(.869,1.,.965),style.y);
   float schedule=mix(step(.458,seed),1.,style.z);
   float on=smoothstep(.21,.53,darkness+warmth*.153)*schedule;
   float curtain=step(.5,shadeLevel)*smoothstep(.905,.92,pane.y+.94*(shadeLevel-.49));
   float slat=.6+.21*sin(pane.y*236.)*(1.-smoothstep(.006,.027,fwidth(pane.y)));
   room=mix(room,vec3(.37,.334,.289)*slat,curtain);
   room*=.15+on*(1.49+.57*warmth);
   room+=lampColor*lamp*(.062+on*1.52)*(1.-curtain);
   room*=.64+.36*p.z;
   vec3 refl=reflect(ray,wn);
   float fres=pow(1.-max(dot(-ray,wn),0.),3.);
   vec3 tint=mix(vec3(.68,.81,.95),vec3(.036,.061,.12),darkness);
   vec3 sky=mix(tint,vec3(.036,.063,.052),1.-smoothstep(-.05,.26,refl.y));
   float flares=pow(max(0.,dot(refl,vec3(-.53,.395,-.75))),31.);
   sky+=vec3(1.,.66,.38)*flares*(1.-darkness);
   float edge=min(min(pane.x,pane.y),min(1.-pane.x,1.-pane.y));
   float occlusion=smoothstep(.0,.083,edge);
   totalEmissiveRadiance+=(room*(.72-.42*fres)+sky*(.113+.41*fres))*(.48+.52*occlusion);
   diffuseColor.rgb*=.36+.23*occlusion;
`
export function glazing(material,darkness) {
 const style={
  Classroom:[.38,0,0], Studio:[.69,1,0], Atrium:[.94,.54,0],Hall:[.19,.127,1]
 }[material.name]
 if(!style)return false
 material.metalness=.21
 material.roughness=.187
 material.onBeforeCompile=shader=>{
  shader.uniforms.style={value:style}
  shader.uniforms.darkness=darkness
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   facadeWorld=(modelMatrix*vec4(position,1.)).xyz;
   classroomId=floor(uv.x*.5);
   pane=vec2(uv.x-2.*classroomId,1.-uv.y);
  `)
  shader.fragmentShader=varyings+'uniform float darkness; uniform vec3 style;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+shade)
 }
 material.customProgramCacheKey=()=> 'nanhu_glass_3'
 return true
}
