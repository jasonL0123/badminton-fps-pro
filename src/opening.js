import court from './art/court.jpg'

// Store-edition opening: a real tournament arena photograph plus a short
// tactical reveal (crest, sweeping beam, progress bar).
// The native Android splash carries the same sequence during WebView boot, so
// the web intro only runs in browsers to avoid showing it twice.
export function hideIntro(){
 const intro=document.getElementById('intro')
 if(intro)intro.remove()
}
export function opening(menu,opt,audio,save){
 const poster=menu.querySelector('#poster')
 if(poster)poster.src=court
 const intro=document.getElementById('intro')
 if(!intro||globalThis.AndroidRoom)return
 const bg=document.getElementById('introBg')
 if(bg)bg.src=court
 const pct=intro.querySelector('.introFoot b')
 const total=1150
 let done=false,t0=0,last=0,boot=0
 const finish=()=>{
   if(done)return
   done=true
   intro.classList.add('done')
   setTimeout(()=>{intro.hidden=true;intro.remove()},340)
 }
 const tick=()=>{
   const now=performance.now()
   // A persistently slow device must never leave the reveal stuck on screen.
   if(now-boot>3200){if(pct)pct.textContent='100%';finish();return}
   // A slow device may block the main thread while decoding the bundle;
   // restart the reveal clock after a long frame gap so the intro is seen.
   if(!t0||last&&now-last>300)t0=now
   last=now
   const p=Math.min(1,Math.max(0,(now-t0)/total))
   if(pct)pct.textContent=String(Math.round(p*100)).padStart(2,'0')+'%'
   if(p<1)requestAnimationFrame(tick)
   else setTimeout(finish,120)
 }
 // Show the reveal only once the main thread is free, so CSS and progress
 // animations start together even on a slow device.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   boot=performance.now()
   intro.hidden=false
   requestAnimationFrame(tick)
 }))
}
