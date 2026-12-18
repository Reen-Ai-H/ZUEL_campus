import * as T from 'three'

// Sub-millimetre contact below the heated steel, blade, filling and fingers.
// The main outdoor sun map spans a city block. The service lamp needs a
// separate near field to resolve a scallion slice on a sheet 3 mm thick.
const glsl=`
 uniform sampler2D grillBlockers;
 uniform mat4 grillLight;
 uniform float grillReady;
 float blocker(vec3 q,vec2 off,float bias){
    float gap=(q.z-textureLod(grillBlockers,q.xy+off,0.).r)*1.56;
    return smoothstep(bias,bias+.00114,gap)*(1.-smoothstep(.012,.27,gap)*.749);
 }
 float obscured(vec3 p){
    if(grillReady<.5)return 0.;
    vec3 q=(grillLight*vec4(p,1.)).xyz*.5+.5;
    vec2 d=abs(q.xy-.5);
    if(max(d.x,d.y)>.498||q.z>.999||q.z<.001)return 0.;
    float gap=max(.0,q.z-textureLod(grillBlockers,q.xy,0.).r)*1.56;
    vec2 radius=vec2(1.277,1.787)*(.00117+.125*min(gap,.091));
    float shade=.0;
    vec2 dir=vec2(.0,1.);
    for(int i=0;i<10;i++){
      float t=(float(i)+.57)*.1;
      vec2 stepUV=radius*sqrt(t)*dir;
      shade+=blocker(q,stepUV,.00048+.00067*t);
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    return shade*.1;
 }
`
function receive(m,uniforms,strength){
 const old=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.onBeforeCompile=function(s,r){
   old.call(this,s,r)
   Object.assign(s.uniforms,uniforms)
   s.fragmentShader=glsl+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 lightPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
     float cover=obscured(lightPoint);
     outgoingLight*=1.-cover*vec3(.94,1.,1.)*${strength.toFixed(3)};
     #include <opaque_fragment>
   `)
 }
 m.customProgramCacheKey=()=>key+'-service-light-01'
 m.needsUpdate=true
}
export function closeShadows(root,plate,kit,dish,other=[]){
 const w=896,h=640,depth=new T.DepthTexture(w,h,T.UnsignedIntType)
 depth.name='厨灯 · 铲下接触'
 const rt=new T.WebGLRenderTarget(w,h,{depthTexture:depth,depthBuffer:true,format:T.RedFormat,
     minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-.392,.392,.28,-.28,.04,1.6)
 camera.position.set(-.477,2.13,-.477)
 camera.up.set(0,0,-1)
 camera.lookAt(0,1.041,-.355)
 camera.updateMatrixWorld()
 const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 const inv=new T.Matrix4(),uniforms={grillReady:{value:0},grillBlockers:{value:depth},grillLight:{value:new T.Matrix4()}}
 const solid=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const casters=[],owned=new Set([solid]),received=new Set()
 receive(plate,uniforms,.596)
 function cast(o){
    if(!o.isMesh)return
    const m=o.material
    const material=m.contactSilhouette?.()||solid
    if(material!==solid&&!received.has(m)){
     receive(m,uniforms,.634)
     received.add(m);owned.add(material)
    }
    const proxy=new T.Mesh(o.geometry,material)
    proxy.matrixAutoUpdate=false
    proxy.frustumCulled=false
    proxy.name='近影 · '+o.name
    scene.add(proxy)
    casters.push([o,proxy])
 }
 for(const o of [dish.group,kit.blade,kit.spoon,kit.boxBottom,...other])o.traverse(cast)
 root.traverse(o=>{if(/^厨师 · |落下的蛋黄|牵丝的蛋液|未磕开的鸡蛋|拿起的香菜|敲开蛋壳/.test(o.name))cast(o)})
 function draw(renderer){
   inv.copy(root.matrixWorld).invert()
   uniforms.grillLight.value.multiplyMatrices(matrix,inv)
   for(const [o,proxy]of casters){
     let parent=o
     while(parent&&parent!==root&&parent.visible)parent=parent.parent
     proxy.visible=parent===root&&(o!==dish.layer.white||dish.uniforms.heat.value.w>.12)
     if(!proxy.visible)continue
     proxy.matrix.multiplyMatrices(inv,o.matrixWorld)
     proxy.matrixWorldNeedsUpdate=true
   }
   renderer.setRenderTarget(rt)
   renderer.render(scene,camera)
   uniforms.grillReady.value=1
 }
 return {draw,prepare(renderer){renderer.compileAsync(scene,camera)},dispose(){
   rt.dispose()
   for(const m of owned)m.dispose()
   scene.clear()
 }}
}
