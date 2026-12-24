import {protocol} from './sync.js'
const location=globalThis.location||{protocol:'file:',hostname:''}
const base=location.protocol==='file:'?'ws://127.0.0.1:8243/play':location.origin.replace(/^http/,'ws')+'/play'
export const defaultServer=location.hostname.endsWith('github.io')||location.hostname.endsWith('.githack.com')?'':base
export function connect(mode,code,op,endpoint,callback,partner=false){
 const schema=location.protocol==='https:'?'wss:':'ws:'
 const androidLan=!!globalThis.AndroidRoom
 let url
 try{
   url=new URL(endpoint||defaultServer)
   if(!['ws:','wss:'].includes(url.protocol)||url.username||url.password||!androidLan&&schema==='wss:'&&url.protocol!==schema)throw Error()
 }catch{callback({op:'error',error:androidLan?'本机房间服地址需以 ws:// 开头，请勿改成 wss://':'请输入可用的房间服务地址，HTTPS 页面需要 wss://'});return}
 let seq=0,attempt=0,ended=false,timer,wait,heart,game='',seat,active=false,action=op,socket=null,retries=0
 const auth=()=>{try{return sessionStorage.getItem(url.href+'/'+code)}catch{}}
 const send=(op,args={})=>{if(socket&&socket.readyState===1){try{socket.send(JSON.stringify({op,game,attempt,seq:++seq,...args}));return seq}catch{}}}
 function dial(){
   if(ended)return
   let ws
   try{ws=socket=new WebSocket(url)}catch{ended=true;callback({op:'error',error:'无法建立连接，请确认地址以 ws:// 开头'});return}
   const timeout=setTimeout(()=>{if(ws.readyState===0)ws.close()},5500)
   ws.onopen=()=>{
     clearTimeout(timeout);send(action,{version:protocol,code,mode,partner,token:auth()||seat?.token})
     // 独立心跳：不依赖局内渲染循环或服务器 ping，慢设备/短暂卡顿时也能保住席位。
     clearInterval(heart);heart=setInterval(()=>send('heart'),1500)
     clearTimeout(wait)
     wait=setTimeout(()=>{
       if(seat||ended||socket!==ws)return
       ended=true;ws.close()
       callback({op:'error',error:androidLan?'等待房间回应超时：请让房主保持 App 在前台并已创建房间，再核对地址与房码':'连接房间服超时，请检查地址或稍后重试'})
     },9000)
   }
   ws.onmessage=e=>{
     if(ended||socket!==ws)return
     let p;try{p=JSON.parse(e.data)}catch{return}
     if(!p||typeof p.op!=='string')return
     if(p.op==='ping'){send('pong',{t:p.t});send('heart');return}
     if(p.op==='seat'){
       seat=p;code=p.code;action='resume';retries=0;clearTimeout(wait)
       try{sessionStorage.setItem(url.href+'/'+code,p.token)}catch{}
     }
     if(p.op==='frame'){attempt=p.state.attempt;game=p.game}
     if(p.op==='room'){active=p.stage==='play';game=p.game||''}
     if(['left','revoked','error'].includes(p.op)){
       if(p.op!=='error'||!seat||action==='resume'&&retries){ended=true;ws.close()}
     }
     if(ended&&seat&&p.op==='error')callback({op:'lost',error:p.error})
     else callback(p)
   }
   ws.onclose=()=>{
     clearTimeout(timeout);clearTimeout(wait);clearInterval(heart)
     if(ended||ws!==socket)return
     active=false
     if(!seat||retries++>=36){callback({op:seat?'lost':'error',error:seat?'未恢复连接，请用原邀请重新进入':androidLan?'连不上房间服：请两台手机都装本版 App，连同一 Wi-Fi（或房主开热点让好友连），地址保持 ws:// 不要改 wss://':'未连接到房间服务，请先启动联机版或检查服务器地址'});return}
     callback({op:'retry'});timer=setTimeout(dial,900)
   }
 }
 function reconnect(){
   if(ended||!socket)return
   clearTimeout(timer);clearTimeout(wait);clearInterval(heart)
   const old=socket;socket=null
   try{old.close()}catch{}
   retries=0;dial()
 }
 dial()
 return {send,reconnect,get active(){return active},get seat(){return seat},url:url.href,
   close(){ended=true;clearTimeout(timer);clearTimeout(wait);clearInterval(heart);try{socket?.close()}catch{}}}
}
