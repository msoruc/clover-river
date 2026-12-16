;(()=>{
 const el=name=>document.getElementById(name)
 const catalog={"keeper": ["media/keeper-b2ac67a5440f.json", 1008375], "land": ["media/land-8611793a94c0.json", 1115714], "arms": ["media/arms-d806990824b7.json", 633939], "tractor0": ["media/tractor0-ade6ef763082.json", 1412054], "tractor1": ["media/tractor1-941fe2c44d74.json", 1814634], "tractor2": ["media/tractor2-2544fe482b50.json", 2599546], "tractor3": ["media/tractor3-c9e4948d8da8.json", 3819042], "tractor4": ["media/tractor4-12746ae12cfa.json", 1390458], "tractor5": ["media/tractor5-02a7d7790dec.json", 1157727], "sound": ["media/engines-9b1598d50c5e.bin", 14908850]},images=["media/bladeTex-ef202eeb8f8f.jpg", "media/leafy-cfa40bc9d941.jpg", "media/lawn-a79cc5ed65af.jpg", "media/lawnN-7000e2ccd479.jpg", "media/highland-57b8041bfe0d.jpg", "media/steel-c6b6739eac2c.jpg", "media/steelRough-756308485ce7.jpg", "media/metalNormal-994f851a84d5.jpg", "media/light-00916308cdfc.jpg", "media/bark-920fa0bed0c9.jpg", "media/barkN-0d5e691e8ad8.jpg", "media/stone-8ff1965aa166.jpg", "media/stoneN-57cb2210951a.jpg", "media/oakleaf-261e7d7a5ac7.jpg", "media/oakcut-4f143e2dda8a.png", "media/firleaf-8c0833a10e4f.jpg", "media/fircut-3f399629337e.png", "media/bladeAlpha-e58b3052aad2.png"]
 const total=Object.values(catalog).reduce((n,[,size])=>n+size,0)
 let bytes=0,finished=0,failed=false,ready=false
 window.fieldFiles={}
 const compact=matchMedia('(pointer:coarse), (max-width:540px)')
 const controls=()=>{
  window.touchField=compact.matches||navigator.maxTouchPoints>0
  document.documentElement.classList.toggle('touch',window.touchField)
 }
 controls();compact.addEventListener('change',controls)
 const phase=el('phase'),bar=el('bar'),n=el('numeral')
 function update(value,title){
  if(failed)return
  if(title)phase.textContent=title
  bar.value=Math.max(bar.value,Math.floor(value))
  n.textContent=bar.value+'%'
 }
 const progress=()=>update(3+66*bytes/total+18*finished/images.length)
 function issue(reason){
  if(ready||failed)return
  failed=true
  el('loadPanel').hidden=true;el('trouble').hidden=false
  el('diagnosis').textContent=reason
 }
 el('retry').onclick=()=>location.reload()
 window.addEventListener('error',e=>{
  if(!ready&&e.message)issue(/webgl|context|gpu/i.test(e.message)?
    '3D graphics are unavailable. Enable hardware acceleration or open the game in a WebGL browser.':
    'The game could not start. Try opening the valley again.')
 })
 async function packet([id,[url,length]]){
  const r=await fetch(url,{cache:'force-cache'})
  if(!r.ok)throw Error(url)
  const buf=new Uint8Array(length)
  let offset=0
  if(r.body){
   const stream=r.body.getReader()
   for(;;){
    const {done,value}=await stream.read()
    if(done)break
    buf.set(value,offset);offset+=value.length;bytes+=value.length;progress()
   }
  }else{
   const data=await r.arrayBuffer()
   buf.set(new Uint8Array(data));offset=data.byteLength;bytes+=offset;progress()
  }
  if(offset!==length)throw Error('Incomplete download')
  window.fieldFiles[id]=id==='sound'?buf.buffer:JSON.parse(new TextDecoder().decode(buf))
 }
 async function start(){
  if(!window.THREE)throw Error('Three.js')
  const test=document.createElement('canvas')
  const gl=test.getContext('webgl2')||test.getContext('webgl')
  if(!gl){issue('Clover River needs WebGL. Use a browser with hardware acceleration enabled.');return}
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  update(3,'Loading the valley')
  await Promise.all([...Object.entries(catalog).map(packet),...images.map(url=>new Promise((ok,no)=>{
   const image=new Image()
   image.onload=()=>{finished++;progress();ok()}
   image.onerror=no;image.src=url
  }))])
  update(90,'Preparing the field')
  const s=document.createElement('script')
  s.src="media/game-9c454179cc8b.js";s.onerror=()=>issue('The game could not load. Check your connection and try again.')
  window.fieldReady=()=>{
   if(failed)return
   update(100,'Ready')
   ready=true
   el('ui').hidden=false
   el('welcome').remove()
   window.fieldFiles=null
  }
  document.body.append(s)
 }
 start().catch(err=>{console.error(err);issue('Some game files could not load. Check your connection and try again.')})
})()
