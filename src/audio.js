import clips from './soundscape.json' with {type:'json'}
import {en} from './survey.ts'
export function soundscape(song){
 let ctx,master,buffer,muted=false,loops={},level=0,last=-1
 const url='./soundscape.mp3'
 const btn=document.createElement('button')
 btn.id='sound';btn.title='环境声与音乐 · B';btn.textContent='声音 开'
 document.querySelector('#right .glass:last-child').prepend(btn)
 function mute(){
   muted=!muted;btn.textContent=muted?'声音 关':'声音 开'
   if(master)master.gain.setTargetAtTime(muted?0:.86,ctx.currentTime,.03)
   else song.muted=muted
 }
 btn.onclick=mute
 function clip(name,volume,loop=false,rate=1){
  if(!buffer||!clips[name])return
  const [start,duration]=clips[name]
  const track=ctx.createBufferSource(),gain=ctx.createGain()
  gain.gain.value=volume
  track.buffer=buffer;track.playbackRate.value=rate
  track.connect(gain).connect(master)
  track.loop=loop
  if(loop){
    track.loopStart=start;track.loopEnd=start+duration
    track.start(0,start)
    loops[name]={gain:gain.gain,track}
  }else track.start(0,start,duration)
 }
 function fx(name){
  const key=({order:'turn',drop:'turn',warn:'pick',bin:'pack',serve:'till',brake:'pack'})[name]||name
  clip(key,({warn:.16,order:.22,till:.44,ring:.28,turn:.34,tea:.37,crack:.35,pick:.27})[name]||.32,false,name==='warn'?.68:.96+Math.random()*.08)
 }
 async function unlock(){
  if(ctx){if(ctx.state==='suspended'&&!document.hidden)void ctx.resume();return}
  if(!window.AudioContext)return
  try{
    ctx=new AudioContext({latencyHint:'interactive'})
    master=ctx.createGain();master.gain.value=muted?0:.86
    master.connect(ctx.destination)
    ctx.createMediaElementSource(song).connect(master)
    song.muted=false
    await ctx.resume()
    buffer=await ctx.decodeAudioData(await (await fetch(url)).arrayBuffer())
    if(performance.now()<45000)clip('school',.18)
    for(const k of ['street','night','birds','crowd','walk','roll','fire'])clip(k,0,true)
  }catch{btn.title='环境声载入失败，可继续游玩'}
 }
 window.addEventListener('pointerdown',unlock,true)
 window.addEventListener('keydown',ev=>{
   void unlock()
   if(ev.code==='KeyB'&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&!(ev.target instanceof HTMLInputElement))mute()
 },true)
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)void ctx.suspend()
  else void ctx.resume()
 })
 function mix(g,mode,speed,hot,paused){
   if(!buffer||ctx.currentTime-last<.075)return
   last=ctx.currentTime
   const [e,n]=en(g.player)
   const market=mode==='shop'||mode==='pool'||mode==='stall'?1:Math.min(1,Math.max(0,1-Math.max(0,Math.abs(e)-13)/32))*Math.min(1,Math.max(0,(n+18)/26))
   const walking=!mode&&g.walking&&[...g.keys].some(k=>/Key[WASD]|Arrow/.test(k))
   level=paused?0:mode==='dance'?.085:g.walking?1:.53
   const volumes={street:.28*market,night:g.night?.12:0,birds:g.night?0:.165*(1-market),crowd:market*.15+(!market&&n> -70&&e>-80&&e<80?.155:0),
    walk:walking?.18:0,roll:Math.min(.21,speed*.023),fire:hot?.44:0}
   for(const [key,v]of Object.entries(volumes))loops[key]?.gain.setTargetAtTime(v*level,last,key==='walk'?.05:key==='fire'?.14:.42)
   if(loops.roll)loops.roll.track.playbackRate.setTargetAtTime(.72+speed*.041,last,.14)
 }
 function pulse(perfect,combo){
   if(!buffer||!master)return
   clip('turn',perfect?.095:.055,false,perfect?1.6:1.31)
   if(combo&&combo%12===0)clip('crowd',.16,false,1.23)
 }
 // Electric traction harmonics, and a soft two-note departure/arrival signal.
 function motor(){
   if(!ctx||!master)return {stop(){},speed(){},bell(){}}
   const voices=[1,2.016,4.017].map(ratio=>{
     const o=ctx.createOscillator(),g=ctx.createGain()
     g.gain.value=0;o.connect(g).connect(master);o.start()
     o.onended=()=>{o.disconnect();g.disconnect()}
     return {o,g,ratio}
   })
   let time=0
   return {
     speed(mps,held){
       const now=ctx.currentTime
       if(now-time<.044&&!held)return
       time=now
       for(const {o,g,ratio}of voices){
         o.frequency.setTargetAtTime((57+8.63*mps)*ratio,now,.076)
         g.gain.setTargetAtTime(held?0:(.006+.026*Math.min(1,mps*.235))/ratio,now,.141)
       }
     },
     bell(){
       for(const [i,hz]of [783.99,587.33].entries()){
          const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.18
          o.frequency.value=hz
          g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.037,t+.014)
          g.gain.exponentialRampToValueAtTime(.0001,t+.56)
          o.connect(g).connect(master);o.start(t);o.stop(t+.59)
          o.onended=()=>{o.disconnect();g.disconnect()}
       }
     },
     stop(){for(const {o,g}of voices){g.gain.setTargetAtTime(0,ctx.currentTime,.064);o.stop(ctx.currentTime+.342)}}
   }
 }
 function chime(combo){
   if(!ctx||!master)return
   const now=ctx.currentTime,hz=[659.25,783.99,987.77,1174.66][(combo-1)%4]
   for(const ratio of [1,2.003]){
     const osc=ctx.createOscillator(),envelope=ctx.createGain()
     osc.type='sine'
     osc.frequency.value=hz*ratio
     envelope.gain.setValueAtTime(.0001,now)
     envelope.gain.exponentialRampToValueAtTime(ratio===1?.047:.009,now+.006)
     envelope.gain.exponentialRampToValueAtTime(.0001,now+.19)
     osc.connect(envelope).connect(master)
     osc.start(now);osc.stop(now+.207)
     osc.onended=()=>{osc.disconnect();envelope.disconnect()}
   }
 }
 function pool(name,velocity){
   if(!ctx||!master)return
   const pitch=name==='strike'?764:name==='rail'?197:123
   for(const n of [1,1.849,2.48]){
     const t=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain()
     const v=name==='pocket'?.064:Math.min(.085,.028*velocity+.022)
     osc.type=n===1?'sine':'triangle'
     osc.frequency.value=pitch*n
     osc.frequency.exponentialRampToValueAtTime(pitch*n*.72,t+.084)
     gain.gain.setValueAtTime(v/n,t)
     gain.gain.exponentialRampToValueAtTime(.0001,t+(name==='pocket'?.204:.046))
     osc.connect(gain).connect(master)
     osc.start(t);osc.stop(t+.257);osc.onended=()=>{osc.disconnect();gain.disconnect()}
   }
 }
 return {fx,mix,mute,pulse,chime,pool,motor,get context(){return ctx}}
}
