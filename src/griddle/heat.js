import * as T from 'three'
import {detailMap} from '../surfaces.js'
export function heatState(){
 // Vector4 defaults w to one. Here w is a fold/toss progress, so a new
 // side portion must start at zero or it hangs 14 mm above the hot plate.
 const heat={value:new T.Vector4(0,0,0,0)},season={value:new T.Vector4(0,0,0,0)},motion={value:new T.Vector4(0,0,0,0)}
 const slices={value:Array.from({length:5},()=>new T.Matrix4())}
 return {heat,season,motion,slices}
}
const declaration=`
 uniform vec4 heat,season,motion;
 varying vec3 rawPoint;
 varying vec2 flake;
`
// For each of the five pieces the points are transformed along a spiral by
// true arc length. The leading edge travels through 1.5 turns. The increasing
// radius allows the thickness of egg, pastry and sauce between successive turns.
const deform=`
 uniform mat4 slices[5];
 attribute float course;
 vec3 wrapSheet(inout vec3 v, vec3 n){
   if(season.w>.00001){
     float tip=-.0878+season.w*.1766;
     float lengthRolled=tip+.0878;
     float stepOut=.00137;
     float rad=sqrt(.00014161+2.*stepOut*lengthRolled);
     float rel=max(.0,tip+v.z);
     float local=sqrt(max(.00013456,rad*rad-2.*stepOut*rel));
     float turn=(rad-local)/stepOut;
     float sn=sin(turn),cs=cos(turn);
     if(rel>.0){
       v.yz=vec2(rad-(local-v.y)*cs,-tip+(local-v.y)*sn);
       n.yz=mat2(cs,-sn,sn,cs)*n.yz;
     }
     v.z+=season.w*.084;
   }
   // The compressed roll follows the filling. Each strip of egg puckers
   // and flattens a little under the blade instead of making a rigid pipe.
   float finishRoll=smoothstep(.61,.99,season.w);
   if(finishRoll>.0) {
    float wave=.00141*sin(74.7*rawPoint.x+.28)+.00053*sin(219.32*rawPoint.x+1.58);
    float dent=pow(abs(rawPoint.x)/.118,9.);
    float crease=.021*sin(rawPoint.x*291.74+v.y*274.15+v.z*175.91);
    float press=(.711+.043*cos(rawPoint.x*62.77)+crease-.175*dent)*v.y;
    press-=.00161*smoothstep(.0,.008,abs(v.z))*smoothstep(.019,.037,v.y);
    v.y=mix(v.y,max(-.00179,press+wave*smoothstep(0.,.024,v.y)),finishRoll);
    v.z+=finishRoll*(.00146*sin(rawPoint.x*63.75)+.00059*cos(rawPoint.x*178.09)+(.064-.097*dent)*v.z);
    n.y*=1.+.367*finishRoll;
    n.x+=finishRoll*n.y*(-.112*cos(74.7*rawPoint.x+.28)-.142*cos(219.32*rawPoint.x+1.58));
   }
   mat4 part=slices[int(course+.25)];
   v=(part*vec4(v,1.)).xyz;
   return mat3(part)*n;
 }
`
const stages={
 starch:`
   float ooze=smoothstep(.02,.93,heat.x);
   float blister=sin(rawPoint.x*187.43+rawPoint.z*51.82)*sin(rawPoint.z*148.+rawPoint.x*31.53);
   float corner=pow(abs(rawPoint.x)/.116,8.)*pow(abs(rawPoint.z)/.087,5.);
   float pucker=sin(rawPoint.x*109.64+rawPoint.z*44.)*sin(rawPoint.z*85.-rawPoint.x*34.56);
   float curl=corner*(.00073+.00128*pucker);
   noodle.y+=mix(-1.,1.,heat.w)*(curl+.00078*ooze*pucker);
   noodle.y+=sign(rawPoint.y)*ooze*(.00032+.000304*blister);
 `,
 white:`
   float ri=length(rawPoint.xz/vec2(.114,.082));
   float pour=smoothstep(.0,.89,season.x);
   float east=smoothstep(-.048,.023,rawPoint.x);
   float arrive=mix(.459+.511*(.5-rawPoint.x/.228),.437*max(.0,(rawPoint.x+.017)/.129),east);
   float press=smoothstep(arrive-.113,arrive+.047,motion.z);
   float release=smoothstep(.0,.939,motion.z);
   vec2 fall=vec2(-.007,.002);
   float radial=pour*(.623+.135*release+.242*press);
   noodle.xz=fall+(rawPoint.xz-fall)*radial;
   float swell=sin(rawPoint.x*613.+rawPoint.z*152.)*sin(rawPoint.z*495.+rawPoint.x*181.);
   float thick=(.061+pour*.939)*(-rawPoint.y-.00212);
   noodle.y=-.00212-thick*(1.+.566*(1.-press));
   float lump=sin(88.*rawPoint.x+9.*rawPoint.z)*sin(153.*rawPoint.z-42.*rawPoint.x);
   noodle.y-=heat.x*(.00061+.00051*swell+.00054*lump)*smoothstep(.22,.77,ri);
 `,
 yolk:`
   float pour=smoothstep(.18,.773,season.x);
   float smash=smoothstep(.004,.213,motion.z);
   vec2 origin=vec2(-.007,.002);
   vec2 whole=dropShape;
   float drawn=smoothstep(.07,.219,motion.z);
   noodle.xz=origin+pour*mix(whole*vec2(.983,.98),.57*(rawPoint.xz-origin),smash);
   noodle.x+=.0125*smash+.0061*drawn;
   noodle.y=-.00611+(rawPoint.y+.00519)*pour*(1.-smash)+.00382*drawn;
 `,
 blister:`
   float boil=sin(21.*motion.y+1434.*rawPoint.x+273.37*rawPoint.z);
   noodle.y=-.0036+(rawPoint.y+.0036)*(.91+.254*boil*motion.x)*(1.-.286*heat.x);
 `,
 sauce:`
   noodle.y+=.00043*sin(351.*rawPoint.x+139.*rawPoint.z);
 `,
 finish:`
   noodle.y+=.00111*(1.-smoothstep(.516,.923,season.w));
 `,
 garnish:`
   noodle.y+=.048*pow(1.-season.z,2.)*(.86+.15*sin(rawPoint.x*256.));
   noodle.y=mix(noodle.y,min(.0117,noodle.y),smoothstep(.07,.42,season.w));
 `,
 filling:`
   float tick=clamp((motion.w-.272*flake.x)*1.418,0.,1.);
   float t=1.-tick;
   noodle.xz+=vec2(.043-rawPoint.x+.019*flake.y,-.012-rawPoint.z+.019*flake.y)*t;
   noodle.y+=.104*t*(.81+.29*flake.x)+.013*sin(3.14159*tick);
   noodle.y+=.00219*sin(smoothstep(.93,1.,tick)*3.14159);
   noodle.y=mix(noodle.y,min(.0116,noodle.y),smoothstep(.076,.41,season.w));
 `,
 sausage:`
   // The sliced frank is laid flat on its split face. The browned skin
   // wrinkles only very slightly while it waits at the rear of the plate.
   noodle.y+=.00021*sin(rawPoint.x*571.+rawPoint.z*131.)*heat.x;
 `
}
const common=`
    vec2 st=rawPoint.xz/vec2(.23,.17)+.5;
    vec3 toast=texture2D(panHeat,st).rgb;
    vec3 setMask=texture2D(panEgg,st).rgb;
    vec3 grain=texture2D(panHeat,st*2.72+setMask.br*.017).rbg;
    float crisp=toast.x*.873+.127*grain.z;
    float wetness=toast.y;
    float browning=clamp(.783*heat.x+.274*heat.y,0.,1.21);
    float contact=clamp((crisp*.886+.176*toast.b+.091*grain.x)*browning,0.,1.);
    float slow=heat.z;
    float glaze=.0;
    float smoothness=.39;
`
const cook={
 starch:`
   float fibre=abs(fract(st.x*65.+.017*sin(st.y*23.14))-.5);
   float groove=smoothstep(.33,.5,fibre);
   float surfaceHeat=rawPoint.y>-.0001?browning:heat.x*.388+heat.y*.828;
   float dry=smoothstep(.121,.996,surfaceHeat);
   vec3 pale=mix(vec3(.343,.219,.093),vec3(.682,.486,.223),.28+.37*grain.x+.265*wetness);
   vec3 base=mix(pale,vec3(.445,.143,.024),dry*(.623+.266*grain.y));
   float burnt=smoothstep(.19,.993,contact*.879+slow*.573);
   vec3 roast=mix(vec3(.419,.144,.016),vec3(.136,.029,.004),smoothstep(.67,1.13,contact+slow*.58));
   vec3 bread=mix(base,roast,burnt);
   float dough=.79+.21*setMask.b+.128*wetness;
   bread=mix(bread,bread*vec3(.762,.691,.647),.692*smoothstep(.427,.936,grain.r+.12*toast.g));
   bread*=dough*(1.-.364*groove);
   bread*=.716+.274*wetness+.177*grain.g;
   bread=mix(bread,vec3(.041,.013,.008),slow*smoothstep(.027,.898,crisp+.16));
   float sauce=season.y;
   if(rawPoint.y>-.0003&&sauce>.001){
     float brush=setMask.r+smoothstep(.9,1.94,sauce)*(.193+.253*grain.y);
     glaze=smoothstep(.026,.59,brush)*smoothstep(-.017,.16,clamp(sauce,0.,1.)-clamp(st.x*.834+.047*setMask.g,.0,.81));
     vec3 spread=mix(vec3(.414,.056,.004),vec3(.117,.011,.002),clamp(setMask.b+.193*grain.x,.0,1.));
     bread=mix(bread,spread,.861*glaze);
   }
   diffuseColor.rgb=bread;
   smoothness=clamp(.427-.161*wetness-.139*dry-.054*grain.x+.064*groove-.079*glaze+.088*slow,.136,.571);
 `,
 white:`
   vec3 curd=texture2D(shear,st).rgb;
   float edge=flake.x+.047*(setMask.y-.271)+.077*(curd.y-.41);
   float sweep=smoothstep(curd.z-.014,curd.z+.073,motion.z)*smoothstep(.0,.077,motion.z);
   float rim=smoothstep(.677,.998,edge+.116*setMask.y);
   float veil=step(.97,motion.z)*smoothstep(.741,1.,edge);
   if(edge>1.026||(curd.g>.761-.103*rim+.036*heat.x&&veil>.187))discard;
   float hot=heat.x+.923*heat.y;
   float set=smoothstep(.047,.806,heat.x+.251*curd.y+.242*rim-.171*grain.r);
   float saffron=pow(curd.r,.785)*sweep;
   float matt=curd.g*.713+.132*setMask.g+.142*toast.b;
   vec3 clear=mix(vec3(.142,.081,.021),vec3(.36,.212,.061),.151+.74*wetness);
   vec3 milk=mix(vec3(.381,.273,.147),vec3(.795,.739,.557),.136+.736*matt+.081*grain.r);
   vec3 cooked=mix(clear,milk,set);
   vec3 yellow=mix(vec3(.677,.149,.0028),vec3(.916,.478,.042),.68*set+.163*grain.g+.074*matt);
   cooked=mix(cooked,yellow,smoothstep(.051,.796,saffron));
   float skirt=smoothstep(.611,1.02,edge+.243*setMask.g)*(.284+.697*toast.x);
   float streak=smoothstep(.364,.98,toast.x*.637+setMask.y*.228+.146*edge+.252*curd.y);
   float sear=skirt*smoothstep(.374,1.21,hot+.17*grain.g);
   sear+=heat.y*(.069+.629*streak+.162*crisp)+.645*slow;
   vec3 caramel=mix(vec3(.468,.161,.021),vec3(.086,.024,.002),smoothstep(.151,1.023,crisp+.271*setMask.y));
   cooked=mix(cooked,caramel,clamp(sear,0.,1.));
   cooked*=.792+.146*grain.x+.124*curd.g+.073*setMask.g;
   diffuseColor.rgb=cooked;
   smoothness=clamp(.083+.136*set+.117*rim-.036*curd.y+.04*grain.g,.085,.43);
   diffuseColor.a=clamp(.293+.134*wetness+.787*set+.81*saffron+.128*rim,.136,1.);
 `,
 yolk:`
   float outer=smoothstep(.26,1.,flake.x);
   float tear=smoothstep(.06,.225,motion.z);
   if(tear>.051&&tear*(.851+.163*outer+.259*grain.y)>.951)discard;
   diffuseColor.rgb=mix(vec3(.791,.172,.002),vec3(.468,.069,.002),.53*outer+.201*setMask.g);
   diffuseColor.rgb*=.944+.076*grain.y-.128*outer;
   smoothness=.093+.071*tear+.033*setMask.b;
 `,
 blister:`
   vec3 pores=texture2D(shear,st).rgb;
   diffuseColor.rgb=mix(vec3(.716,.542,.29),vec3(.773,.321,.017),pores.r);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.173,.043,.004),.88*heat.y*toast.r+.136*heat.x);
   smoothness=.153-.064*wetness+.131*heat.y;
 `,
 sauce:`
   if(season.y<.025||st.x>season.y*1.19+.093)discard;
   diffuseColor.rgb*=.714+.356*grain.r+.192*setMask.b;
   smoothness=.178+.18*toast.z;
 `,
 finish:`
   if((flake.x>.5&&season.y<.012)||season.w<.56+.36*flake.y)discard;
   diffuseColor.rgb*=.783+.279*grain.b+.103*toast.r;
   smoothness=.151+.213*(1.-flake.x)+.061*grain.r;
 `,
 garnish:`
   diffuseColor.rgb*=.821+.268*grain.g+.114*wetness;
   smoothness=.44-.156*wetness+.091*heat.z;
 `,
 filling:`
   diffuseColor.rgb*=.749+.217*grain.g-.187*smoothstep(.63,.968,contact);
   smoothness=.292-.138*wetness+.054*toast.b;
 `,
 sausage:`
   float griddle=clamp(heat.x*.829+heat.y*.194,.0,1.);
   float skin=sin(rawPoint.x*86.+2.71*grain.x+91.*rawPoint.z);
   float blister=smoothstep(.481,.92,.41*toast.r+.363*setMask.g+.276*grain.g+.092*skin);
   diffuseColor.rgb*=vec3(.915,.887,.811)*(.861+.253*grain.g+.111*toast.b);
   diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.11,1.41,1.63),diffuseColor.rgb,griddle);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.057,.013,.002),blister*griddle*.91);
   smoothness=.273-.117*wetness+.092*blister;
 `
}
export function foodMaterial(id,uniforms){
 const egg=id==='white',coloured=['sauce','garnish','filling','sausage','finish','ends'].includes(id)
 const m=new T.MeshStandardMaterial({
  color:0xffffff,vertexColors:coloured,side:T.DoubleSide,
  transparent:egg,depthWrite:!egg,roughness:.368,metalness:0.,envMapIntensity:1.265,
  normalMap:detailMap(egg?'cook_curd.webp':'cook_crust.webp'),normalScale:new T.Vector2().setScalar(egg?.704:id==='yolk'?.095:.789)
 })
 m.forceSinglePass=true
 m.name='手作冷面 · '+id
 const prefix=declaration+deform+(id==='yolk'?'attribute vec2 dropShape;\n':'')+'attribute vec2 foaming;\n'
 const movement=`
    rawPoint=position;flake=foaming;
    vec3 noodle=position;
    ${stages[id==='ends'?'sausage':id]}
    float toss=sin(3.14159265*heat.w);
    float drag=sin(5.182*heat.w+rawPoint.z*12.38);
    noodle.y+=toss*(drag*(rawPoint.x*rawPoint.x*1.142+rawPoint.z*rawPoint.z*1.218)
       +.0084*sin(rawPoint.x*32.-heat.w*4.37));
    objectNormal.x-=objectNormal.y*toss*(drag*2.284*rawPoint.x+.269*cos(rawPoint.x*32.-heat.w*4.37));
    objectNormal.z-=objectNormal.y*toss*drag*2.436*rawPoint.z;
    ${id==='sausage'||id==='ends'?`
     // The stiff filling lies inside the first turn. It travels with the
     // rolled front and is never itself wound into a spiral.
     float gather=smoothstep(.067,.619,season.w);
     float rollFront=.0878-season.w*.0926;
     noodle.z+=gather*(rollFront+.011);
     noodle.y+=gather*(.0112-.00168*season.w);
     mat4 p=slices[int(course+.25)];
     noodle=(p*vec4(noodle,1.)).xyz;
     objectNormal=mat3(p)*objectNormal;
    `:'objectNormal=wrapSheet(noodle,objectNormal);'}
 `
 // The caster and the lit surface use precisely the same raw coordinates,
 // cuts and fold. It never projects a flat rectangle during a toss.
 m.contactSilhouette=()=>new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,colorWrite:false,
   vertexShader:prefix+'void main(){vec3 objectNormal=normal;\n'+movement+
    'gl_Position=projectionMatrix*modelViewMatrix*vec4(noodle,1.);}',
   fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
 })
 m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms,{shear:{value:detailMap('cook_sweep.webp')},panHeat:{value:detailMap('cook_starch.webp')},panEgg:{value:detailMap('cook_gel.webp')}})
   s.vertexShader=prefix+s.vertexShader.replace('#include <beginnormal_vertex>',
     '#include <beginnormal_vertex>\n'+movement).replace('#include <begin_vertex>','vec3 transformed=noodle;')
   s.fragmentShader=declaration+'uniform sampler2D panHeat,panEgg,shear;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    ${common}
    ${cook[id==='ends'?'filling':id]}
    ${['white','yolk','starch'].includes(id)?`
     // A second streak of sauce is carried onto the outer edge by the scraper.
     float lastCoat=season.w*smoothstep(.012,.91,season.y);
     float cap=1.-smoothstep(.005,.029,abs(rawPoint.z+.023+.007*sin(rawPoint.x*73.)+.011*(grain.x-.5)));
     float drag=smoothstep(.081,.62,setMask.r+.166*grain.y+.242*wetness);
     float finish=lastCoat*cap*(.046+.821*drag)*(.76+.291*toast.r);
     vec3 sauceTint=mix(vec3(.107,.012,.002),vec3(.32,.039,.003),wetness);
     diffuseColor.rgb=mix(diffuseColor.rgb,sauceTint,.804*finish);
     smoothness=mix(smoothness,.121,finish);
    `:''}
   `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=smoothness;').replace('#include <opaque_fragment>',`
    float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
    outgoingLight+=diffuseColor.rgb*(.021+.102*grazing*grazing)*(1.-.87*slow);
    #include <opaque_fragment>
   `)
 }
 m.customProgramCacheKey=()=> 'cold-noodle-4-'+id
 return m
}
