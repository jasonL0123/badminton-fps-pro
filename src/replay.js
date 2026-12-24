import {step} from './flight.js'
// Keep seconds of simulation data only. A rally replay renders from the same
// world transforms and trajectories as live play without touching the match.
const limit=Math.round(6.5/step)
function actor(b){return {...b,shot:b.shot?{...b.shot}:null}}
// One presented-frame sample: everything the renderer needs, nothing else.
// Shared by the point replay ring buffer and the full-match recorder.
export function snapshot(m){
  const {time,ball,flight,server,hitter,air,elapsed,state,power,incoming,charge,eta,attempt,rally}=m
  const s={time,ball,flight,server,hitter,air,elapsed,state,power,incoming,charge,eta,attempt,rally,
   opts:m.opts,special:m.special,cue:m.cue,slow:m.slow,defense:m.defense,fault:m.fault,lastKind:m.lastKind,ends:m.ends,feeding:m.feeding,aim:m.aim,plan:m.plan?{...m.plan}:null,decision:m.decision,
   p:actor(m.p),a:actor(m.a),events:[]}
  if(m.actors?.length===4)s.actors=[s.p,s.a,actor(m.actors[2]),actor(m.actors[3])]
  return s
}
export class Replay {
  constructor(){this.reset();this.saved=null}
  reset(){this.savedThisRound=false;this.frames=new Array(limit);this.index=0;this.events=[]}
  sound(ev,d){this.events.push([ev,d])}
  capture(m){
    if(m.state==='ready'||m.state==='over'||m.state==='point'&&m.elapsed>.49)return
    const s=snapshot(m)
    s.events=this.events;this.events=[]
    this.frames[this.index%limit]=s;this.index++
    if(m.state==='point'&&m.elapsed>=.30&&!this.savedThisRound){this.saved=this.clip();this.savedThisRound=true}
  }
  clip(){
    const n=this.index%limit
    return this.index<=limit?this.frames.slice(0,n||this.index):this.frames.slice(n).concat(this.frames.slice(0,n))
  }
  get available(){return this.index>12||!!this.saved}
  play(){this.clock=0;this.list=this.index>12?this.clip():this.saved;this.pos=0;this.played=-1}
  // External frame list (full-match archive): same clip shape, driven as-is.
  playList(frames){this.clock=0;this.list=frames;this.pos=0;this.played=-1}
  step(dt,emit){
    const t=this.list[0].time+(this.clock+=dt*.52)
    while(this.pos<this.list.length-1&&this.list[this.pos+1].time<=t)this.pos++
    const k=Math.floor(this.pos)
    while(this.played<k){
      const f=this.list[++this.played]
      for(const [type,data] of f.events)emit(type,data,f)
    }
    // Archived clips are sampled at ~15 Hz: blend between the two surrounding
    // frames so playback stays smooth. Native 144 Hz ring-buffer clips are
    // already dense, and blending them is harmless.
    const f=this.list[k],g=this.list[k+1]
    if(!g||f.attempt!==g.attempt||f.state!==g.state||g.time<=f.time)return f
    const r=Math.min(1,Math.max(0,(t-f.time)/(g.time-f.time)))
    return blend(f,g,r)
  }
  get ended(){return this.pos>=this.list.length-1}
  get fraction(){return this.pos/(this.list.length-1)}
  // Jump to the start of the next attempt (archive browsing).
  next(){const a=this.list[Math.floor(this.pos)]?.attempt
    let i=Math.floor(this.pos)+1
    while(i<this.list.length&&this.list[i].attempt===a)i++
    if(i<this.list.length){this.pos=i;this.played=Math.max(this.played,i-1);this.clock=this.list[i].time-this.list[0].time}}
}
const mix=(a,b,r)=>a+(b-a)*r
const lerpV=(a,b,r)=>({x:mix(a.x,b.x,r),y:mix(a.y??0,b.y??0,r),z:mix(a.z,b.z,r)})
function blendActor(a,b,r){
  const s={...a,x:mix(a.x,b.x,r),z:mix(a.z,b.z,r),y:mix(a.y||0,b.y||0,r),
    vx:mix(a.vx||0,b.vx||0,r),vz:mix(a.vz||0,b.vz||0,r),
    fall:mix(a.fall||0,b.fall||0,r),jump:mix(a.jump||0,b.jump||0,r),
    split:mix(a.split||0,b.split||0,r),
    cool:mix(a.cool||0,b.cool||0,r),energy:mix(a.energy||1,b.energy||1,r)}
  if(a.shot&&b.shot){
    const ac=a.shot.contact,bc=b.shot.contact
    s.shot={...a.shot,time:mix(a.shot.time,b.shot.time,r),
      contact:ac&&bc?{x:mix(ac.x,bc.x,r),y:mix(ac.y,bc.y,r),z:mix(ac.z,bc.z,r)}:ac||bc}
  }
  return s
}
function blend(f,g,r){
  const m=Object.assign(Object.create(Object.getPrototypeOf(f)||{}),f)
  m.time=mix(f.time,g.time,r)
  m.air=mix(f.air||0,g.air||0,r)
  m.elapsed=mix(f.elapsed||0,g.elapsed||0,r)
  m.charge=mix(f.charge||0,g.charge||0,r)
  m.eta=mix(f.eta??10,g.eta??10,r)
  m.ball=f.flight&&g.flight&&f.flight===g.flight&&(!f.flight.net||m.air<f.flight.crossing)
    ?f.flight.at(m.air):f.ball&&g.ball?lerpV(f.ball,g.ball,r):f.ball||g.ball
  m.p=blendActor(f.p,g.p,r);m.a=blendActor(f.a,g.a,r)
  if(f.actors?.length===4)
    m.actors=[m.p,m.a,blendActor(f.actors[2],g.actors[2],r),blendActor(f.actors[3],g.actors[3],r)]
  return m
}
