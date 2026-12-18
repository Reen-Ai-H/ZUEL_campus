import * as T from 'three'

// Local-space illumination from the mouldings that actually contain strips.
// Covers the undersides facing the water, the inner balustrade and the piers.
// These functions share dimensions with tools/nine_arch and wenbo_tower.
// No per-pixel loop over a hundred light fixtures on the main road.
const span=`
 vec3 p=buildingPoint;
 float x=abs(p.x),z=abs(p.z-43.75);
 float deck=.08+4.12*cos(z*.035903916);
 float y=p.y-deck;
 vec2 c=z<4.9?vec2(0.,4.9):z<13.3?vec2(9.1,4.2):
        z<21.1?vec2(17.2,3.9):z<27.7?vec2(24.4,3.3):vec2(30.375,2.675);
 float archHeight=4.12*cos(c.x*.035903916)-.54;
 vec2 ellipse=vec2((z-c.x)/(c.y-.451),(p.y+.075)/archHeight);
 float distanceToCove=abs(length(ellipse)-1.)*archHeight;
 float outerLip=exp(-2.61*abs(x-8.017));
 float rim=exp(-4.93*distanceToCove)*outerLip;
 float soffit=(.035+.293*outerLip)*exp(-distanceToCove*.93);
 float arch=(rim*.854+soffit)*(1.-smoothstep(32.67,33.28,z));
 float pier=exp(-abs(abs(z-c.x)-c.y)*2.16)*outerLip*exp(-abs(p.y-.33)*.75);
 float post=abs(fract(p.z*(44./87.5)+.5)-.5);
 float cover=smoothstep(.059,.171,post);
 float handrail=(.52+.48*cover)*exp(-3.56*length(vec2((x-7.62)*1.5,y-.891)));
 float path=(.342+.658*cover)*exp(-1.37*abs(x-7.15))*(1.-smoothstep(.12,.43,abs(y)));
 float drip=exp(-8.1*length(vec2(x-8.,y+.216)));
 vec3 incident=vec3(1.,.485,.198)*(arch+.134*pier+.364*handrail+.073*drip)
              +vec3(1.,.721,.414)*(.133*path+.043*handrail);
`
const tower=`
 vec3 p=buildingPoint;
 float x=max(abs(p.x),abs(p.z));
 float u=min(abs(p.x),abs(p.z));
 float height=p.y;
 float plinth=max(0.,p.y-.7);
 float line=exp(-abs(u-2.56)*3.4/(1.+.29*plinth));
 float shaft=line*exp(-plinth*.105)*smoothstep(2.56,3.24,x);
 float lip=exp(-1.72*abs(height-30.23))+.65*exp(-1.47*abs(height-34.26));
 float crown=exp(-abs(height-36.13)*.409)+.7*exp(-abs(height-43.52)*1.224);
 float cool=smoothstep(30.53,31.,height)*(1.-smoothstep(33.7,34.14,height));
 float eave=exp(-abs(height-34.402)*4.07)*smoothstep(3.78,6.24,x);
 vec3 incident=vec3(1.,.624,.332)*(.63*shaft+.41*lip+.173*crown+.197*eave)+vec3(.073,.129,.134)*cool;
`
const coat=new Set(['Limestone','Weathered','Sill','Joint','Paver','Chalk','Granite','Tile','WetFoot','Asphalt','GlassBlue','GlassLight','GlassDark','Steel'])
export function floodlights(m,subject,site,level){
 if(!coat.has(m.name))return
 site.updateMatrix()
 const toLocal=new T.Matrix4().copy(site.matrix).invert()
 m.onBeforeCompile=s=>{
   s.uniforms.locateLight={value:toLocal}
   s.uniforms.illumination=level
   s.vertexShader='uniform mat4 locateLight; varying vec3 buildingPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     buildingPoint=(locateLight*modelMatrix*vec4(position,1.)).xyz;`)
   s.fragmentShader='uniform float illumination; varying vec3 buildingPoint;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    {
      ${subject==='bridge'?span:tower}
      totalEmissiveRadiance+=illumination*illumination*incident*(diffuseColor.rgb*.914+.099);
    }`)
 }
 m.customProgramCacheKey=()=> 'light_falloff_'+subject
}
