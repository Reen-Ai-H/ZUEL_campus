import {renderReflection} from '../viewDetail.js'
import * as T from 'three'
import { makeLake,mirrorPlane } from '../lake.js'
import {district} from '../district.js'
import {atmosphereColor,skyMaps} from '../sky.js'
import type {weather} from '../daylight.js'
import { eastAt, en } from '../survey'

const noise = `
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float valueNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`
const vertexShader = `
varying vec3 pos;
void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`
export function atmosphere(scene: T.Scene, renderer: T.WebGLRenderer, weatherData: ReturnType<typeof weather>) {
  const evening={value:0},warmth={value:0},cloudTime={value:0}
  const dark = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      uniforms: { ...skyMaps(),dark,evening,warmth,cloudTime,horizon:{value:weatherData.horizon},zenith:{value:weatherData.zenith},solar:{value:weatherData.skyDir} },
      depthWrite: false,
      side: T.BackSide,
      vertexShader:vertexShader.replace('(modelMatrix*vec4(position,1.)).xyz','(modelMatrix*vec4(position,0.)).xyz+cameraPosition')
        .replace('vec4(pos,1.);','vec4(pos,1.); gl_Position.z=gl_Position.w;'),
      fragmentShader: `uniform float dark; varying vec3 pos;
   ${noise}
   ${atmosphereColor}
   void main(){
    vec3 v=normalize(pos-cameraPosition);
    gl_FragColor=vec4(dome(v),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    }),
  )
  // Shade only sky pixels after the opaque scene has filled the depth buffer.
  sky.renderOrder = 950
  scene.add(sky)
  district(scene,{...weatherData,evening,warmth,dark})
  // 低分辨率镜像相机只在贴近街面时更新。片元按路面粗糙度、视角和积水遮罩采样。
  const target = new T.WebGLRenderTarget(768, 432, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const mirror = new T.PerspectiveCamera()
  const proj = { value: new T.Matrix4() }
  const puddle = new T.Mesh(
    new T.PlaneGeometry(108, 108),
    new T.ShaderMaterial({
      uniforms: { reflection: { value: target.texture }, proj, dark },
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: `uniform sampler2D reflection;uniform mat4 proj;uniform float dark;varying vec3 pos;
    ${noise}
    void main(){
     vec4 clip=proj*vec4(pos,1.);
     vec2 uv=clip.xy/clip.w*.5+.5;
     if(clip.w<=0.||min(uv.x,uv.y)<.005||max(uv.x,uv.y)>.995)discard;
     vec2 tex=pos.xz;
     vec3 eye=pos-cameraPosition;
     float rough=valueNoise(tex*6.);
     float fleck=valueNoise(tex*53.);
     // Shallow water gathers in depressions, around joints and the two
     // gutters. Preserve exposed aggregate on the crown of the street.
     float broken=.44*valueNoise(tex*vec2(.61,1.27))+.29*valueNoise(tex*vec2(1.39,2.11))+.18*rough+.09*fleck;
     float core=1.-smoothstep(30.5,33.,abs(tex.x));
     float gutter=1.-smoothstep(.02,.56,abs(abs(tex.y)-5.228));
     float apron=smoothstep(3.03,4.53,abs(tex.y))*(1.-smoothstep(5.04,5.91,abs(tex.y)));
     float crest=1.-smoothstep(.32,3.11,abs(tex.y));
     float wet=smoothstep(.594,.741,broken+core*(.135*gutter+.043*apron-.071*crest));
     wet*=1.-core*smoothstep(6.54,7.71,abs(tex.y));
     float facing=1.-abs(normalize(eye).y);
     float a=wet*(.123+.467*facing+.137*dark)*(1.-smoothstep(9.,41.,length(eye)));
     if(a<.004)discard;
     uv.y+=(.005*rough+.009*fleck-.007)*(1.28-.72*wet);
     vec3 color=texture2D(reflection,uv,.46+rough*.91).rgb;
     color*=.58+dark*.47;
     gl_FragColor=vec4(color,a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
    }),
  )
  puddle.rotation.x = -Math.PI / 2
  puddle.renderOrder = 1
  scene.add(puddle)
  const lake=makeLake(scene,vertexShader,noise,atmosphereColor,sky.material.uniforms,proj,target.texture)
  const look = new T.Vector3()
  const prevEye=new T.Vector3()
  let lastLake=false
  let last = -Infinity
  return (camera: T.PerspectiveCamera, t: number, order: boolean) => {
    scene.userData.waterRefreshed=false
    dark.value=weatherData.level
    evening.value=weatherData.blue;warmth.value=weatherData.warmth;cloudTime.value=t
    sky.position.copy(camera.position)
    sky.scale.setScalar(camera.far * 0.78)
    const [e, n] = en(camera.position)
    const close =
      camera.position.y < 8.5 &&
      ((Math.abs(e - eastAt(n)) < 13 && n > -17 && n < 510) || (Math.abs(n + 1) < 6 && e > -211 && e < 9))
    puddle.visible = close
    const shore=lake.visible(e,n,camera.position.y,close)
    if (!close&&!shore) return
    puddle.position.set(camera.position.x, 0.005, camera.position.z)
    const now = performance.now()
    if (renderer.domElement.dataset.capture!=='movie'&&lastLake===shore&&camera.position.distanceToSquared(prevEye)<1.1&&now - last < (shore?43:order ? 220 : 85)) return
    prevEye.copy(camera.position);lastLake=shore
    const height=shore?-.079:.005
    last = now
    mirror.position.copy(camera.position)
    mirror.position.y = 2*height-camera.position.y
    camera.getWorldDirection(look)
    look.y *= -1
    mirror.lookAt(look.add(mirror.position))
    mirror.aspect = camera.aspect
    mirror.fov = camera.fov+7
    mirror.far = 410
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    proj.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    mirrorPlane(mirror,height)
    puddle.visible = false
    lake.display(false)
    sky.position.copy(mirror.position)
    const refresh=renderer.shadowMap.needsUpdate, update = renderer.shadowMap.autoUpdate,
      old = renderer.getRenderTarget()
    renderer.shadowMap.needsUpdate=false
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(target)
    renderReflection(renderer,scene,mirror)
    scene.userData.waterRefreshed=true
    renderer.setRenderTarget(old)
    renderer.shadowMap.needsUpdate=refresh
    renderer.shadowMap.autoUpdate = update
    puddle.visible = close
    lake.display(true)
    sky.position.copy(camera.position)
  }
}
