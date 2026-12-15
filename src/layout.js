// Generate the original valley once, before filtering. Every density uses the same
// coordinates, including the exclusion zones for orchards, markets and pickups.
function valleyPlan(){
 const oldSeed=seed
 const prizes=[[-36,-13],[-14,-32],[-49,-41],[-8,-11],[12,-17],[36,-33],[49,-10],[19,-43],[-36,10],[-48,40],[-17,30],[-10,12],[11,18],[49,22],[35,41],[7,42],[-89,-21],[-104,-65],[-65,-84],[-31,-67],[-69,-39],[20,-60],[49,-80],[100,-79],[84,-35],[68,-16],[-19,87],[-92,14],[-60,31],[-88,80],[-40,64],[70,14],[53,67],[8,89],[99,39],[83,82],[-131,-105],[124,-108],[-120,105],[130,103],[26,100],[-41,-80],[-144,-54],[86,-117],[140,-58],[-143,61],[73,114],[141,49]]
 const obstacles=[[-49,-15,1.6],[-23,-21,1.3],[-14,-10,1.42],[-44,-30,1.51],[-23,-39,1.6],[-8,-39,1.1],
 [14,-29,1.56],[24,-29,1.56],[44,-29,1.56],[14,-10,1.56],[24,-10,1.56],[44,-10,1.56],[36,-20,1.18],[48,-40,1.55],
 [-46,12,1.21],[-25,14,1.35],[-47,26,1.58],[-26,28,1.56],[-13,23,1.28],[-38,36,1.26],[-8,40,1.44],
 [10,10,1.4],[23,17,1.3],[38,13,1.49],[15,31,1.25],[33,30,1.45],[46,37,1.57],[24,41,1.3]]
 const depots=[[0,19],[8,-15],[-75,-49],[74,-51],[-75,47],[74,51],[-131,-43],[122,-43],[-124,45],[125,43]]

 seed=763
 for(let s of [-1,1])for(let j of [-1,1]){
 for(let i=0;i<14;i++){
 let x,z
 for(let attempt=0;attempt<90;attempt++){
 x=s*(7+rand()*99);z=j*(12+rand()*78)
 if((abs(x)>59||abs(z)>51)&&!depots.some(([u,v])=>hypot(x-u,z-v)<15)&&!prizes.some(([u,v])=>hypot(x-u,z-v)<5)&&!obstacles.some(([u,v])=>hypot(x-u,z-v)<8))break
 }
 obstacles.push([x,z,1.27+rand()*.49])
 }
 }
 // The outer four districts have denser wooded gullies and open summits.
 for(let [i,o] of obstacles.entries())o.push(i%9===3?'rock':o[1]<0||i%3===2?'fir':'oak')
 for(let i=0;i<156;i++)for(let n=0;n<150;n++){
  let x=rand()*322-161,z=rand()*274-137,r=1.18+rand()*.59
  if(abs(x)<114&&abs(z)<98||abs(z)<12||abs(x)<6||depots.some(([a,b])=>hypot(x-a,z-b+4)<15)||prizes.some(([a,b])=>hypot(x-a,z-b)<6)||obstacles.some(([a,b])=>hypot(x-a,z-b)<8))continue
  obstacles.push([x,z,r,i%5===1?'rock':z<0||i%4===2?'fir':'oak']);break
 }
 const horizonSeed=seed
 seed=oldSeed
 const orchard=[]
 for(let x of [-36,-27,27,36])for(let z of [17,29,41,53]){
  if(!obstacles.some(o=>hypot(o[0]-x,o[1]-z)<5))orchard.push([x,z,1.04,'oak'])
 }
 return {horizonSeed,obstacles,prizes,depots,orchard,cottages,
  windmill:[[-32,-25]],hay:[[-67,21],[65,-28],[-40,-64],[49,73],[12,-62]],
  towers:[[97,63],[-92,-61]],flags:[[-130,-104],[125,105],[121,-108],[-122,105]],
  beacons:[[151,71],[-155,-44],[-53,132]]}
}
const valley=valleyPlan(),horizonSeed=valley.horizonSeed
// Stable spatial ranking gives a spread of objects even at very low densities.
// Restore original ordering so the full layout and campaign saves stay identical.
function fieldRank([x,z]){
 let h=Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)
 h=Math.imul(h^(h>>>16),0x45d9f3b)
 return (h^(h>>>16))>>>0
}
function fieldLayout(pct){
 const layout={river:pct>=50}
 for(const [name,list] of Object.entries(valley)){
  if(!Array.isArray(list))continue
  const amount=Math.round(list.length*pct/100)
  const priority=o=>name==='depots'&&o===list[0]?-1:fieldRank(o)
  const chosen=new Set([...list].sort((a,b)=>priority(a)-priority(b)).slice(0,amount))
  layout[name]=list.filter(o=>chosen.has(o))
 }
 return layout
}
const layout=tour?destinationLayout():fieldLayout(density),{river:hasRiver,depots,prizes}=layout
const obstacles=layout.obstacles.concat(layout.orchard)
// Pickup IDs must survive density changes.
const prizeIDs=prizes.map((o,i)=>tour?i:valley.prizes.indexOf(o))
