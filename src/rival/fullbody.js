import * as T from 'three'

// Seamless full-body material detail: knit weave, stitched panels, micro grain
// and soft tonal shading. Generated once on a small canvas (no network asset),
// multiplied over the per-vertex cloth/skin colours by the "精美" preset.
let cached=null
export function fullBodyTexture(){
  if(cached)return cached
  const S=512,c=document.createElement('canvas');c.width=c.height=S
  const g=c.getContext('2d')
  g.fillStyle='#f2f2f2';g.fillRect(0,0,S,S)
  // Fine interlocking knit threads (horizontal weft + vertical warp).
  for(let y=0;y<S;y+=4){
    const a=.032+.016*Math.sin(y*.19)
    g.fillStyle='rgba(0,0,0,'+a.toFixed(3)+')';g.fillRect(0,y,S,1)
    for(let x=(y%8?2:0);x<S;x+=8){
      g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x,y,3,1)
      g.fillStyle='rgba(0,0,0,.045)';g.fillRect(x+3,y+1,2,1)
    }
  }
  for(let x=0;x<S;x+=6){
    g.fillStyle='rgba(0,0,0,.024)';g.fillRect(x,0,1,S)
    g.fillStyle='rgba(255,255,255,.11)';g.fillRect(x+1,0,1,S)
  }
  // Subtle anatomical / garment panel bands in UV space.
  const bands=[[.08,.10],[.42,.015],[.68,.012],[.86,.02]]
  for(const [p,w] of bands){
    const y=p*S
    const grad=g.createLinearGradient(0,y-w*S,0,y+w*S)
    grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(.5,'rgba(0,0,0,.11)');grad.addColorStop(1,'rgba(0,0,0,0)')
    g.fillStyle=grad;g.fillRect(0,y-w*S,S,w*S*2)
    g.fillStyle='rgba(255,255,255,.10)';g.fillRect(0,y+1,S,1)
  }
  // Deterministic micro-speckle gives fabric and skin a less plastic finish.
  let seed=20261224
  const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
  for(let i=0;i<9000;i++){
    const x=rnd()*S,y=rnd()*S,v=rnd()>.5?255:0
    g.fillStyle='rgba('+v+','+v+','+v+','+(.02+rnd()*.045).toFixed(3)+')'
    g.fillRect(x,y,1+rnd()*1.5,1+rnd()*1.5)
  }
  const tex=new T.CanvasTexture(c)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(3,2)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  cached=tex
  return tex
}
