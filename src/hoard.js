import {fly} from './flight.js'
import {snapshot} from './replay.js'
import {divePose} from './rules.js'

// Full-match recorder. Samples the presented state (local and online matches
// render through the same two feed points) at ~15 Hz into clips of one
// attempt each, packs them into an Int16 binary archive, and keeps the last
// ten matches in localStorage. Flight frames store the rally's analytic path
// plus a coarse air time; the decoder rebuilds the exact shuttle trajectory
// from fly(), so fast smashes stay perfectly smooth. Poses fall/jump are
// re-derived from shot.kind/time with the same formulas the live renderer
// uses.
const KEY='aerostrike-replays'
const MAXMATCHES=10
// 25 Hz gives the referee-camera pose rebuild enough temporal resolution for
// footwork, weight transfer and racket arc without bloating the ten-match store.
const IV=.040
const STATES=['ready','serve','flight','point','over']
const EVS=['swing','hit','net','land']
const FLY=2

// ---- capture ----------------------------------------------------------
export class Hoard{
  constructor(){this.reset()}
  reset(){this.clips=[];this.cur=null;this.att=null;this.acc=0;this.ev=[]}
  sound(ev,d){if(this.cur)this.ev.push([ev,d])}
  feed(m,dt){
    if(!m||!Number.isFinite(m.time)||m.state==='over')return
    if(m.attempt!==this.att){this.close();this.att=m.attempt;
      this.cur={sv:m.server??0,sc:m.score?m.score.slice():null,db:m.actors?.length===4,
        paths:[],frames:[],t0:m.time,evs:[]}}
    const c=this.cur
    const rally=m.rally||0
    if(m.state==='flight'&&m.flight&&m.params&&c.paths.length<=rally)
      c.paths[rally]=m.params
    this.acc+=dt
    if(this.acc<IV)return
    this.acc%=IV
    const s=snapshot(m)
    c.frames.push(s)
    if(this.ev.length){s._ev=this.ev;this.ev=[]}
  }
  close(){if(this.cur&&this.cur.frames.length>3)this.clips.push(this.cur);this.cur=null;this.att=null;this.ev=[]}
  get empty(){return !this.clips.length}
}

// ---- pack -------------------------------------------------------------
const kidx=(kinds,k)=>{if(k==null)return 0;let i=kinds.indexOf(k);if(i<0){kinds.push(k);i=kinds.length-1}return i+1}
const i16=(v,lo=-32767,hi=32767)=>Math.max(lo,Math.min(hi,Math.round(v)))
const r6=v=>Number.isFinite(v)?Math.round(v*1e3)/1e3:0
export function pack(meta,hoard){
  const clips=[]
  for(const c of hoard.clips){
    if(!c.frames.length)continue
    const kinds=[],evs=[],body=[]
    let prevT=c.frames[0].time
    for(const [fi,f] of c.frames.entries()){
      const row=[i16((f.time-prevT)*1000,0),STATES.indexOf(f.state)<0?FLY:STATES.indexOf(f.state)]
      prevT=f.time
      if(row[1]===FLY){
        row.push(i16(f.rally||0),i16(f.hitter??0),i16((f.air||0)*10000,0))
      }else{
        row.push(i16((f.ball?.x||0)*1000),i16((f.ball?.y||0)*1000),i16((f.ball?.z||0)*1000),
          i16((f.elapsed||0)*1000,0))
      }
      for(const a of f.actors||[f.p,f.a]){
        // v2: velocity, split-step, and the true contact point drive realistic
        // footwork and stroke reconstruction in the referee-camera replay.
        row.push(i16(a.x*1000),i16(a.z*1000),
          a.shot?kidx(kinds,a.shot.kind):0,
          a.shot?i16(a.shot.time*1000):-32767,
          a.shot&&a.shot.missed?1:0,
          i16((a.vx||0)*1000),i16((a.vz||0)*1000),i16((a.split||0)*1000,0),
          i16((a.shot?.contact?.x||0)*1000),i16((a.shot?.contact?.y||0)*1000),
          i16((a.shot?.contact?.z||0)*1000),a.shot?.back?1:0)
      }
      row.push(i16(f.cue||0),i16(f.slow||0),i16(f.defense||0),i16(f.fault?1:0),
        i16(f.incoming?1:0),i16((f.charge||0)*1000,0),i16((f.eta??10)*100))
      body.push(row)
      for(const [type,d] of f._ev||[])
        evs.push(fi,EVS.indexOf(type),d?.side?1:0,kidx(kinds,d?.kind),d?.back?1:0,
          i16((d?.c?.x||0)*1000),i16((d?.c?.y||0)*1000),i16((d?.c?.z||0)*1000),
          i16((d?.q||0)*100))
    }
    const width=Math.max(...body.map(r=>r.length))
    const flat=new Int16Array(body.length*width)
    body.forEach((r,i)=>flat.set(r,i*width))
    const bytes=new Uint8Array(flat.buffer,0,flat.length*2)
    let bin=''
    for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode(...bytes.subarray(i,i+8192))
    clips.push({v:2,sv:c.sv,sc:c.sc,db:c.db?1:0,
      pa:c.paths.map(p=>p?p.map(v=>typeof v==='number'?Math.round(v*1e3)/1e3:
        v&&typeof v==='object'?{x:r6(v.x),y:r6(v.y),z:r6(v.z)}:v):null),
      kinds,t0:Math.round(c.t0*1e3)/1e3,evs,bin,width,n:body.length})
  }
  // Remember each actor's outfit/racket so referee-camera replays show the
  // same kits that were worn during the match instead of the default kit.
  const sample=hoard.clips.find(c=>c.frames.length)?.frames[0]
  const cast=sample?.actors||(sample?[sample.p,sample.a]:null)
  const kits=cast?.map(a=>[a.main??0,a.skin??0,a.suit??0,a.player??0])||[]
  return {v:2,...meta,kits,clips}
}

// ---- unpack -----------------------------------------------------------
const pose=(a)=>{
  if(!a.shot)return a
  const t=a.shot.time,kind=a.shot.kind
  if(kind==='dive')a.fall=divePose(t).fall
  if(kind==='jump')a.jump=.38*Math.max(0,Math.min(1,1-((t-.015)/.195)**2))
  return a
}
export function unpack(arc,optBase){
  const frames=[]
  for(const [ci,c] of arc.clips.entries()){
    const bytes=Uint8Array.from(c.bin,ch=>ch.charCodeAt(0)&255)
    const flat=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength>>1)
    const w=c.width,n=c.n,db=c.db,v2=(c.v||1)>=2&&w>=(db?4:2)*12+7
    const kits=arc.kits||[]
    const paths=c.pa.map(p=>p?fly(p[0],p[1],p[2],p[3],p[4],p[5]??Infinity):null)
    let t=c.t0
    for(let i=0;i<n;i++){
      const r=i*w;let o=r
      const dt=flat[o++]/1000
      const st=STATES[flat[o++]]||'flight'
      t+=dt
      const f={time:t,state:st,attempt:ci,server:c.sv,opts:{...optBase,help:false},
        cue:0,slow:0,defense:0,fault:0,incoming:0,charge:0,eta:10,events:[],
        feeding:false,ends:0,elapsed:0,special:0,power:0,aim:{x:0,y:0},plan:null,
        decision:null,lastKind:'',result:null,pointTime:0,lockout:0}
      if(st==='flight'){
        const fli=flat[o++]
        f.hitter=flat[o++]
        f.air=flat[o++]/10000
        f.rally=fli
        f.flight=paths[fli]||paths.find(Boolean)||null
        if(f.flight)f.ball=f.flight.net&&f.flight.bounce&&f.air>f.flight.crossing
          ?f.flight.bounce.at(Math.min(f.air,f.flight.bounce.end))
          :f.flight.at(f.air)
      }else{
        f.ball={x:flat[o++]/1000,y:flat[o++]/1000,z:flat[o++]/1000}
        f.elapsed=flat[o++]/1000
        f.flight=null
      }
      if(!f.ball||!Number.isFinite(f.ball.x))f.ball={x:0,y:1.2,z:0}
      const mk=(x,z,sk,st,miss,i)=>{
        const kit=kits[i]||[0,0,0,0]
        const a={x:x/1000,z:z/1000,vx:0,vz:0,y:0,fall:0,jump:0,split:0,cool:0,
          work:null,main:kit[0],skin:kit[1],suit:kit[2],player:kit[3],energy:1,shot:null}
        if(v2){
          a.vx=flat[o++]/1000;a.vz=flat[o++]/1000;a.split=flat[o++]/1000
          a._c=[flat[o++]/1000,flat[o++]/1000,flat[o++]/1000]
          a._back=!!flat[o++]
        }
        if(sk){
          const ct=a._c||[a.x,.9,a.z]
          a.shot={kind:c.kinds[sk-1]||'drive',time:st/1000,missed:!!miss,
            contact:{x:ct[0],y:ct[1],z:ct[2]}}
          if(v2)a.shot.back=a._back
          pose(a)
        }
        delete a._c;delete a._back
        return a
      }
      const p0=mk(flat[o++],flat[o++],flat[o++],flat[o++],flat[o++],0)
      const p1=mk(flat[o++],flat[o++],flat[o++],flat[o++],flat[o++],1)
      if(db){
        const p2=mk(flat[o++],flat[o++],flat[o++],flat[o++],flat[o++],2)
        const p3=mk(flat[o++],flat[o++],flat[o++],flat[o++],flat[o++],3)
        f.actors=[p0,p1,p2,p3]
      }else f.actors=[p0,p1]
      ;[f.p,f.a]=f.actors
      const tail=r+(st==='flight'?5:6)+(db?4:2)*(v2?12:5)
      f.cue=flat[tail];f.slow=flat[tail+1];f.defense=flat[tail+2]
      f.fault=flat[tail+3]
      // incoming gates plan usage in the renderer; archived frames carry no
      // interception plan, so never mark the ball as interceptable.
      f.incoming=!!flat[tail+4]&&!!f.plan
      f.charge=flat[tail+5]/1000;f.eta=flat[tail+6]/100
      frames.push(f)
    }
    // Older archives (v1) had no velocity channel: derive velocities from the
    // position deltas so footwork and leaning still animate instead of sliding.
    if(!v2){
      const base=frames.length-n
      for(let i=base+1;i<frames.length;i++){
        const prev=frames[i-1],cur=frames[i]
        if(prev.attempt!==cur.attempt)continue
        const dt=Math.max(.008,cur.time-prev.time)
        for(let j=0;j<cur.actors.length;j++){
          cur.actors[j].vx=(cur.actors[j].x-prev.actors[j].x)/dt
          cur.actors[j].vz=(cur.actors[j].z-prev.actors[j].z)/dt
        }
      }
    }
    const base=frames.length-n,evWidth=v2?9:5
    for(let i=0;i+evWidth<=c.evs.length;i+=evWidth){
      const fi=c.evs[i],type=c.evs[i+1],side=c.evs[i+2],kind=c.evs[i+3],back=c.evs[i+4]
      const f=frames[base+fi]
      if(f&&EVS[type]){
        const evc=v2?{x:c.evs[i+5]/1000,y:c.evs[i+6]/1000,z:c.evs[i+7]/1000}:f.ball
        const q=v2?c.evs[i+8]/100:.5
        f.events.push([EVS[type],{side,kind:c.kinds[kind-1]||'drive',back,
          c:f.ball?{...f.ball}:evc?{...evc}:null,q:Number.isFinite(q)?q:.5}])
      }
    }
  }
  frames.sort((a,b)=>a.time-b.time)
  return frames
}

// ---- storage ----------------------------------------------------------
export function saveMatch(meta,hoard){
  try{
    const list=JSON.parse(localStorage.getItem(KEY)||'[]')
    list.unshift(pack(meta,hoard))
    while(list.length>MAXMATCHES)list.pop()
    while(true){
      try{localStorage.setItem(KEY,JSON.stringify(list));return true}
      catch{if(list.length>1)list.pop();else return false}
    }
  }catch{return false}
}
export function loadMatches(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch{return[]}}
export function findMatch(id){return loadMatches().find(x=>x.id===id)||null}
