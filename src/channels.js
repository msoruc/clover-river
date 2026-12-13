// All channels use bundled songs. Only the current song and short title theme are decoded.
const channels=[
 ['88.3','Creekside','Roots & blues','#ffc487'],
 ['94.5','Sunwheel','Funk & groove','#ff9b91'],
 ['101.7','Blue Hour','Jazz lounge','#a9d8ff'],
 ['107.1','Afterlight','Electronic','#d7bcff'],
 ['89.7','Snowline','Piano','#acf0ff'],
 ['96.3','Daybreak','Island pop','#ffda88'],
 ['99.1','Redline','Driving rock','#fca19c'],
 ['104.3','Haywire','Comic tunes','#b7ed86']
]
const tunes=__TRACKS__
let station=clamp(Math.floor(+get('dial',0)||0),0,channels.length-1),radioOn=!!get('tuned',true),radioLevel=get('fmLevel',28),titleLevel=get('titleLevel',37)
let trackAt=channels.map((_,i)=>clamp(Math.floor(get('tracks',[])[i]||0),0,2))
const menuSongs=['theme',24,25,26]
let themeIndex=clamp(Math.floor(+get('menuSong',0)||0),0,menuSongs.length-1)
const isTitle=id=>menuSongs.includes(id)
const themeName=()=>themeIndex?tunes[menuSongs[themeIndex]]:'Dawn on Clover River'
function changeTheme(direction,automatic=false){
 if(playing&&isTitle(playing.id))forgetSong()
 themeOffset=0
 themeIndex=(themeIndex+menuSongs.length+direction)%menuSongs.length
 if(!automatic&&!titleLevel){titleLevel=+get('lastTitle',37)||37;put('titleLevel',titleLevel)}
 put('menuSong',themeIndex);paintRadio();playMusic()
}
$('prevTheme').onclick=()=>changeTheme(-1)
$('nextTheme').onclick=()=>changeTheme(1)
let cue=channels.map(()=>0),themeOffset=0,audioRequest=0,playing=null,requested=null,themePCM=null,tunerOpen=false,inBackground=false,musicError=false
const currentSong=()=>station*3+trackAt[station]
const usingRadio=()=>['play','pause','atlas','done'].includes(mode)
const wanted=()=>inBackground?null:usingRadio()?(radioOn?currentSong():null):menuSongs[themeIndex]
const musicScale=()=>muted||inBackground?0:usingRadio()?radioLevel*.007*(mode==='play'?1:.44):titleLevel*.008*(mode==='dealer'?.26:mode==='home'?1:.70)
function musicVolume(){
 if(!audio||!musicGain)return
 smooth(musicGain.gain,audition?0:musicScale(),.053)
}
function forgetSong(){
 if(!playing)return
 const {src,gain,id,start,offset,duration}=playing
 let cursor=(offset+audio.currentTime-start)%duration
 if(isTitle(id))themeOffset=cursor;else cue[Math.floor(id/3)]=cursor
 playing=null
 src.onended=null
 gain.gain.cancelScheduledValues(audio.currentTime)
 smooth(gain.gain,0,.033);src.stop(audio.currentTime+.18)
}
function advanceTrack(){
 cue[station]=0;trackAt[station]=(trackAt[station]+1)%3;put('tracks',trackAt)
}
async function playMusic(){
 if(typeof AudioContext==='undefined')return
 initSound();musicVolume()
 let id=wanted()
 if(requested===id&&!musicError)return
 let ticket=++audioRequest
 forgetSong();requested=id;musicError=false
 if(id===null)return
 try{
  let pcm=id==='theme'?themePCM:null
  if(!pcm){
   let tag=$('song-'+id)
   let raw=tag?tag.textContent:await window.webkit.messageHandlers.cloverTrack.postMessage(id)
   if(ticket!==audioRequest)return
   let bytes=readArray(raw,Uint8Array)
   pcm=await audio.decodeAudioData(bytes.buffer)
   if(id==='theme')themePCM=pcm
  }
  if(ticket!==audioRequest||wanted()!==id)return
  let src=audio.createBufferSource(),gain=bus(musicGain),offset=isTitle(id)?themeOffset:cue[station]
  src.buffer=pcm;src.connect(gain);src.loop=false
  if(offset>pcm.duration-.25)offset=0
  let start=audio.currentTime
  playing={id,src,gain,offset,start,duration:pcm.duration}
  src.onended=()=>{
   if(ticket!==audioRequest)return
   if(isTitle(id)){playing=null;requested=null;changeTheme(1,true);return}
   if(id!==currentSong())return
   playing=null;requested=null;advanceTrack();paintRadio();playMusic()
  }
  src.start(0,offset);smooth(gain.gain,1,.16)
  if(isTitle(id))$('themeButton').textContent=titleLevel?'♪  '+themeName():'♪  Menu music off'
 }catch(e){
  if(ticket!==audioRequest)return
  musicError=true;requested=null
  console.warn('Track could not play',id,e)
  if(isTitle(id))$('themeButton').textContent='♪  Play menu music'
  else $('tuneTitle').textContent='Select a different song'
 }
}
function paintRadio(){
 let [freq,name,genre,tint]=channels[station]
 $('receiver').style.color=radioOn?tint:'#bbccbf'
 $('tuneName').textContent=radioOn?name:'Radio off'
 $('band').textContent=radioOn?freq+' FM':'FM'
 $('tuneTitle').textContent=radioOn?tunes[currentSong()]:'Select a station'
 $('stationList').hidden=!tunerOpen||mode!=='play'
 $('receiver').className='card'+(radioOn&&!muted&&radioLevel?' active':'')
 $('fmPower').title=radioOn?'Switch radio off (K)':'Switch radio on (K)'
 $('fmVolume').value=radioLevel;$('levelRadio').value=radioLevel;$('levelRadioPct').textContent=radioLevel+'%'
 $('levelTitle').value=titleLevel;$('levelTitlePct').textContent=titleLevel+'%'
 $('themeButton').textContent=titleLevel?'♪  '+themeName():'♪  Menu music off'
 if(typeof document.querySelectorAll==='function'){
  $('openList').setAttribute('aria-expanded',String(tunerOpen))
  $('fmPower').setAttribute('aria-pressed',String(radioOn))
  channels.forEach((c,j)=>{$('station'+j).className=j===station&&radioOn?'selected':''})
 }
}
function setStation(n){
 station=(n+channels.length)%channels.length;radioOn=true;tunerOpen=false
 put('dial',station);put('tuned',true);paintRadio();playMusic()
}
function toggleRadio(){
 radioOn=!radioOn;put('tuned',radioOn);tunerOpen=false;paintRadio();playMusic()
}
function skipSong(){
 if(playing&&!isTitle(playing.id))forgetSong()
 radioOn=true;put('tuned',true);advanceTrack();paintRadio();playMusic()
}
function menuAudio(){
 tunerOpen=false;paintRadio();playMusic()
}
$('openList').onclick=()=>{tunerOpen=!tunerOpen;paintRadio()}
$('fmPower').onclick=toggleRadio
$('fmLess').onclick=()=>setStation(station-1)
$('fmMore').onclick=()=>setStation(station+1)
$('skipSong').onclick=skipSong
$('themeButton').onclick=()=>{
 if(audio&&audio.state==='running'&&!musicError&&titleLevel)titleLevel=0
 else titleLevel=+get('lastTitle',37)||37
 put('titleLevel',titleLevel);paintRadio();playMusic()
}
$('stationButtons').innerHTML=channels.map(([freq,name,tag,color],i)=>'<button id="station'+i+'" style="--tint:'+color+'"><b>'+freq+'</b><strong>'+name+'</strong><span>'+tag+'</span></button>').join('')
channels.forEach((_,i)=>$('station'+i).onclick=()=>setStation(i))
$('fmVolume').oninput=$('levelRadio').oninput=e=>{
 radioLevel=+e.target.value;put('fmLevel',radioLevel);paintRadio();musicVolume()
}
$('levelTitle').oninput=e=>{
 titleLevel=+e.target.value;put('titleLevel',titleLevel);if(titleLevel)put('lastTitle',titleLevel)
 paintRadio();musicVolume()
}
if(typeof window.addEventListener==='function'){
 const wake=()=>{
  if(inBackground){inBackground=false;playMusic()}
  if(audio&&audio.state==='suspended')audio.resume().catch(()=>{})
  if(musicError)playMusic()
 }
 window.addEventListener('pointerdown',e=>{
  wake()
  if(tunerOpen&&!$('receiver').contains(e.target)){tunerOpen=false;paintRadio()}
 },true)
 window.addEventListener('keydown',wake,true)
 window.addEventListener('focus',()=>{inBackground=false;playMusic()})
 window.addEventListener('blur',()=>{inBackground=true;playMusic()})
}
