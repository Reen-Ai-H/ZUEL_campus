import * as T from 'three'
import {detailMap} from '../surfaces.js'

// Only boiling pots emit moisture. The column widens as the rising vapour
// cools. Position is in metres so door frames and lids still occlude the plume.
export function simmer(blocks,roots){
 const time={value:0},night={value:0}
 const surface=new T.ShaderMaterial({
   uniforms:{time,night,swirl:{value:detailMap('runoff_mask.webp')}},
   transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
   varying vec2 coord;
   varying float seed,fade;
   uniform float time;
   void main(){
    vec3 origin=modelMatrix[3].xyz;
    float h=uv.y;
    seed=dot(origin.xz,vec2(.32781,.6874));
    float size=length(modelMatrix[0].xyz);
    vec3 offset=vec3((sin(h*4.13+time*1.677+seed)*.043+.137*h)*h,h*.849,sin(h*8.76-time*1.158+seed)*.071*h);
    vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+vec3(.0001,0.,0.));
    vec3 p=origin+(offset+right*position.x*1.047)*size;
    coord=uv;
    fade=1.-smoothstep(9.,20.,distance(origin,cameraPosition));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`
   uniform sampler2D swirl;
   uniform float time,night;
   varying float seed,fade;
   varying vec2 coord;
   void main(){
     float h=coord.y;
     vec2 field=vec2(coord.x*.69+seed,h*.41-time*.183);
     vec2 a=texture2D(swirl,field).gb;
     vec2 b=texture2D(swirl,field*1.721+vec2(a.y*.151+time*.031,-time*.053)).rg;
     float x=coord.x-.5+(.056+.223*h)*(a.x-b.y);
     float plume=exp(-x*x/(.023+.084*h*h));
     float life=smoothstep(.0,.064,h)*pow(max(.0,1.-h),1.645);
     float alpha=plume*life*(.026+.241*smoothstep(.237,.854,a.y*.48+b.x*.52))*fade;
     gl_FragColor=vec4(mix(vec3(1.067,1.091,1.027),vec3(1.246,.971,.743),night),alpha);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 })
 surface.forceSinglePass=true
 const planes=[],g=new T.PlaneGeometry(1,1,1,11)
 for(const [zone,block]of Object.entries(blocks))for(const [,x,y,z,s]of block.steam){
  const plane=new T.Mesh(g,surface)
  plane.name='西苑 · 汤锅蒸汽';plane.position.set(x,y,z);plane.scale.setScalar(s)
  plane.renderOrder=3;roots[zone].add(plane);planes.push(plane)
 }
 return (t,d,eye)=>{
  time.value=t;night.value=d
  for(const p of planes)p.visible=p.position.distanceToSquared(eye)<20**2
 }
}
