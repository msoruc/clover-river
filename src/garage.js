function showGarage(){
 $('paintTitle').textContent=paints[paint]?.[0]||'Factory finish'
 $('paintNote').textContent='Collect stars across the valley to unlock finishes. You have '+points()+' lifetime stars.'
 $('swatches').replaceChildren()
 ;[[ 'Factory',model().color,model().color,0],...paints].forEach(([title,f,h,cost],j)=>{let i=j-1;
 let b=document.createElement('button');b.title=title;b.className='chip'+(i===paint?' sel':'')+(points()<cost?' locked':'')
 b.style.background='linear-gradient(155deg,#'+h.toString(16).padStart(6,'0')+',#'+f.toString(16).padStart(6,'0')+')'
 b.textContent=points()<cost?'★ '+cost:i===paint?'✓':''
 b.onclick=()=>{
  if(points()<cost){$('paintNote').textContent=title+' unlocks at '+cost+' stars. You need '+(cost-points())+' more.';return}
  paint=i;finishes[unit]=paint;fit(unit);persist();showGarage()
 }
 $('swatches').appendChild(b)
 })
}
function mute(){muted=!muted;put('quiet',muted);syncVolume();if(mode==='play'||mode==='home')message(muted?'Sound off':'Sound on')}
$('mix').oninput=e=>{loudness=Number(e.target.value);put('engineLevel',loudness);syncVolume()}
$('quiet').onclick=mute
