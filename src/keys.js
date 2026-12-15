$('mini').onclick=()=>state('atlas')
$('funds').onclick=$('custom').onclick=()=>state('workshop')
$('settings').onclick=()=>state('options')
$('back').onclick=()=>state('workshop')
$('paint').onclick=()=>state('garage')
$('return').onclick=$('go').onclick=$('again').onclick=$('closeMap').onclick=begin
$('leave').onclick=home
$('cycle').onchange=e=>{cycle=Number(e.target.value);persist();e.target.blur()}
$('clearPin').onclick=()=>{waypoint=null;showMap();persist()}
$('bigMap').onclick=e=>{
 let q=e.target.getBoundingClientRect()
 waypoint=[clamp((e.clientX-q.left)/q.width*W*2-W,-W+1,W-1),clamp((e.clientY-q.top)/q.height*H*2-H,-H+1,H-1)]
 if(!landOpen(...waypoint)){waypoint=null;message('Outside the current stage');return}
 if(hasRiver&&abs(waypoint[1])<7&&!atBridge(waypoint[0]))waypoint[1]=Math.sign(waypoint[1]||1)*7.5
 showMap();persist()
}
onpagehide=()=>{if(!switchingField)persist()}
onblur=()=>{releaseCamera();if(mode==='play')state('pause')}
onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 let k=e.key.toLowerCase()
 if(switchingField)return
 const typing=e.target?.tagName
 if(!$('credit').hidden&&e.target?.closest?.('#credit')&&k!=='escape')return
 if(mode==='setup'||!$('overlay').hidden||mode==='home'){
  if(k==='tab'||(typing==='SELECT'&&k!=='escape')||
    (typing==='INPUT'&&k.startsWith('arrow'))||
    (['BUTTON','SUMMARY','A'].includes(typing)&&(k===' '||k==='enter')))return
  if(mode==='setup'){
   if(k==='escape'){e.preventDefault();cancelSetup()}
   else if(k==='enter'&&!e.repeat){e.preventDefault();enterField()}
   return
  }
  if(!$('confirmReset').hidden){
   if(k==='escape')closeReset()
   return
  }
 }
 if(['w','a','s','d'].includes(k))e.preventDefault()
 if(['mix','ambience','levelRadio','levelTitle','fmVolume','summitPin','engineVoice','cycle','weather','graphics'].includes(e.target?.id)&&k.startsWith('arrow'))return
 if(k===' '||k==='tab'||k==='enter'||k.startsWith('arrow'))e.preventDefault()
 if(e.repeat)return
 if(k==='g'&&['play','atlas'].includes(mode)){nextPatch();return}
 if(k==='i'&&mode==='play'){toggleDash();return}
 if(k==='l'){cycleLights();return}
 if(k==='q'&&orbitView()){centerView();return}
 if(k==='j'&&['home','play','workshop','locker'].includes(mode)){if(mode==='locker')closeLocker();else openLocker();return}
 if(k==='t'&&mode==='play'){toggleWidth();return}
 if(k==='v'&&mode==='play'){dropSnow();return}
 if(k==='x'&&mode==='play'){switchTool();return}
 if(k==='h'&&mode==='play'){enterService();return}
 if(mode==='play'){
  if(k==='['||k===']'){setStation(station+(k==='['?-1:1));return}
  if(k==='k'){toggleRadio();return}
  if(k==='n'){skipSong();return}
  if(k==='escape'&&tunerOpen){tunerOpen=false;paintRadio();return}
 }
 if(mode==='dealer'){
  if(k==='escape'||k==='b'||k==='enter')closeDealer()
  if(k==='arrowleft'||k==='a')browse(-1)
  if(k==='arrowright'||k==='d')browse(1)
  return
 }
 if(k==='y'&&['play','home'].includes(mode)){setClimate((climate+1)%weatherList.length);return}
 if(k==='b'&&['play','home'].includes(mode)){openDealer();return}
 if(k==='e'&&mode==='play'){sell();return}
 if(k==='f'&&['play','atlas'].includes(mode)){routeMarket();return}
 if(k==='enter'&&mode!=='play')begin()
 else if(k==='p'||k==='escape'){
  if(mode==='play')state('pause')
  else if(mode!=='home')begin()
 }
 else if(k==='c'&&mode==='play'){view=(view+1)%3;message(['Chase view','Driver view','Overhead view'][view])}
 else if(k==='m')mute()
 else if(k==='r'&&mode==='play'){if(pushedSnow)leaveBank();mower.position.set(tour?0:homeX,0,tour?38:homeZ);yaw=camYaw=speed=0;ensureClear();message(freePlay?'Back at the starting point':'Back at '+(tour?yards[stage]:'Clover Village'));persist()}
 else if(k==='u'){if(mode==='workshop')begin();else if(['play','home','pause','garage'].includes(mode))state('workshop')}
 else if(k==='o'&&['play','home','workshop'].includes(mode))state('garage')
 else if(k==='tab'){if(mode==='play')state('atlas');else if(mode==='atlas')begin()}
 else if(k==='h'&&mode!=='play')home()
 else if(mode==='home'&&['w','arrowup','s','arrowdown'].includes(k))begin()
 keys[k]=true
}
onkeyup=e=>{let k=e.key.toLowerCase();if(['w','a','s','d'].includes(k))e.preventDefault();keys[k]=false}
