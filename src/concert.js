import * as T from 'three'
import {dance} from './festival.js'
import {beat,first,notes,duration,performanceScore} from './rhythm.js'
import './concert.css'

const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const clamp=T.MathUtils.clamp

export function concert({g,song,audio,act,finish,award,data,isPaused}){
 const el=s=>document.getElementById(s)
 const {showPlace,stageLights}=g.extra
 const camera=g.camera
 const {s,tap,expire}=performanceScore()
 let flash=0,side=0,grade='',active=true,started=false,over=false,latency=0,paused=false
 try{latency=clamp(Number(localStorage.getItem('nanhu.latency.v1'))||0,-240,240)}catch{}
 const time=()=>Math.max(0,song.currentTime-latency/1000)
 const button=el('gauge')
 button.innerHTML='<b>光圈合拢时，按空格</b><small>也可以轻点画面　·　P 暂停与校准</small>'
 if(matchMedia('(pointer:coarse)').matches)el('gauge').innerHTML='<b>光圈合拢时，轻点画面</b><small>点击右上角的暂停键可校准节拍</small>'
 el('controls').hidden=true
 act.classList.add('onStage')
 act.querySelector('header strong').textContent='下一站茶山刘'
 const drum=document.createElement('button')
 drum.id='tapBeat';drum.setAttribute('aria-label','轻点跳舞')
 act.prepend(drum)
 const cue=document.createElement('span')
 cue.id='hitText'
 act.append(cue)
 const adjust=document.createElement('div')
 adjust.id='calibration'
 adjust.innerHTML='<span>节奏校准</span><div><button data-ms="-20">提前</button><b></b><button data-ms="20">延后</button></div><small>蓝牙耳机有延迟时，可让光圈晚些合拢。</small>'
 el('pausePanel').append(adjust)
 const label=()=>adjust.querySelector('b').textContent=(latency>0?'+':'')+latency+' ms'
 label()
 adjust.onclick=e=>{
    const offset=e.target.closest('[data-ms]')?.dataset.ms
    if(!offset)return
    latency=clamp(latency+Number(offset),-240,240)
    label()
    try{localStorage.setItem('nanhu.latency.v1',String(latency))}catch{}
 }
 function play(){
   if(!active||over)return
   song.play().then(()=>{started=true}).catch(e=>{
    if(!active||paused||over||e.name==='AbortError')return
    over=true
    finish('音乐未能播放','检查声音设备后可以重新开唱')
   })
 }
 function pause(yes){
   paused=yes
   if(yes)song.pause()
   else play()
 }
 function note(){
   if(!active||!started||over||paused||isPaused()||song.paused)return
   const result=tap(time())
   if(!result)return
   if(result.good){
     side=(side+1)%4
     flash=1
     grade=result.perfect?'正好':'踩上了'
     audio.pulse(result.perfect,s.combo)
   }else{
     grade='早了一点'
     flash=-.56
   }
   cue.textContent=grade+(s.combo>1?'　× '+s.combo:'')
   cue.classList.toggle('soft',!result.good)
 }
 drum.onpointerdown=ev=>{if(ev.isPrimary){ev.preventDefault();note()}}
 stageLights.start()
 song.currentTime=0
 play()
 let lastSecond=-1,lastHits=-1,lastMiss=0,guideTime=-6
 function draw(dt,hero){
   if(!active||over)return
   const timeInSong=song.currentTime
   const t=time(),seconds=Math.floor(timeInSong)
   expire(t)
   if(s.miss>lastMiss&&!s.combo){
     if(s.miss%5===0)guideTime=t
     lastMiss=s.miss
   }
   const left=notes[s.cursor]?notes[s.cursor][0]-t:10
   const strength=Math.max(0,flash)
   stageLights.active(t,left,strength)
   const a=hero.body,o=showPlace.position
   const phase=(t-first)/beat
   const relax=left>1.9||timeInSong>197.5
   const f=Math.sin(phase*Math.PI*.5)
   a.position.set(o.x+.19*f,.024,o.z-4.82+.075*Math.cos(phase*Math.PI))
   a.rotation.set(0,.21*Math.sin(t*.73)+strength*.39*(side%2?1:-1),0)
   dance(a,phase*.682,side)
   const p=a.children[0]
   p.position.y*=relax?.34:.85
   p.position.y+=strength*.245
   p.rotation.z*=.7+strength
   if(relax){
     for(const j of [2,4])p.children[j].rotation.z*=.57
   }
   // Keep the stage and the entire ring clear of the aisle, with a slow drift at phrase boundaries.
   const appear=T.MathUtils.smoothstep(t,0,4),out=T.MathUtils.smoothstep(t,192,205)
   const aspect=camera.aspect
   const portrait=Math.max(0,1.16/aspect-1)
   const back=(1-appear)*1.75+out*2.14+portrait*1.82
   const lateral=.775*Math.sin(t*.135)+.365*Math.sin(t*.047)
   camera.fov=49.8+Math.min(19,portrait*15)+1.34*Math.sin(t*.073)
   camera.position.set(o.x+lateral,2.861+back*.317+Math.sin(t*.173)*.112,o.z+.925+back+.225*Math.cos(t*.166))
   camera.lookAt(o.x,1.31+.051*Math.sin(t*.32)+out*.38,o.z-5.19)
   if(seconds!==lastSecond||lastHits!==s.hits){
     lastSecond=seconds;lastHits=s.hits
     el('stat').textContent=s.score+' 分　'+mmss(seconds)+' / '+mmss(duration)
     button.classList.toggle('fade',seconds>=10&&t-guideTime>3)
   }
   cue.style.opacity=String(Math.min(1,Math.abs(flash)*2.2))
   cue.style.transform='translate(-50%,'+Math.round((Math.abs(flash)-1)*20)+'px)'
   flash=Math.sign(flash)*Math.max(0,Math.abs(flash)-dt*1.85)
   if(started&&song.ended){
     over=true
     stageLights.end()
     expire(duration+1)
     drum.hidden=cue.hidden=true
     const passed=s.hits>=Math.ceil(notes.length*.55)
     data.dance=Math.max(s.score,data.dance)
     award(Math.floor(s.hits/4))
     finish(passed?'南湖散场之前':'慢慢来，跟着光圈试一次', '踩中 '+s.hits+' / '+notes.length+'　正好 '+s.perfect+' 拍\n最高连击 '+s.best+'　得分 '+s.score+'\n个人最高 '+data.dance+' 分　金币 +'+Math.floor(s.hits/4))
   }
 }
 function destroy(){
   active=false
   song.pause()
   if(!over)stageLights.end()
   drum.remove();cue.remove();adjust.remove()
   act.classList.remove('onStage')
 }
 return {draw,note,pause,destroy}
}
