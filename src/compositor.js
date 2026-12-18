import * as T from 'three'

// One forward HDR colour pass. The screen-space pass reuses its depth buffer;
// there is no replay of the 3D world, nor a second shading of every mesh.
// On drivers without filterable colour buffers we use the normal forward pass.
const vertex=`
 varying vec2 xy;
 void main(){ xy=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }
`
const shared=`
 varying vec2 xy;
 uniform sampler2D frame,zbuf;
 uniform vec2 texel,frustum;
 uniform float clipA,clipB;
 float depthAt(vec2 p){return clipA/(clipB-textureLod(zbuf,p,0.).r);}
 vec3 positionAt(vec2 uv){
   float z=depthAt(uv);
   return vec3((uv*2.-1.)*frustum,-1.)*z;
 }
`
const indirect=`
 float ambient(){
   vec3 p=positionAt(xy);
   float m=-p.z;
   if(m>84.)return 0.;
   // The gentler depth slope on each axis prevents wraparound silhouettes.
   vec2 d=texel*1.25;
   vec3 x1=positionAt(xy+vec2(d.x,0.))-p,x2=p-positionAt(xy-vec2(d.x,0.));
   vec3 y1=positionAt(xy+vec2(0.,d.y))-p,y2=p-positionAt(xy-vec2(0.,d.y));
   vec3 n=normalize(cross(abs(x1.z)<abs(x2.z)?x1:x2,abs(y1.z)<abs(y2.z)?y1:y2));
   float rad=clamp(.297+m*.049,.105,1.174);
   vec2 uvRadius=min(vec2(.157),rad*.5/(m*frustum));
   float r=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
   vec2 h=vec2(cos(r),sin(r));
   float occ=0.;
   for(int j=0;j<12;j++){
     float a=(float(j)+.556)/12.;
     vec3 v=positionAt(xy+(a*a*.81+a*.19)*uvRadius*h)-p;
     float len2=max(.000001,dot(v,v));
     float weight=max(0.,1.-len2/(rad*rad));
     float lambert=max(0.,(dot(n,v)-.004)*inversesqrt(len2)-.082);
     occ+=lambert*weight*weight;
     h=mat2(-.737369,.67549,-.67549,-.737369)*h;
   }
   return clamp(occ*.207,0.,.71)*(1.-smoothstep(34.,84.,m));
 }
 void main(){
   vec3 c=texture2D(frame,xy).rgb;
   float l=dot(c,vec3(.275,.634,.091));
   float gain=smoothstep(.89,2.21,l);
   gl_FragColor=vec4(min(c,vec3(5.))*gain,ambient());
 }
`
const finish=`
 uniform sampler2D light;

 uniform float dusk;
 void main(){
   vec3 c=texture2D(frame,xy).rgb;
   float z=depthAt(xy);
   float sum=0.,occ=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 tap=xy+texel*vec2(float(i),float(j))*1.89;
     float diff=(depthAt(tap)-z)/(.018+z*.016);
     float w=1./(1.+diff*diff);
     occ+=textureLod(light,tap,0.).a*w;
     sum+=w;
   }
   float occlusion=min(.73,occ/max(.0001,sum));
   // Narrow veiling light from bulbs; very bright patches bleed a little
   // farther. The HUD is HTML and is never passed through the compositor.
   vec3 bloom=textureLod(light,xy,1.5).rgb*.45+textureLod(light,xy,3.1).rgb*.34+textureLod(light,xy,5.07).rgb*.21;
   float l=dot(c,vec3(.26,.67,.07));
   c*=1.-occlusion*(1.-.86*smoothstep(.4,2.4,l));
   c+=bloom*(.105+.135*dusk);
   float falloff=dot((xy-.5)*1.54,(xy-.5)*1.54);
   c*=1.034-.178*falloff;
   c=mix(vec3(dot(c,vec3(.23,.65,.12))),c,1.012-.031*dusk);
   gl_FragColor=vec4(max(vec3(0.),c),1.);
   #include <tonemapping_fragment>
   // Preserve detail in blackened cookware, shaded hair and under balconies.
   // Lifting the entire HDR buffer would wash out noon glazing and the sky.
   vec3 printValue=gl_FragColor.rgb;
   vec3 toe=printValue*1.076 + vec3(.00161,.00176,.00211);
   vec3 body=clamp((printValue-.17)*1.027+.17,0.,1.);
   gl_FragColor.rgb=mix(toe,body,smoothstep(vec3(.009),vec3(.112),printValue));
   #include <colorspace_fragment>
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
   gl_FragColor.rgb+=vec3((dither-.5)*.00221);
 }
`
export function cinematography(renderer,scene,camera,weather,mirror){
 const enabled=renderer.extensions.has('EXT_color_buffer_float')
 if(!enabled)return {draw:prepare=>{
   const needs=renderer.info.autoReset
   renderer.info.autoReset=false
   renderer.info.reset()
   try{prepare?.();renderer.render(scene,camera)}finally{renderer.info.autoReset=needs}
 },resize:()=>{},enabled}
 const depth=new T.DepthTexture(4,4,T.UnsignedIntType)
 depth.minFilter=depth.magFilter=T.NearestFilter
 const target=new T.WebGLRenderTarget(4,4,{depthTexture:depth,type:T.HalfFloatType,
   samples:Math.min(2,renderer.capabilities.maxSamples),resolveDepthBuffer:true})
 const light=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false,
   generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const uniforms={texel:{value:new T.Vector2()},frustum:{value:new T.Vector2()},clipA:{value:0},clipB:{value:0},
  frame:{value:target.texture},zbuf:{value:depth},light:{value:light.texture},dusk:{value:0}}
 const makePass=(body,toneMapped)=>{
  const m=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:shared+body,
       depthTest:false,depthWrite:false,toneMapped})
  const mesh=new T.Mesh(geo,m)
  mesh.frustumCulled=false
  return mesh
 }
 const gather=makePass(indirect,false),resolve=makePass(finish,true)
 const dims=new T.Vector2()
 function resize(){
  renderer.getDrawingBufferSize(dims)
  const w=Math.max(1,dims.x),h=Math.max(1,dims.y)
  if(w===target.width&&h===target.height)return
  target.setSize(w,h)
  light.setSize(Math.ceil(w/2),Math.ceil(h/2))
  uniforms.texel.value.set(1/w,1/h)
 }
 resize()
 function draw(prepare){
   resize()
   const {near,far}=camera
   uniforms.clipA.value=far*near/(far-near)
   uniforms.clipB.value=far/(far-near)
   uniforms.dusk.value=weather.level
   uniforms.frustum.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
   const needs=renderer.info.autoReset
   const old=renderer.getRenderTarget()
   renderer.info.autoReset=false
   renderer.info.reset()
   try{
    // Count the actual water reflection in the same frame as shop windows,
    // the primary view and both screen passes.
    prepare?.()
    mirror?.(renderer,scene,camera,weather.minute)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(light)
    renderer.render(gather,screen)
    renderer.setRenderTarget(old)
    renderer.render(resolve,screen)
   }finally{
    renderer.info.autoReset=needs
    renderer.setRenderTarget(old)
   }
 }
 return {enabled,resize,draw}
}
