import test from 'node:test'
import assert from 'node:assert/strict'
import {Remote} from '../src/sync.js'

// A dive awaiting the server's confirmation used to freeze lying flat on slow
// phones: the pose-recovery counter ran on simulation time, which stops when
// the buffered projection is exhausted during a network stall. Recovery now
// runs on wall time and keeps unwinding the pose while stalled.
const wait=ms=>new Promise(r=>setTimeout(r,ms))

function stalled(){
  const r=new Remote(()=>0)
  r.sequence=-1;r.attempt=1;r.attemptPrev=1
  r.state='flight';r.frozen=false;r.fault=false;r.cue=0;r.slow=0;r.defense=0
  r.flight={end:2,at:t=>({x:0,y:1,z:t})}
  r.air=1;r.keys={};r.age=1 // projection exhausted — stall condition
  r.actors=[
    {shot:{time:-.5,kind:'dive'},x:0,z:0,vx:0,vz:0,fall:0,jump:0},
    {shot:{time:.2,kind:'drive'},x:0,z:0,vx:0,vz:0,fall:0,jump:0}
  ]
  ;[r.p,r.a]=r.actors
  return r
}

test('dive pose unwinds on wall time during a snapshot stall',async()=>{
  const r=stalled()
  r.advance(0) // prime the wall-clock origin
  await wait(650) // past the .55s recovery threshold, all while stalled
  r.advance(0)
  assert(r.actors[0].shot.time>-.5,'dive time advanced during stall, got '+r.actors[0].shot.time)
})

test('dive pose keeps frozen before the recovery threshold',async()=>{
  const r=stalled()
  r.advance(0)
  await wait(40)
  r.advance(0)
  // waitT is ~40ms, far below the .55s threshold: pose still held.
  assert(r.waitT<.55,'waitT small, got '+r.waitT)
})

test('waitT resets when no pose is waiting',async()=>{
  const r=stalled()
  r.actors[0].shot.time=.1 // nothing waiting
  r.advance(0)
  await wait(60)
  r.advance(0)
  assert.equal(r.waitT,0)
})
