import {layout,viewport,FramePacer,FrameGate} from './screen.js'
import {responseRate} from './tracking.js'
import {canIntercept,team} from './doubles.js'
import {detectTouch,touchControls} from './mobile.js'
import {connect,defaultServer} from './online.js'
import {Remote} from './sync.js'
import {weekly,challenge,guidance,bestOf} from './formats.js'
import {actionFor,codeFor,combo,controlsHelp,label,lessonKeys,movementHelp,restoreFootwork,rebind,restoreBindings,slots} from './controls.js'
import {contactNow,fineStep,inReach,lateWindow,stroke} from './rules.js'
import {armed,axis,fault,margin,signatures,specialAction,cutActive,rate} from './tactics.js'
import {extra,names,validSkin,acquire,safe} from './interface.js'
import {Match,target,players,shots,rackets,kit,caps,modes} from './game.js'
import {Replay} from './replay.js'
import {step,clamp} from './flight.js'
import {createView} from './view.js'
import {createAudio} from './audio.js'
import {opening,hideIntro} from './opening.js'
import still from './art/shuttle.png'
import {mount,detach,command} from './studio.js'
import {catalog} from './atelier.js'
import {squad,workshop,afterAction,pointWork,staminaHud,breakdown,pointReason} from './presentation.js'
import {tired,profiles} from './endurance.js'
import title from './title.ttf'

const $=s=>document.querySelector(s),el=id=>document.getElementById(id)
const text=(id,v)=>{const a=el(id);if(a.textContent!==String(v))a.textContent=v}
const html=(id,v)=>{const a=el(id);if(a.dataset.content!==v){a.innerHTML=v;a.dataset.content=v}}
const show=(id,v)=>el(id).hidden=!v
const ui=el('overlay'),section=$('section'),court=el('court'),audio=createAudio()
const face=new FontFace('Barlow','url('+title+')')
document.fonts.add(face);face.load()


const dataKey='aerostrike-v2-manual'
let old={}
try{old=JSON.parse(localStorage.getItem(dataKey)||localStorage.getItem('aerostrike-v2'))||{}}catch{}
// 默认出战角色为最普通的「你」（现为第 10 位）；旧版本存档首次升级时迁移一次。
let migrateYou=false
if(old.opt&&!old.opt.defaultYou){old.opt={...old.opt,player:9};migrateYou=true}
else if(old.opt&&!old.opt.rolesV2){
  const gears=Array.isArray(old.opt.gears)?old.opt.gears.slice():null
  old.opt={...old.opt,player:old.opt.player===8?9:old.opt.player}
  if(gears&&gears.length===9)old.opt.gears=[...gears.slice(0,8),null,gears[8]]
  migrateYou=true
}
const opt={touch:detectTouch(),autoRun:true,beginnerTime:true,level:0,goal:5,player:9,rival:1,main:0,reserve:1,skin:0,bird:0,suit:0,fx:0,binds:{},feint:false,crowd:.64,cue:.78,motion:matchMedia('(prefers-reduced-motion:reduce)').matches?0:.74,
  cinema:true,help:true,sfx:.9,music:.5,trail:true,quality:1,fps:60,fov:78,sens:1,defaultYou:1,rolesV2:1,...old.opt}
delete opt.assist
// 2.4 stored the low mobile preset even when the user never opened settings.
if(opt.touch&&!opt.adaptiveQuality&&opt.quality===0)opt.quality=1
opt.adaptiveQuality=true
if(![0,1,2].includes(opt.quality))opt.quality=1
if(![30,60,90,120].includes(opt.fps))opt.fps=60
const movementModes={fine:'松键微调',auto:'自动跑位',manual:'纯手动'}
opt.footwork=restoreFootwork(opt)
opt.footworkVersion=1
function movementKeys(m){
 if(opt.touch)return touch.tick(m)
 m.keys.auto=opt.footwork==='auto'
 m.keys.fine=opt.footwork==='fine'
}
if(new URLSearchParams(location.search).has('touch'))opt.touch=new URLSearchParams(location.search).get('touch')!=='0'
if(!opt.manualVersion)opt.fov=Math.max(78,opt.fov)
opt.fov=Number.isFinite(opt.fov)?clamp(opt.fov,60,92):78
for(const [k,lo,hi,defaultValue] of [['mapScale',.7,1.75,1.15],['mapOpacity',.25,1,.94]]){
 opt[k]=Number.isFinite(opt[k])?clamp(opt[k],lo,hi):defaultValue
}
opt.manualVersion=1
opt.binds=restoreBindings(opt.binds)
const key=id=>label(opt,id)
const usingFocus=()=>!!game?.keys[codeFor(opt,'KeyG')]
let notice=''
const rec={items:[],book:{},stamps:[],quick:0,online:0,games:0,wins:0,speed:0,best:0,tours:0,perfect:0,...old.rec}
for(const [k,list] of Object.entries(catalog))if(!Number.isInteger(opt[k])||!list.names[opt[k]])opt[k]=0
opt.skin=0;opt.player=clamp(opt.player|0,0,9);opt.rival=clamp(opt.rival|0,0,8)
// 每位球员拥有固定专属球衣与球拍；切换到某位球员时自动换上他的装备，工坊改动只记在该球员名下。
// 第 9 位「球员8」固定墨曜球衣与墨曜·星轨拍；第 10 位「你」最普通，固定主场与 0 号拍。
const fixedRoleGear=i=>i<8?{main:i,reserve:i?0:1,suit:i}:i===8?{main:9,reserve:0,suit:9}:{main:0,reserve:1,suit:0}
if(!Array.isArray(opt.gears))opt.gears=[]
for(let i=0;i<10;i++){
  const d=fixedRoleGear(i),g=opt.gears[i]
  const main=g&&Number.isInteger(g.main)&&g.main>=0&&g.main<10?g.main:d.main
  let reserve=g&&Number.isInteger(g.reserve)&&g.reserve>=0&&g.reserve<10?g.reserve:d.reserve
  const suit=g&&Number.isInteger(g.suit)&&g.suit>=0&&g.suit<10?g.suit:d.suit
  if(reserve===main)reserve=main===1?0:1
  opt.gears[i]={main,reserve,suit}
}
const gearSync=()=>{
  const g=opt.gears[opt.player]
  opt.main=g.main;opt.reserve=g.reserve;opt.suit=g.suit
  if(opt.main>0&&!rec.items.includes(opt.main))rec.items.push(opt.main)
}
const gearStore=()=>{opt.gears[opt.player]={main:opt.main,reserve:opt.reserve,suit:opt.suit}}
gearSync()
let tab='suit',draft={},wearFrom='',lastBreath=-5
const rendered=()=>tryOn?{...opt,...draft,plain:false}:opt
const save=()=>{try{localStorage.setItem(dataKey,JSON.stringify({opt,rec}))}catch{}}
if(migrateYou)save()
function updateMapSettings(){
 const root=document.documentElement.style
 root.setProperty('--map-size',String(opt.mapScale))
 root.setProperty('--map-alpha',String(opt.mapOpacity))
 const sample=el('mapSample')
 if(!sample)return
 const m=game?.plan?game:{p:{x:-.95,z:4.1},a:{x:.72,z:-3.4},plan:{x:.78,z:2.25},incoming:true,flight:{},ball:{x:.58,z:.74}}
 map(m,sample.getContext('2d'))
}
const sync=()=>{
  updateMapSettings()
  const b=players[opt.rival]
  text('level',b.name+' · '+names[opt.level]);text('goal',opt.goal+' 分局')
  audio.volumes(opt.sfx,opt.music,opt.crowd,opt.cue)
}
sync()
opening(el('menu'),opt,audio,save)
let game=null,view=null,pane='',scene='menu',stage=0,prev='',last=performance.now(),debt=0,slow=0,transit=false
let pageIndex=0
let hideTime=0,flash=0,pressed='',heldSince=0,source='',earlyTap=null
let net,room,seat=0,serverError='',netStatus=0,controlsAt=0,preview=0,week=weekly(),bind='',tryOn=false
const invited=new URLSearchParams(location.hash.slice(1))
const androidRoomUrl=()=>globalThis.AndroidRoom?.localUrl?.()||''
let code=invited.get('room')||'',endpoint=invited.get('server')||androidRoomUrl()||defaultServer
if(code)setTimeout(()=>modal('online'),5)
addEventListener('hashchange',()=>{
 const p=new URLSearchParams(location.hash.slice(1)),id=p.get('room')
 if(scene==='menu'&&!room&&id){
    code=id;endpoint=p.get('server')||androidRoomUrl()||defaultServer;serverError='';modal('online')
 }
})
const myKit=()=>kit(opt.player,tryOn?draft.main:opt.main,opt.reserve,0,tryOn?draft.suit:opt.suit)
let freeze=false,film,restore
import {Hoard,saveMatch,findMatch,unpack,loadMatches} from './hoard.js'
const hoard=new Hoard()
let camMode='follow',watching=null
const camLabel=()=>camMode==='referee'?'裁判视角':'我的视角'
const touch=touchControls(opt,()=>game,()=>scene==='play'&&!pane&&(!game?.opts.online||!netFrozen),submit,save,toast)

layout(opt.touch)
const icon=s=>'<svg><use href="#'+s+'"/></svg>'
const btn=(op,label,style='soft')=>'<button class="'+style+'" data-op="'+op+'">'+label+'</button>'
const row=(a,b)=>'<div class="row"><span>'+a+'</span>'+b+'</div>'
const choose=(op,a,b,active=false)=>btn(op,a+(b?'<small>'+b+'</small>':''),'option'+(active?' active':''))
const grid=items=>'<div class="records">'+items.map(([v,k])=>'<div><b>'+v+'</b><small>'+k+'</small></div>').join('')+'</div>'
const unit=(k,n)=>n+(k==='fov'?'°':'%')
const range=(s,k,a=0,b=100,v=100)=>row(s,'<output>'+unit(k,Math.round(opt[k]*v))+'</output><input aria-label="'+s+'" type="range" data-k="'+k+'" data-v="'+v+'" min="'+a+'" max="'+b+'" value="'+Math.round(opt[k]*v)+'">')
const toggle=(s,k)=>row(s,btn(k,opt[k]?'开启':'关闭',''))
const primary=(o,s)=>btn(o,s,'primary')
const closeButton='<button class="exit" aria-label="返回" data-op="back">'+icon('close')+'</button>'
function modal(p){
   const same=pane===p,scroll=same?section.scrollTop:0,focused=same?document.activeElement?.dataset?.op:null
   if(!pane)prev=document.activeElement
   if(p!=='wear'&&p!=='kit')detach()
   section.dataset.page=p
   section.classList.toggle('hasBay',p==='kit'||p==='wear')
   pane=p;show('overlay',true)
   let h='',tag='',body=''
   section.classList.toggle('wide',['kit','more','rules','analysis','keys'].includes(p))
   const custom=p==='kit'?squad(opt):p==='wear'?workshop(opt,draft,tab,rec,room):extra(p,{opt,rec,game,btn,row,choose,primary,toggle,range,room,i:seat,preview,week,endpoint,code,bind,notice,net,err:serverError})
   if(custom){[tag,h,body]=custom}
   else if(p==='level'){
    tag='SELECT RIVAL';h='选择对手'
    body=players.slice(0,9).map((v,i)=>choose('rival'+i,v.name,[v.style,v.info].filter(Boolean).join(' · '),i===opt.rival)).join('')+'<h3>AI 反应与判断</h3>'+names.map((n,i)=>choose('level'+i,n,['偏向过渡','主动调动','预判反击'][i],opt.level===i)).join('')+primary('back','确认')
   }else if(p==='goal'){
    tag='MATCH FORMAT';h='单局赛制'
    body=[5,11,15,21].map(v=>choose('goal'+v,v+' 分制','净胜两分 · '+caps[v]+' 分封顶',v===opt.goal)).join('')
   }else if(p==='help'){
    tag='CONTROLS';h='打好第一拍'
    body=opt.touch?'<p>左下摇杆选落点，向上打深、向下打网前，松手保留位置。开球时只在对角亮区内选点。</p><p>左上摇杆控制脚步，推到底冲刺。自动跑位时推杆接管，松手继续跟球。转动手机或点比分左侧的旋转键，横竖屏都能接着打。右上俯视图中，白点是你，青点是搭档，橙点是对手。</p><p>来球后点高远、吊球或进攻，提前点会预备这一拍。大招满能量后点按释放，瞄向网前可轻放。</p>'+primary('back','返回'):controlsHelp(opt,row,primary)
   }else if(p==='tour'){
    tag='OPEN SERIES';h='巡回挑战'
    body='<p>依次击败四位对手，拿下巡回赛奖杯。每场 15 分三局两胜，落败后可以重试当前场。</p>'+
      players.slice(0,9).map((v,i)=>row('0'+(i+1)+'　'+v.name,'<small>'+names[Math.min(i,2)]+(v.style?'　/　'+v.style:'')+('　'+v.info)+'</small>')).join('')+primary('t0','挑战首站 · '+players[0].name)
   }else if(p==='drill'){
    tag='TRAINING';h='专项训练'
    body=primary('learn','新手课堂 · 跑位与回球')+btn('week','每周战术题')+'<p>无局分限制，自动补球。看准绿圈出拍。陪练按选定线路回球，遇到死球或低球会调整。</p>'+
    choose('d0','01　高远与扣杀','后场高球 · 拉吊结合')+
    choose('d1','02　网前手感','前场短球 · 搓放与扑网')+
    choose('d2','03　接杀防守','先挑球，再接杀')+
    choose('d3','04　反手过渡','固定反手位连续挑高')+
    choose('d4','05　左右调动','大角度两底线往返')+
    choose('d5','06　平抽快挡','中场平抽，练连贯出手')+
    choose('d6','07　接杀挡网','低弧线重杀后挡网')+
    choose('d7','08　网前搓放','贴网小球与手感控制')+
    choose('d8','09　后场高吊','高点高远与劈吊')+
    choose('d9','10　综合车轮','九种线路循环，随机应变')
   }else if(p==='stats'){
    tag='PERSONAL BEST';h='我的战绩'
    const archives=loadMatches()
    const seenIds=new Set(),matches=[]
    for(const x of [...(rec.recent||[]),...archives]){
      if(!x?.id||seenIds.has(x.id))continue
      seenIds.add(x.id)
      const arc=archives.find(a=>a.id===x.id)
      if(!arc&&!x.score)continue
      matches.push({...x,arc})
      if(matches.length>=10)break
    }
    body=grid([[rec.games,'标准赛完赛'],[rec.quick,'快速与双打'],[rec.online,'好友赛完赛'],[rec.wins,'标准赛胜场'],[rec.onlineWins||0,'好友赛胜场'],[rec.tours,'巡回赛冠军'],[rec.speed,'最高球速 km/h'],[rec.best,'最长回合 · 拍'],[rec.perfect,'精准击球']])+
     (matches.length?'<h3>对局记录 · 近 10 局</h3>'+matches.map(x=>row(x.void?'无结果':x.win?'胜':'负',
       (x.score?.join(' – ')||'')+'　'+safe(x.reason||'')+(x.arc?' '+btn('watch-'+x.id,'▶ 全局回放'):''))).join(''):'')+
     (archives.length?'<p>近 '+archives.length+' 局已保存全局回放，可在对局记录里回看（我的视角 / 裁判视角）。</p>':'')+'<p>战绩保存在当前浏览器。专项训练不计入比赛记录。</p>'+primary('back','返回')
   }else if(p==='options'){
    tag='SETTINGS';h='比赛设置'
    const role=players[opt.player],rf=profiles[opt.player]
    body='<h3>我的球员 · 更改自身能力</h3><p class="rolesTip">选择你出战的球员，自动继承其击球属性、招牌技、体能恢复与该角色固定球衣/球拍（当前：'+role.name+'　'+catalog.suit.names[opt.suit]+' · '+rackets[opt.main]+'　每分恢复 '+rf.rest+' · 局间 '+rf.interval+'）。'+(game&&!game.opts.online?'对局中切换会重开本场。':game?.opts.online?'联机对局中切换下一场生效。':'')+'工坊改动只保存在当前角色名下。'+'</p>'+
      '<div class="roles">'+players.map((v,i)=>btn('setPlayer-'+i,safe(v.name)+'<small>'+(i===opt.player?'当前':'')+'</small>','option'+(i===opt.player?' active':''))).join('')+'</div>'+
      toggle('触屏操作 · 双摇杆','touch')+(opt.touch?toggle('自动跑位 · 推杆接管','autoRun'):row('电脑跑位 · 按 WASD 接管',btn('footwork',movementModes[opt.footwork]+' ↻','')))+toggle('入门单机 · 延长接球时间','beginnerTime')+'<div class="mapSetup"><div><h3>右上角小地图</h3>'+
      range('地图大小','mapScale',70,175)+range('不透明度','mapOpacity',25,100)+
      '</div><div class="mapPreview"><canvas id="mapSample" width="256" height="422" aria-label="小地图预览"></canvas></div></div>'+
      '<div class="settings"><div><h3>音量与镜头</h3>'+
      range('击球','sfx')+range('场馆','crowd')+range('提示','cue')+range('音乐','music')+range('镜头动感','motion')+range('垂直视角','fov',60,92,1)+range('瞄准灵敏度','sens',60,155)+
      row(opt.touch?'画质 · 自适应':'画质',btn('quality',['流畅 · 原版','均衡','精美 · 最高'][opt.quality],''))+
      row('渲染帧率',[30,60,90,120].map(v=>btn('fps'+v,v+' FPS',opt.fps===v?'selected':'')).join(''))+
      '<p class="hint">帧率上限受屏幕刷新率约束；比赛物理与联机同步始终保持恒定速度。</p>'+
      '</div><div><h3>操控与提示</h3>'+
      
      toggle('临场变线 · 跨区消耗 2 点','feint')+toggle('两次点按蓄力','twoTap')+toggle('单按冲刺 · 松开方向键结束','sticky')+row('球路提示与小地图',btn('helpToggle',opt.help?'开启':'关闭',''))+toggle('球速拖影','trail')+toggle('绝技第三人称镜头','cinema')+toggle('统一默认外观','plain')+btn('keys','键鼠设置 · 自定义招式')+'</div></div>'+primary('back','完成')
   }else if(p==='pause'){
    tag='TIME OUT';h='暂停'
    body=game?.opts.online?primary('resume','继续 · 比赛仍在进行')+btn('retire','退出比赛'):primary('resume','继续比赛')+(film?.available?btn('playback','回看最近几拍　P'):'')+btn('help','操作指南')+btn('options','比赛设置')+btn('reset','重新开始本场')+btn('home','返回主菜单')
   }else if(p==='analysis'){
    tag='RALLY REVIEW   /   2.5';h='逐分复盘'
    const rows=game.log.slice().reverse().slice(pageIndex*8,pageIndex*8+8)
    const [advice]=guidance(game)
    body='<p>'+advice+'　右侧体力已计入恢复。</p>'+rows.map(z=>row(
       '第 '+z.set+' 局　'+z.score.join('–')+'　'+(z.w?'失':'得'),
       '<small>'+safe(pointReason(z.reason,z.w))+'　'+rackets[z.rackets[0]]+'　'+Math.round(z.energy[0]*100)+'%</small>')+breakdown(z)).join('')+
      (pageIndex?btn('newer','较新八分'):'')+((pageIndex+1)*8<game.log.length?btn('older','更早八分'):'')+
      (!game.opts.online?btn('retryLesson','练同类喂球'):'')+primary('summary','回到结算')
   }else if(p==='summary'){
    const win=game.result.win,tour=game.opts.mode==='tour',s=game.stats,online=game.opts.online
    tag=tour?'OPEN SERIES   /   0'+(stage+1):'FULL TIME'
    const coop=game.opts.mode==='coop',pairs=game.opts.mode==='doubles'
    h=game.result.void?'无结果':coop?win?'配合成功':'配合失败':win?(tour&&stage===3?'巡回赛冠军':'赢下比赛'):'惜败'
    const [advice]=guidance(game)
    body='<div class="final">'+(coop?'成功':pairs?'我方':'你')+'<b>'+game.score[0]+'</b><b>:</b><b>'+game.score[1]+'</b>'+(coop?'未达成':pairs?'对方':game.ai.name)+'</div>'+
     (game.history.length?row('各局比分',game.history.map(z=>z.join('–')).join('　')):'')+
     (game.opts.mode==='predict'?row('预测星数',game.fmt.stars.join('　:　')):'')+
     grid([[s.best,'最长相持'],[s.speed,'最高 km/h'],[s.smash,'杀球'],[s.hits,'回球'],[Math.round(s.perfect/Math.max(1,s.hits)*100)+'%','精准率'],[s.errors,'失误']])+
     afterAction(game)+'<p>最后一分　'+safe(pointReason(game.result.reason,game.result.pointWinner??game.result.w))+
     '<br>'+(game.log.some(x=>x.w===1)?'最近失分建议':'练习建议')+'　'+advice+'</p>'+
     (online?(room?primary('again',room.again[seat]?'等待其他选手…':room.again.some(Boolean)?'同意再战':'邀请再战')+(room.again.some(Boolean)?btn('decline','取消再战'):''):btn('online','重新连接')):
      tour&&win&&stage<3?primary('advance','下一站 · '+players[stage+1].name):tour&&win?primary('t0','再战巡回赛'):primary('reset','再来一场'))+
     (game.log.length&&game.opts.mode!=='coop'?btn('analysis','逐分复盘'):'')+(film?.available?btn('playback','慢放最近几拍'):'')+(!online?btn('retryLesson','练这一拍')+btn('reselect','换人再战'):'')+btn('home','返回主菜单')
   }else{
    tag='GRAPHICS';h='无法进入球场';body='<p>请使用支持 WebGL 2 的浏览器，并开启硬件加速。</p>'+btn('home','返回')
   }
   const art=['drill','week','learn','tour','more','online','lobby','help','doubles','stats','level','goal','trainingEnd'].includes(p)
   section.innerHTML=(p==='summary'?'':closeButton)+'<div class="heading'+(art?' still':'')+'"><div class="tag">'+tag+'</div><h2 id="dialogTitle">'+h+'</h2></div>'+body
   if(p==='options')updateMapSettings()
   if(art){const img=new Image();img.src=still;img.alt="";section.querySelector(".heading").prepend(img)}
   section.scrollTop=scroll
   if(p==='wear'||p==='kit')mount(el('turntable'),p==='kit'?'suit':tab,p==='kit'?opt:{...opt,...draft},()=>audio.hit('drive',.94,'player',0,false,opt.main,0,true))
   section.querySelectorAll('button').forEach(b=>{if(b.classList.contains('selected')||b.classList.contains('active'))b.setAttribute('aria-pressed','true')})
   const aim=focused&&[...section.querySelectorAll('button')].find(v=>v.dataset.op===focused)
   ;(aim||section.querySelector('.tabs .selected,.pro.selected,.primary,.option,.exit'))?.focus({preventScroll:true})
}
function close(){
  bind=notice=''
  detach();pane='';show('overlay',false);section.innerHTML=''
  if(scene==='menu'&&prev?.focus)prev.focus({preventScroll:true})
}
function back(){
  bind=notice=''
  if(pane==='analysis')return modal('summary')
  if(pane==='kit'||pane==='rules'||pane==='wear'||pane==='acquire'){
    if(pane==='acquire')return modal('wear')
    if(pane==='wear')return wearFrom?modal(wearFrom):close()
    if(room)return modal('lobby')
  }
  if(pane==='lobby')return cmd('leave')
  if(pane==='online'&&net&&!room){net.close();net=null;banner('')}
  if(pane==='keys')return modal('options')
  if(game?.opts.online&&scene==='play')return close()
  if(scene==='over')return home()
  if(scene==='pause'&&pane!=='pause')return modal('pause')
  if(scene==='pause')return resume()
  close()
}
function home(){
  release()
  layout(opt.touch,0)
  hostingLocal=false;announceRoom()
  if(net){net.send('leave');net.close();net=room=null}
  if(location.hash.includes('room='))try{history.replaceState(null,'',location.href.split('#')[0])}catch{};show('connect',false);tryOn=false
  game=null;scene='menu';show('menu',true);show('hud',false);show('replay',false);court.style.display='none'
  close();audio.mode('menu');sync()
}
function release(){
 touch.release();earlyTap=null
 pressed='';source='';if(game)game.charge=0
 if(game){game.keys={};if(!game.opts.online)game.requests=[]}
}
function pause(p='pause'){
  if(scene!=='play')return
  if(game.opts.online){release();game.send('release');modal(p);return}
  scene='pause';release();audio.mode('pause');modal(p)
}
function resume(){
  if(game?.opts.online){close();return}
  scene='play';last=performance.now();debt=0;close();audio.mode('play')
}
function finish(d){
  scene='over';release();audio.mode('end')
  const m=game.opts.mode
  // One id shared by the record list entry and the replay archive entry.
  const archiveId=game.id||'m'+Date.now()
  if(m==='week'||m==='learn'){
   const t=game.fmt
   if(m==='week'){
    const id=[game.opts.week,game.opts.feed].join('-')
    bestOf(rec.book,id+'-0',t,game.opts.feed)
    if(d.win&&!rec.stamps.includes(id))rec.stamps.push(id)
    if(rec.stamps.length>=3)acquire(1,rec)
    if(rec.stamps.length>=6)acquire(2,rec)
   }
   save();modal('trainingEnd');return
  }
  if(game.opts.online){
    rec.recent??=[]
    if(d.void&&serverError){modal('summary');return}
    if(!rec.recent.some(x=>x.id===game.id)){
      rec.recent.unshift({id:game.id,reason:pointReason(d.reason,d.pointWinner??d.w),win:d.win,void:d.void,score:game.score.slice()})
      rec.recent.length=Math.min(20,rec.recent.length)
      if(!d.void){rec.online++;rec.onlineWins=(rec.onlineWins||0)+(+d.win)}else{save();modal('summary');return}
    }else{modal('summary');return}
  }else if(!d.void){
   // Local matches also land in the record list so their replays are browsable.
   rec.recent??=[]
   if(!rec.recent.some(x=>x.id===archiveId))rec.recent.unshift({id:archiveId,reason:pointReason(d.reason,d.pointWinner??d.w),win:d.win,void:d.void,score:game.score.slice()})
   rec.recent.length=Math.min(20,rec.recent.length)
   if(m==='single'||m==='doubles')rec.quick++

   else if(game.need===2){rec.games++;rec.wins+=+d.win}
  }
  rec.best=Math.max(rec.best,game.stats.best)
  rec.tours+=+(d.win&&game.opts.mode==='tour'&&stage===3)
  rec.speed=Math.max(rec.speed,game.stats.speed);rec.perfect+=game.stats.perfect
  // Archive the full match for later replay browsing (last ten matches).
  // Archive the full match: local matches have no room id, so finish() mints
  // one shared by the record list and the archive.
  hoard.close()
  if(!hoard.empty)saveMatch({id:archiveId,mode:m,win:d.win,void:d.void,
    score:game.score.slice(),reason:pointReason(d.reason,d.pointWinner??d.w),
    date:Date.now(),player:opt.player,racket:opt.main},hoard)
  hoard.reset()
  save();modal('summary')
}
async function start(mode='single',level=opt.level,feed=0){
  if(transit)return
  transit=true;close();show('loading',true);scene='enter';stage=level;lastBreath=-5
  await face.loaded.catch(()=>{})
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  try{
    if(!view)view=await createView(court,opt.quality)
    court.style.display='block'
    view.resize(opt.quality);slow=0
    film=new Replay()
    const opponent=mode==='tour'?stage:opt.rival
    // 对手与搭档在局内的球衣、球拍同样取自球员装备里的固定搭配，保证两处一致。
    const og=opt.gears[opponent]||fixedRoleGear(opponent)
    game=new Match({level:Math.min(level,2),goal:opt.goal,mode,feed,week,partner:opt.partner,feint:opt.feint,gears:opt.gears,kits:[myKit(),kit(opponent,og.main,og.reserve,0,og.suit)]},events)
    release();hideTime=flash=0;last=performance.now();debt=0
    audio.mode('play');show('hud',true)
    identify()
    view.draw(game,rendered(),.016,true)
    updateHud(null);show('menu',false);scene='play';last=performance.now()
    document.activeElement?.blur()
  }catch(e){
    console.error(e);scene='menu';show('hud',false);show('menu',true);modal('error')
  }finally{transit=false;show('loading',false)}
}
function toast(v,d=.75){
  hideTime=game.time+d;html('message',v)
}
function playback(){
 if(!film?.available||!game||scene==='replay'||game.opts.online&&scene!=='over')return
 restore=scene;release();close();scene='replay'
 hideIntro();court.style.display='block';show('menu',false)
 film.play();show('hud',false);show('replay',true);audio.mode('play')
 view.draw(film.list[0],rendered(),.016,true,camMode)
 last=performance.now()
}
async function playbackArchive(id){
 if(scene==='replay'||transit)return
 const arc=findMatch(id)
 if(!arc){toast('未找到这局的回放');return}
 const frames=unpack(arc,{...opt,plain:false})
 if(!frames.length){toast('这局没有可回放的画面');return}
 restore=scene==='enter'?'menu':scene
 if(!view){
   transit=true;show('loading',true)
   try{view=await createView(court,opt.quality)}
   catch(e){console.error(e);toast('无法启动回放画面');scene=restore;show('loading',false);transit=false;return}
   show('loading',false);transit=false
 }
 watching=arc
 release();close();scene='replay'
 hideIntro();court.style.display='block';show('menu',false)
 film=film||new Replay()
 film.playList(frames);show('hud',false);show('replay',true);audio.mode('play')
 $('#replay em').textContent='REPLAY　/　0.52 ×　/　'+(arc.void?'无结果':arc.win?'胜':'负')+' '+arc.score.join(' – ')
 view.resize(opt.quality)
 view.draw(frames[0],rendered(),.016,true,camMode)
 last=performance.now()
}
function replayTick(dt){
 const f=film.step(dt,(ev,d,s)=>{
   if(ev==='hit'){audio.hit(d.kind,d.q,d.side?'ai':'player',clamp((d.c.x-s.p.x)/4,-1,1),d.back, (s.actors?.[d.side]??(d.side?s.a:s.p)).main,d.fatigue);if(d.special)audio.special(d.special,!!d.side,(s.actors?.[d.side]??(d.side?s.a:s.p)).player);view.impact(d)}
   if(ev==='swing'&&!d.i)audio.swing(d.s?.kind||d.kind||'drive',.72)
   if(ev==='net')audio.net()
   if(ev==='land')audio.land()
 })
 view.draw(f,rendered(),dt*.52,false,camMode)
 $('#replay div').style.transform='scaleX('+film.fraction+')'
 if(film.ended)endReplay()
}
function endReplay(){
 if(scene!=='replay')return
 const wasWatching=watching;watching=null
 show('replay',false);show('hud',restore!=='menu');show('menu',restore==='menu')
 scene=restore
 if(restore==='menu')court.style.display='none'
 $('#replay em').textContent='REPLAY　/　0.52 ×'
 if(wasWatching){modal('stats');audio.mode('menu');last=performance.now();return}
 view.draw(game,rendered(),.016,true);last=performance.now()
 if(scene==='pause'){audio.mode('pause');modal('pause')}
 if(scene==='over'){audio.mode('end');modal(['learn','week'].includes(game.opts.mode)?'trainingEnd':'summary')}
}
function events(ev,d){
 if(ev==='ready'){film.reset();audio.score(...(game?.score||[0,0]))}
 if(['swing','hit','net','land'].includes(ev)){film.sound(ev,d);hoard.sound(ev,d)}
 const side=i=>i?'ai':'player',pan=x=>clamp((x-(game?.p.x||0))/4,-1,1)
 if(ev==='ready'){
   earlyTap=null
   hideTime=0;audio.ui('ready');heldSince=0;pressed=source='';flash=0;show('skillPulse',false)
   html('pace','')
 }else if(ev==='hit'){
   if(!d.side){pressed='';game.charge=0}
   audio.hit(d.kind,d.q,side(d.side),view.pan(d.c),d.back,game.actors[d.side].main,d.fatigue);view.impact(d)
   if(d.special){
     const id=game.actors[d.side].player,skill=signatures[id]
     audio.special(d.special,!!d.side,id)
     if(opt.fx!==4&&opt.motion>0){
       const pulse=el('skillPulse')
       pulse.dataset.kind=d.special;pulse.style.setProperty('--ink',skill.color)
       show('skillPulse',true)
       pulse.getAnimations().forEach(a=>a.cancel())
       pulse.animate([{opacity:.9},{opacity:.58,offset:.32},{opacity:0}],{duration:475,easing:'ease-out',fill:'forwards'})
     }
     toast((d.side===2?'搭档 · ':d.side?'对手 · ':'')+skill.name+'<small>'+shots[d.kind]+'　× 0.1</small>',.25)
   }
   if(Number.isFinite(d.speed)&&d.speed)html('pace',Number(d.speed)+'<small>KM/H</small>')
   if(!d.side&&!d.feeding){
     if(!d.special&&d.kind!=='serve')toast((d.back?'反手':'正手')+shots[d.kind]+'<small>'+(d.denied?'失衡 · 保留能量':d.changed?'变线命中':d.boost>.62?'蓄力命中':d.q>.89?'精准':Math.abs(d.diff)>.064?d.early?'偏早':'偏晚':'伸展回球')+'</small>')
     flash=opt.motion*(d.kind==='smash'?.65:.13)
     if(!game.opts.online&&opt.motion>0&&!d.special&&d.kind==='jump')slow=.019
   }
 }else if(ev==='pass'&&!d.i)audio.pass(d.speed,pan(d.x))
 else if(ev==='swing')audio.swing(d.s.kind==='jump'?'smash':d.s.kind,d.i?.55:game.power*.46+.54,d.i?pan(game.actors[d.i].x):.26,!!d.i)
 else if(ev==='step'){audio.step(clamp(d.mag*.18,.27,1),side(d.i),pan(d.b.x));if(d.fall)audio.slide(pan(d.b.x),d.i)}
 else if(ev==='point'){
   pressed=source='';game.charge=0
   audio.score(...game.score);audio.point(d.win,d.final,game.rally)
   if(game.rally>9||game.p.energy<.58)audio.breath(.43+.53*tired(game.p.energy))
   text('verdict',d.win?'你得分':'对手得分')
   text('reason',pointReason(d.reason,d.pointWinner??d.w)+'　/　'+game.rally+' 拍')
   el('win').style.borderColor=d.win?'var(--lime)':'#fd755a'
 }else if(ev==='over')finish(d)
 else if(ev==='net')audio.net()
 else if(ev==='land')audio.land(pan(d.x))
 else if(ev==='hint'&&!d.i)toast(d.text,.65)
}
const ctx=$('#map canvas').getContext('2d')
const toX=x=>128+x*34,toZ=z=>211+z*26
function targets(m){
 const pairs=m.opts.mode==='doubles'
 const serving=m.state==='ready'&&!m.server||m.state==='serve'&&!m.server
 const showTarget=!m.feeding&&(serving||m.incoming&&!m.failed)
 const focused=usingFocus()&&m.incoming&&armed(m.p)
 const shot=m.decision?.action||touch.queued||pressed
 const preferred=shot||(focused?specialAction(m.p.player,'rush'):'long')
 m.aimTarget=showTarget?m.aimFor(preferred,serving):null
 if(showTarget&&!m.decision&&['attack','drive'].includes(preferred)&&m.incoming){
   const c=contactNow(m)||m.plan.c
   const kind=focused&&m.p.player===3&&c.y>=.72?(c.y>2.1?'clear':'drive'):focused&&m.p.player===1&&c.y>=1.94?'clear':stroke(preferred,c)
   m.aimTarget=target(preferred,m.aim,0,false,m.side,kind)
 }
 m.shortAim=preferred==='touch'
 m.shortTarget=showTarget&&!shot&&!m.aim.spot?m.aimFor(focused?'veil':'touch',serving):null
 m.serviceSide=serving&&!m.feeding?-m.side:0
 m.aimFault=m.aimTarget?fault(m.aimTarget,0,serving,m.side,pairs):''
 m.shortFault=m.shortTarget?fault(m.shortTarget,0,serving,m.side,pairs):''
}
function map(m=game,c=ctx){
 const {a,p,ball,flight:f}=m
 const pairs=m.actors?.length===4,w=pairs?3.05:2.59,deep=pairs?5.96:6.7
 c.clearRect(0,0,256,422)
 c.fillStyle='#237465ac';c.fillRect(toX(-w),toZ(-6.7),68*w,348)
 if(m.serviceSide){
   c.fillStyle='#8cff9a88'
   c.fillRect(128,toZ(-deep),m.serviceSide*34*w,26*(deep-1.96))
 }
 c.strokeStyle='#c2d9dc99';c.lineWidth=3;c.strokeRect(toX(-w),toZ(-6.7),68*w,348);c.beginPath()
 for(const s of [-1,1]){
   if(pairs){
     c.moveTo(toX(-w),toZ(5.94*s));c.lineTo(toX(w),toZ(5.94*s))
     c.moveTo(toX(2.57*s),toZ(-6.7));c.lineTo(toX(2.57*s),toZ(6.7))
   }
   c.moveTo(toX(-w),toZ(1.98*s));c.lineTo(toX(w),toZ(1.98*s));c.moveTo(128,toZ(s*1.98));c.lineTo(128,toZ(s*6.7))
 }
 c.stroke();c.fillStyle='#f2faff';c.fillRect(17,209,222,4)
 function dot(v,r,color){
   c.fillStyle=color;c.beginPath();c.arc(toX(v.x),toZ(v.z),r,0,Math.PI*2);c.fill()
 }
 function aimMark(v,short,invalid){
   if(!v)return
   c.lineWidth=5;c.strokeStyle=invalid?'#ff604f':short?'#60ebff':'#e4ff53'
   if(short){c.beginPath();c.arc(toX(v.x),toZ(v.z),12,0,Math.PI*2);c.stroke()}
   else c.strokeRect(toX(v.x)-11,toZ(v.z)-11,22,22)
 }
 aimMark(m.aimTarget,m.shortAim,m.aimFault)
 aimMark(m.shortTarget,true,m.shortFault)
 if(m.state==='point'&&f&&!f.net){
   c.strokeStyle=m.result.out?'#ff6458':'#c7ff67';c.lineWidth=4
   c.beginPath();c.arc(toX(f.target.x),toZ(f.target.z),10,0,Math.PI*2);c.stroke()
 }
 if(m.incoming&&!f.net&&!m.failed){
   c.strokeStyle='#88eeff';c.lineWidth=4;c.beginPath()
   c.ellipse(toX(m.plan.x),toZ(m.plan.z),29,21,0,0,Math.PI*2);c.stroke()
   c.fillStyle='#60d7ff2b';c.fill()
   c.beginPath();c.moveTo(toX(p.x),toZ(p.z));c.lineTo(toX(m.plan.x),toZ(m.plan.z));c.stroke()
 }
 if(pairs){
   dot(m.actors[2],14,'#39efdf');dot(m.actors[3],13,'#ff9a52')
   const v=m.actors[m.state==='flight'?m.receiver:m.server]
   if(v&&m.state!=='point'){
     c.beginPath();c.arc(toX(v.x),toZ(v.z),20,0,Math.PI*2)
     c.lineWidth=3;c.strokeStyle='#f6ffff';c.stroke()
   }
 }
 dot(p,14,'#fff');dot(a,13,'#ff713e');dot(ball,11,'#172622');dot(ball,8,'#daff36')
}
function updateHud(q){
 const {width:innerWidth,height:innerHeight}=viewport
 const m=game,serve=m.state==='ready',point=m.state==='point',guide=opt.help,pairs=m.opts.mode==='doubles'
 const eta=m.eta
 const can=m.incoming&&!m.flight.net&&!m.decision&&!m.failed&&eta>=-lateWindow
 const inputDelay=m.opts.online?Math.min(.10,(m.rtt||0)*.0005)/rate(m):0
 const sweet=Math.abs(eta-inputDelay-Math.min(.165,(m.plan?.c.t||1)*.59))<=.064
 hudInfo(m)
 text('pScore',m.score[0]);text('aScore',m.score[1])
 el('pl').classList.toggle('serving',!team(m.server));el('op').classList.toggle('serving',!!team(m.server))
 const tied=m.score[0]===m.score[1],high=Math.max(...m.score),leader=+(m.score[1]>m.score[0])
 text('status',m.drill?'训练累计　'+m.stats.hits+' 次回球':!m.training&&['standard','tour','single','doubles','zones'].includes(m.opts.mode)&&high>=m.opts.goal-1&&!m.result?.gameOver?(tied?(high===caps[m.opts.goal]-1?'下一分决胜':'平分'):(leader?'对方':'我方')+(m.games[leader]===m.need-1&&m.need===2?'赛点':'局点')):'')
 html('count',m.rally+'<small>RALLY</small>')
 const adjusting=!opt.touch&&!!fineStep(m,0,m.p,m.keys)
 text('assist',adjusting?'微调中':movementModes[opt.footwork]+' ↻')
 el('assist').classList.toggle('adjusting',adjusting||opt.footwork==='auto')
 show('win',point);show('energy',!point&&(guide||opt.touch));show('map',guide||opt.touch||pairs)
 staminaHud(m)
 if(!point&&m.state==='flight'&&m.p.energy<.46&&m.time-lastBreath>2.6+m.p.energy*2&&!m.decision&&m.eta>.28){
    audio.breath(.36+.36*tired(m.p.energy));lastBreath=m.time
 }
 const focus=usingFocus(),full=armed(m.p),skill=signatures[m.p.player]
 $('#focusBar i').style.transform='scaleX('+m.p.focus/100+')'
 el('energy').classList.toggle('full',full)
 el('energy').classList.toggle('armed',full&&focus)
 text('focusTip',skill.none?'普通球员　无招牌技':skill.name+'　'+(full?key('KeyG')+' + '+key('Mouse0')+' / '+key('Mouse2'):m.p.focus===100?'需要体能 '+skill.stamina:m.p.focus+' / 100'))
 const special=cutActive(m)&&opt.cinema!==false,cine=special&&!m.incoming
 show('cinema',special)
 el('hud').classList.toggle('film',cine)
 el('hud').classList.toggle('receiving',special&&m.incoming)
 if(special){
   const id=m.actors[m.hitter].player,talent=signatures[id]
   el('cinema').style.setProperty('--tone',talent.color)
   $('#cinema strong').textContent=players[id].name+'　'+talent.name
   $('#cinema small').textContent=(team(m.hitter)?'破解　'+talent.counter:talent.detail)
 }
 const grade=m.p.quality
 show('grade',guide&&!!grade&&!cine)
 if(grade&&guide)html('grade',(grade.miss?'空挥　':'击球质量　')+'<b>'+grade.total+'</b> / 100'+
     (grade.gain?'<strong>能量 +'+grade.gain+'</strong>':'')+'<small>触球 '+grade.contact+'　落点 '+grade.placement+'</small>')
 if(guide||opt.touch||pairs)map()
 const deep=focus&&full&&m.incoming?'强势':serve&&!m.server&&!m.feeding?'长发':'长球'
 const short=focus&&full&&m.incoming?'轻放':serve&&!m.server&&!m.feeding?'短发':'短球'
 const both=m.aimFault&&m.aimFault===m.shortFault
 let call=both?m.aimFault:[m.aimFault?(m.shortAim?short:deep)+' · '+m.aimFault:'',m.shortFault?short+' · '+m.shortFault:''].filter(Boolean).join('　')
 if(!call&&m.serviceSide)call='发往对面'+(m.serviceSide>0?'右':'左')+'区'+(opt.touch?'':'　·　亮区有效')
 if(m.state==='flight'&&m.fault)call=(team(m.hitter)?'对手':'我方')+m.fault
 if(point&&m.flight&&!m.flight.net)call=m.fault&&m.fault!=='出界'?m.fault:margin(m.flight.target,pairs)
 show('lineCall',!!call&&guide&&!cine)
 text('lineCall',call)
 el('lineCall').classList.toggle('danger',!!(m.aimFault||m.shortFault||m.fault||point&&m.result.out))
 const k=(slot,txt,cls='')=>'<kbd class="'+cls+'">'+key(slot)+'</kbd> '+txt
 show('guide',!point&&guide)
 if(guide)html('guide',serve&&!m.server&&!m.feeding?'<b>你发球</b>'+k('Mouse0',deep,'deep')+k('Mouse2',short,'short')+'　·　鼠标控制落点':
  (opt.footwork==='auto'?'自动跑位':'<kbd>WASD</kbd> 走位')+k('Mouse0',deep,'deep')+k('Mouse2',short,'short')+k('Space','进攻')+'<kbd>H</kbd> 指南')
 const netDelay=m.opts.online&&m.age>=.156
 text('mapLabel',netDelay?'等待同步':point?'落地位置':m.incoming?'你接球':pairs&&m.receiver===2&&m.state==='flight'?'搭档接球':m.serviceSide?'发球目标':pairs?'全场 2V2':'落点')
 const c=can?contactNow(m):null
 const diveLesson=m.opts.mode==='learn'&&m.opts.feed===4
 const near=can&&c&&(inReach(m.p,c,0)||diveLesson&&Math.hypot(m.p.x-c.x,m.p.z-c.z)<=1.75&&m.p.z>c.z)
 const open=near&&eta<=m.window&&m.p.cool<=0
 const queued=touch.render(m,open)||earlyTap?.action
 const direction=can?movementHelp(m.p,m.plan):''
 const prep=serve&&!m.feeding&&!m.server&&!m.lockout
 const winding=!m.failed&&(m.decision||m.predicted)&&(m.incoming||m.state==='serve'&&!m.server)
 const blocked=m.incoming&&m.flight.net
 const warn=!m.incoming&&m.state==='flight'&&m.a.shot?.time<0&&['smash','kill','jump'].includes(m.a.shot.kind)
 const late=m.incoming&&!m.decision&&!m.failed&&!can&&!blocked
 const covering=pairs&&m.state==='flight'&&m.receiver===2&&!m.fault&&!m.flight.net
 show('timing',!point&&(serve||covering||guide&&(can||winding||late||blocked||warn||m.incoming&&m.failed)))
 let tip=''
 if(serve)tip=m.feeding?m.server?'准备接球':'准备防守':m.lockout?'等待预测':prep?opt.touch?'点按发球':'点击发球 · '+movementModes[opt.footwork]:pairs?(m.server===2?'搭档发球':m.receiver===2?'搭档接发 · 准备补位':'准备接发'):'准备接发'
 else if(covering)tip=canIntercept(m,0)?'搭档接球 · 可截击':'搭档接球 · 补位'
 else if(queued)tip='已预备 · '+({attack:'进攻',long:'高远',touch:'吊球',rush:'大招',veil:'大招',jump:'跳杀',drive:'平抽',dive:'鱼跃'})[queued]
 else if(m.incoming&&m.failed)tip='挥空 · 距离不足'
 else if(winding)tip=m.state==='serve'?'发球':(m.decision?.special?skill.name:shots[m.decision?.kind||m.predicted.shot.kind])+' · 已引拍'
 else if(warn)tip='对手准备下压 · 回中防守'
 else if(blocked)tip='来球未过网'
 else if(late)tip='错过击球点'
 else if(can&&guide){
   if(!c)tip='球已过低'
   else if(m.p.cool>0)tip='收拍中 · '+Math.ceil(m.p.cool*1000)+' ms'
   else if(!near)tip=adjusting?'脚步微调中':m.keys.auto&&!touch.manual?'正在跑位':direction?opt.touch?'往蓝圈移动':'往蓝圈移动　'+direction:'再靠近来球'
   else if(pressed)tip=open?(opt.twoTap?'再按一次击球':'松开击球！'):'蓄力 '+Math.round(m.charge*100)+'%'
   else if(!open)tip=m.p.rushed?'空挥后稍等 · 看绿圈':'已到位 · 等待来球'
   else if(opt.touch)tip=sweet?'现在击球！':c.y>=1.94?'高球 · 可进攻':'可以回球'
   else if(m.opts.mode==='learn'&&m.opts.feed===3)tip=eta>=.18?'按 '+key('KeyE')+' 跳杀':'跳杀需再早一点'
   else if(diveLesson)tip=eta>=.18?'按 '+key('KeyF')+' 鱼跃':'鱼跃需再早一点'
   else if(focus&&full)tip=skill.name+' · 选择线路'
   else if(m.defense>0)tip='接杀　'+key('Mouse2')+' 挡球'
   else tip=eta<0?'快救球！':sweet?'现在击球！':c.y>=1.94?'高球 · 可进攻':'可以回球'
 }
 text('tip',tip)
 el('tip').style.color=open?'var(--lime)':can&&!near?'#ffbd77':'white'
 const max=.76
 el('meter').style.display=can&&eta<max?'block':'none'
 $('#meter i').style.left=clamp(1-eta/max)*100+'%'
 const center=Math.min(m.window-.015,inputDelay+Math.min(.165,(m.plan?.c.t||1)*.59))
 const bar=$('#meter span')
 bar.style.left=clamp(1-(center+.064)/max)*100+'%'
 bar.style.right=clamp((center-.064)/max)*100+'%'
 bar.style.background=near?'var(--lime)':'#ffac62'
 const tracking=m.state==='flight'&&q?.visible&&!cine&&m.air>.035&&!m.fault&&!m.flight.net
 const spot=el('birdHalo')
 spot.hidden=!tracking
 if(tracking){
   const distance=Math.hypot(m.ball.x-m.p.x,m.ball.y-1.6,m.ball.z-m.p.z)
   spot.style.cssText='left:'+q.x+'px;top:'+q.y+'px;opacity:'+clamp((distance-.9)/2.6)
 }
 const visible=guide&&can&&q?.visible&&q.x>0&&q.x<innerWidth&&q.y>0&&q.y<innerHeight
 show('ret',visible&&eta<1.55)
 if(visible&&eta<1.55){
   const r=clamp(eta/.64)*Math.min(38,innerHeight*.065)+15,e=el('ret').style
   e.left=q.x+'px';e.top=q.y+'px';e.width=e.height=r*2+'px'
   e.borderColor=!near?'#ffae62':open?sweet?'#e4ff53':'#6effbd':'#ffffffc7'
   e.borderWidth=sweet&&open?'3px':'1.8px'
 }
 const cue=visible&&!near&&!cine&&direction&&!m.failed&&(!opt.touch||innerHeight>=350)
 show('footCue',!!cue)
 if(cue){
   const elCue=el('footCue'),dx=m.plan.x-m.p.x,dz=m.plan.z-m.p.z
   elCue.style.left=clamp(q.x,65,innerWidth-65)+'px'
   elCue.style.top=clamp(q.y+Math.min(65,innerHeight*.135),42,innerHeight*.75)+'px'
   elCue.firstElementChild.style.transform='rotate('+Math.atan2(dz,dx)+'rad)'
   const label=adjusting?'微调　':opt.touch||m.keys.auto?'':direction+'　'
   elCue.firstElementChild.style.color=adjusting?'var(--lime)':''
   elCue.lastElementChild.textContent=label+Math.hypot(dx,dz).toFixed(1)+' m'
 }
 show('offscreen',guide&&can&&!visible&&!!q)
 if(guide&&can&&!visible&&q){
   const e=el('offscreen').style
   const x=(q.x-innerWidth/2)*(q.visible?1:-1),y=(q.y-innerHeight/2)*(q.visible?1:-1)
   const scale=.45/Math.max(Math.abs(x)/innerWidth,Math.abs(y)/innerHeight,.0001)
   e.left=(innerWidth/2+x*scale)+'px';e.top=(innerHeight/2+y*scale)+'px'
   e.transform='translate(-50%,-50%) rotate('+Math.atan2(y,x)+'rad)'
 }
 show('message',!point&&m.time<hideTime)
 el('flash').style.opacity=flash
}
function aim(dx,dy){game.aim={x:clamp(dx,-1,1),y:clamp(dy,-1,1)}}
function cancelHold(){
 if(pressed)game?.send?.('cancelHold')
 if(game)game.charge=0
 pressed=source=''
}
function begin(action,code){
 if(!game||scene!=='play'||pane||game.opts.online&&netFrozen||!action)return
 if(action==='focus'){if(game.incoming&&!armed(game.p))toast(game.p.focus<100?'能量未满 · 普通回球':'体能不足 · 普通回球');return}
 if(action==='swap'){if(game.state==='point')game.swap(0);else toast('分间才能换拍');return}
 if(action==='flip'){
   if(game.incoming&&game.eta>.08)game.flip(0)
   else toast('来球时提前换握')
   return
 }
 if(game.state==='point'||game.state==='serve'||game.incoming&&(game.decision||game.failed))return
 if(game.state==='flight'&&game.p.cool>0){toast('收拍中 · 稍后出手',.27);return}
 if(game.state==='flight'&&game.hitter===0){
   if(game.opts.online)game.send('whiff')
   else game.whiff(0,'未到接球回合')
   return
 }
 if(game.state==='ready'){
   if(game.feeding||game.server||game.lockout)return
   if(!['long','touch','attack'].includes(action)){toast('请用长球或短球发球');return}
 }else if(!game.incoming){if(canIntercept(game,0))submit(action);return}
 if(opt.twoTap&&pressed===action){end(source,true);return}
 if(pressed)cancelHold()
 earlyTap=null
 const choice=combo(action,game.incoming&&usingFocus()&&armed(game.p))
 if(['long','touch','attack'].includes(choice)&&game.incoming&&game.eta>game.window){
   game.send?.('hold',{action})
   pressed=action;heldSince=game.time;source=code;return
 }
 input(choice)
}
function end(code,force=false){
 if(opt.twoTap&&!force||source!==code||!pressed)return
 if(game?.incoming&&scene==='play'&&!pane){
    const action=combo(pressed,usingFocus()&&armed(game.p))
    if(!game.opts.online&&opt.beginnerTime&&!game.training&&game.opts.level===0&&game.eta>game.window&&game.time-heldSince<.21)
      earlyTap={action,rally:game.rally,attempt:game.attempt}
    else submit(action,game.charge)
 }
 if(game)game.charge=0
 pressed=source=''
}
function submit(action,charge=0){
 if(game.incoming&&(game.flight.net||game.p.cool>0)){cancelHold();return}
 if(game.opts.online)game.press(action)
 else game.request(action,charge)
}
function input(action){
 if(!game||scene!=='play'||game.state==='point')return
 submit(action)
}
function cmd(o){
 audio.ui(o==='back'?'back':'click')
 if(o==='rotate'){
    if(opt.touch&&game)fitScreen(viewport.turn?0:viewport.wide?-1:1)
 }
 else if(o==='footwork'){
    opt.footwork=({auto:'fine',fine:'manual',manual:'auto'})[opt.footwork]
    save()
    if(pane==='options')modal('options')
    else if(game){
      movementKeys(game)
      toast(({fine:'靠近蓝圈后松键微调',auto:'自动跑位 · WASD 接管',manual:'纯手动 · WASD 跑位'})[opt.footwork])
    }
 }
 else if(o.startsWith('setPlayer-')){
    const idx=clamp(+o.slice(10)|0,0,9)
    if(opt.player!==idx){
      opt.player=idx;gearSync();save()
      const msg='已切换为 '+players[idx].name+' · 继承其属性、体能、固定球衣与球拍'
      if(game&&!game.opts.online){banner(msg);start(game.opts.mode,stage,game.opts.feed);return}
      if(game)toast(msg)
      else{banner(msg);setTimeout(()=>banner(''),2600)}
    }
    modal('options')
 }
 else if(o==='beginnerTime'){opt.beginnerTime=!opt.beginnerTime;save();modal('options')}
 else if(o==='swap')game.swap(0)
 else if(o==='ok')game.confirmBreak(0)
 else if(o==='guess1'||o==='guess2')game.call(0,+o.at(-1))
 else if(o==='kit'&&room){net.send('kitChange');modal('kit')}
 else if(o.startsWith('mate-')){opt.partner=+o.slice(-1);save();modal('doubles')}
 else if(o==='fill')net.send('fill')
 else if(o==='standard')start('standard')
 else if(o==='reselect'){home();modal('kit')}
 else if(o==='retryLesson'){const [,mode,id]=guidance(game);start(mode,0,id)}
 else if(o==='blind'){opt.help=false;save();start(game.opts.mode,stage,game.opts.feed)}
 else if(o.startsWith('mode-'))start(o.slice(5))
 else if(/^(learn|week)-/.test(o)){const [k,n]=o.split('-');start(k,0,+n)}
 else if(o==='lastweek'||o==='thisweek'){week=o==='lastweek'?week-1:weekly();modal('week')}
 else if(/^(player|main|reserve)-/.test(o)){
    const [k,n]=o.split('-'),other=k==='main'?'reserve':'main'
    if(k==='player'){
      const idx=clamp(+n,0,9)
      if(idx!==opt.player){opt.player=idx;gearSync()}
    }else{
      if(opt[other]===+n)opt[other]=opt[k]
      opt[k]=+n;gearStore()
    }
    save();modal('kit')
 }
 else if(o==='wear'){
   wearFrom=pane==='kit'||pane==='week'?pane:''
   draft=Object.fromEntries(Object.keys(catalog).map(k=>[k,opt[k]]));draft.main=opt.main;preview=draft.main;tab='suit';modal('wear')
 }
 else if(o.startsWith('scene-'))command(o.slice(6))
 else if(o.startsWith('tab-')){tab=o.slice(4);modal('wear')}
 else if(o.startsWith('look-')){if(tab==='skin')draft.main=+o.slice(5);else draft[tab]=+o.slice(5);preview=draft.main;modal('wear')}
 else if(o==='equip'){
   if(validSkin(draft.main,rec)){
     if(opt.reserve===draft.main)opt.reserve=opt.main;
     Object.assign(opt,draft,{plain:false,skin:0});gearStore();save()
     if(wearFrom)modal(wearFrom);else close()
     banner('已应用整套搭配');setTimeout(()=>{if(!room)banner('')},1400)
   }
 }
 else if(o==='try'){if(!room){tryOn=true;start('drill',0,0)}else modal('kit')}
 else if(o==='acceptSkin'){acquire(preview,rec);save();modal('wear')}
 else if(o.startsWith('bind-')){bind=o.slice(5);notice='';modal('keys')}
 else if(o==='keys'||o==='options'){notice=bind='';modal(o)}
 else if(o==='defaults'){bind='';notice='已恢复默认键位';opt.binds={};save();modal('keys')}
 else if(['create','join','createPairs','joinPartner'].includes(o))enterRoom(o)
 else if(o==='leave'){home()}
 else if(o==='copy'){
    const local=!!globalThis.AndroidRoom
    const path=local?'房间地址：'+(net.url||androidRoomUrl())+'\n房码：'+room.code+'\n好友请在「羽毛球第一视角游戏」App 好友对战页点「粘贴邀请」加入'
      :location.href.split('#')[0]+'#room='+room.code+(net.url!==defaultServer?'&server='+encodeURIComponent(net.url):'')
    copyText(path).then(ok=>{
      banner(local?(ok?'已复制地址与房码 '+room.code+' · 发给好友后点「粘贴邀请」':'复制失败，请把地址与房码 '+room.code+' 发给好友')
        :(ok?'邀请链接已复制':'复制失败：'+path))
    })
    if(!local)text('connect','')
    setTimeout(()=>banner(''),5200)
 }
 else if(o==='scan'){
  const box=el('devices')
  banner('正在搜索局域网设备…')
  if(box)box.innerHTML='<small>正在搜索同一 Wi-Fi 下运行本软件的设备…</small>'
  setTimeout(()=>{
    let list=[]
    try{list=JSON.parse(globalThis.AndroidBridge?.discover?.(1600)||'[]')}catch{}
    const out=el('devices')
    if(!out)return
    if(!Array.isArray(list)||!list.length){
      out.innerHTML='<small>没有发现设备。两台手机需连<b>同一 Wi-Fi</b>（或房主开热点）、对方已安装本版 App 并在好友对战页创建房间；部分公共 Wi-Fi 的设备隔离会阻止搜索，此时仍可手动输入地址。</small>'
      banner('');return
    }
    const esc=v=>String(v??'').replace(/[<>&"']/g,'')
    // 过滤掉本机（多网卡/广播回环），只留真正的好友设备。
    const own=(globalThis.AndroidRoom?.localUrls?.()||'').split('\n').filter(Boolean)
    const peers=list.filter(d=>d.ip&&!own.includes('ws://'+d.ip+':'+(Number(d.p)||8243)+'/play'))
    if(!peers.length){
      out.innerHTML='<small>只发现了本机，没有其他设备。请确认好友手机也打开了本软件；若仍未发现，改用「粘贴邀请」或手动输入地址。</small>'
      banner('');return
    }
    out.innerHTML=peers.map(d=>{
      const ip=esc(d.ip),port=Number(d.p)||8243,name=esc(d.a?.n)||'羽毛球球友'
      const rooms=Array.isArray(d.a?.r)?d.a.r.filter(c=>/^[A-Z0-9]{6}$/.test(c)):[]
      if(!rooms.length)return '<div class="devRow"><b>'+name+'</b><small>'+ip+'　·　尚未建房，等对方创建后重新搜索</small></div>'
      const doubles=d.a?.m==='doubles'
      return '<div class="devRow"><b>'+name+'</b><small>'+ip+'</small>'+
        rooms.map(c=>doubles
          ?'<button data-op="joinDev-'+ip+'-'+port+'-'+c+'-partner">一键加入 · 双打同队</button><button data-op="joinDev-'+ip+'-'+port+'-'+c+'-rival">双打对手</button>'
          :'<button data-op="joinDev-'+ip+'-'+port+'-'+c+'-join">一键加入 · 单打</button>').join('')+'</div>'
    }).join('')
    banner('发现 '+peers.length+' 台设备，点「一键加入」直接进房');setTimeout(()=>banner(''),4200)
  },40)
 }
 else if(o.startsWith('joinDev-')){
  const parts=o.slice(8).split('-'),how=parts.pop(),c=parts.pop(),port=parts.pop()||'8243',ip=parts.join('-')
  const addr='ws://'+ip+':'+port+'/play'
  endpoint=addr;code=c
  const a=el('server');if(a)a.value=addr
  const ci=el('code');if(ci)ci.value=c
  banner('正在加入 '+ip+' 的房间 '+c+'…')
  enterRoom(how==='partner'?'joinPartner':'join')
 }
 else if(o==='refreshServer'||o==='copyServer'||o==='pasteInvite'||o.startsWith('useServer-')){
    const urls=(globalThis.AndroidRoom?.localUrls?.()||'').split('\n').filter(Boolean)
    if(o==='copyServer'){
      const addr=el('server')?.value.trim()||urls[0]||''
      copyText(addr).then(ok=>banner(ok?'已复制地址：'+addr:'复制失败，请手动记录地址'))
      setTimeout(()=>banner(''),3600)
    }else if(o==='pasteInvite'){
      const apply=raw=>{
        const info=parseInvite(raw)
        if(!info.url&&!info.code){banner('剪贴板里没有邀请信息，请让房主点「复制邀请链接」');setTimeout(()=>banner(''),3600);return}
        if(info.url)endpoint=info.url
        if(info.code)code=info.code
        serverError='';modal('online')
        banner('已识别'+(info.url?'房间地址':'')+(info.url&&info.code?'与':'')+(info.code?'房码 '+info.code:'')+'，点「加入房间」即可')
        setTimeout(()=>banner(''),4200)
      }
      try{const raw=globalThis.AndroidBridge?.paste?.();if(typeof raw==='string'&&raw){apply(raw);return}}catch{}
      if(navigator.clipboard?.readText)navigator.clipboard.readText().then(apply).catch(()=>{banner('无法读取剪贴板，请长按输入框手动粘贴');setTimeout(()=>banner(''),3600)})
      else banner('无法读取剪贴板，请长按输入框手动粘贴')
    }else{
      const idx=o.startsWith('useServer-')?Number(o.slice(10)):0
      endpoint=urls[idx]||androidRoomUrl()||urls[0]||endpoint
      modal('online')
      toast(urls.length?'已读取 '+urls.length+' 个本机地址，已选第 '+(idx+1)+' 个':'未找到可用网卡，请确认已连接 Wi-Fi')
    }
 }
 else if(o==='ready')net.send('ready',{revision:room.revision,feint:opt.feint,ready:!room.seats[seat].ready,kit:myKit()})
 else if(o==='quit'){close();net.send('leave')}
 else if(o==='again'||o==='decline')net.send('again',{yes:o==='again'})
 else if(o.startsWith('type-'))net.send('mode',{mode:o.slice(5)})
 else if(o==='analysis'||o==='older'||o==='newer'){pageIndex=o==='analysis'?0:Math.max(0,pageIndex+(o==='older'?1:-1));modal('analysis')}
 else if(o==='playback')playback()
 else if(o==='endReplay')endReplay()
 else if(o==='camToggle'){camMode=camMode==='referee'?'follow':'referee';$('#replay [data-op=camToggle]').innerHTML=icon('play')+'　'+camLabel()}
 else if(o==='nextPoint'){film?.next?.()}
 else if(o.startsWith('watch-'))playbackArchive(o.slice(6))
 else if(o==='back')back()
 else if(o==='single')start()
 else if(o==='pause')pause()
 else if(o==='home')home()
 else if(o==='resume')resume()
 else if(o==='reset')start(game.opts.mode,stage,game.opts.feed)
 else if(o==='advance')start('tour',stage+1)
 else if(o==='t0')start('tour',0)
 else if(/^d[0-9]$/.test(o))start('drill',0,+o[1])
 else if(/^(level|goal|rival)\d+$/.test(o)){
   const [,k,v]=o.match(/^([a-z]+)(\d+)$/)
   opt[k]=Number(v);sync();save();if(k==='goal')back();else modal('level')
 }else if(o==='expand'){
   if(document.activeElement?.dataset.op==='expand')document.activeElement.blur()
   toggleFullscreen()
 }else if(['touch','autoRun'].includes(o)){
   release();opt[o]=!opt[o];touch.mode()
   if(o==='touch'){layout(opt.touch,0);view?.resize(opt.quality)}
   save();modal('options')
 }else if(/^fps(30|60|90|120)$/.test(o)){
   opt.fps=+o.slice(3);frameGate.reset();save();modal('options')
 }else if(['quality','trail','cinema','helpToggle','twoTap','sticky','feint','plain'].includes(o)){
   if(o==='quality'){
     opt.quality=(opt.quality+1)%3;view?.resize(opt.quality)
   }else{
     const k=o==='helpToggle'?'help':o
     opt[k]=!opt[k]
     if(game&&!game.opts.online){game.opts.feint=opt.feint}
   }
   save();modal('options')
 }else modal(o)
}
document.addEventListener('input',e=>{
 const {k,v}=e.target.dataset
 if(k){opt[k]=e.target.value/v;e.target.previousElementSibling.textContent=unit(k,e.target.value);sync();save()}
})
document.addEventListener('paste',e=>{
 const t=e.target
 if(!t?.id||!['server','code'].includes(t.id))return
 const raw=(e.clipboardData||globalThis.clipboardData)?.getData('text')||''
 const info=parseInvite(raw)
 if(!info.url&&!info.code)return
 e.preventDefault()
 if(info.url)endpoint=info.url
 if(info.code)code=info.code
 serverError='';modal('online')
 banner('已识别'+(info.url?'房间地址':'')+(info.url&&info.code?'与':'')+(info.code?'房码 '+info.code:'')+'，点「加入房间」即可')
 setTimeout(()=>banner(''),4200)
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(b&&b.dataset.op)cmd(b.dataset.op)
 else if(e.target===ui&&pane!=='summary')back()
})
document.addEventListener('pointerover',e=>{if(e.target.matches('button'))audio.ui('hover')})
document.addEventListener('pointerdown',e=>{
 audio.unlock()
 if(e.target.closest?.('button'))globalThis.AndroidBridge?.haptic?.(5)
},{capture:true})
court.addEventListener('contextmenu',e=>e.preventDefault())
function pointer(e){
 if(scene==='play'&&!opt.touch&&e.pointerType!=='touch')aim(axis(2*e.clientX/innerWidth-1,opt.sens),axis(2*e.clientY/innerHeight-1,opt.sens))
}
court.addEventListener('pointermove',pointer)
court.addEventListener('mousedown',e=>{
 if(scene!=='play'||pane||e.button>2||opt.touch||e.sourceCapabilities?.firesTouchEvents)return
 e.preventDefault();pointer(e)
 const code='Mouse'+e.button
 begin(actionFor(opt,code),code)
})
window.addEventListener('mouseup',e=>end('Mouse'+e.button))
court.addEventListener('pointercancel',()=>{if(source.startsWith('Mouse'))cancelHold()})
function assignBinding(code){
 const change=rebind(opt,bind,code)
 if(!change.ok){
   const msg=section.querySelector('.keymsg')
   if(msg)msg.textContent=bind.startsWith('Mouse')?'请按鼠标左、中或右键 · Esc 取消':'保留键或不支持 · 请换字母、数字或空格，Esc 取消'
   return
 }
 notice=slots[bind][1]+' 已设为 '+key(bind)+(change.swap?'，'+slots[change.swap][1]+' 已换为 '+key(change.swap):'')
 bind='';save();modal('keys')
}
section.addEventListener('contextmenu',e=>{if(pane==='keys')e.preventDefault()})
section.addEventListener('mousedown',e=>{
 if(e.target.closest('[data-op="back"],[data-op="options"],[data-op="defaults"]'))return
 if(bind.startsWith('Mouse')&&e.button<=2){
   e.preventDefault();e.stopPropagation()
   assignBinding('Mouse'+e.button)
 }
},true)
function controlPacket(m){
 const {KeyW,KeyA,KeyS,KeyD,ShiftLeft,ShiftRight,mx,mz,auto,fine}=m.keys
 return {keys:{KeyW,KeyA,KeyS,KeyD,ShiftLeft,ShiftRight,mx,mz,auto,fine},aim:m.aim}
}
function sendMovement(k){
 if(game?.opts.online&&!pane&&!netFrozen&&scene==='play'&&/^(Key[WASD]|ShiftLeft|ShiftRight)$/.test(k)){
   game.send('control',controlPacket(game))
   controlsAt=performance.now()
 }
}
// Android hardware back: walk the same navigation stack as Escape instead of
// dropping straight to the native "quit app" confirmation on every press.
window.__androidBack=()=>{
 if(scene==='replay'){endReplay();return true}
 if(pane){back();return true}
 if(scene==='play'){pause();return true}
 if(scene==='pause'){resume();return true}
 if(scene==='over'){home();return true}
 return false
}
window.addEventListener('keydown',e=>{
 const k=e.code
 if(e.altKey||e.metaKey||e.ctrlKey)return
 if(bind){
   e.preventDefault()
   if(e.repeat)return
   if(k==='Escape'){bind=notice='';modal('keys')}
   else assignBinding(k)
   return
 }
 if(e.target.tagName==='INPUT'&&k!=='Escape')return
 if(k==='Tab'&&pane){
    const list=[...section.querySelectorAll('button:not([disabled]),input,canvas[tabindex]')]
    if(list.length){e.preventDefault();list[(list.indexOf(document.activeElement)+(e.shiftKey?-1:1)+list.length)%list.length].focus()}
    return
 }
 if(scene==='play'&&!pane&&(/^(Arrow|Space|Tab)/.test(k)))e.preventDefault()
 if(e.repeat||transit)return
 audio.unlock()
 if(scene==='replay'){globalThis.__androidBackHandled=k==='Escape'||k==='KeyP';if(k==='Escape'||k==='KeyP')endReplay();return}
 if(k==='Escape'){globalThis.__androidBackHandled=!!(pane||scene==='play');if(pane)back();else if(scene==='play')pause();return}
 if(k==='KeyP'&&(!pane||pane==='pause'||pane==='summary')&&['play','pause','over'].includes(scene)){playback();return}
 if(k==='KeyU'){cmd('expand');return}
 if(pane)return
 if(k==='KeyH'){if(scene==='play')pause('help');else modal('help');return}
 if(scene==='menu'&&k==='Enter'&&!document.activeElement.matches('button')){start();return}
 if(scene!=='play')return
 if(game.opts.online&&netFrozen)return
 game.keys[k]=true;sendMovement(k)
 if(k==='KeyV'){
    opt.help=!opt.help;save()
    toast(opt.help?'已开启提示':'已隐藏提示 · V 恢复')
 }
 if(k==='Enter'&&game.state==='point'){game.confirmBreak(0);return}
 const action=actionFor(opt,k)
 if(action)begin(action,k)
})
window.addEventListener('keyup',e=>{
 end(e.code)
 if(!game)return
 const k=game.keys
 if(opt.sticky&&e.code.startsWith('Shift')&&(k.KeyW||k.KeyA||k.KeyS||k.KeyD))return
 k[e.code]=false
 if(opt.sticky&&!k.KeyW&&!k.KeyS&&!k.KeyA&&!k.KeyD)k.ShiftLeft=k.ShiftRight=false
 sendMovement(e.code)
})
let fullTimer
async function toggleFullscreen(){
 try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
 }catch{
   text('fullHint',opt.touch?'当前浏览器不支持网页全屏':'浏览器未允许网页全屏，可按 F11 切换')
   show('fullHint',true);clearTimeout(fullTimer);fullTimer=setTimeout(()=>show('fullHint',false),3100)
 }
}
document.addEventListener('fullscreenchange',()=>{
 const title=document.fullscreenElement?'退出全屏':'全屏'
 for(const b of document.querySelectorAll('[data-op=expand]')){
   b.setAttribute('aria-label',title);b.title=title+' U'
 }
 queueResize()
})
// Browser chrome, fullscreen and orientation can signal the same resize.
// Fit once, just before painting, and never reset the match clock.
let resizing=false
function queueResize(){resizing=true}
function fitScreen(turn){
 resizing=false
 const change=layout(opt.touch,turn)
 if(!change)return
 if(change.changed)touch.reorient()
 if(!view)return
 view.resize(opt.quality)
 if(!game||!['play','replay','pause','over'].includes(scene))return
 if(scene==='replay'){
   const frame=film.list[Math.floor(film.pos)]
   if(frame)view.draw(frame,rendered(),0)
 }else if(freeze||scene!=='play'||game.opts.online&&netFrozen){
   const q=view.draw(game,rendered(),0)
   if(scene!=='over')updateHud(q)
 }
}
window.addEventListener('resize',queueResize)
window.visualViewport?.addEventListener('resize',queueResize)
window.screen.orientation?.addEventListener?.('change',queueResize)
window.addEventListener('blur',()=>{if(scene==='replay')endReplay();if(scene==='play'&&!__TEST__){if(game.opts.online){release();game.send('release')}else pause()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='play'&&!__TEST__&&!game.opts.online)pause()})
court.addEventListener('webglcontextlost',e=>{e.preventDefault();pause()})
function advance(dt){
 const m=game,k=m.keys
 movementKeys(m)
 if(earlyTap){
   if(!m.incoming||m.attempt!==earlyTap.attempt||m.rally!==earlyTap.rally||m.failed||m.decision)earlyTap=null
   else if(m.eta<=.185&&m.p.cool<=0){submit(earlyTap.action);earlyTap=null}
 }
 const dx=+!!k.ArrowRight-+!!k.ArrowLeft,dy=+!!k.ArrowDown-+!!k.ArrowUp
 if(dx||dy)aim(m.aim.x+dx*dt*2.8,m.aim.y+dy*dt*2.8)
 if(pressed&&m.incoming){
   m.charge=clamp((m.time-heldSince)/.38)
   if(m.eta < -lateWindow)cancelHold()
 }
 const tempo=m.state==='point'||m.state==='ready'?1:m.speed*responseRate(m,opt.beginnerTime)
 debt+=dt*tempo*(slow>0?.31:1)
 slow=Math.max(0,slow-dt)
 flash*=Math.exp(-dt*23)
 while(debt>=step&&scene==='play'){m.tick();film.capture(m);debt-=step}
 hoard.feed(m,dt)
 targets(m)
 const q=view.draw(m,rendered(),dt,m.state==='ready'&&m.elapsed<dt+.001)
 updateHud(q)
}
const pacer=new FramePacer()
const frameGate=new FrameGate()
function loop(now){
 // Network heartbeats and snapshots stay on display refresh; only rendering
 // and local simulation obey the user's 30/60/90/120 FPS ceiling.
 onlineClock(now)
 const interval=frameGate.ready(now,opt.fps);last=now
 if(!interval){requestAnimationFrame(loop);return}
 const dt=clamp(interval/1000,0,.073),real=clamp(interval/1000,0,.25)
 if(resizing)fitScreen()
 else if(opt.touch&&scene==='play'&&!freeze&&!pane&&!netFrozen&&!document.hidden)
   view?.adjust(interval)
 // The point break is a real-time countdown: low-end devices must not stretch
 // the racket-swap window past its 3 seconds when the frame pacer runs slow.
 if(scene==='play'&&!freeze){if(game?.opts.online)networkTick(dt);else advance(game?.state==='point'?real:opt.touch?pacer.step(dt*1000):dt)}
 else if(scene==='replay'&&!freeze)replayTick(dt)
 requestAnimationFrame(loop)
}
if(__TEST__)window.qa={get m(){return game},get v(){return view},get scene(){return scene},
 advance,opt,start,audio,events,rec,viewport,touch,get pane(){return pane},get net(){return net},get room(){return room},get game(){return game},get hoard(){return hoard},modal:p=>modal(p),film:()=>film,replayTick,set freeze(v){freeze=v},input,androidBack:()=>window.__androidBack()}
requestAnimationFrame(loop)


function identify(){
 const o=game.opts
 text('mode',o.mode==='single'?'快打　/　'+o.goal+' 分局':modes[o.mode]+(o.mode==='tour'?'　'+(stage+1)+'/4':game.need===2?'　15 分':''))
 text('rival',o.mode==='doubles'?opt.touch?'对方':game.ai.name+' / '+players[game.actors[3].player].name:game.training?'陪练':game.ai.name)
 const mine=players[game.p.player].name
 text('myname',o.mode==='doubles'?mine+' / '+players[game.actors[2].player].name:mine)
 el('op').style.borderColor=players[game.a.player].color
}
function hudInfo(m){
 const point=m.state==='point',between=m.result?.gameOver&&!m.result.final
 const f=m.fmt,o=m.opts,n=m.round
 let t=''
 const names=['左','右'],lessons=lessonKeys(opt)
 if(m.need===2)t='局数 '+m.games.join(' : ')+'　'+(m.ends?'乙区':'甲区')+'\n'
 if(o.mode==='doubles')t+='搭档　'+players[m.actors[2].player].name+'　·　青色标记'
 else t+='我方 '+rackets[m.p.main]+'　/　对手 '+rackets[m.a.main]
 text('equip',t)
 let task=''
 if(o.mode==='zones'){
   task=f.tiles.map((v,k)=>'<b class="t'+v+'">'+names[k%2]+(k<2?'前':'后')+'</b>'+(k===1?'<br>':'')).join('')
 }else if(o.mode==='predict'){
   task='★ '+f.stars.join(' : ')+'　预测余 '+f.left[0]+' 次'
   if(m.state==='ready'&&m.lockout)task+='<br>第二拍 · '+Math.ceil(3-m.elapsed)+' 秒'+(m.server&&f.left[0]?'<br>'+btn('guess1',f.guess===1?'✓前场':'前场','')+btn('guess2',f.guess===2?'✓后场':'后场',''):'')
 }else if(o.mode==='duel')task=(m.server?'你进攻':'你防守')+' · 第 '+(n+!point)+' 球　'+f.attacks+'/3 拍'
 else if(o.mode==='coop')task='接力 '+f.transfers.join(' / ')+'　'+(f.change?'✓ 已变线':'请长短交替')
 else if(o.mode==='drill')task=['高远与扣杀','网前手感','接杀防守','反手过渡','左右调动','平抽快挡','接杀挡网','网前搓放','后场高吊','综合车轮'][o.feed]+' · '+m.stats.hits+' 次回球'
 else if(o.mode==='week')task=challenge[o.feed]+' · '+f.completed+' 次成功'
 else if(o.mode==='learn')task=lessons[o.feed]+' · '+(o.feed?
    ['','换握后轻挡','中路平抽','退到蓝圈再起跳','原地等低球','死球时换拍'][o.feed]:
    (opt.touch?['点高远','点吊球','点进攻']:[key('Mouse0')+'打深',key('Mouse2')+'轻放',key('Space')+'进攻'])[Math.floor(n/2)]||'')
 if(m.state==='ready'&&m.opts.online&&!m.lockout&&!m.feeding)task+='　发球 '+Math.max(0,Math.ceil(12+(o.mode==='predict'&&n<6?3:0)-m.elapsed))+'s'
 html('task',task)
 if(point){
   const left=Math.max(0,m.pointTime-m.elapsed)
   html('work',pointWork(m.p))
   const swapping=o.mode==='learn'&&o.feed===5
   const may=left>0&&(swapping||!m.result.final&&!m.training)
   const swap=m.switches?.[0]
   const button=may&&(m.p.swaps||between)?btn('swap',(swap?'取消换拍':'换 '+rackets[m.p.reserve])+(opt.touch?'':' · '+key('KeyB')),''):''
   html('interval',m.result.final&&!swapping?'':(between?'交换场区　'+m.games.join(' : ')+'<br>':'')+
      (m.confirm?.[0]?'已确认':button+(between?btn('ok','下一局 ↵',''):''))+
      (may?'<span id="timer"></span><div class="bar"></div>':''))
   if(el('timer')){text('timer',' '+left.toFixed(1)+'s');$('#interval .bar').style.transform='scaleX('+left/m.pointTime+')'}
   text('verdict',o.mode==='coop'?m.result.reason:m.training?'练习反馈':(m.result.win?o.mode==='doubles'?'我方':'你':'对手')+(m.result.final?'赢下比赛':between?'赢下本局':'得分'))
   const summary=pointReason(m.result.reason,m.result.pointWinner??m.result.w)
   const explain=m.miss?.i===0&&opt.help?m.miss.text:''
   text('reason',(explain&&!m.training&&['single','doubles','tour','standard'].includes(o.mode)?explain:summary)+'　/　'+m.rally+' 拍')
 }
}
let netFrozen=false,lastFrameAt=0,finishedId='',pending=false,hostingLocal=false,hostingMode=''
function banner(t){text('connect',t);show('connect',!!t)}
// 房主端把当前房码广播给原生发现服务，同 Wi-Fi 的好友点「搜索局域网设备」即可免输地址。
function announceRoom(){
 try{
  const b=globalThis.AndroidBridge
  if(!b?.announce)return
  const list=hostingLocal&&/^[A-Z0-9]{6}$/.test(code||'')?[code]:[]
  b.announce(JSON.stringify({n:players[opt.player]?.name||'',r:list,m:room?.mode||hostingMode||'standard'}))
 }catch{}
}
function networkEvent(p){
 if(p.op==='lost'&&game?.opts.online){
  net?.close();net=room=null;banner('');serverError=p.error
  if(scene!=='over'){game.result={void:true,final:true,win:false,reason:'连接中断 · 本地无有效结果，请重新加入查询'};finish(game.result)}
  return
 }
 if(p.op==='error'||p.op==='lost'||p.op==='left'||p.op==='revoked'){
  serverError=p.error||(p.op==='revoked'?'已由新连接接管原席位':p.op==='left'?'房间已解散或你已离开':'')
  if(serverError==='房码无效或已过期')serverError+=' · 请核对房主屏幕上的 6 位房码与地址'
  net?.close();room=net=null;hostingLocal=false;announceRoom();home();if(serverError)modal('online');return
 }
 if(p.op==='seat'){seat=p.i;code=p.code;serverError='';try{history.replaceState(null,'','#room='+code+(net.url!==defaultServer?'&server='+encodeURIComponent(net.url):''))}catch{};announceRoom();return}
 if(p.op==='retry'){banner('正在重连 · 保留原席位');netFrozen=true;return}
 // 判定帧恢复后若又长时间收不到新帧（例如手机短暂卡顿被房间服移出席位），
 // 主动用原凭证重连恢复，而不是停在“等待同步”。
 if(p.op==='seat')lastFrameAt=0
 if(p.op==='room'){
   room=p;netStatus=performance.now();netFrozen=p.stage!=='play';announceRoom()
   if(p.stage==='lobby'||p.stage==='countdown'){
     layout(opt.touch,0)
     audio.mode('menu');banner('');game=null;scene='menu';show('menu',true);show('hud',false);show('replay',false);court.style.display='none'
     if(!['kit','wear','acquire'].includes(pane))modal('lobby')
   }else if(p.stage==='play'){banner('');release();close();lastFrameAt=performance.now()}
   else if(p.stage==='ended'&&game){
     banner('')
     if(finishedId===p.game&&scene==='over'){modal('summary');return}
     finishedId=p.game
     const v=p.final,win=v.w===team(seat)||v.w==='both'
     const reason=v.reason==='正常结束'&&game.result?.reason?game.result.reason:
       ['主动退赛','掉线判负'].includes(v.reason)?(win?'对手':'我方')+v.reason:v.reason
     game.result={...game.result,final:true,win,void:v.w===-1,reason}
     finish(game.result)
   }
   return
 }
 if(p.op==='frame'){
   lastFrameAt=performance.now()
   if(!game?.opts.online||game.id!==p.game){
     const m=game=new Remote((op,a)=>net?.send(op,{rally:m.rally,...a}))
     m.id=p.game;film=new Replay();hideTime=flash=slow=0
     view.resize(opt.quality);court.style.display='block';show('menu',false);show('hud',true)
     close();scene='play';last=performance.now();audio.mode('play')
   }
   const first=game.frame<0||p.state.attempt!==game.attempt
   if(!game.apply(p.state))return
   if(first){game.cueHit=null;identify();view.draw(game,rendered(),.016,true);updateHud(null)}
   for(const [e,d] of p.events){
     if(e==='hit'&&d.special&&game.cue>0)game.cueHit=d
     else events(e,d)
   }
   // Draw the actual contact packet even if the next animation frame is late.
   // All decisions, clocks and scoring still come from the room.
   if(p.events.some(([e,d])=>e==='hit'&&d.special)&&scene==='play'&&!document.hidden){
     targets(game)
     updateHud(view.draw(game,rendered(),0))
   }
   if(game.state!=='over')film.capture(game)

 }
}
function legacyCopy(s){
 try{
  const t=document.createElement('textarea');t.value=s;t.setAttribute('readonly','')
  t.style.cssText='position:fixed;left:-9999px;top:0;opacity:0'
  document.body.appendChild(t);t.select();t.setSelectionRange(0,s.length)
  const ok=document.execCommand('copy');t.remove();return ok
 }catch{return false}
}
function copyText(s){
 s=String(s??'')
 try{const b=globalThis.AndroidBridge;if(typeof b?.copy==='function'&&b.copy(s))return Promise.resolve(true)}catch{}
 if(navigator.clipboard?.writeText)return navigator.clipboard.writeText(s).then(()=>true,()=>legacyCopy(s))
 return Promise.resolve(legacyCopy(s))
}
function parseInvite(raw){
 const s=String(raw||'')
 const info={url:'',code:''}
 const m=s.match(/wss?:\/\/[^\s，,；;）)】"'<>]+/i)
 if(m)info.url=m[0]
 const rest=info.url?s.replace(info.url,' '):s
 const c=rest.match(/(?:房码|房间码|房號|邀请码|code)\s*[:：]?\s*([A-Za-z0-9]{6})(?![A-Za-z0-9])/i)||rest.match(/(?:^|[^A-Za-z0-9])([A-Za-z0-9]{6})(?![A-Za-z0-9])/)
 if(c)info.code=c[1].toUpperCase()
 return info
}
async function enterRoom(op){
 code=el('code').value.toUpperCase().trim();endpoint=el('server').value.trim()
 if(op.startsWith('join')&&!/^[A-Z0-9]{6}$/.test(code)){text('hint2','请输入六位房码');return}
 if(endpoint&&!/^wss?:\/\//i.test(endpoint)){endpoint='ws://'+endpoint;const a=el('server');if(a)a.value=endpoint}
 const own=(globalThis.AndroidRoom?.localUrls?.()||'').split('\n').filter(Boolean)
 if(op.startsWith('join')&&own.includes(endpoint)){serverError='这是你本机的地址，请改成房主手机显示的 ws:// 地址，或点「粘贴邀请」';modal('online');return}
 if(op.startsWith('join')&&!endpoint){serverError='请填写房主手机显示的 ws:// 地址，或点「粘贴邀请」';modal('online');return}
 if(op.startsWith('create')&&!endpoint&&androidRoomUrl())endpoint=androidRoomUrl()
 if(pending)return
 pending=true;show('loading',true)
 try{
  if(!view)view=await createView(court,opt.quality)
  net?.close();net=connect(op==='createPairs'?'doubles':'standard',code,op.startsWith('create')?'create':'join',endpoint,networkEvent,op==='joinPartner')
  hostingLocal=!!globalThis.AndroidRoom&&op.startsWith('create')&&endpoint===androidRoomUrl()
  hostingMode=op==='createPairs'?'doubles':'standard'
  if(net)banner('正在连接球馆…')
 }catch(e){console.error(e);modal('error')}finally{show('loading',false);pending=false}
}
function onlineClock(now){
 if(!room)return
 const left=Math.ceil((room.left-now+netStatus)/1000)
 if(room.stage==='countdown')banner((room.first===seat?'你':room.first===team(seat)?'搭档':'对手')+'先发球　·　'+Math.max(1,left))
 if(room.stage==='frozen')banner('连接中断　·　等待重连 '+Math.max(0,left)+'s')
 if(room.stage==='resume')banner('比赛恢复　·　'+Math.max(1,left))
}
function networkTick(dt){
 const m=game
 if(!m||netFrozen)return
 if(lastFrameAt&&performance.now()-lastFrameAt>1200){
   lastFrameAt=performance.now();net?.reconnect?.();banner('正在同步 · 保留原席位');return
 }
 if(!pane)movementKeys(m)
 const now=performance.now()
 const dx=+!!m.keys.ArrowRight-+!!m.keys.ArrowLeft,dy=+!!m.keys.ArrowDown-+!!m.keys.ArrowUp
 if(dx||dy)aim(m.aim.x+dx*dt*2.8,m.aim.y+dy*dt*2.8)
 if(now-controlsAt>30){m.send('control',controlPacket(m));controlsAt=now}
 if(pressed&&m.incoming){m.charge=clamp((m.time-heldSince)/.38);if(m.eta < -lateWindow)cancelHold()}
 m.advance(dt)
 hoard.feed(m,dt)
 if(m.cueHit&&!m.cue){
   if(m.special&&m.state==='flight')events('hit',m.cueHit)
   m.cueHit=null
 }
 flash*=Math.exp(-dt*23)
 targets(m)
 const q=view.draw(m,rendered(),dt)
 updateHud(q)
}
