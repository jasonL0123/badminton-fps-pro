import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/game.js'
import {step,fly} from '../src/flight.js'

// The match clock advances through a fixed 1/144 s tick driven by a debt
// accumulator, so the presented ball speed must be identical whether the
// renderer fires 24, 30, 60 or 144 times per second.
test('ball speed is identical at 24/30/60/144 Hz frame pacing',()=>{
  const run=(dt,wall=6)=>{
    const m=new Match({mode:'drill',feed:0,seed:91,online:false})
    let debt=0,t=0,ball=null
    for(let i=0;i<Math.ceil(wall/dt);i++){
      debt+=dt
      while(debt>=step&&m.state!=='over'){m.tick();debt-=step}
      t+=dt
      if(!ball&&m.time>=3)ball={x:m.ball.x,y:m.ball.y,z:m.ball.z,time:m.time}
    }
    return {ball,time:m.time}
  }
  const ref=run(1/144)
  assert.ok(ref.ball,'reference run reached flight')
  assert.ok(Math.abs(ref.time-6)<=2*step+1e-9,'clock tracks wall time')
  for(const hz of [24,30,60]){
    const r=run(1/hz)
    assert.ok(Math.abs(r.time-6)<=2*step+1e-9,`${hz} Hz: clock tracks wall time`)
    // The first tick crossing sim-time 3 s must be the same tick, so the
    // sampled ball position has to match the 144 Hz reference exactly.
    assert.ok(Math.abs(r.ball.time-ref.ball.time)<1e-9,`${hz} Hz: same sample tick`)
    for(const k of ['x','y','z'])
      assert.ok(Math.abs(r.ball[k]-ref.ball[k])<1e-9,`${hz} Hz: ball ${k} identical`)
  }
})

// A net hit is physical: the shuttle reflects off the tape and lands back on
// the hitter's side before the point is called.
test('net hits bounce off the tape and drop on the hitter side',()=>{
  const f=fly({x:0,y:.9,z:-2},{x:.6,y:0,z:6},'drive',1,1.5)
  assert.equal(f.net,true,'a rushed low drive clips the tape')
  assert.ok(f.bounce,'bounce path exists')
  const c=f.bounce.at(f.crossing)
  assert.ok(Math.abs(c.z)<1e-6,'contact happens at the net plane')
  const end=f.bounce.at(f.bounce.end)
  assert.ok(end.z<-.4,'lands back on the hitter side, away from the net')
  assert.ok(end.y<=.03,'lands on the floor')
  assert.ok(f.bounce.end>f.crossing+.3,'the drop takes visible time')
})
