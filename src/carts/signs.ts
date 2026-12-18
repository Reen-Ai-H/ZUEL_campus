import * as T from 'three'
import { ivory } from './model'
export type Dish = [string, number]
export interface Stall {
  id: string
  name: string
  color: string
  description: string
  trim: string
  style: 'charcoal' | 'canopy' | 'soda' | 'sea' | 'blossom' | 'bamboo' | 'hotpot' | 'grill'
  menu: Dish[]
}

// The kitchen is the only source for prices and orderable dishes.
function stall(
  id: string,
  name: string,
  color: string,
  trim: string,
  style: Stall['style'],
  description: string,
): Stall {
  return { id, name, color, trim, style, description, menu: [] }
}
export const stalls = [
  stall('jitui', '炭烤鸡腿', '#be3022', '#ffbd3a', 'charcoal', '蜂蜜刷上鸡皮，炭火烤到焦脆。'),
  stall('jianbing', '杂粮煎饼', '#eda226', '#84351c', 'canopy', '摊蛋、撒葱、夹薄脆，趁热卷起。'),
  stall('tea', '珍珠奶茶', '#179984', '#ffbe55', 'soda', '现煮黑糖珍珠，另有芒果冰沙。'),
  stall('youyu', '铁板鱿鱼', '#245293', '#f96646', 'sea', '整只鱿鱼压上铁板，撒一把孜然。'),
  stall('meihuagao', '红豆梅花糕', '#b83960', '#ffb8ad', 'blossom', '铜模烘出梅花，藏着热豆沙。'),
  stall('shengjian', '鲜肉生煎', '#21675b', '#ecb46a', 'bamboo', '金黄脆底，出锅前撒葱花和芝麻。'),
  stall('malatang', '麻辣烫', '#b72126', '#f7b62e', 'hotpot', '自选鲜蔬豆腐，红汤烫熟淋麻酱。'),
  stall('bbq', '羊肉串', '#146577', '#f39732', 'grill', '炭烤羊肉串，配孜然烤豆皮。'),
  stall('choudoufu', '臭豆腐', '#393346', '#ffd233', 'hotpot', '外酥里嫩，浇上蒜蓉辣汁。'),
  stall('danroubao', '蛋肉堡', '#f29a23', '#86291b', 'canopy', '鸡蛋裹肉馅，还能加芝士。'),
  stall('eyichi', '干锅鹅翅', '#873222', '#ffb139', 'bamboo', '香辣鹅翅，配土豆和洋葱。'),
  stall('jiangxiangbing', '酱香饼', '#a34721', '#ffba49', 'canopy', '层层薄饼刷酱，撒满葱花。'),
  stall('jijia', '铁板鸡架', '#a13e1b', '#fba339', 'charcoal', '洋葱垫底，铁板煎香鸡架。'),
  stall('lengmian', '烤冷面', '#ad2448', '#f7b443', 'sea', '鸡蛋冷面，包进火腿和洋葱。'),
  stall('oufen', '桂花藕粉', '#a55532', '#ffd369', 'blossom', '藕粉冲成琥珀色，撒一勺桂花。'),
  stall('shouzhuafan', '羊肉手抓饭', '#2d718f', '#f69e40', 'grill', '羊肉和胡萝卜焖进长粒米。'),
  stall('tiaopi', '烤苕皮', '#e06324', '#632e21', 'charcoal', '苕皮卷葱花，另有香辣豆干。'),
  stall('tudoupian', '酸辣土豆片', '#d8911a', '#863121', 'bamboo', '薄脆土豆片，拌上辣椒香醋。'),
]

export function artwork({ name, color, trim, menu, style, id }: Stall) {
  // One atlas, three surfaces: overhead fascia, enamel counter panel, price card.
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 512
  const g = sheet.getContext('2d')!
  const bg = new T.Color(color)
  const pale = 0.213 * bg.r + 0.715 * bg.g + 0.072 * bg.b > 0.355
  const ink = pale ? '#51230e' : ivory
  const brush = style === 'bamboo' || style === 'blossom' || style === 'sea'
  function rect(c: string, x: number, y: number, w: number, h: number) {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  function border(c: string, x: number, y: number, w: number, h: number, r: number, t: number) {
    g.lineWidth = t
    g.strokeStyle = c
    g.beginPath()
    g.roundRect(x, y, w, h, r)
    g.stroke()
  }
  function text(
    label: string,
    c: string,
    x: number,
    y: number,
    size: number,
    maxWidth: number,
    calligraphy = false,
  ) {
    g.fillStyle = c
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font =
      '900 ' +
      size +
      'px ' +
      (calligraphy ? '"KaiTi",' : '') +
      '"Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
    g.lineWidth = size * 0.013
    g.strokeStyle = c
    g.lineJoin = 'round'
    g.strokeText(label, x, y, maxWidth)
    g.fillText(label, x, y, maxWidth)
  }
  rect(color, 0, 0, 1024, 512)
  border(ink, 16, 15, 992, 226, 24, 5)
  border(trim, 26, 24, 972, 208, 18, 2)
  const title = name.length < 5 ? Array.from(name).join(' ') : name
  text(title, 'rgba(36,9,2,.28)', 518, 143, 173, 776, brush)
  text(title, ink, 514, 135, 173, 776, brush)
  for (const [x, characters] of [
    [76, '南湖'],
    [948, id === 'tea' ? '鲜饮' : '现做'],
  ] as const) {
    border(ink, x - 31, 61, 62, 134, 26, 4)
    text(characters[0], ink, x, 102, 46, 49)
    text(characters[1], ink, x, 157, 46, 49)
  }
  rect(ivory, 0, 256, 700, 256)
  const accent = pale ? ink : color
  border(accent, 11, 268, 678, 231, 16, 7)
  text('南 湖  ·  ' + (id === 'tea' ? '手 作 饮 品' : '风 味 小 吃'), accent, 350, 314, 39, 615)
  text(name, accent, 350, 421, 132, 575, brush)
  for (const x of [56, 645]) {
    rect(accent, x - 8, 309, 16, 8)
    rect(accent, x - 4, 305, 8, 16)
  }
  const blackboard = '#202d2d'
  rect(blackboard, 700, 256, 324, 256)
  border('#d7ac69', 710, 265, 304, 238, 8, 4)
  if (menu.length === 1) {
    text(menu[0][0], ivory, 862, 321, 54, 265)
    text('¥' + menu[0][1], '#ffd064', 859, 424, 127, 228)
  } else {
    menu.forEach(([dish, price], i) => {
      const y = 333 + 103 * i
      text(dish, ivory, 813, y, 47, 168)
      text('¥' + price, '#ffd064', 951, y, 51, 90)
    })
    rect('#d7ac69', 729, 382, 267, 2)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
