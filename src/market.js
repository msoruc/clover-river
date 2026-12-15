let marketReturn='home'
function cutCell(id){
 mask[id]=1
 if(petals.has(id)){blossoms.setMatrixAt(petals.get(id)[0],tiny);blossoms.instanceMatrix.needsUpdate=true}
}
function collectGrass(n){
 let limit=capacity()*36
 if(cargo>=limit)return
 cargo=min(limit,cargo+Math.round(n*(hp(1)<35?.75:1)*(1+(unit===2?.22*up[6]:unit===5?.32*up[5]:unit===8?.17*up[6]:0))))
 if(cargo===limit&&!depots.length){sell();return}
 if(cargo===limit){routeMarket();message('Hopper full • Excess grass is mulched. Follow the arrow.')}
}
function routeMarket(){
 if(!depots.length)return sell()
 waypoint=nearest().slice();persist()
 if(mode==='atlas')showMap()
 else message('Route set • Follow the arrow to the grass market')
}
function sell(){
 if(depots.length&&depotDist(nearest())>saleRadius()){routeMarket();return false}
 if(cargo<36){message('Collect at least 1 L of grass to sell');return false}
 let price=payout()
 cash+=price;cargo%=36
 if(depots.length&&waypoint&&hypot(waypoint[0]-nearest()[0],waypoint[1]-nearest()[1])<1)waypoint=null
 persist();message('Sold '+money(price)+'   •   B   Shop mowers')
 chime(880);setTimeout(()=>chime(1175),100)
 return true
}
function tradeHud(){
 let dist=depots.length?depotDist(nearest()):0,onPad=dist<=saleRadius(),full=cargo>=capacity()*36
 $('bank').textContent=money(cash)
 $('load').textContent=litres()+' / '+capacity()+' L'
 $('loadbar').style.width=min(100,100*cargo/(36*capacity()))+'%'
 $('loadbar').style.background=full?'#ffbf53':'#a9eb66'
 $('sell').textContent=onPad?'E  ·  Sell for '+money(payout()):full?'F  ·  Full • Find buyer':'F  ·  Market '+Math.round(dist)+' m'
 $('sell').className=onPad?'here':''
 $('shopLink').textContent='B  ·  '+model().name
}
$('dawn').onclick=()=>{
 time=8;persist();begin();message('Morning • 8:00 AM')
}
function openDealer(){
 marketReturn=mode;preview=unit;state('dealer')
}
function closeDealer(){
 fit(unit)
 if(marketReturn==='play')begin();else state('home')
}
const showcase=[6,0,7,1,4,2,8,3,5,9]
function browse(d){preview=showcase[(showcase.indexOf(preview)+d+models.length)%models.length];showOffer()}
function showOffer(){
 cancelPreview()
 fit(preview)
 let m=models[preview],has=owned.includes(preview),current=preview===unit
 $('wallet').textContent=money(cash)
 $('kind').textContent=String(showcase.indexOf(preview)+1).padStart(2,'0')+' / '+models.length+'　·　'+m.type+(has?'　·　'+grade(preview)+'%':'')
 $('vehicleName').textContent=m.name
 $('listen').title='Preview · '+(engineVoice==='original'?'Original mower':motors[preview].label)
 $('story').textContent=m.desc+'  '+specific[preview].map(x=>x[0]).join(' + ')+'.'
 $('specs').innerHTML=[['Cut width',width(preview).toFixed(1)+' m'],['Top speed',Math.round(ratedSpeed(preview)*3.6)+' km/h'],['Hopper',capacity(preview).toLocaleString('en-US')+' L']].map(([k,v])=>'<div class="flex between"><span>'+k+'</span><b>'+v+'</b></div>').join('')
 $('buy').disabled=!current&&((!has&&cash<m.cost)||cargo>capacity(preview)*36)
 $('buy').textContent=current?'Upgrade mower':has?'Equip mower':'Buy  ·  '+money(m.cost)
 $('dealNote').textContent=current?'Equipped · '+kits[unit].reduce((a,b)=>a+b,0)+(kits[unit].reduce((a,b)=>a+b,0)===1?' part':' parts')+' fitted. Choose upgrades for this machine.':cargo>capacity(preview)*36?'Sell your grass before switching to a smaller hopper.':!has&&cash<m.cost?'Earn '+money(m.cost-cash)+' more. Sell grass for $1 per litre.':has?'Your installed parts are saved.':'Stock model. All upgrades start at level zero.'
}
function purchase(){
 const m=models[preview]
 if(unit===preview||cargo>capacity(preview)*36)return false
 if(!owned.includes(preview)){
  if(cash<m.cost)return false
  cash-=m.cost;owned.push(preview)
 }
 if(pushedSnow)leaveBank()
 unit=preview;up=kits[unit];resetTravel();ensureClear();paint=finishes[unit];speed=0;energy=100;fit(unit);persist();showOffer();chime(784);return true
}
function upgradeFromDealer(){
 if(preview!==unit){purchase();return}
 state('workshop');returnTo='dealer';$('return').textContent='Dealership　↵'
}
$('buy').onclick=upgradeFromDealer;$('dismiss').onclick=closeDealer
$('prev').onclick=()=>browse(-1);$('next').onclick=()=>browse(1)
$('shopLink').onclick=$('shopDoor').onclick=openDealer
$('sell').onclick=()=>!depots.length||depotDist(nearest())<=saleRadius()?sell():routeMarket()
$('graphics').onchange=e=>{quality=Number(e.target.value);window.faster=!quality;size();persist();e.target.blur()}
