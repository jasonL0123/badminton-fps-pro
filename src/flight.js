// SI units. Parameterise by horizontal travel u, so even a 100 m/s
// smash has equally precise samples at the tape and at the baseline.
// With drag acceleration -k|v|v the slope derivative simplifies to -g/v_h².
export const clamp=(a,min=0,max=1)=>Math.min(max,Math.max(min,a))
export const mix=(a,b,t)=>a+(b-a)*t
export const height=x=>1.524+.026*(x/3.05)**2
export const step=1/144
const k=.192,g=9.81
function advance(L,n,y,v,s,bake) {
  const d=L/n
  let t=0
  for(let i=1;i<=n;i++){
    const h=s-.5*d*g/(v*v), r=k*Math.sqrt(1+h*h)
    const m=v*(1-r*d*.5)
    y+=d*h; v-=m*d*r; s-=d*g/(m*m); t+=d/m
    if(!bake&&(!(v>0)||!isFinite(s)))return -Infinity
    if(bake)bake(d*i,t,y,v,s)
    else if(y<-1)return y
  }
  return y
}
// Constrain the ball to a target using the low or high arc. Fast shots
// may be blocked by the tape; when possible the player increases the loft.
// A misdirected shot can fall on this side. There is no net crossing
// to solve in that case. Keep a finite vertical flight even at zero range.
function ownSide(a,b,kind){
 const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)
 const end=.25+Math.sqrt(d*.086)+.09*a.y,vy=(.022-a.y)/end+g*end/2
 const at=t=>{
   t=clamp(t,0,end)
   const u=t/end,v=u*(1.32-.32*u),k=(1.32-.64*u)/end
   return {x:a.x+dx*v,y:a.y+t*(vy-g*t/2),z:a.z+dz*v,t,vx:dx*k,vy:vy-g*t,vz:dz*k}
 }
 const frames=Array.from({length:73},(_,j)=>at(end*j/72))
 return {at,frames,speed:Math.hypot(vy,d*1.32/end),net:false,crossing:end,end,target:b,kind,ny:0}
}
export function fly(start,target,kind,power=1,risk=0,budget=Infinity) {
  if(start.z*target.z>=0)return ownSide(start,target,kind)
  const dx=target.x-start.x,dz=target.z-start.z,D=Math.hypot(dx,dz)
  const X=dx/D,Z=dz/D,S=-start.z/Z,N=Math.max(72,Math.ceil(D*24))
  const high=kind==='lift'||kind==='clear',soft=kind==='net'||kind==='drop'
  let slope=high? Math.min((kind==='lift'?1.92:1.55)-power*.39, Math.max(.47,2.57-D*.134)) : kind==='punch'?.115:kind==='push'?.19:soft?.03:-.35
  const cap=Math.min(budget,kind==='smash'?30+power*22:kind==='drive'?19+power*12:high?62:34)
  // Match the rendered tape top exactly (venue draws the band at
  // height+.0175): anything the eye sees as clipping the net must be a fault.
  const tape=height(start.x+S*X)+.018
  let velocity,ny
  function solve(p) {
    let a=.6,b=cap/Math.sqrt(1+p*p)
    for(let i=0;i<19;i++){
      const v=(a+b)*.5
      if(advance(D,N,start.y,v,p)<.022)a=v;else b=v
    }
    velocity=b
    ny=advance(S,Math.ceil(N*S/D),start.y,velocity,p)
    return advance(D,N,start.y,velocity,p)
  }
  // A visible tape clearance keeps fast flat shots from looking like they
  // clip the net when they legally pass over it.
  const gap=(high?.65:soft?.15:kind==='smash'?.17:.14)+(1-power)*.32-risk
  let ground=solve(slope)
  // Too steep an angle can put the target beyond the asymptote at any
  // permitted speed. Search a feasible arc before solving for net height.
  const mid=clamp(.72-D*.029,.28,.69)
  if(ground<.02195&&slope>mid){
    let lo=mid,hi=slope
    for(let i=0;i<10;i++){
      const p=(lo+hi)/2
      if(solve(p)>=.02195)lo=p;else hi=p
    }
    slope=lo;ground=solve(slope)
  }
  if(ground<.02195||ny<tape+gap){
    let a=slope,b=Math.max(slope+.02,Math.min(2.7,(tape+gap-start.y)/S+.96,Math.max(mid,2.8-.153*D)))
    while(b>mid&&solve(b)<.02195)b=Math.max(mid,b-.08)
    if(solve(b)<.02195) {
      // Back off an unreachable target along the same line.
      if(D>S+.44)return fly(start,{x:target.x-X*.34,z:target.z-Z*.34},kind,power,risk,budget)
      velocity=cap;slope=mid;solve(mid)
    }
    for(let i=0;i<12;i++){
      const h=(a+b)*.5
      if(solve(h)<.02195||ny<tape+gap)a=h;else b=h
    }
    slope=b;solve(slope)
  }
  if(!Number.isFinite(velocity))throw Error("Non-finite launch")
  const speed=velocity*Math.sqrt(1+slope*slope)
  const frames=[]
  const add=(u,t,y,v,s)=>frames.push({x:start.x+u*X,y,z:start.z+u*Z,t,vx:v*X,vy:v*s,vz:v*Z})
  add(0,0,start.y,velocity,slope)
  advance(D,N,start.y,velocity,slope,add)
  let edge=frames.findIndex(q=>q.z*start.z<=0)
  if(edge<1)edge=N
  const a=frames[edge-1],b=frames[edge]
  const crossing=mix(a.t,b.t,-a.z/(b.z-a.z))
  // The shuttle centre grazing the tape top within ~1 cm still clips it.
  const net=ny<tape+.012
  const end=net?crossing:frames[N].t
  // A net hit is physical: the shuttle strikes the tape, loses most of its
  // forward speed and falls back on the hitter's side under gravity and drag.
  let bounce=null
  if(net){
    const u=mix(a.t,b.t,-a.z/(b.z-a.z))
    let x=mix(a.x,b.x,u),y=ny,z=0,
      vx=mix(a.vx,b.vx,u)*.55,vy=Math.min(mix(a.vy,b.vy,u)*.14,0),vz=-mix(a.vz,b.vz,u)*.30
    const bf=[{t:crossing,x,y,z,vx,vy,vz}]
    const h=1/90
    for(let i=1;i<=110;i++){
      const v=Math.hypot(vx,vy,vz),r=k*v
      const mx=vx*(1-r*h*.5),my=vy*(1-r*h*.5),mz=vz*(1-r*h*.5)
      x+=mx*h;y+=vy*h;z+=mz*h
      vy-=g*h;vx-=r*mx*h;vz-=r*mz*h
      const t=crossing+i*h
      bf.push({t,x,y:Math.max(.02,y),z,vx,vy,vz})
      if(y<=.024)break
    }
    const bend=bf[bf.length-1].t
    function bat(t){
      if(t<=crossing)return bf[0]
      if(t>=bend)return bf[bf.length-1]
      let l=0,r=bf.length-1
      while(r-l>1){const i=l+r>>1;if(bf[i].t<t)l=i;else r=i}
      const p=bf[l],q=bf[r],w=(t-p.t)/(q.t-p.t)
      return {t,x:mix(p.x,q.x,w),y:mix(p.y,q.y,w),z:mix(p.z,q.z,w),
        vx:mix(p.vx,q.vx,w),vy:mix(p.vy,q.vy,w),vz:mix(p.vz,q.vz,w)}
    }
    bounce={at:bat,end:bend,frames:bf}
  }
  function at(t){
    if(t<=0)return frames[0]
    if(t>=frames[N].t)return frames[N]
    let l=0,r=N
    while(r-l>1){let i=l+r>>1;if(frames[i].t<t)l=i;else r=i}
    const a=frames[l],b=frames[r],u=(t-a.t)/(b.t-a.t)
    return {t,x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u),
      vx:mix(a.vx,b.vx,u),vy:mix(a.vy,b.vy,u),vz:mix(a.vz,b.vz,u)}
  }
  return {at,frames,speed,net,crossing,end,target,kind,ny,bounce}
}
