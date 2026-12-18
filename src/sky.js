import * as T from 'three'
import {detailMap} from './surfaces.js'

// The lookup contains no baked panorama or RGB cloud colour. A path contains
// extinction, ambient light, cloud height and the irradiance along four sun
// directions. The analytic disc and the live lighting use the same sun.
export function skyMaps(){
 const tex=name=>{
   const map=detailMap('sky_'+name+'.webp')
   map.wrapT=T.ClampToEdgeWrapping
   map.flipY=false
   map.anisotropy=1
   return {value:map}
 }
 const air=tex('airlight')
 air.value.generateMipmaps=false
 air.value.wrapS=T.ClampToEdgeWrapping
 air.value.minFilter=T.LinearFilter
 return {air,cloudBody:tex('volume'),cloudFlux:tex('beam'),cloudHigh:tex('veil')}
}
export const atmosphereColor=`
uniform vec3 horizon,zenith,solar;
uniform float evening,warmth,cloudTime;
uniform sampler2D air,cloudBody,cloudFlux,cloudHigh;
const float skyPi=3.1415926536;
vec3 lookAir(vec2 place,float slice){
 vec2 base=vec2(mod(slice,7.),floor(slice/7.));
 vec2 uv=(base+(vec2(.5)+place*vec2(127.,95.))/vec2(128.,96.))/7.;
 return texture2D(air,uv).rgb;
}
vec3 airlight(vec3 ray,float h,float sun){
 // 7 by 7 tiles, quadratically distributed about the two horizons.
 float az=dot(ray.xz,solar.xz)/max(.000001,length(ray.xz)*length(solar.xz));
 vec2 viewCell=vec2(acos(clamp(az,-1.,1.))/skyPi,sqrt(h*(2./skyPi)));
 float k=clamp(24.+24.*sign(sun)*sqrt(abs(sun)/(sun<0.?.173:.671)),0.,48.);
 float cell=floor(k);
 vec3 logValue=mix(lookAir(viewCell,cell),lookAir(viewCell,min(48.,cell+1.)),fract(k));
 return (exp2(12.*logValue)-1.)/128.;
}
vec2 skyUV(vec3 ray){
 float el=asin(clamp(ray.y,0.,1.));
 float y=(sqrt(.874225+2.54318531*el)-.935)/1.27159265;
 return vec2(.5+.5*atan(ray.x,ray.z)/skyPi,y);
}
vec3 readPath(sampler2D field,vec2 uv){
 // Avoid averaged vertical streaks where atan crosses the west meridian.
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 return textureGrad(field,uv,dx,dy).rgb;
}
float cityStars(vec3 v,float h){
 vec2 a=vec2(.5+.5*atan(v.x,v.z)/skyPi,h/skyPi)*vec2(417.,211.);
 vec2 cell=floor(a);
 vec2 pos=vec2(hash(cell+35.),hash(cell+11.));
 float d=length(fract(a)-mix(vec2(.2),vec2(.8),pos));
 float point=exp(-d*d*194.);
 return point*smoothstep(.992,1.,hash(cell+2.91))*smoothstep(.173,.682,h);
}
vec3 dome(vec3 v){
 float y=max(0.,v.y),h=asin(clamp(y,0.,1.));
 float sun=asin(clamp(solar.y,-1.,1.));
 float dusk=1.-smoothstep(.046,.346,sun);
 float golden=exp(-pow(abs(sun-.092)*7.53,2.));
 float low=1.-smoothstep(.001,.137,sun);
 float after=1.-smoothstep(-.103,.015,sun);
 float face=clamp(dot(v,solar),0.,1.);
 float aureole=1./(1.+(1.-face)*162.);
 float disk=length(v-solar);
 vec3 sky=airlight(v,h,sun)*mix(vec3(.698,.758,.825),vec3(1.418,1.289,1.441),dusk);
 sky*=mix(vec3(1.),vec3(1.087,.919,.826),golden*(1.-smoothstep(.012,.511,y)));
 sky+=vec3(.362,.104,.047)*golden*exp(-h*4.91)*(.686+face*face);
 float rose=exp(-pow(abs(sun+.003)*14.,2.))*exp(-h*4.17);
 sky+=vec3(.41,.103,.076)*rose*(.491+face*.777);
 vec3 city=mix(vec3(.081,.077,.123),vec3(.0044,.0077,.025),1.-exp(-y*5.39));
 sky+=city*after*(1.091-.141*evening);
 float twilight=exp(-pow(abs(sun+.043)*26.,2.));
 sky+=twilight*mix(vec3(.213,.126,.164),vec3(.016,.034,.091),smoothstep(.017,.397,y));
 vec3 moon=normalize(vec3(-.45,.45,.84));
 float md=length(v-moon);
 sky+=vec3(.114,.164,.288)*evening/(1.+130.*md*md);
 float mbody=1.-smoothstep(.005,.0065,md);
 sky+=vec3(1.75,1.94,2.013)*evening*mbody;
 sky+=vec3(.369,.494,.746)*cityStars(v,h)*evening*evening;
 // Low cloud transported horizontally, wisps at high altitude move more
 // slowly. Perturb the incoming direction instead of rotating a texture seam.
 float time=cloudTime;
 vec2 shear=vec2(.031*sin(.049*time),.024*sin(.036*time+.37)-.00868);
 vec2 uv=skyUV(normalize(v+vec3(shear.x,0.,shear.y)*y));
 vec3 extinction=readPath(cloudBody,uv);
 vec3 flux=readPath(cloudFlux,uv);
 vec3 veil=readPath(cloudHigh,uv);
 vec2 cirrusUV=skyUV(normalize(v+vec3(shear.y,0.,shear.x)*y*.578));
 float cirrus=readPath(cloudHigh,cirrusUV).g;
 float alpha=extinction.r,ambient=extinction.g,altitude=extinction.b;
 vec4 paths=vec4(flux,veil.x);paths*=paths;
 float beam=mix(paths.x,paths.y,clamp((.667-sun)/.285,0.,1.));
 beam=mix(beam,paths.z,clamp((.382-sun)/.248,0.,1.));
 beam=mix(beam,paths.w,clamp((.134-sun)/.116,0.,1.));
 float shadow=1.-smoothstep(-.043,.018,sun);
 float lit=1.-smoothstep(.019,.097,-sun);
 vec3 beamColour=mix(vec3(1.876,1.796,1.613),vec3(2.371,1.042,.413),dusk);
 beamColour=mix(beamColour,vec3(2.489,.702,.315),low);
 vec3 fill=mix(vec3(.336,.457,.633),vec3(.322,.271,.39),dusk);
 fill=mix(fill,vec3(.074,.053,.093),shadow);
 vec3 cloud=fill*(.337*alpha+.853*ambient);
 cloud+=beamColour*beam*(.913+.315*face+1.37*aureole)*
   (1.-shadow*(1.-.577*altitude/max(.001,alpha)));
 vec3 nightCloud=vec3(.024,.028,.058)*alpha+vec3(.018,.026,.065)*ambient;
 nightCloud+=vec3(.074,.137,.231)*ambient/(1.+md*md*6.75);
 cloud=mix(cloud,nightCloud,after);
 vec3 wisp=mix(vec3(1.694,1.635,1.568),vec3(1.787,.96,.634),dusk);
 wisp=mix(wisp,vec3(.037,.05,.093),after);
 sky=mix(sky,wisp,cirrus*mix(.36,.201,after));
 float beamDisc=1.-smoothstep(.00442,.00554,disk);
 vec3 solarHue=mix(vec3(1.,.916,.796),vec3(1.,.491,.145),dusk);
 sky+=solarHue*lit*(1.-.59*cirrus)*(beamDisc*57.+3.022/(1.+3171.*disk*disk));
 float cloudRange=smoothstep(.016,.267,y)*.652+.321*smoothstep(0.,.084,y);
 sky+=cloudRange*(cloud-sky*alpha);
 return max(vec3(0.),sky);
}
`
