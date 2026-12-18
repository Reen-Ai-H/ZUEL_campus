import {at,en} from './survey.ts'
import {counter} from './layout.ts'
import {plan} from './planner.js'

export const ownerDoor=s=>counter(s,-1.95)
export const local=(s,x,z)=>({x:s.x+x*Math.cos(s.r)+z*Math.sin(s.r),z:s.z-x*Math.sin(s.r)+z*Math.cos(s.r)})
const stops=[
 ['车棚','文泰车棚','两只猫 · 共享车',-22.9,-54,0],
 ['西苑','西苑小吃街','到摊车后面开张',-5,45,0],
 ['南湖','南湖音乐会','南湖绿道草地',-571.4,112,0],
 ['环校赛','小青环校赛','文泰楼外报名',-14.35,-35.28,1],
 ['滑索','高空滑索','文泰站出发',-20.32,-36.64,1],
 ['真茶屋','真茶屋','饮品 · 自己做一杯',-7.11,15.2,1],
 ['电竞峰','电竞峰 · 台球','杨国福旁上楼',11.11,4.98,1],
 ['手抓饭','新疆手抓饭','从柜台右手边进',-15.45,70.34,1],
 ['西苑站','西苑站','乘车前往南湖',22.46,.676,2],
 ['绿道站','南湖绿道站','返程 · 西苑',-534.805,46.442,2],
 ['九孔桥','九孔桥','晓南湖上',776,20,2],
 ['文泰楼','文泰楼','文南高速西端',-61,-43,2],
 ['文波钟楼','文波钟楼','九孔桥东岸',845,77,2],
 ['文澜楼','文澜楼','修身路南段',837,-69.7,2],
 ['文泉楼','文泉楼','云水湖南岸',-104,-423,2],
 ['图书馆','逸夫图书馆','五羊广场',79,-39,2],
 ['南湖绿道','南湖绿道','帐篷与草地',-559,90,2]
]
export function directory(fleet,plots,marker=null,stand){
 const s=stand||plots.find(b=>b.id==='lengmian')||plots.find(b=>b.key!=='shop')
 const list=stops.map(([key,title,hint,e,n,group])=>({
   key,title,hint,group,where:key==='西苑'&&s?ownerDoor(s):at(e,n)
 }))
 if(fleet.parked)list.unshift({key:'停车处',title:'我的车 '+fleet.parked.id,hint:fleet.parked.red?'免费小红':'小青',where:fleet.parked,group:0})
 if(marker)list.unshift({key:'标记',title:'我的标记',hint:'地图选点',where:marker,group:0})
 return list
}
export function distanceLine(p,a,b){
 const dx=b.x-a.x,dz=b.z-a.z
 const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)))
 return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)
}
// Narrow doors get continuous landing points because the metre grid does not fit inside them.
export function streetPath(key,p,d,fleet,plots,riding){
 const [e,n]=en(p)
 const inDiner=Math.abs(n-70.34)<.65&&e< -12.4&&e> -18.2
 const porch=at(-11.9,70.34)
 const indoor=key==='手抓饭'
 if(indoor&&inDiner)return [d]
 const path=plan(inDiner?porch:p,indoor?porch:d,fleet,plots,riding)
 if(!path.length)return path
 if(inDiner)path.unshift({...porch,straight:true})
 if(indoor){
    path.at(-1).straight=true
    if(!riding)path.push(d)
 }
 return path
}
