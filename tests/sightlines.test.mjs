import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {throughRow,returnViews} from '../src/market/sightlines.js'

test('街口到后巷的直线必须能通过通道的两端，留出檐边余量',()=>{
 for(const [a,b] of [[-19.8,-16.8],[9,12.2]]){
  const x=(a+b)*.5
  for(const z of [-6,0,6,7.97])assert.ok(throughRow(x,z,a,b))
  assert.equal(throughRow(x+13,0,a,b),false)
  for(let z=-8;z<7;z+=.47)for(let t=0;t<=1;t+=.11){
   const near=a+t*(b-a),far=b-t*(b-a)
   const start=near-(far-near)*(7.954-z)/(15.633-7.954)
   assert.ok(throughRow(start,z,a,b))
  }
 }
})
test('四处岔路正看、斜看、转向均保留可见的住宅和店面',()=>{
 const camera=new T.PerspectiveCamera(62,16/9,.09,3600),seen={}
 for(const side of [-1,1])for(const c of [-18.3,10.6]){
   const x=-side*c
   for(const z of [0,6.111,8.494,15.874,17.441])for(const dx of [-1.166,0,1.263]){
    camera.position.set(x+dx,1.59,side*z)
    camera.lookAt(x,1.23,side*20.8)
    returnViews(camera,seen)
    assert.ok(side===1?seen.east:seen.west)
   }
 }
 camera.position.set(0,1.59,0);camera.lookAt(27,1.76,0)
 returnViews(camera,seen)
 assert.deepEqual(seen,{east:false,west:false})
})
