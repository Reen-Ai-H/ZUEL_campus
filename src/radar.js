import { campusBuildings, campusRoads, layers, en, nine } from './survey.ts'
import { course, position, stops } from './course.js'
export function radar(canvas) {
  const map = document.createElement('canvas')
  map.width = 2000
  map.height = 1200
  const c = map.getContext('2d'),
    d = canvas.getContext('2d')
  c.translate(750, 690)
  c.scale(1, -1)
  c.fillStyle = '#305b51'
  c.fillRect(-750, -510, 2000, 1200)
  function trace(g, pts) {
    g.beginPath()
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  }
  c.fillStyle = '#336b8c'
  for (const s of layers.water) {
    trace(c, s.poly)
    c.fill()
  }
  c.fillStyle = '#839491'
  for (const b of campusBuildings) {
    trace(c, b.poly)
    c.fill()
  }
  c.strokeStyle = '#c5cebb'
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const r of [...campusRoads, nine]) {
    trace(c, r.pts)
    c.lineWidth = Math.max(2, r.width)
    c.stroke()
  }
  const route = document.createElement('canvas')
  route.width = 2000
  route.height = 1200
  const g = route.getContext('2d')
  g.drawImage(map, 0, 0)
  g.translate(750, 690)
  g.scale(1, -1)
  g.strokeStyle = '#ffbd43'
  g.lineWidth = 6
  g.lineJoin = 'round'
  trace(g, course)
  g.stroke()
  for (const [m] of stops) {
    const [x, y] = en(position(m))
    g.beginPath()
    g.arc(x, y, 7, 0, 7)
    g.fillStyle = 'white'
    g.fill()
  }
  return (p, yaw, race, legs=[],parked=null) => {
    const [x, y] = en(p),
      range = race ? 174 : 94
    d.fillStyle = '#234441'
    d.fillRect(0, 0, 300, 300)
    d.drawImage(race ? route : map, 750 + x - range, 690 - y - range, 2 * range, 2 * range, 0, 0, 300, 300)
    const point=q=>[150+(q.z-p.z)*150/range,150-(q.x-p.x)*150/range]
    if(!race&&legs.length){
       trace(d,[p,...legs].map(point))
       d.lineJoin='round';d.strokeStyle='#26524f';d.lineWidth=11;d.stroke()
       d.strokeStyle='#ffd16d';d.lineWidth=6;d.stroke()
    }
    if(parked){
      const [px,py]=point(parked)
      d.beginPath();d.arc(px,py,11,0,Math.PI*2);d.fillStyle=parked.red?'#fa5765':'#43f8e1';d.fill();d.strokeStyle='#103230';d.lineWidth=4;d.stroke()
    }
    d.textAlign = 'center'
    d.font = 'bold 21px Microsoft YaHei'
    d.fillStyle = '#f4ead9'
    for (const [e, n, name] of [
      [-5, 72, '西苑'],
      [-26, -45, '文泰'],
      [23, 1, '站'],[-533,47,'站'],
      [855, 85, '文波'],
      [860, -72, '文澜'],
      [-574, 112, '♫'],
      [775, 20, '九孔桥'],
      [78, -100, '图书馆'],
      [-91, 45, '易乐源'],
    ]) {
      const a = 150 + ((e - x) * 150) / range,
        b = 150 + ((y - n) * 150) / range
      if (Math.hypot(a - 150, b - 150) < 135) {
        d.strokeStyle = '#142f35'
        d.lineWidth = 5
        d.strokeText(name, a, b)
        d.fillText(name, a, b)
      }
    }
    d.save()
    d.translate(150, 150)
    d.rotate(-yaw - Math.PI / 2)
    trace(d, [
      [0, -22],
      [-15, 17],
      [0, 11],
      [15, 17],
      [0, -22],
    ])
    d.strokeStyle = '#142827'
    d.lineWidth = 6
    d.stroke()
    d.fillStyle = '#ffbd52'
    d.fill()
    d.restore()
  }
}
