import { trades } from './survey.ts'
const cream = '#fff1c8'
export const shopRows = [
  ['呆呆鹅干锅', '#a9331f', cream, '干 锅 · 香 辣', 2],
  ['思碗面', '#fbebc8', '#824421', '面 食  ·  米 粉', 1],
  ['香满楼', '#b3331e', '#ffefb4', '家 常 菜', 0],
  ['蜜雪冰城', '#dd1d2b', cream, '冰 淇 淋 与 茶', 0],
  ['手抓饭', '#136059', '#ffe097', '新 疆 风 味    ·    大 锅 现 做', 1],
  ['大猫糕点', '#ffdc91', '#9e2d23', '红 豆  ·  芝 麻', 2],
  ['古茗', '#f5efdb', '#212c2b', 'GOOD ME', 0],
  ['一碗豆花', '#813e31', cream, '手 工 石 磨', 1],
  ['梅花糕', '#e8b566', '#7c2c18', '每 日 鲜 烤', 2],
  ['1点点', '#276844', cream, '鲜 茶', 0],
  ['爷爷不泡茶', '#f3e4c2', '#884322', 'NOYEYENOTEA', 2],
  ['优优广味养生鸡煲', '#822e22', cream, '广 东 风 味', 1],
  ['临榆炸鸡腿', '#b52416', '#ffe592', '炸 鸡 腿  ·  小 酥 肉', 0],
  ['酱肉大饼', '#d58727', '#612819', '现 烤 现 卖', 2],
  ['鸡柳大人', '#f8be30', '#98251e', '鲜 炸 鸡 柳', 0],
  ['真不孬', '#704431', '#ffe098', '手 工 糯 米', 2],
  ['浙里辣', '#aa251f', cream, '香 辣   ·   微 辣', 1],
  ['袁星驰蛋肉堡', '#297673', cream, '鸡 蛋  ·  鲜 肉', 0],
] as const
export const upperSigns = new Map([
  [7, '四个朋友·自助棋牌'],
  [13, '康爱口腔门诊部'],
  [14, '有壹手推拿'],
  [15, '沐拾年电竞'],
  [9, '一品夹馍'],
  [8, '陈文鼎·珍珠奶茶'],
  [11, '阿娟火烧铺'],
  [12, '李吨吨饮料厂'],
  [16, '电竞蜂网咖'],
])
export const layouts = [
  [-31, -25, 3],
  [-25, -19.8, 2],
  [-16.8, -10.1, 4],
  [-10.1, -3.5, 3],
  [-3.5, 3.5, 2],
  [3.5, 9, 4],
  [12.2, 19, 3],
  [19, 25.4, 2],
  [25.4, 31.2, 3],
]

// 经营区内东侧铺面整排旋转了半圈。检索镜头和建模共用门头数据。
export const centralShops = trades.filter((s) => s.side.length === 1 && s.y >= 38 && s.y <= 100)
export function storefront(name: string) {
  const i = shopRows.findIndex(([title], i) => title === name || upperSigns.get(i) === name)
  if (i < 0) return
  const [a, b] = layouts[i % layouts.length]
  const sign = i < layouts.length ? 1 : -1
  return { n: 69 + sign * (a + b) * 0.5, e: -5.5 - sign * 8, aim: upperSigns.get(i) === name ? 4.71 : 3.07 }
}
