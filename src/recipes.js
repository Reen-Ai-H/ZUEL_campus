// Each row names a real item from the matching cart, with its own prep, seasoning and plating.
/** @type {Record<string, [string, string, string, string, string, string, number, string]>} */
const dishes={
 lengmian:['烤冷面','iron','面皮','鸡蛋','香菜','辣酱',8,'#dbac56'],
 jianbing:['杂粮煎饼','iron','杂粮糊','鸡蛋','薄脆','辣酱',8,'#d9ad62'],
 bbq:['羊肉串','grill','羊肉串','油刷','孜然','辣椒面',12,'#a95532'],
 tea:['珍珠奶茶','tea','红茶','鲜奶','珍珠','糖浆',10,'#c48346'],
 jitui:['炭烤鸡腿','grill','鸡腿','蜜汁','芝麻','辣椒面',9,'#c97a43'],
 youyu:['铁板鱿鱼','iron','鱿鱼','洋葱','香菜','辣酱',15,'#c36b53'],
 meihuagao:['红豆梅花糕','bake','米浆','豆沙','桂花','糖霜',6,'#e1a85d'],
 shengjian:['鲜肉生煎','bake','生煎包','清水','葱花','辣油',10,'#f2ce92'],
 malatang:['麻辣烫','pot','豆腐','青菜','香菜','辣油',15,'#da884a'],
 choudoufu:['臭豆腐','fry','豆腐','蒜汁','葱花','辣酱',10,'#776055'],
 danroubao:['蛋肉堡','bake','鸡蛋','肉馅','芝士','辣酱',7,'#edb44e'],
 eyichi:['干锅鹅翅','pot','鹅翅','土豆','洋葱','辣油',32,'#ac552b'],
 jiangxiangbing:['酱香饼','iron','饼皮','酱料','芝麻','辣酱',6,'#d98938'],
 jijia:['铁板鸡架','iron','鸡架','洋葱','香菜','辣酱',15,'#c98148'],
 oufen:['桂花藕粉','brew','藕粉','热水','桂花','糖浆',7,'#b9713e'],
 shouzhuafan:['羊肉手抓饭','pot','大米','羊肉','胡萝卜','辣酱',20,'#e8b975'],
 tiaopi:['烤苕皮','grill','苕皮','酱料','葱花','辣酱',7,'#d27e39'],
 tudoupian:['酸辣土豆片','fry','土豆片','香醋','葱花','辣椒面',8,'#e1a14d']
}
const stations={
 iron:['铁板','翻面','装盒','煎制',3.1,2.8],
 grill:['烤架','转串','装袋','炭烤',3.7,3],
 pot:['汤锅','捞出','盛碗','焖煮',5.4,0],
 fry:['油锅','沥油','装碗','炸制',4.5,0],
 bake:['煎炉','揭盖','装袋','焖熟',5,0],
 tea:['雪克杯','摇匀','封杯','调制',0,0],
 brew:['冲调碗','搅匀','加盖','冲调',1.6,0]
}
export const recipes=Object.fromEntries(Object.entries(dishes).map(([id,[dish,style,base,pair,herb,spice,price,color]])=>{
 const [vessel,tool,pack,method,first,second]=stations[style]
 return [id,{id,dish,style,base,pair,herb,spice,price,color,vessel,tool:style==='grill'&&id!=='bbq'?'翻烤':id==='shouzhuafan'?'拌饭':tool,pack,method,first,second,
  sweet:['tea','oufen','meihuagao'].includes(id),
  hot:!['tea','oufen'].includes(id),cost:Math.max(2,Math.round(price*.35))}]
}))
export function customer(recipe,serial,level,reputation){
 const {sweet,herb,dish,pair,id}=recipe
 const i=serial%8
 const dose=[1,0,2,1,2,0,1,1][i],garnish=[false,true,true,true,false,false,true,false][i]
 const flavour=(sweet?['无糖','半糖','全糖']:['不辣','微辣','中辣'])[dose]
 const words=[ '老板，来一份','赶晚课，想吃','今天加完社团，来份','老板，还是老样子！','给室友带份','刚下课，想吃','闻着就香，来份','明天考试，来份' ]
 const ask=id==='tea'?['老板，来杯','今天想喝','给室友带杯','下课啦，想喝'][i%4]:words[i]
 const order=ask+(id==='tea'?'奶茶':dish)+'，'+(pair==='鸡蛋'?'加蛋，':'')+flavour+'，'+(garnish?'要':'不要')+herb+'。'
 return {serial,dose,garnish,flavour,order,patience:(serial===0?115:78)+level*6+(reputation>85?8:0)}
}
