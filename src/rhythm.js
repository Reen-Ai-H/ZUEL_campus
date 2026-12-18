import score from './show.json' with {type:'json'}
export const {notes,duration,bpm,first}=score
export const beat=60/bpm
export const grace=.19
export function performanceScore(){
 const s={cursor:0,hits:0,miss:0,perfect:0,combo:0,best:0,score:0,last:-2,early:0}
 const expire=t=>{
  while(s.cursor<notes.length&&notes[s.cursor][0]+grace<t){
   s.cursor++;s.miss++;s.combo=0
  }
 }
 function tap(time){
   if(!Number.isFinite(time)||time-s.last<.14||s.cursor===notes.length)return
   expire(time)
   const hit=notes[s.cursor]
   if(!hit)return
   s.last=time
   const delta=time-hit[0]
   if(delta< -grace){
    s.combo=0
    s.early++
    return {good:false,delta}
   }
   const perfect=Math.abs(delta)<=.097
   s.hits++;s.cursor++;s.combo++
   if(perfect)s.perfect++
   s.best=Math.max(s.best,s.combo)
   s.score+=perfect?100:60
   return {good:true,perfect,delta}
 }
 return {s,tap,expire}
}
