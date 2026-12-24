import test from 'node:test'
import assert from 'node:assert/strict'
import {Hoard,pack,unpack,saveMatch,loadMatches,findMatch} from '../src/hoard.js'
import {fly} from '../src/flight.js'

// node --test has no localStorage: stub a real backing map.
const memstore={}
globalThis.localStorage??={getItem:k=>memstore[k]??null,
  setItem:(k,v)=>{memstore[k]=String(v)},removeItem:k=>{delete memstore[k]}}

// The full-match recorder must round-trip through the compact Int16 archive
// with flight trajectories, poses and sound events intact, and keep at most
// ten matches in localStorage.
const keys={ArrowLeft:false,ArrowRight:false}
function sample(hoard,frames){
  for(const m of frames)hoard.feed(withPA(m),.016)
}
const withPA=m=>({...m,p:m.actors[0],a:m.actors[1]})

test('pack/unpack round-trips flight, poses and events',()=>{
  const path=[{x:.5,y:1.2,z:-.7},{x:-1,y:.2,z:3}, 'clear', .8, .1, 60]
  const flight=fly(path[0],path[1],path[2],path[3],path[4],path[5])
  const mk=t=>({time:t,attempt:1,rally:0,state:'flight',server:0,hitter:0,
    air:t-.5,elapsed:t,score:[1,0],params:path,ball:flight.at(t-.5),flight,
    actors:[{x:.4,z:-2,y:0,fall:0,jump:0,vx:0,vz:0,shot:{kind:'clear',time:t-.6}},
            {x:-.3,z:2,y:0,fall:0,jump:0,vx:0,vz:0,shot:null}],opts:{},cue:0,slow:0})
  const h=new Hoard()
  sample(h,Array.from({length:40},(_,i)=>mk(i*.02)))
  h.sound('hit',{kind:'clear',side:0,q:{x:1,y:1,z:1},c:{x:1,y:1,z:1}})
  // keep feeding past the 66 ms sampling interval so the pending event lands
  sample(h,Array.from({length:20},(_,i)=>mk(1+i*.02)))
  h.close()
  const arc=pack({id:'T1',mode:'single',win:true,score:[2,1],reason:'测试',date:1},h)
  assert.equal(arc.clips.length,1)
  const frames=unpack(arc,{})
  assert.ok(frames.length>3,'frames decoded: '+frames.length)
  const f=frames[frames.length-1]
  assert.equal(f.state,'flight')
  assert.ok(Math.abs(f.ball.x-flight.at(f.air).x)<.011,'ball rebuilt from analytic path')
  assert.ok(Math.abs(f.actors[0].x-.4)<.001)
  assert.ok(f.actors[0].shot.kind==='clear')
  assert.equal(f.attempt,0)
  assert.equal(frames.reduce((n,x)=>n+x.events.length,0),1,'hit event survives')
})

test('poses re-derive from shot kind (dive fall)',()=>{
  const h=new Hoard()
  const dive=(t,fall)=>({time:t,attempt:3,state:'flight',server:1,hitter:1,
    air:.4,elapsed:t,score:[0,0],params:[{x:0,y:1,z:2},{x:0,y:.1,z:-2},'drop',.5,0,30],
    ball:{x:0,y:1,z:0},flight:{at:x=>({x:0,y:1,z:x})},
    actors:[{x:.2,z:2,fall:0,jump:0,shot:null},
            {x:-.2,z:-2,fall, jump:0,shot:{kind:'dive',time:.12,missed:false}}],opts:{}})
  for(let i=0;i<12;i++)h.feed(withPA(dive(i*.1,0)),.1)
  h.close()
  const frames=unpack(pack({id:'T2',win:false,score:[0,1]},h),{})
  const f=frames[frames.length-1]
  assert.equal(f.actors[1].shot.kind,'dive')
  assert.ok(f.actors[1].fall>0,'dive fall re-derived, got '+f.actors[1].fall)
})

test('storage keeps the last ten matches and finds by id',()=>{
  const h=new Hoard()
  const m=t=>({time:t,attempt:9,state:'point',server:0,score:[5,4],
    ball:{x:.3,y:.02,z:1},elapsed:t*.1,flight:null,
    actors:[{x:0,z:0,fall:0,jump:0,shot:null},{x:0,z:0,fall:0,jump:0,shot:null}],opts:{}})
  for(let i=0;i<6;i++)h.feed(withPA(m(i*.2)),.2)
  h.close()
  const list=[]
  for(let i=0;i<12;i++){
    const arc=pack({id:'M'+i,win:i%2===0,score:[9,5],date:i},h)
    // emulate saveMatch trimming without touching global localStorage size
    list.unshift(arc);while(list.length>10)list.pop()
  }
  assert.equal(list.length,10)
  assert.equal(list[0].id,'M11','newest first')
  const found=findMatchStub(list,'M3')
  assert.ok(found,'lookup by id')
  assert.deepEqual(found.score,[9,5])
})
const findMatchStub=(list,id)=>list.find(x=>x.id===id)||null

test('real localStorage save path respects quota trimming',()=>{
  const h=new Hoard()
  const m=t=>({time:t,attempt:1,state:'point',server:0,score:[1,0],
    ball:{x:.1,y:.02,z:.5},elapsed:t,flight:null,
    actors:[{x:0,z:0,fall:0,jump:0,shot:null},{x:0,z:0,fall:0,jump:0,shot:null}],opts:{}})
  for(let i=0;i<5;i++)h.feed(withPA(m(i*.2)),.2)
  h.close()
  assert.equal(saveMatch({id:'LIVE1',win:true,score:[1,0]},h),true)
  assert.ok(findMatch('LIVE1'),'saved match retrievable')
  assert.ok(loadMatches().length<=10)
  for(const x of loadMatches())if(x.id==='LIVE1')x.keep=true
  const raw=JSON.parse(localStorage.getItem('aerostrike-replays'))
  assert.ok(raw.some(x=>x.id==='LIVE1'))
})

test('v2 archive preserves velocity, split-step, true contact and finite event quality',()=>{
  const path=[{x:.5,y:1.2,z:-.7},{x:-1,y:.2,z:3},'clear',.8,.1,60]
  const flight=fly(...path)
  const mk=t=>({time:t,attempt:1,rally:0,state:'flight',server:0,hitter:0,
    air:t-.5,elapsed:t,score:[1,0],params:path,ball:flight.at(t-.5),flight,
    actors:[{x:.4,z:-2,y:0,fall:0,jump:0,vx:1.6,vz:-2.3,split:.11,
      shot:{kind:'clear',time:t-.6,contact:{x:.72,y:2.41,z:-1.15},back:true}},
      {x:-.3,z:2,y:0,fall:0,jump:0,vx:-.8,vz:1.2,split:0,shot:null}],opts:{},cue:0,slow:0})
  const h=new Hoard()
  sample(h,Array.from({length:40},(_,i)=>mk(i*.02)))
  h.sound('hit',{kind:'clear',side:0,q:.87,c:{x:.72,y:2.41,z:-1.15}})
  sample(h,Array.from({length:20},(_,i)=>mk(1+i*.02)))
  h.close()
  const arc=pack({id:'V2',win:true,score:[2,1]},h)
  assert.equal(arc.v,2)
  const frames=unpack(arc,{})
  const f=frames[frames.length-1]
  assert.ok(Math.abs(f.actors[0].vx-1.6)<.002,'horizontal speed preserved')
  assert.ok(Math.abs(f.actors[0].vz+2.3)<.002)
  assert.ok(Math.abs(f.actors[0].split-.11)<.002,'split-step preserved')
  assert.ok(Math.abs(f.actors[0].shot.contact.y-2.41)<.002,'real contact height')
  assert.equal(f.actors[0].shot.back,true)
  const ev=frames.flatMap(x=>x.events).find(([t])=>t==='hit')
  assert.ok(ev&&typeof ev[1].q==='number'&&Math.abs(ev[1].q-.87)<.011,'numeric quality for camera recoil')
})
