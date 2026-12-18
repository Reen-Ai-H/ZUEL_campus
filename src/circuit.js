import {position,stops,bumps,risk} from './course.js'
import {length} from './layout.ts'
import {angleDiff} from './mobility.ts'
const samples=Array.from({length:Math.ceil(position.lengthM/2)},(_,i)=>position(i*2))
export function closestLine(p,prior){
 let best=Infinity,d=prior
 const start=Math.max(Math.floor((prior-20)/2),0),end=Math.min(samples.length,Math.ceil((prior+20)/2))
 for(let i=start;i<end;i++){
  const dist=(p.x-samples[i].x)**2+(p.z-samples[i].z)**2
  if(dist<best){best=dist;d=i*2}
 }
 if(best>12**2)for(let i=0;i<samples.length;i++){
  const dist=(p.x-samples[i].x)**2+(p.z-samples[i].z)**2
  if(dist<best){best=dist;d=i*2}
 }
 const c=position(d)
 d=Math.max(0,Math.min(position.lengthM,d+(p.x-c.x)*Math.sin(c.angle)+(p.z-c.z)*Math.cos(c.angle)))
 return {d,distance:length(p,position(d))}
}
export function circuit({award,toastFx,finish,data,random=Math.random,celebrate=()=>{}}){
 let next=0,progress=0,previous=position(0),tumble=0,miss=false,held=0,final=null,points=0,falls=0
 const crossed=new Set(),splits=[]
 function step(dt,b,m,time){
   if(final)return final
   const {d,distance}=closestLine(b,progress)
   const segment=position(d),dir=angleDiff(segment.angle-Math.PI,b.yaw)
   const backwards=Math.abs(dir)>Math.PI*.56
   tumble=Math.max(0,tumble-dt)
   const [end,label]=stops[next],gate=position(end)
   const along=p=>(p.x-gate.x)*Math.sin(gate.angle)+(p.z-gate.z)*Math.cos(gate.angle)
   const lateral=p=>(p.x-gate.x)*Math.cos(gate.angle)-(p.z-gate.z)*Math.sin(gate.angle)
   if(along(previous)<0&&along(b)>=0&&length(b,gate)<12){
     if(Math.abs(lateral(b))<3.04&&!backwards){
       next++;miss=false;points+=5;splits.push(time)
       celebrate(next-1)
       toastFx('★ '+label+'　'+next+' / 9　＋5')
       if(next===stops.length){
         const best=!data.race||time<data.race
         if(best)data.race=time
         final={next,progress:position.lengthM,target:stops.at(-1),aim:gate,warning:'顺利完赛',tumble:0,splits,held:time,points,falls}
         award(points)
         finish(best?'环校新纪录':'回到文泰楼','9 / 9 打卡完成　·　'+time.toFixed(1)+' 秒\n个人最好 '+data.race.toFixed(1)+' 秒\n稳过减速带 '+(crossed.size-falls)+' / 8　摔倒 '+falls+' 次　＋'+points+' 金币')
         return final
       }
     }else miss=true
   }
   if((d>end+4||next===8&&progress>position.lengthM-15&&d<15)&&stops[next]?.[0]===end)miss=true
   if(miss&&along(b)<-1&&length(b,gate)<18)miss=false
   if(d-progress<8&&d>progress&&distance<3.6&&!backwards)
    bumps.forEach((v,i)=>{
     if(progress<v&&d>=v&&!crossed.has(i)){
       crossed.add(i)
       if(random()<risk(m.speed)){
        tumble=1.22;falls++;m.speed=0;toastFx('摔了一跤 · 扶好车再出发')
       }else{toastFx('平稳通过　＋1');points++}
     }
    })
   progress=d;previous={x:b.x,z:b.z}
   const bump=bumps.find((v,i)=>v>=d&&!crossed.has(i))
   const target=stops[next]||stops.at(-1)
   const u=position(Math.min(position.lengthM,target[0]+2.4,d+Math.max(4.8,m.speed*.65)))
   const back=position(end-7)
   const aim=miss?back:distance>8?position(d+2):u
   const turn=angleDiff(Math.atan2(b.x-aim.x,b.z-aim.z),b.yaw)
   const bend=Math.abs(angleDiff(position(d+15).angle,segment.angle))
   const warning=tumble?'扶车中…':miss?'漏过 '+label+' · 回到门前再穿过':backwards?'逆行 · 请掉头':distance>5?'偏离赛道 · 请沿箭头返回':
    bump-d<=54?'减速带 '+Math.ceil(bump-d)+' m　摔倒概率 '+Math.round(risk(m.speed)*100)+'% · S 减速':bend>.45&&m.speed>7?'前方急弯 · 减速':Math.abs(turn)>.3?(turn>0?'向左':'向右')+'转':'沿路骑行 · 依次穿过拱门'
   held+=dt
   return {next,progress,target,aim,warning,tumble,splits,held,points,falls}
 }
 return {step}
}
