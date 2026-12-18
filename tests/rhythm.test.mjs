import {test} from 'node:test'
import assert from 'node:assert/strict'
import {performanceScore,notes,duration,grace} from '../src/rhythm.js'
test('全曲前后留白、休息段及可独立命中的时窗',()=>{
 assert.ok(notes.length===130&&notes[0][0]>2.5&&notes.at(-1)[0]<duration-7)
 const windows=notes.slice(1).map(([t],i)=>t-notes[i][0])
 assert.ok(Math.min(...windows)>2*grace)
 assert.ok(windows.filter(t=>t>3.5).length>=5)
})
test('漏拍、抢拍、连按、重新跟上与退出重开',()=>{
 const {s,tap,expire}=performanceScore()
 tap(notes[0][0]-.22)
 assert.equal(s.early,1)
 expire(notes[1][0]-.22)
 assert.equal(s.miss,1)
 assert.equal(tap(notes[1][0]+.131).perfect,false)
 assert.equal(tap(notes[1][0]+.145),undefined)
 assert.equal(s.score,60)
 expire(duration)
 assert.equal(s.miss,notes.length-1)
 const fresh=performanceScore()
 for(const [time] of notes)fresh.tap(time)
 assert.equal(fresh.s.perfect,notes.length)
 assert.equal(fresh.s.score,100*notes.length)
 assert.equal(fresh.tap(duration),undefined)
})
