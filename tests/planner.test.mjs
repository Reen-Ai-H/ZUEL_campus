import test from 'node:test'
import assert from 'node:assert/strict'
import {plan} from '../src/planner.js'
import {directory,streetPath} from '../src/destinations.js'
import {at,en} from '../src/survey.ts'
import {initial,diner,length,blocked} from '../src/layout.ts'
import {clearRay,Furniture,fleetBarrier} from '../src/mobility.ts'

function mock(){
 const plots=[...initial,diner]
 const props=new Furniture(),bikes=[]
 const fleet={props,bikes,cats:[],walkObstacle:p=>props.hits(p,.303),barrier:fleetBarrier(()=>plots,props,bikes)}
 return {plots,fleet}
}
function trace(a,route,fleet){
 assert.ok(route.length&&route.length<300)
 for(const b of route){
   assert.ok(clearRay(a,b,fleet.barrier,.234),en(a)+' -> '+en(b))
   a=b
 }
 return a
}
test('Route past the gates, along the street, into and back out of the rice shop',()=>{
 const {fleet,plots}=mock()
 let p=at(-16.2,-54)
 const entries=directory(fleet,plots)
 for(const key of ['真茶屋','电竞峰','手抓饭','真茶屋','西苑站']){
   const end=entries.find(o=>o.key===key).where
   p=trace(p,streetPath(key,p,end,fleet,plots,false),fleet)
   assert.ok(length(p,end)<.1)
 }
})
test('Landmarks remain connected across both lakes',()=>{
 const {fleet,plots}=mock()
 let p=at(-61,-43)
 const entries=directory(fleet,plots)
 for(const key of ['九孔桥','文波钟楼','文澜楼','图书馆','文泉楼','南湖绿道']){
   const end=entries.find(o=>o.key===key).where
   p=trace(p,plan(p,end,fleet,plots),fleet)
   assert.ok(length(p,end)<1.11)
 }
})
test('Replanning after a change in parking leaves the previous result intact',()=>{
 const {fleet,plots}=mock()
 const a=at(-169,-15.5),b=at(-104,-15.5)
 const empty=plan(a,b,fleet,plots)
 const before=JSON.stringify(empty)
 trace(a,empty,fleet)
 fleet.bikes.push({...at(-136,-15.5),yaw:Math.PI/2,owner:''})
 fleet.props.add(at(-134,-15.5),.332)
 const path=plan(a,b,fleet,plots)
 assert.notDeepEqual(empty,path)
 trace(a,path,fleet)
 assert.equal(JSON.stringify(empty),before)
})
test('Markers beyond the world and in deep water cannot claim a route',()=>{
 const {fleet,plots}=mock()
 for(const end of [at(70000,59000),at(790,170)]){
   assert.equal(blocked(end,plots,.31),true)
   assert.deepEqual(plan(at(-16.2,-54),end,fleet,plots),[])
 }
})
