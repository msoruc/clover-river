
// Additional controls for the hosted edition, including simultaneous steer and drive.
;(()=>{
 const activeTouches=new Map()
 const release=id=>{
  let button=activeTouches.get(id)
  if(!button)return
  activeTouches.delete(id)
  if(![...activeTouches.values()].includes(button)){
   keys[button.dataset.key]=false
   button.classList.remove('held')
  }
 }
 for(const b of document.querySelectorAll('[data-key]')){
  b.onpointerdown=e=>{
   if(mode!=='play')return
   e.preventDefault()
   b.setPointerCapture(e.pointerId)
   activeTouches.set(e.pointerId,b)
   keys[b.dataset.key]=true;b.classList.add('held')
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId)
  b.oncontextmenu=e=>e.preventDefault()
 }
 new MutationObserver(()=>{
  if(mode!=='play')for(const id of activeTouches.keys())release(id)
 }).observe(document.body,{attributes:true,attributeFilter:['data-screen']})
 $('webPause').onclick=()=>state('pause')
 $('webCamera').onclick=()=>{view=(view+1)%3;message(['Chase view','Driver view','Overhead view'][view])}
 $('invite').onclick=async()=>{
  const link=new URL('./',location.href).href
  try{await navigator.clipboard.writeText(link);message('Game link copied')}
  catch{message('Share the address in your browser to invite friends')}
 }
 const full=$('screenSize')
 full.hidden=!document.fullscreenEnabled
 full.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{message('Full screen is unavailable in this browser')}
 }
 document.addEventListener('fullscreenchange',()=>{
  full.title=document.fullscreenElement?'Exit full screen':'Full screen'
  full.setAttribute('aria-label',full.title)
 })
 renderer.domElement.addEventListener('webglcontextlost',()=>{
  if(mode==='play')state('pause')
  message('Graphics interrupted. Reload the game if the picture stays frozen.')
 })
 Promise.allSettled(textureJobs).then(()=>{
  draw(0)
  requestAnimationFrame(()=>requestAnimationFrame(window.fieldReady))
 })
})()
