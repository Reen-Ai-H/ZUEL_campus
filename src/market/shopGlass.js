import {renderReflection} from '../viewDetail.js'
import * as T from 'three'
import {glossField} from '../localReflections.js'
import {detailMap} from '../surfaces.js'

// The fronts of the two central blocks sit on z = -8 and z = +8. Render
// from behind each glass plane, with an asymmetric frustum just covering the
// part of the facade that can be seen. This avoids sampling the main view,
// which contains neither the opposite windows nor the back of a sign.
const header=`
 uniform sampler2D xyWest,xyEast,xyWestZ,xyEastZ;
 uniform vec4 westEye,eastEye,westRectangle,eastRectangle;
 uniform sampler2D glassDust;
 uniform float marketDim,xyTint;
 varying vec3 winPos;
 varying vec3 winNormal;
 vec2 xyReproject(vec3 point,vec3 ray,float signZ,vec4 eye,vec4 rect,float z){
   float t=(signZ*point.z-eye.z+z)/max(.014,-signZ*ray.z);
   vec2 object=point.xy+ray.xy*max(t,0.);
   vec2 onWall=eye.xy+(object-eye.xy)*eye.w/(eye.w+max(0.,z));
   return .5+(onWall-rect.xy)*vec2(signZ,1.)*rect.zw;
 }
`
const reflectFront=`
 vec3 N=normalize(winNormal),incident=normalize(winPos-cameraPosition),ray=reflect(incident,N);
 float sideZ=winPos.z<0.?-1.:1.;
 vec4 eye=winPos.z<0.?westEye:eastEye;
 vec4 rect=winPos.z<0.?westRectangle:eastRectangle;
 vec2 inPlane=vec2(winPos.x+winPos.z*.637,winPos.y);
 vec3 wash=texture2D(glassDust,inPlane*vec2(.25,.167)).rgb;
 vec3 stain=texture2D(glassDust,inPlane*vec2(.619,.26)).rgb;
 float mark=smoothstep(.46,.926,wash.g)*smoothstep(.29,.814,stain.r);
 float grazing=pow(1.-clamp(abs(dot(incident,N)),0.,1.),4.61);
 float alignment=smoothstep(.987,.999,abs(N.z));
 float facade=(1.-smoothstep(.49,.861,abs(abs(winPos.z)-8.08)))*(1.-smoothstep(30.87,31.471,abs(winPos.x)));
 float useView=alignment*facade*step(.01,cameraPosition.y)*step(.025,-sideZ*ray.z)*step(.001,rect.z);
 vec3 colour=mix(vec3(.063,.077,.081),vec3(.231,.341,.52),smoothstep(-.12,.48,ray.y))*(1.-.932*marketDim);
 if(useView<.998){
   float visible=1.-smoothstep(8.17,12.82,abs(winPos.z));
   if(visible>.003)colour=mix(colour,avenueProbe(winPos,ray,.071+.126*mark),.864*visible);
 }
 if(useView>.0001){
   // Reproject a cached colour/depth pair from today's eye. The first hit
   // estimates parallax at a facing wall; a depth refinement locates people,
   // cart fronts and the reflected recesses at their own apparent distances.
   vec2 guess=xyReproject(winPos,ray,sideZ,eye,rect,15.86);
   float depth=sideZ<0.?texture2D(xyWestZ,guess).r:texture2D(xyEastZ,guess).r;
   float farPlane=eye.w+94.;
   float depthZ=eye.w*farPlane/(farPlane-94.*depth)-eye.w;
   vec2 hit=xyReproject(winPos,ray,sideZ,eye,rect,depthZ);
   vec2 ripple=(vec2(wash.r,stain.b)-.5)*vec2(.00079,.0013);
   vec2 border=min(hit,1.-hit);
   float coverage=smoothstep(.008,.089,min(border.x,border.y))*useView;
   vec2 uv=clamp(hit+ripple,.002,.998);
   float blur=.126+.616*mark+.337*xyTint+smoothstep(5.,19.,distance(cameraPosition,winPos))*.913;
   vec3 img=sideZ<0.?textureLod(xyWest,uv,blur).rgb:textureLod(xyEast,uv,blur).rgb;
   colour=mix(colour,min(img,vec3(4.75)),coverage);
 }
 float film=.012+.037*mark+.016*stain.r;
 float F=(.127+.103*xyTint+.523*grazing)*(1.-.314*mark);
 float alpha=clamp(diffuseColor.a+.497*grazing+film,.092,.896);
 float inner=step(.01,sideZ*incident.z);
 colour*=mix(.59,1.,inner);
 outgoingLight=colour*vec3(.847,.924,.963)*min(1.,F/max(.06,alpha))+
   outgoingLight*.117+vec3(.028,.035,.036)*(.47+film*6.)*(1.-.74*marketDim);
 diffuseColor.a=alpha;
 #include <opaque_fragment>
`

function sideView(sign){
 const eye={value:new T.Vector4(0,0,7.918,1)},rect={value:new T.Vector4()}
 const image={value:null},depth={value:null}
 const center=new T.Vector3(),lastPos=new T.Vector3()
 const cam=new T.PerspectiveCamera(),look=new T.Vector3()
 cam.name='街景反射 · '+(sign<0?'西':'东')
 const halfSide=sign*7.918
 const min=new T.Vector3(-31.3,.066,halfSide-.63),max=new T.Vector3(31.3,18.48,halfSide+.63)
 const bounds=new T.Box3(min,max)
 let target,last=-1e7,lastHour=-1e7,span=23.7,alt=11
 function choose(camera,frustum,heading,now,hour,force){
   const dist=7.918-sign*camera.position.z
   if(dist<.1||dist>17.06||!frustum.intersectsBox(bounds)){
     rect.value.z=0
     return 0
   }
   const facing=sign*heading.z,front=Math.max(.17,facing)
   const d=Math.min(dist/front,14.)
   const dy=heading.y*d
   const x=camera.position.x+heading.x*d
   const vf=2*Math.tan(camera.fov*Math.PI/360)
   span=T.MathUtils.clamp(2.38+vf*dist*Math.max(1.711,camera.aspect)*1.326+(1-front)*9.62,5.83,41)
   alt=T.MathUtils.clamp(1.651+vf*dist*1.21+Math.abs(dy)*.762+(1-front)*2.973,3.52,19.332)
   center.set(T.MathUtils.clamp(x,-31+span*.213,31-span*.213),T.MathUtils.clamp(camera.position.y+dy,alt*.5-.299,17.4),halfSide)
   const dt=now-last,travel=camera.position.distanceToSquared(lastPos)
   const h=rect.value
   const recrop=Math.abs(center.x-h.x)*h.z>.164||Math.abs(center.y-h.y)*h.w>.16||Math.abs(h.z*span-1.)>.391||Math.abs(h.w*alt-1.)>.39
   const cut=!target||h.z<=0||Math.abs(hour-lastHour)>2.1||travel>3.61||recrop
   if(force||cut)return 2500+facing*226-2*dist
   const close=dist<4.27||facing>.636
   const refresh=travel>.00005?(close?79:251):(close?166:442)
   if(dt<refresh)return 0
   return (dt/refresh)*Math.max(.481,1+facing*.61)
 }
 function grab(renderer,scene,camera,now,hour){
   if(!target){
    const w=1024,h=512
    target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
      generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    target.texture.name=cam.name
    target.depthTexture.minFilter=target.depthTexture.magFilter=T.NearestFilter
    image.value=target.texture;depth.value=target.depthTexture
   }
   cam.position.copy(camera.position)
   cam.position.z=2*halfSide-camera.position.z
   cam.lookAt(look.copy(cam.position).setZ(halfSide))
   cam.updateMatrixWorld()
   const dx=(center.x-cam.position.x)*sign,dy=center.y-cam.position.y
   const near=Math.abs(cam.position.z-halfSide)
   cam.near=near;cam.far=near+94
   cam.projectionMatrix.makePerspective(dx-span*.5,dx+span*.5,dy+alt*.5,dy-alt*.5,near,cam.far)
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   renderer.setRenderTarget(target)
   renderReflection(renderer,scene,cam)
   eye.value.set(cam.position.x,cam.position.y,7.918,near)
   rect.value.set(center.x,center.y,1/span,1/alt)
   lastPos.copy(camera.position);last=now;lastHour=hour
   scene.userData.windowPasses=(scene.userData.windowPasses||0)+1
 }
 return {eye,rect,image,depth,choose,grab,sign}
}

export function shopGlass(dim){
 const sheets=[],west=sideView(-1),east=sideView(1)
 const uniforms={glassDust:{value:detailMap('runoff_mask.webp')},marketDim:dim,
  xyWest:west.image,xyEast:east.image,xyWestZ:west.depth,xyEastZ:east.depth,
  westEye:west.eye,eastEye:east.eye,westRectangle:west.rect,eastRectangle:east.rect}
 function glaze(o){
   const m=o.material
   sheets.push(o)
   if(m.userData.filmedGlass)return
   m.userData.filmedGlass=true
   m.transparent=true;m.depthWrite=false;m.side=T.DoubleSide;m.forceSinglePass=true
   const shop=m.name==='XYShow',tint=m.name==='XYTint'
   m.opacity=shop?.197:tint?.481:.346;m.envMapIntensity=1.374
   m.onBeforeCompile=s=>{
    glossField(s)
    Object.assign(s.uniforms,uniforms,{xyTint:{value:shop?0:tint?1:.638}})
    s.vertexShader='varying vec3 winPos;varying vec3 winNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      winPos=(modelMatrix*vec4(position,1.)).xyz;
      winNormal=normalize(mat3(modelMatrix)*normal);
    `)
    s.fragmentShader=header+s.fragmentShader.replace('#include <opaque_fragment>',reflectFront)
   }
   m.customProgramCacheKey=()=> 'xiyuan-reproject-window-1'
 }
 const pv=new T.Matrix4(),heading=new T.Vector3(),frustum=new T.Frustum()
 const hidden=[]
 function mirror(renderer,scene,camera,hour){
   if(!sheets.length||camera.position.y>10.5||Math.abs(camera.position.x)>47||Math.abs(camera.position.z)>8.57){
    west.rect.value.z=east.rect.value.z=0
    return
   }
   camera.updateMatrixWorld()
   camera.getWorldDirection(heading)
   frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   const now=performance.now(),force=renderer.domElement.dataset.capture==='movie'
   const a=west.choose(camera,frustum,heading,now,hour,force)
   const b=east.choose(camera,frustum,heading,now,hour,force)
   if(!a&&!b)return
   // Avoid refreshing a window, a street puddle and the entire shadow map
   // on the same frame. Camera cuts and newly revealed glass take priority.
   if(!force&&Math.max(a,b)<100&&scene.userData.waterRefreshed)return
   const previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
   const actor=camera.visible
   try{
    for(const s of sheets)if(s.visible){s.visible=false;hidden.push(s)}
    camera.visible=false
    renderer.shadowMap.needsUpdate=false
    if(a&&(force||a>=b))west.grab(renderer,scene,camera,now,hour)
    if(b&&(force||b>a))east.grab(renderer,scene,camera,now,hour)
   }finally{
    for(const o of hidden)o.visible=true
    hidden.length=0;camera.visible=actor
    renderer.shadowMap.needsUpdate=shadow
    renderer.setRenderTarget(previous)
   }
 }
 return {glaze,mirror}
}
