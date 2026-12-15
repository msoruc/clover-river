// Audio is embedded in the release, with decoded buffers shared by test drives and play.
// The deck and engine are separately recorded. Ratios are relative to the source RPM.
const motors=[
 {sample:'vintage',label:'Vintage twin',rpm:.975,mower:.58},
 {sample:'motor',label:'Original mower',rpm:1,mower:1},
 {sample:'deere',label:'Utility diesel',rpm:1,mower:.51},
 {sample:'crawler',label:'Heavy crawler',rpm:.958,mower:.62},
 {sample:'volt',label:'Electric drive',rpm:.97,mower:0},
 {sample:'forage',label:'Harvest diesel',rpm:.945,mower:.46},
 {sample:'push',label:'Push rotary',rpm:1,mower:0,loopIn:2.38},
 {sample:'twin',label:'Twin electric',rpm:1,mower:0},
 {sample:'hornet',label:'Sport twin',rpm:1,mower:.35},
 {sample:'atlas',label:'Six-wheel diesel',rpm:.98,mower:.23}
]
let engineVoice=get('engineVoice','field')
$('engineVoice').value=engineVoice
$('engineVoice').onchange=e=>{
 engineVoice=e.target.value;put('engineVoice',engineVoice);e.target.blur()
 cancelPreview();windDown(engineRack);engineRack=null
 if(mode==='play')playEngine()
}
const clipBank=['motor','grass','rain','river','meadow','night','thunder','bump',...motors.filter(m=>m.sample!=='motor').flatMap(m=>[m.sample+'Idle',m.sample+'Work'])]
// All tracks are prepared as signed 16-bit PCM at build time. Copy directly into
// native-rate buffers so a cold start need not wait for multiple media decoders.
function readPcm(k){
 let elem=$('pcm-'+k)
 const bytes=atob(elem.textContent),n=bytes.length,channels=Number(elem.dataset.channels),rate=Number(elem.dataset.rate)
 const block=new Uint8Array(n)
 for(let i=0;i<n;i++)block[i]=bytes.charCodeAt(i)
 const samples=new Int16Array(block.buffer)
 let buf=audio.createBuffer(channels,samples.length/channels,rate)
 for(let c=0;c<channels;c++){
  let a=buf.getChannelData(c)
  for(let i=0,j=c;i<a.length;i++,j+=channels)a[i]=samples[j]/32768
 }
 elem.remove()
 return buf
}
const buffers={}
let audio,mix,musicGain,engineGain,worldGain,rumble,soundPromise,engineStarted=false,cutLoad=0,ignition=0
let muted=get('quiet',0),loudness=get('engineLevel',58),outdoors=get('outdoorLevel',54)
let engineRack=null,worldRack=null,audition=null,previewTicket=0,playTicket=0,stormDue=null,thunderVoice=null,shutdown=null
function bus(out,value=0){
 let node=audio.createGain();node.gain.value=value;node.connect(out);return node
}
function smooth(param,value,t=.08){
 param.setTargetAtTime(value,audio.currentTime,t)
}
function initSound(){
 if(!audio){
  audio=new AudioContext()
  mix=bus(audio.destination);musicGain=bus(mix);engineGain=bus(mix);worldGain=bus(mix)
  syncVolume()
  for(let key of clipBank){
   try{buffers[key]=readPcm(key)}catch(e){console.warn('Unavailable audio track',key,e)}
  }
  rumble=buffers.motor
  if(Object.keys(buffers).length!==clipBank.length)message('Some sounds could not load. Reopen the game to retry.')
  soundPromise=Promise.resolve()
 }
 if(audio.state!=='running')audio.resume().catch(()=>{})
 return soundPromise
}
function syncVolume(){
 $('mix').value=loudness;$('mixLabel').textContent=loudness+'%'
 $('ambience').value=outdoors;$('ambienceLabel').textContent=outdoors+'%'
 $('quiet').textContent=muted?'Unmute':'Mute'
 $('audioFlag').textContent=muted?'Muted':'Sound'
 paintRadio();musicVolume()
 if(!audio)return
 smooth(mix.gain,muted?0:.94,.018)
 smooth(engineGain.gain,loudness*.01,.033)
 smooth(worldGain.gain,outdoors*.01,.036)
}
$('ambience').oninput=e=>{outdoors=+e.target.value;put('outdoorLevel',outdoors);syncVolume()}
function loopTrack(parent,name,start=0,end=0,offset=0){
 let buffer=buffers[name]
 if(!buffer)return null
 let source=audio.createBufferSource(),level=bus(parent)
 source.buffer=buffer;source.loop=true;source.loopStart=start;source.loopEnd=end||buffer.duration
 source.connect(level);source.start(0,offset)
 return {source,level}
}
function modulate(track,gain,pitch=1,lag=.13){
 if(!track)return
 smooth(track.level.gain,gain,lag);smooth(track.source.playbackRate,pitch,lag+.052)
}
function createMachine(id,warm){
 const out=bus(engineGain),tracks={},cfg=motors[id]
 const original=engineVoice==='original'||id===1,quiet=engineVoice==='cab'
 // Clean out handling noise and reduce exhaust hiss without a synthesized pitch layer.
 const tone=audio.createBiquadFilter(),input=audio.createBiquadFilter()
 tone.type='highshelf';tone.frequency.value=quiet?850:2400;tone.gain.value=quiet?-11:-3
 input.type='highpass';input.frequency.value=32;input.Q.value=.7
 input.connect(tone);tone.connect(out)
 if(!original){
  // On the push mower the pull and ignition precede the loop. Only
  // the steady engine repeats, including when left idling in place.
  tracks.idle=loopTrack(input,cfg.sample+'Idle',cfg.loopIn||0)
  tracks.load=loopTrack(input,cfg.sample+'Work')
 }
 if(original||cfg.mower){
  tracks.motor=loopTrack(input,'motor',5.5,15,warm?6:0)
  tracks.cutter=loopTrack(input,'motor',16,23.5,16)
 }
 return {id,out,tracks,cfg,tone,original,quiet,started:audio.currentTime}
}
function windDown(rack){
 if(!rack)return
 let t=audio.currentTime
 rack.out.gain.cancelScheduledValues(t);smooth(rack.out.gain,0,.022)
 for(let v of Object.values(rack.tracks))if(v)v.source.stop(t+.145)
}
function rev(rack,v,cut,boost,run){
 const q=rack.tracks,ev=!rack.original&&(rack.id===4||rack.id===7),driving=rack===engineRack
 const grade=driving?clamp(incline(mower.position.x,mower.position.z,yaw)*Math.sign(speed),0,.5):0
 const drag=driving&&plowing?snowLoad:cut
 // A governed mower stays near working speed. Load causes a small dip on slopes.
 const demand=clamp(v*.83+drag*.13+grade*.3+(boost?.07:0),0,.985)*run
 const idle=Math.sqrt(1-demand),work=Math.sqrt(demand)
 const cab=driving&&view===1&&[2,3,5,9].includes(rack.id)
 const strength=rack.quiet?.65:.83
 smooth(rack.tone.gain,(rack.quiet?-11:-3)-(cab?3:0),.4)
 const blade=rack.original?1:rack.cfg.mower
 const rpm=rack.original?1:rack.cfg.rpm
 const sag=run*(drag*.013+grade*.017)
 if(!rack.original&&rack.cfg.loopIn){
  // A governed walk-behind runs with the blade engaged, even at rest.
  // Cutting and climbing change the colour of the engine more than its RPM.
  const load=clamp(drag*.58+grade*.7+(boost?.12:0),0,1)
  const ready=smoothStep(.95,1.87,audio.currentTime-rack.started)
  const effort=ready*clamp(v*.52+load,0,.96)
  const pitch=1+ready*(.008*v-.018*load)
  modulate(q.idle,strength*.72*Math.sqrt(1-effort),pitch,.13)
  modulate(q.load,strength*.79*Math.sqrt(effort),pitch,.25)
  return
 }
 if(q.motor){
  const original=engineVoice==='original'
  modulate(q.motor,blade*strength*.72*idle,rpm*(1+run*(original?v*.085-.052:v*.027-.019)),.26)
  modulate(q.cutter,blade*strength*(.84+.065*drag)*work,rpm*(original?.956+v*.049-sag+Number(boost)*.035:.983+v*.022-sag),.32)
 }
 if(!rack.original){
  const engine=strength*Math.sqrt(1-blade*blade)
  modulate(q.idle,engine*(ev?.22:.66)*idle,rpm*(ev?.85+.13*v:.985+.029*demand-sag),.31)
  modulate(q.load,engine*(ev?.68:.81)*work,rpm*(ev?.84+.18*v:.979+.027*demand-sag+(boost?.014:0)),.34)
 }
}
function makeWorldAudio(){
 let out=bus(worldGain),tracks={}
 for(let k of ['rain','river','meadow','night'])tracks[k]=loopTrack(out,k)
 let grass=loopTrack(engineGain,'grass')
 let grit=audio.createBiquadFilter();grit.type='lowpass';grit.frequency.value=2340;grit.connect(out)
 let scrape=loopTrack(grit,'grass',0,0,.41),windNoise=loopTrack(grit,'voltIdle',0,0,1.3)
 return {out,tracks,grass,scrape,windNoise}
}
function playEngine(fresh=false){
 const ticket=++playTicket
 initSound().then(()=>{
  if(ticket!==playTicket||mode!=='play')return
  if(shutdown){shutdown.stop();shutdown=null}
  if(!engineRack||engineRack.id!==unit||fresh){
   windDown(engineRack);engineRack=createMachine(unit,false)
   ignition=audio.currentTime;engineStarted=true;cutLoad=0
  }
  if(!worldRack)worldRack=makeWorldAudio()
  smooth(engineRack.out.gain,1,.045)
  smooth(worldRack.out.gain,1,.25)
  soundTick()
 })
}
function soundTick(){
 if(!audio||!engineRack||!worldRack||mode!=='play')return
 let v=clamp(abs(speed)/maxSp(),0,1),cut=clamp(cutLoad,0,1),run=clamp((audio.currentTime-ignition-(engineRack.tracks.motor?.89:.12))/(engineRack.tracks.motor?1.5:.64),0,1)
 rev(engineRack,v,cut,boosting,run)
 modulate(worldRack.grass,.06*cut*(.46+.54*v),.87+.18*v+cut*.066,.051)
 // Wind and wildlife yield to precipitation. River volume follows distance from the bank.
 let w=worldRack.tracks,near=hasRiver?clamp((23-abs(mower.position.z))/17,0,1):0
 near=near*near*(3-2*near)
 modulate(worldRack.scrape,plowing?.41*snowLoad:0,.462+.177*v,.068)
 modulate(worldRack.windNoise,flakeRate*(.105+v*.05),.68+.053*sin(clock*.6),.47)
 let calm=(1-flakeRate*.9)*(1-rainfall*.94)*(1-mist*.55)*(1-near*.42)
 modulate(w.meadow,.207*(1-night)*calm,.985,.95)
 modulate(w.night,.182*night*calm,.973,.98)
 modulate(w.river,.332*near*(1-.43*rainfall),1,.36)
 modulate(w.rain,.44*rainfall,.94+.112*rainfall,.24)
 if(currentWeather()!==5){stormDue=null;return}
 if(stormDue===null)stormDue=elapsed+2.5
 if(elapsed>=stormDue&&rainfall>.52&&buffers.thunder){
  stormDue=elapsed+14+Math.random()*16
  thunderVoice=audio.createBufferSource();thunderVoice.buffer=buffers.thunder
  thunderVoice.playbackRate.value=.93+Math.random()*.19
  thunderVoice.connect(bus(worldRack.out,.56));thunderVoice.start()
 }
}
function stopSound(end){
 playTicket++
 if(!audio)return
 if(engineRack)smooth(engineRack.out.gain,0,.027)
 if(worldRack){smooth(worldRack.out.gain,0,.041);modulate(worldRack.grass,0,1,.024)}
 if(thunderVoice){thunderVoice.stop(audio.currentTime+.18);thunderVoice=null}
 if(end&&rumble&&engineStarted&&engineRack?.tracks.motor){
  shutdown=audio.createBufferSource();shutdown.buffer=rumble;shutdown.connect(engineGain);shutdown.start(0,23.5)
 }
}
function cancelPreview(){
 previewTicket++
 if(audition){clearTimeout(audition.timer);windDown(audition);audition=null;musicVolume()}
 $('listen').textContent='▶  Hear engine'
}
$('listen').onclick=()=>{
 if(audition){cancelPreview();return}
 if(muted||!loudness){message('Enable engine sound in Settings to listen');return}
 let id=preview,ticket=++previewTicket
 $('listen').textContent='Loading…'
 initSound().then(()=>{
  if(ticket!==previewTicket||mode!=='dealer'||preview!==id)return
  audition=createMachine(id,true);smooth(musicGain.gain,0,.085);$('listen').textContent='■  Stop preview'
  const rack=audition,t=audio.currentTime
  smooth(rack.out.gain,1,.05)
  function demo(){
   if(audition!==rack)return
   let n=audio.currentTime-t
   if(n>=(rack.cfg.loopIn&&!rack.original?6.3:3.9)){cancelPreview();return}
   const seconds=n-(rack.cfg.loopIn&&!rack.original?2.4:0)
   const drive=clamp(min((seconds-.56)/1.19,(3.66-seconds)/.84),0,1)
   rev(rack,.055+.86*drive,rack.cfg.loopIn&&!rack.original?.7*drive:0,false,1)
   rack.timer=setTimeout(demo,54)
  }
  demo()
 })
}
