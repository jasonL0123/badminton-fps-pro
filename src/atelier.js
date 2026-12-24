// Appearance names and sRGB swatches. Zero always selects the tournament model.
export const dyes=[0xd4ff17,0x31ddeb,0xff8041]
// 10 racket paint finishes inspired by flagship tournament series (original names).
export const threads=[0x193938,0xd22c32,0x07899d,0x7f45dc,0xef8a0b,0x1f9d63,0x3d8ee8,0xc9a227,0xe9eef7,0xf078b4]
export const cuffs=[0x142137,0xed3d30,0x17c7c0,0x9b61f5,0xf59c16,0x27b66d,0x3b82f6,0xf472b6,0x8c3a4f,0xd4b25a]
export const racketBases=[0x1f5fae,0x119ba6,0x9e312b,0x7c4fc0,0x2c8a62,0xc2571f,0xb9c3d6,0x4b5563,0xd7dce6,0x1f2433]
export const sparks=[0xeaffff,0xff4635,0x4de8ff,0xffbf35,0x233648,0xffd34d,0xb36bff,0x9df2ff,0xff7ac8,0x7dffb0]
export const catalog={
 suit:{label:'球衣',names:['主场','赤羽','潮汐','夜隼','流金','青松','云白','樱夜','幽蓝','墨曜'],colors:cuffs,desc:'球衣、短裤、鞋饰与第一视角护腕联动'},
 skin:{label:'球拍',names:['湛蓝·均衡','青岚·疾风','赤焰·重锋','幽紫·细弦','翠影·轻羽','炽金·裂空','霜白·穿云','玄铁·磐石','银翼·霜刃','墨曜·星轨'],colors:racketBases,desc:'高端拍风格涂装（原创名称）与拍框性能，拍速与手感随型号变化'},
 bird:{label:'羽毛球',names:['赛场白','朱红','青岚','紫电','琥珀','翠羽','冰蓝','夜金','霜白','桃夭'],colors:threads,desc:'彩色球头环与羽裙扎线，白色羽片保持清晰'},
 fx:{label:'击球特效',names:['羽尘','焰弧','冰棱','星芒','关闭','爆裂','漩涡','雷光','花雨','虹环'],colors:sparks,desc:'触球后短暂出现，只在本机显示'} }
// Opponent faces +Z. Positions are contact coordinates relative to the feet in metres.
export const demos=[
 {name:'正手平抽',kind:'drive',x:-.46,y:1.46,z:.86,rise:.18},
 {name:'反手挑球',kind:'lift',x:.59,y:.62,z:.82,rise:1.02,back:true},
 {name:'网前扑球',kind:'kill',x:-.36,y:1.92,z:.71,rise:-.48},
 {name:'起跳杀球',kind:'jump',x:-.29,y:2.73,z:.48,rise:-.5},
 {name:'鱼跃救球',kind:'dive',x:-.39,y:.34,z:1.48,rise:.62},
 {name:'正手长发',kind:'serve',x:-.08,y:1.1,z:.73,rise:1.18},
 {name:'反手短发',kind:'serve',x:-.08,y:1.1,z:.73,rise:.28,back:true},
 {name:'正手高远',kind:'clear',x:-.42,y:2.46,z:.52,rise:1.04},
 {name:'后场劈吊',kind:'drop',x:-.44,y:2.31,z:.54,rise:-.19},
 {name:'正手杀球',kind:'smash',x:-.32,y:2.49,z:.52,rise:-.52},
 {name:'反手挡杀',kind:'block',x:.52,y:.77,z:.86,rise:.52,back:true},
 {name:'网前轻搓',kind:'net',x:-.46,y:1.31,z:.92,rise:.27},
 {name:'极限反手',kind:'clear',x:1.16,y:2.34,z:.38,rise:1.06,back:true},
 {name:'反手高远',kind:'clear',x:.74,y:2.18,z:.62,rise:1.18,back:true},
 {name:'正手推球',kind:'drive',x:-.38,y:1.34,z:1.02,rise:.14},
 {name:'接杀平挡',kind:'block',x:.48,y:.92,z:.78,rise:.46,back:true},
 {name:'网前勾对角',kind:'net',x:-.62,y:1.12,z:1.06,rise:.22,back:true},
 {name:'平抽变线',kind:'drive',x:-.56,y:1.52,z:.68,rise:.06},
 {name:'后场蹬跳转体',kind:'jump',x:-.34,y:2.79,z:.56,rise:-.54}]
export const swatch=n=>'#'+n.toString(16).padStart(6,'0')
export const artIndex=(o,plain=false)=>{const player=Math.max(0,Math.min(9,o.player|0));return player+10*o.main+(plain?0:100*(o.skin||0)+300*(o.suit||0))}
