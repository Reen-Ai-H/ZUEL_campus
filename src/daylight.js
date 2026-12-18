import * as T from 'three'
import {probeTime} from './localReflections.js'

// In-game local minutes. Warm reflected light outlasts the direct sun, then the
// sky reaches blue hour before the illuminated windows dominate the street.
const frames=[
 // time, horizon, zenith, haze, sky bounce, ground bounce, key, sky strength, key strength, exposure, sun height, lamps
 [990,0xc6e1ea,0x2c70aa,0xbdcfd6,0xe0f0ff,0xdfbda1,0xffefdc,1.15,3.91,1.01,.67,0],
 [1040,0xf6e3c4,0x4282ba,0xdbdbd8,0xdce9ff,0xe3c6ac,0xffe0b1,1.096,3.79,1.01,.43,0],
 [1086,0xffbd85,0x406d96,0xe0bba5,0xc9dcff,0xf3c29f,0xffbb79,1.174,3.46,1.032,.18,.17],
 [1108,0xff8956,0x445582,0xcda59b,0xa7c2fc,0xfcb0a1,0xff9e6a,1.16,2.59,1.06,.063,.36],
 [1118,0xe77965,0x304578,0x926f7a,0x95adf8,0xda8b94,0xff995d,1.04,1.37,1.075,.004,.67],
 [1130,0x815574,0x1c2852,0x554b6b,0x879fe1,0xad7793,0xd4b2ca,.91,.69,1.095,-.1,.93],
 [1145,0x34426b,0x0d1734,0x25314a,0x8aa4ec,0x907792,0x94b7ff,.765,.485,1.135,-.17,1]
]
const times=frames.map(r=>r[0])
for(const row of frames)for(let i=1;i<=6;i++)row[i]=new T.Color(row[i])
const smooth=T.MathUtils.smoothstep
export function weather(scene,renderer,sky,sun){
 const horizon=new T.Color(),zenith=new T.Color(),haze=new T.Color()
 scene.fog=new T.FogExp2(0xebdec5,.0048)
 scene.background=horizon
 const position=new T.Vector3()
 const skyDir=new T.Vector3(),moon=new T.Vector3(-.45,.45,.84).normalize()
 const lighting={hour,horizon,zenith,haze,position,skyDir,minute:1086,level:0,blue:0,warmth:0,exposure:1}
 let displayed=1086
 function hour(clock,dt=-1){
   if(dt<0)displayed=clock
   else displayed=T.MathUtils.damp(displayed,clock,.86,dt)
   const x=T.MathUtils.clamp(displayed,times[0],times.at(-1))
   probeTime(displayed)
   const i=Math.max(1,times.findIndex(d=>d>=x))
   const a=frames[i-1],b=frames[i]
   const f=(x-a[0])/(b[0]-a[0])
   const val=k=>T.MathUtils.lerp(a[k],b[k],f)
   const color=(target,k)=>target.copy(a[k]).lerp(b[k],f)
   color(horizon,1);color(zenith,2);color(haze,3)
   color(sky.color,4);color(sky.groundColor,5);color(sun.color,6)
   sky.intensity=val(7)
   sun.intensity=val(8)
   renderer.toneMappingExposure=val(9)
   scene.fog.color.copy(haze)
   const lamps=val(11)
   const blue=smooth(x,1115,1145)
   const warmth=smooth(x,1030,1104)*(1-smooth(x,1110,1137))
   scene.environmentIntensity=.26-lamps*.147
   // One art-directed arc for the dome, water and directional shadow map.
   // The game clock controls the palette; this is not a real-date ephemeris.
   const angle=val(10)
   // Same angular samples as tools/cloud_paths.glsl. The late light grazes
   // the teaching facade before clearing it in the last few minutes.
   const azimuth=.864+.235*T.MathUtils.clamp((.667-angle)/.285,0,1)
    +.294*T.MathUtils.clamp((.382-angle)/.248,0,1)
    +.489*T.MathUtils.clamp((.134-angle)/.116,0,1)
    +.101*T.MathUtils.clamp((.018-angle)/.159,0,1)
   skyDir.set(Math.sin(azimuth)*Math.cos(angle),Math.sin(angle),Math.cos(azimuth)*Math.cos(angle))
   position.copy(skyDir)
   if(position.y<.014)position.y=.014
   position.normalize().lerp(moon,blue).normalize().multiplyScalar(52)
   Object.assign(lighting,{minute:displayed,level:lamps,blue,warmth,exposure:val(9)})
   return x>=1122
 }
 return lighting
}
