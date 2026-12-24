import {arm,leg,cranium} from './forms.js';
import {C,smooth,tau,clamp} from './mesh.js';
export const skin=0xc87950;

const sq=x=>x*x;
const exp=(x,y)=>Math.exp(-x*x-y*y);
// Per-player facial structure. Every rival gets a visibly different bone
// structure, brow, eye, nose, mouth, skin tone, ear and beard treatment.
const FACE=[
 // 0 选手0：清瘦鹅蛋脸、细眉、温和眼、秀气鼻
 {width:1.00,jaw:.93,cheek:.15,lower:1.02,chin:.001,noseL:.002,noseW:.25,browRidge:0,browY:0,browT:.78,browX:.94,browAng:.05,eyeX:1.0,eyeY:0,eyeW:.96,eyeH:.86,eyeD:1.0,iris:.94,gaze:0,tilt:.06,lashX:1.0,lashY:1.0,lashT:1.0,lipW:1.0,lipT:.95,smile:.18,beard:.22,ear:.9,earOut:0,tone:1.04,warm:0xe8ad7e,warmAmt:.14},
 // 1 选手1：圆脸、大眼睛、粗平眉、宽鼻
 {width:1.04,jaw:1.02,cheek:.55,lower:.94,chin:-.001,noseL:.002,noseW:.55,browRidge:.15,browY:.001,browT:1.12,browX:1.0,browAng:.02,eyeX:1.02,eyeY:.0005,eyeW:1.08,eyeH:1.08,eyeD:1.04,iris:1.06,gaze:0,tilt:.04,lashX:1.03,lashY:1.05,lashT:1.05,lipW:1.05,lipT:1.08,smile:.25,beard:.10,ear:1.1,earOut:.002,tone:1.07,warm:0xf0bb92,warmAmt:.16},
 // 2 选手2：方脸宽颚、浓斜眉、眯眼、宽鼻、胡茬
 {width:1.03,jaw:1.08,cheek:.18,lower:1.0,chin:.004,noseL:.004,noseW:.80,browRidge:.35,browY:-.0005,browT:1.42,browX:1.06,browAng:-.22,eyeX:.98,eyeY:-.001,eyeW:.94,eyeH:.76,eyeD:.98,iris:.9,gaze:0,tilt:-.10,lashX:.98,lashY:.9,lashT:1.12,lipW:1.0,lipT:1.05,smile:-.10,beard:.72,ear:1.0,earOut:.001,tone:.92,warm:0xb85e3c,warmAmt:.22},
 // 3 选手3：长脸窄颚、平缓眉、温和眼神、挺鼻
 {width:.94,jaw:.92,cheek:.08,lower:1.06,chin:.000,noseL:.005,noseW:.35,browRidge:.2,browY:.0008,browT:.92,browX:.98,browAng:.00,eyeX:1.0,eyeY:.0008,eyeW:.93,eyeH:.88,eyeD:.98,iris:.92,gaze:0,tilt:.02,lashX:1.0,lashY:1.0,lashT:.95,lipW:.92,lipT:.9,smile:.12,beard:.12,ear:.95,earOut:0,tone:1.02,warm:0xe2ad88,warmAmt:.12},
 // 4 选手4：瓜子脸尖下巴、上挑细眉、大眼、小巧鼻
 {width:.96,jaw:.88,cheek:.28,lower:1.0,chin:.000,noseL:.001,noseW:.2,browRidge:0,browY:.0015,browT:.68,browX:.98,browAng:.28,eyeX:1.0,eyeY:.0004,eyeW:1.04,eyeH:1.05,eyeD:1.02,iris:.98,gaze:0,tilt:.14,lashX:1.04,lashY:1.03,lashT:1.15,lipW:.95,lipT:1.15,smile:.35,beard:0,ear:.85,earOut:.001,tone:.97,warm:0xd18b5c,warmAmt:.15},
 // 5 选手5：宽厚国字脸、重眉、宽鼻阔口、络腮胡茬
 {width:1.06,jaw:1.07,cheek:.35,lower:1.03,chin:.005,noseL:.006,noseW:.95,browRidge:.45,browY:-.0015,browT:1.55,browX:1.05,browAng:-.12,eyeX:1.0,eyeY:-.0005,eyeW:.9,eyeH:.82,eyeD:1.0,iris:.95,gaze:0,tilt:-.04,lashX:.97,lashY:.94,lashT:1.25,lipW:1.15,lipT:1.28,smile:-.05,beard:.9,ear:1.15,earOut:.003,tone:.88,warm:0xa85b36,warmAmt:.26},
 // 6 选手6：圆润宽脸、柔和弯眉、小下垂眼、肉鼻、薄唇
 {width:1.05,jaw:1.03,cheek:.65,lower:.93,chin:.001,noseL:.000,noseW:.85,browRidge:0,browY:.001,browT:.95,browX:.96,browAng:.16,eyeX:1.0,eyeY:-.0008,eyeW:.9,eyeH:.76,eyeD:1.0,iris:.88,gaze:0,tilt:-.12,lashX:.96,lashY:.88,lashT:.9,lipW:1.02,lipT:.82,smile:.15,beard:.15,ear:1.0,earOut:.002,tone:1.0,warm:0xdcb080,warmAmt:.18},
 // 7 选手7：轮廓分明椭圆脸、剑眉、深目、挺鼻
 {width:.99,jaw:1.02,cheek:.15,lower:1.02,chin:.004,noseL:.007,noseW:.45,browRidge:.3,browY:.0002,browT:1.22,browX:1.04,browAng:-.15,eyeX:1.0,eyeY:.0002,eyeW:.98,eyeH:.88,eyeD:1.0,iris:.95,gaze:0,tilt:.05,lashX:1.0,lashY:.98,lashT:1.08,lipW:1.0,lipT:1.0,smile:.1,beard:.4,ear:1.0,earOut:0,tone:.95,warm:0xc07146,warmAmt:.2},
 // 8 选手8：精灵感的窄长脸、锐利凤眼、上挑剑眉、高鼻梁、薄唇
 {width:.965,jaw:.90,cheek:.22,lower:1.03,chin:.000,noseL:.006,noseW:.38,browRidge:.24,browY:.0004,browT:.82,browX:1.02,browAng:.22,eyeX:1.03,eyeY:.0006,eyeW:1.03,eyeH:.92,eyeD:1.02,iris:.96,gaze:0,tilt:.16,lashX:1.02,lashY:1.0,lashT:1.08,lipW:.94,lipT:.9,smile:.30,beard:0,ear:.95,earOut:.001,tone:1.01,warm:0xdba77e,warmAmt:.14},
 // 9 你：普通中性脸
 {width:1.0,jaw:1.0,cheek:.2,lower:1.0,chin:.001,noseL:.003,noseW:.5,browRidge:.1,browY:0,browT:1.0,browX:1.0,browAng:0,eyeX:1.0,eyeY:0,eyeW:1.0,eyeH:.95,eyeD:1.0,iris:1.0,gaze:0,tilt:.02,lashX:1.0,lashY:1.0,lashT:1.0,lipW:1.0,lipT:1.0,smile:.1,beard:.15,ear:1.0,earOut:0,tone:1.0,warm:0xd38458,warmAmt:0}
];
export const BODY=[
 // 体型：肩胸宽度 w、前后厚度 d、手臂围度 arm、腿部围度 leg、头部大小 head
 {w:.93,d:.93,arm:.91,leg:.94,head:.97},
 {w:.99,d:.99,arm:.98,leg:.98,head:1.00},
 {w:1.06,d:1.06,arm:1.08,leg:1.05,head:1.03},
 {w:.92,d:.92,arm:.89,leg:.93,head:.98},
 {w:.91,d:.93,arm:.88,leg:.91,head:.96},
 {w:1.10,d:1.09,arm:1.14,leg:1.08,head:1.035},
 {w:1.08,d:1.10,arm:1.05,leg:1.06,head:1.02},
 {w:1.00,d:1.00,arm:1.03,leg:1.01,head:1.00},
 {w:.94,d:.93,arm:.93,leg:.95,head:.985},
 {w:1.00,d:1.00,arm:1.00,leg:1.00,head:1.00}
];
export function head(ctx,index,body=BODY[index]||BODY[9]){
  const f=FACE[index]||FACE[9],hs=body?.head||1;
  const shape=ctx.shape;
  const ball=(b,c,x,y,z,w,h,d,n=10)=>ctx.ball(b,c,x*hs,y*hs,z*hs,w*hs,h*hs,d*hs,n);
  const strand=(b,c,path,r=.002,n=7)=>ctx.strand(b,c,path.map(p=>[p[0]*hs,p[1]*hs,p[2]*hs,(p[3]??r)*hs]),r*hs,n);
  const loft=(b,n,rings,fn,invert=false)=>ctx.loft(b,n,rings,(...args)=>{const r=fn(...args);return [r[0]*hs,r[1]*hs,r[2]*hs,...r.slice(3)]},invert);
  const bone='head',black=[0x190f12,0x130f10,0x392623,0x201610,0x1b1215,0x2a1c19,0x101014,0x241711,0x1b1412,0x2a1c16][index]||0x190f12;
  shape(bone,cranium,(x,y,z)=>{
    const u=Math.abs(x);
    let c=C(0xd38458).multiplyScalar(f.tone).lerp(C(f.warm),f.warmAmt);
    const lipY=1.494+f.smile*Math.max(0,u-.014)*.55;
    const lip=exp(u/(.026*f.lipW),(y-lipY)/(.012*f.lipT))*smooth(.105,.135,z);
    c.lerp(C(0x97443e),lip*.91);
    c.lerp(C(0x5e332f),.28*f.beard*smooth(1.517,1.461,y)*smooth(.03,.11,z));
    c.lerp(C(0x742e24),.24*exp((u-.045)/.034,(y-1.535)/.025)*smooth(.082,.119,z)*f.cheek);
    c.lerp(C(0x3f211c),.6*exp((u-.033)/.03,(y-1.575)/.012)*smooth(.08,.125,z));
    c.lerp(C(0x372527),.85*smooth(1.594,1.653,y));
    c.multiplyScalar(1-.26*exp(u/.043,(y-1.451)/.017)-.20*smooth(.071,.085,u));
    // Facial structure: width, jaw taper, cheek fullness, lower-face length.
    const lower=smooth(1.545,1.45,y);
    let nx=x*f.width*(1+(f.jaw-1)*lower);
    nx+=Math.sign(x)*.004*f.cheek*Math.exp(-sq((y-1.515)/.028));
    const ny=y<1.505?1.505-(1.505-y)*f.lower:y;
    let nz=z;
    nz+=f.chin*exp(x/.032,(y-1.452)/.020);
    nz+=f.noseL*exp(x/.024,(y-1.545)/.023);
    nz+=f.browRidge*.004*exp(x/.040,(y-1.583)/.011);
    nx+=Math.sign(x)*f.noseW*.004*exp((Math.abs(x)-.017)/.011,(y-1.528)/.013);
    return [nx*hs,(ny-1.45)*hs,(nz-.045)*hs,c];
  });
  const exBase=.0329*f.width*f.eyeX,eyBase=.1237+f.eyeY,ezBase=.0768;
  const earC=C(0xd08a5f).multiplyScalar(f.tone).lerp(C(f.warm),f.warmAmt*.7);
  for(const s of [-1,1]){
    const x=s*exBase;
    ball(bone,0xd5c4a6,x,eyBase,ezBase,.012*f.eyeW,.012*f.eyeH,.011*f.eyeD,18);
    const iz=ezBase+.0109*f.eyeD,iy=eyBase-.0007;
    ball(bone,0x362116,x,iy,iz,.006*f.iris,.006*f.iris,.0019,12);
    ball(bone,0x140e10,x,iy,iz+.0013,.0038*f.iris,.0038*f.iris,.001,10);
    ball(bone,0xffebe2,x-.0018,iy+.0017,iz+.0022,.001,.001,.0004,6);
    const eyeMap=(px,py,pz,r,mul=1)=>{
      const d=Math.abs(px)-.0329;
      return [s*exBase+(px-s*.0329)*f.lashX,eyBase+(py-.1237)*f.eyeH+d*f.tilt,ezBase+(pz-.0768)*f.eyeD,r*mul];
    };
    strand(bone,0x251619,[[s*.012,.133,.095,.001],[s*.024,.137,.094,.0032],[s*.036,.140,.091,.0031],[s*.044,.140,.086,.0024],[s*.056,.136,.078,.0003]].map(p=>eyeMap(...p,f.lashT)));
    const browMap=(px,py,pz,r)=>{
      const d=Math.abs(px)-.0329;
      return [s*exBase+(px-s*.0329)*f.browX,eyBase+(py-.1237)*f.eyeH+d*(f.tilt+f.browAng)+f.browY,ezBase+(pz-.0768)*f.eyeD+f.browRidge*.003,r*f.browT];
    };
    strand(bone,C(black,1.12),[[s*.012,.1435,.088,.0011],[s*.023,.1465,.094,.0037],[s*.037,.147,.090,.0033],[s*.050,.1435,.079,.0011]].map(p=>browMap(...p)));
    strand(bone,0x4a261b,[[s*.020,.123,.089,.0006],[s*.029,.126,.090,.0011],[s*.036,.127,.089,.0012],[s*.045,.125,.085,.0007]].map(p=>eyeMap(...p,f.lashT)));
    ball(bone,earC,s*(.088*f.width+f.earOut),.102,-.012,.007*f.ear,.021*f.ear,.013*f.ear,10);
  }

  // Short athletic cut: tapered sides, fuller crown and softly swept tips.
  let seed=57575;const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // Per-player haircut: crown height and front hairline offset (managed so nobody is bald).
  const peak=[.252,.248,.258,.250,.256,.242,.250,.264,.250,.252][index]||.250;
  const fringe=[0,.002,-.006,.002,-.010,-.004,.006,.002,.004,0][index]||0;
  const sideburn=a=>Math.exp(-sq((Math.abs(((a+Math.PI)%tau)-Math.PI)-1.02)/.28));
  const crown=(a,v)=>{
    const fv=Math.cos(a),s=Math.sin(a);
    const hairline=Math.max(.050,.090+.056*fv+fringe+.008*Math.sin(a*3-.6)+.009*s*s-.006*sideburn(a)+.004*Math.sin(a+.45));
    const h=hairline+(peak-hairline)*Math.sin(v*Math.PI/2);
    const radius=Math.sqrt(Math.max(0,1-sq((h-.142)/.118)));
    // Close the crown with a smooth dome so the scalp never shows through.
    const cap=clamp((v-.76)/.24),close=Math.sqrt(Math.max(0,1-cap*cap));
    const w=radius*close*(1+.008*Math.sin(a*14+v*2)+.006*Math.cos(a*24-v*4));
    return [.084*w*s+.011*v*v*(.55+.45*fv),h+cap*cap*.012,.109*w*fv-.003+.009*v];
  };
  const hairTone=(a,v)=>{
    const side=Math.abs(Math.sin(a));
    const c=C(black,1.00+.18*random());
    const taper=(1-smooth(0,.38,v))*side;
    return c.lerp(C(skin,.44),.20*taper);
  };
  loft(bone,52,Array.from({length:14},(_,i)=>i/13),(v,a)=>{
    const [x,y,z]=crown(a,v);
    return [x,y,z,hairTone(a,v)];
  });
  if(index===3){
    for(let j=0;j<12;j++){
      const a=j*.52,rad=.016+.009*Math.sin(a*5)
      ball(bone,black,.017+rad*Math.cos(a),.178+.022*Math.sin(a),-.10,.025,.022,.034,11)
    }
  }
  if(index===1){
    loft(bone,48,[-1,-.78,-.3,.2,.8,1],(t,a)=>{
      const h=.132+.025*Math.cos(a)+.014*t;
      const width=.09*Math.sqrt(1-sq((h-.139)/.14));
      return [width*Math.sin(a),h,.112*Math.cos(a)-.004,t>.7?0x60e4f7:0x17243f];
    });
  }
  if(index===8){
    // Asymmetric swept fringe and a shaved side line for a distinct silhouette.
    for(let j=0;j<7;j++){
      const t=j/6,a=2.05-t*.95;
      const pts=Array.from({length:5},(_,k)=>{
        const u=k/4,q=a+u*.34;
        const rr=.083+.010*Math.sin(u*Math.PI);
        return [rr*Math.sin(q),.158+.020*Math.sin(u*Math.PI*.9)+.011*t,rr*Math.cos(q)+.006*u,[.001,.005,.006,.0045,.001][k]*1.15];
      });
      strand(bone,C(black,.92+.22*random()),pts,.0024,5);
    }
  }
  for(let i=0;i<110;i++){
    const a=random()*tau,v=random()*.62+.06,frac=.13+random()*.16;
    const pts=Array.from({length:4},(_,k)=>{
      let j=k/3,p=crown(a-j*.22,Math.min(.99,v+j*frac));
      p[0]+=Math.sin(a)*j*.003+.010*j*j;
      p[1]+=j*j*(.001+.0018*random());
      p[2]+=Math.cos(a)*j*.004-.006*j*j;
      return [...p,[.0018,.0052,.0037,.0002][k]];
    });
    strand(bone,C(black,1.00+.34*random()),pts,.0027,4);
  }
}
export const SHOULDER=.497,UP=.332,FORE=.298,THIGH=.45,SHIN=.444;
export function limbs({shape,ball,loft,strand},s,body=BODY[9]){
  const armS=body?.arm||1,legS=body?.leg||1;
  const key=s<0?'R':'L',up='upper'+key,lower='forearm'+key,thigh='thigh'+key,shin='shin'+key;
  shape(thigh,leg,(x,y,z)=>{
    const w=y>.46?(y-.46)/.403*THIGH:(y-.46)/.388*SHIN;
    const x0=y>.46?.13-(y-.46)*.118:.13+(.46-y)*.12;
    const z0=y>.46?-.01+(y-.46)*.114:-.01-(.46-y)*.132;
    const tan=C(0xcd805a).multiplyScalar(.98-.28*smooth(.57,.68,y)-.14*smooth(.07,.02,x));
    return [s*(x-x0)*1.04*legS,w-THIGH,(z-z0)*1.02*legS,tan,[thigh,shin,smooth(.52,.393,y)]];
  },s<0);
  shape(up,arm,(x,y,z)=>{
    const w=y>1.094?(y-1.094)/.219*UP:(y-1.094)/.235*FORE;
    const x0=y>1.094?.293-(y-1.094)*.47:.293+(1.094-y)*.364;
    const z0=y>1.094?-.006+(y-1.094)*.018:-.006+(1.094-y)*.309;
    const c=C(0xd0855d).multiplyScalar(1-.3*smooth(1.124,1.198,y));
    return [s*(x-x0)*armS,w-UP,(z-z0)*armS,c,[up,lower,smooth(1.149,1.043,y)]];
  },s<0);
  // Continue the skin inside the sleeve and close the fold where the elbow bends.
  loft(up,18,[[-.082,.044],[-.143,.049],[-.193,.047],[-.224,.042],[-.245,.036]],([y,r],a)=>[s*.002+r*armS*Math.sin(a),y,r*armS*Math.cos(a),C(skin,.88)],true);
  if(s<0){
    const b='handR';
    loft('bridge',14,[[.018,.027],[0,.031],[-.022,.029],[-.046,.025],[-.076,.018]],
      ([y,r],a)=>[r*Math.sin(a),y,r*Math.cos(a),C(skin,1.07)],true);
    ball(b,skin,-.013,0,-.007,.030,.050,.031,12);
    // Fingers wrap the handle snugly (index at top, little finger at the butt).
    for(let i=0;i<4;i++){
      const y=.032-i*.018;
      strand(b,C(0xd2875e,.99-i*.04),[[-.032,y,-.004],[-.026,y,.011],[-.012,y,.019],[.006,y-.002,.020],[.017,y-.006,.013],[.020,y-.012,.001,.006]],.0105,8);
    }
    // Thumb closes across the front of the grip under the index finger.
    strand(b,0xd98d62,[[-.028,-.004,-.015,.014],[-.010,.008,-.021,.012],[.009,.015,-.019,.010],[.021,.012,-.010,.008],[.023,.001,-.002,.006]]);
  }else{
    // Relaxed left hand: palm soft, fingers gently curled, thumb resting forward.
    const b='handL',tone=i=>C(i%2?0xcc8159:0xd4895f);
    loft(b,16,[[.026,.024],[.010,.028],[-.012,.027],[-.032,.023],[-.052,.019]],
      ([y,r],a)=>[r*Math.sin(a),y,r*Math.cos(a),C(skin,1.05)],true);
    ball(b,skin,0,.050,.001,.033,.044,.016,14);
    for(let i=0;i<4;i++){
      const x=-.023+i*.0152,len=[.044,.050,.047,.039][i],y=.080;
      strand(b,tone(i),[[x,y,-.002,.0112],[x,y+len*.22,-.004,.0108],[x,y+len*.42,.003,.0102],[x*.97,y+len*.58,.017,.0094],[x*.93,y+len*.72,.032,.008],[x*.9,y+len*.82,.046,.0065]],.010,8);
    }
    // Thumb rests across the curled fingers.
    strand(b,tone(1),[[.027,.018,-.003,.014],[.038,.026,.004,.013],[.043,.040,.015,.011],[.036,.053,.028,.009],[.021,.061,.041,.007]],.010,8);
  }
  // Tendons, sweat cuff and ribbed socks cover the junctions at the wrists and ankles.
  for(const [bone,h,r,d,c] of [[lower,-UP-FORE+.033,(s===1?.031:.037)*armS,(s===1?.032:.039)*armS,s===-1?0xf2eee5:0x24212b],[shin,-THIGH-SHIN+.071,.043*legS,.049*legS,0xf2f4ed]]){
    const sock=bone===shin;
    loft(bone,24,[-1.02,-1,-.9,-.7,-.5,0,.42,.58,.65,.82,.91,1,1.02],(v,a)=>{
      const radial=(Math.abs(v)>1?.58:1)*(1+.022*Math.cos(a*10)+.024*Math.sin(v*24)+(sock?.065*v:0));
      return [Math.sin(a)*r*radial,h+v*(sock?.092:.032),Math.cos(a)*d*radial, sock&&v>.5&&v<.9?0x21202b:c];
    });
  }
}
