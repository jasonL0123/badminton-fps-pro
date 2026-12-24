import {C,clamp,smooth} from './mesh.js';
import {skin} from './features.js';
const kits=[
 [0xff4219,0xb40c17,0xffb029,0x17121e,0xff8b29],
 [0x1284ee,0x172361,0x34ffee,0x0b1731,0x00e2e1],
 [0x9849f3,0x35165e,0xf797ff,0x15102b,0xd987fa],
 [0x62d5c6,0x074655,0xa5fff1,0x0e1c2a,0x6fc8bd],
 [0x18b86a,0x07503b,0x9dffb5,0x0a1a18,0x69e08c],
 [0x2f6bff,0x101f5c,0x9fc6ff,0x0a1224,0x6fa8ff],
 [0xe05a9b,0x6e1146,0xffb7da,0x190f20,0xff86bc],
 [0xcad3e0,0x4a5a70,0x59f0ff,0x121a26,0x8bb8ff]
];
const chalk=0xf7f7f4;
const sin=Math.sin,cos=Math.cos;
function sample(profile,y){
  let i=1;
  while(i<profile.length-1&&profile[i][0]<y)i++;
  let a=profile[i-1],b=profile[i],t=clamp((y-a[0])/(b[0]-a[0]));
  return a.map((v,j)=>v+(b[j]-v)*t);
}
const band=n=>Array.from({length:n+1},(_,i)=>i/n);
export const shirts=[
 null,[0xf32e27,0x990f29,0xffca7a,0x121823,0xff6845],
 [0x21d7cb,0x00649d,0xbfeffe,0x0e1934,0x55cfff],
 [0xad70ff,0x4520af,0xff90db,0x1d163e,0xdb95ff],
 [0xf9a318,0xf24325,0xffed9f,0x201a2b,0xfda03b],
 [0x1fc775,0x07543a,0xc4ffd9,0x0b1c1a,0x7dffb0],
 [0xe8eef6,0x8997ad,0x3478ff,0x131b2c,0x78a4ff],
 [0xf274ae,0x7c1a57,0xffd8ec,0x1b1024,0xff9dd0],
 [0x1c3f8f,0x0a1c48,0x5fa8ff,0x0a1020,0x7dc4ff],
 [0x2a2d38,0x0d0f15,0xffd166,0x08090d,0xffb347]]
export function uniform(ctx,index,suit=0,body=null){
  const bw=body?.w||1,bd=body?.d||1,arm=body?.arm||1,legS=body?.leg||1;
  const {loft,strand,ball}=ctx;
  const [base,deep,main,dark,flame]=shirts[suit]||kits[index%8];const spark=[main,0x3deced,0xf98c58][Math.floor(index/4)]||main;
  const bone='torso';
  // Seam-to-seam contour from the split hem to the neckline.
  const profile=[
    [-.046,.186,.133,.009],[-.015,.196,.137,.008],[.025,.193,.14,0],
    [.087,.167,.125,0],[.147,.171,.126,.003],[.255,.173,.127,.008],
    [.31,.176,.127,.009],[.38,.185,.140,.015],[.432,.196,.143,.013],
    [.477,.205,.130,.010],[.512,.205,.109,.002],[.534,.188,.093,0],
    [.552,.147,.088,.001],[.57,.093,.074,.001],[.581,.063,.061,.003]
  ];
  function top(y,a){
    const [,w,d,o]=sample(profile,y),sa=sin(a),ca=cos(a);
    const wrinkle=(.003*sin(a*7+y*18)+.002*cos(15*a+sin(30*y))+.002*cos(10*a+14*y));
    const drape=sin(82*y+3*cos(a*3+11*y))*.004*(1-smooth(.04,.35,y));
    let z=d*ca*bd+(drape+wrinkle)*ca+o;
    let x=(w+drape+wrinkle)*sa*bw;
    let h=y+.006*sin(7*a+2)*smooth(.063,-.048,y)-.053*Math.pow(Math.max(0,ca),3)*smooth(.46,.581,y);
    return [x,h,z];
  }
  loft(bone,96,band(81),(r,a)=>{
    const y=.038+.543*r,f=cos(a),gx=sin(a),[x,h,z]=top(y,a);
    // Clean two-tone team shirt: soft vertical gradient, darker raglan
    // panels and a quiet shoulder fade. Large triangles stay smooth.
    let c=C(base).lerp(C(deep),.30+.28*r-.06*f);
    const edge=smooth(.64,.92,Math.abs(gx));
    c.lerp(C(dark),.44*edge);
    if(Math.abs(gx)>.86)c.lerp(C(deep),.20);
    if(y<.30)c.lerp(C(deep),.20*smooth(.30,.08,y));
    if(y>.50)c.lerp(C(deep),.26*smooth(.50,.575,y));
    if(r<.03)c.lerp(C(dark),.65);
    const shade=1;
    const raise=smooth(.306,.536,y)*smooth(-.022,-.171,x);
    const weights=raise>0?['torso','yoke',raise]:['torso','hips',smooth(.207,.046,y)*.83];
    const u=.5+.487*gx*(f>0?1:-1),v=.04+.91*r;
    const print=suit===2?[1-u,v]:suit===3?[v,1-u]:suit===4?[1-u,1-v]:[u,v];
    if(suit)c.lerp(C(base),.39);
    return [x,h,z,c.multiplyScalar(shade),weights,suit?print:undefined];
  });
  // Vary the collar depth anatomically and carry the material around to the nape.
  loft(bone,34,[-1,-.4,0,.24,.78,1],(t,a)=>{
    const [x,y,z]=top(.58,a);
    let w=1.13-.092*t;
    return [x*w,y+t*.010,z*w+.003,t<-.5?spark:dark];
  });
  loft(bone,36,[0,.40,1],(r,a)=>{
    const [x,y,z]=top(.579,a);
    return [x*(1.12-.44*r),y+.005-.012*r,z*(1.12-.44*r)+.003,dark];
  });
  loft(bone,20,[[.484,.056],[.542,.062],[.58,.061],[.625,.059],[.686,.058]],([y,w],a)=>
    [w*sin(a),y,w*cos(a)+.009,C(skin,.68+.19*smooth(.55,.64,y))]);
  for(const s of [-1,1]){
    // Raglan shoulder piping.
    strand(bone,spark,band(12).map(v=>{
      let a=s*(.85+v*.68),y=.573-.089*v;
      let [x,h,z]=top(y,a);return [x*1.018,h+.002,z*1.03];
    }),.0023,5);
    // Twill piping hidden partly in the vertical folds.
    for(const offset of [0,.049])strand(bone,offset?deep:spark,band(18).map(t=>{
      let a=s*(1.14+offset+.075*sin(t*3)),[x,h,z]=top(.04+t*.333,a);
      return [x*1.011,h,z*1.028];
    }),.0017,5);
    const k=s<0?'R':'L';
    loft('upper'+k,26,band(19),(v,a)=>{
      const y=.064-.25*v,g=Math.sin(a);
      const [,w]=sample([[-.19,.057],[-.15,.059],[-.115,.057],[-.075,.055],[-.012,.052],[.028,.041],[.050,.027],[.064,.011]],y);
      const rad=w+.0014*cos(8*a+19*y)+.0015*cos(a*4+80*y);
      let c=C(base).lerp(C(deep),clamp(.14+.64*v+.10*sin(4*a+v*12)));
      if(v>.88)c=C(dark);
      if(v>.93&&v<.975)c=C(spark);
      return [g*rad*arm,y+.002*sin(4*a),cos(a)*rad*1.06*arm,c,['upper'+k,'cap'+k,smooth(-.062,.064,y)*.38]];
    });
    // Fitted match shorts with a clean side stripe and soft hem.
    loft('thigh'+k,34,band(23),(v,a)=>{
      const y=.03-.285*v,sa=sin(a),ca=cos(a);
      const [,w,d]=sample([[-.26,.098,.108],[-.21,.101,.112],[-.15,.105,.118],[-.07,.107,.119],[.016,.101,.114],[.07,.091,.109]],y);
      const rad=.0024*sin(a*8+y*4)+.0017*sin(a*4-y*13)+.0008*cos(113*y+3*a);
      const p=sa*s;let c=C(dark,.92+.10*sin(a*5-y*17));
      c.lerp(C(deep),.58*smooth(.70,.96,p));
      if(v>.96)c.lerp(C(0x10101a),.55);
      return [sa*(w+rad)*legS,y+.006*sin(3*a+1.2)*v+.012*smooth(.86,1,p)*v,ca*(d+rad)*legS+.006,c];
    });
  }
  loft('hips',40,band(18),(v,a)=>{
    const y=-.135+.214*v,w=.162+.029*sin(v*Math.PI),d=.111+.024*sin(v*Math.PI);
    return [w*bw*sin(a),y,d*bd*cos(a)-.004,v>.89?0x161620:dark];
  });
  // Back number keeps the same stitched look from the 3D workshop's rear view.
  function backMark(points,c,w){
    strand(bone,c,points.map(([x,y])=>{
      const a=Math.PI-Math.asin(clamp(x/sample(profile,y)[1],-1,1)),p=top(y,a);p[2]-=.004;
      return p;
    }),w,6);
  }
  backMark([[.055,.445],[-.06,.445],[-.015,.335]],chalk,.0085);
  backMark([[-.060,.445],[-.075,.452]],chalk,.0085);
  // Stitched original wing mark on left breast and contrasting team patch.
  function insignia(points,c,w){
    strand(bone,c,points.map(([x,y])=>{
      let a=Math.asin(x/sample(profile,y)[1]);let p=top(y,a);p[2]+=.005;
      return p;
    }),w,6);
  }
  insignia([[.047,.435],[.065,.419],[.107,.447]],chalk,.004);
  insignia([[.061,.411],[.075,.411],[.105,.434]],spark,.0024);
  for(let i=0;i<3;i++)insignia([[-.10+i*.012,.408],[-.083+i*.012,.439]],i===1?spark:chalk,.004);
  return {base,spark,dark,deep};
}

export function shoe({loft,ball,strand},s,{dark,base,spark,deep}){
  const b=s<0?'shoeR':'shoeL';
  const upper=[[-.075,.013,.017],[-.062,.038,.050],[-.03,.049,.053],[.018,.052,.054],[.052,.051,.048],[.103,.059,.027],[.144,.062,.012],[.19,.047,.001],[.204,.018,-.009]];
  // Upper is lofted from the heel to toe. The last tilts over the outside edge.
  loft(b,26,band(35),(r,a)=>{
    const z=-.075+r*.279,[,w,h]=sample(upper,z),l=cos(a),g=sin(a);
    const cap=smooth(0,.055,r)*smooth(1,.925,r);
    const y=-.066+(h+.066)*(.33*(1-cap)+cap*Math.pow(.5+.5*l,.78));
    const x=w*g*cap-.013*s*r*r;
    let c=C(dark,1.42);
    if(y<-.052)c=C(0xd3d9e1);
    if(r<.20||Math.abs(g)>.71&&cos(z*67-7*y)>.66)c=C(deep);
    if(r<.20&&r>.115)c=C(base);
    if(y>.012-.38*z&&r<.52)c=C(dark,.85);
    return [x,y,z,c];
  },true);
  loft(b,50,[[-.098,0],[-.098,.924],[-.096,.991],[-.089,1.04],[-.086,1.03],[-.071,1.06],[-.061,1.05],[-.057,1],[-.053,.95],[-.053,0]],([y,q],a)=>{
    const r=.5+.5*cos(a),z=-.08+r*.290;
    const x=Math.sign(sin(a))*Math.pow(Math.abs(sin(a)),.58)*(.055+.024*r-.011*sin(r*6))*q-.014*s*r*r;
    return [x,y+.023*smooth(.82,1,r),z,y<-.086?0x6e4228:y<-.07?chalk:dark];
  });
  ball(b,0x87502b,-.004*s,-.091,.049,.05,.007,.108,12);
  for(const side of [-1,1]){
    const x=side*.054;
    strand(b,base,[[x,-.03,-.029],[x*1.04,-.018,.018],[x*1.02,-.04,.061],[x*1.1,-.012,.103]],.006,6);
    strand(b,spark,[[x*1.02,-.04,-.029],[x*1.08,-.049,.017],[x*1.09,-.05,.071]],.0028);
  }
  for(let i=0;i<5;i++){
    let z=.051+i*.014;
    for(const side of [-1,1])strand(b,chalk,[[-side*.027,.052-.4*(z-.046),z],[-.003,.051-.4*(z-.046),z+.009],[side*.026,.046-.4*(z-.046),z+.014]],.0028,5);
  }
}
