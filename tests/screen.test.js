import test from 'node:test'
import assert from 'node:assert/strict'
import {dimensions,localAxes,renderScale,FrameBudget,FrameGate,FramePacer,displayedPose} from '../src/screen.js'

test('manual turn preserves local joystick directions in both orientations',()=>{
 assert.deepEqual(dimensions(390,844,1),{width:844,height:390})
 assert.deepEqual(dimensions(844,390,-1),{width:390,height:844})
 assert.deepEqual(dimensions(390,844,0),{width:390,height:844})
 for(const [x,y] of [[.2,.8],[-.41,-.1],[.72,-.36]]){
   assert.deepEqual(localAxes(-y,x,1),[x,y])
   assert.deepEqual(localAxes(y,-x,-1),[x,y])
   assert.deepEqual(localAxes(x,y,0),[x,y])
 }
})

test('density follows each device and is capped by the pixel budget',()=>{
 assert.equal(renderScale(1,true,844,390,3),2.4)
 assert.equal(renderScale(1,true,390,844,3),2.4)
 assert.equal(renderScale(2,true,390,844,3),3)
 for(const [mode,budget] of [1050000,1900000,3000000].entries()){
   for(const dpr of [1,1.5,2,3,4]){
     const s=renderScale(mode,true,1366,1024,dpr)
     assert.ok(s<=dpr&&s*s*1366*1024<=budget+1e-6)
   }
 }
 assert.equal(renderScale(1,false,1280,720,1),1)
})
test('isolated slow frames do not lower resolution and recovery is gradual',()=>{
 const b=new FrameBudget()
 for(let i=0;i<36;i++)assert.equal(b.sample(i%11===0?110:16),false)
 assert.equal(b.scale,1)
 for(let i=0;i<36;i++)assert.equal(b.sample(33),i===35)
 const low=b.scale
 assert.ok(low<1)
 for(let i=0;i<143;i++)assert.equal(b.sample(16),false)
 assert.ok(b.sample(16)&&b.scale>low&&b.scale<1)
 for(let i=0;i<500;i++)b.sample(38)
 assert.equal(b.scale,.56)
 b.reset()
 assert.equal(b.scale,1)
})
test('offline spike limiting preserves steady 30 and 60 Hz playback',()=>{
 const clock=new FramePacer()
 assert.equal(clock.step(1000/60),1/60)
 assert.ok(clock.step(73)<.03)
 for(let i=0;i<30;i++)clock.step(1000/30)
 assert.equal(clock.step(1000/30),1/30)
 assert.ok(clock.step(73)<.06)
})
test('online presentation absorbs large corrections without moving authoritative feet',()=>{
 const b={x:1,z:2,shot:null},origin={x:0,z:2}
 let a=displayedPose(origin,b,1/60)
 assert.ok(a.x>0&&a.x<.22)
 for(let i=0;i<10;i++)a=displayedPose(a,b,1/60)
 assert.equal(a,b)
 assert.equal(displayedPose({x:.93,z:2},b,1/60),b)
 assert.deepEqual(b,{x:1,z:2,shot:null})
 b.shot={time:-.06}
 assert.equal(displayedPose(origin,b,1/60),b)
 assert.equal(displayedPose(null,b,1/60),b)
})

test('frame-rate ceiling preserves real elapsed simulation time',()=>{
 for(const [fps,display,target] of [[30,60,30],[60,60,60],[90,120,90],[120,120,120],[120,60,60],[90,60,60]]){
   const g=new FrameGate(),dt=1000/display
   let drawn=0,sum=0
   for(let i=1;i<=display;i++){
     const iv=g.ready(i*dt,fps)
     if(iv){drawn++;sum+=iv}
   }
   // Summed intervals must track wall time and never exceed it: any
   // accumulated residual would inflate every dt and speed the match up.
   // The anchor tick and one gating window may be dropped, no more.
   assert.ok(sum<=display*dt+1e-6&&display*dt-sum<=1000/fps+1000/display+1e-6,
     `${fps} fps on ${display} Hz: simulation tracks wall time`)
   // A ceiling above the display rate rounds to whole refresh frames.
   assert.ok(drawn<=target+2&&drawn>=target*.6,`${fps} fps: ${drawn} draws on ${display} Hz`)
 }
})
