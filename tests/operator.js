const assert=require('assert')
module.exports=function testOperator(code){
 eval(code+`{
  const {mesh,bones,joints}=keeper
  assert(mesh.isSkinnedMesh && bones.length===16)
  assert.equal(Object.keys(groundskeeper.clips).length,6)
  const at=name=>keeper.points[bones.indexOf(joints[name])]
  function checkRig(){
   keeper.evaluate()
   for(const [i,b] of bones.entries()){
    assert(Math.abs(b.quaternion.length()-1)<.0001,b.name)
    assert(keeper.points[i].toArray().every(Number.isFinite),b.name)
    if(i)assert(Math.abs(at(b.name).distanceTo(at(b.parent.name))-b.position.length())<.0001)
   }
  }
  const original=profile.slice()
  for(let i=0;i<5;i++){
   tryOn=[i,i,i,i,i,i%4,(i+1)%4,i%2];poseLocker()
   const {skinIndex,skinWeight,position,finish}=mesh.geometry.attributes
   assert.equal(position.count,finish.count)
   assert(mesh.geometry.index.array.every(n=>n<position.count))
   assert(skinIndex.array.every(n=>n<bones.length))
   for(let j=0;j<position.count;j++)assert(abs(skinWeight.getX(j)+skinWeight.getY(j)-1)<1e-6)
  }
  assert.deepEqual(profile,original)
  state('play')
  for(const id of [6,7]){
   unit=id;up=kits[id];fit(id);yaw=0;mower.position.set(-6.6,0,31);ensureClear()
   gait.amount=1;gait.forward=1
   let planted=null
   for(let i=0;i<24;i++){
    gait.phase=i/24;poseWalker(false);checkRig()
    assert.strictEqual(mesh.parent,walker)
    for(const [s,t] of [[-1,'.R'],[1,'.L']]){
     const grip=new T.Vector3(.218*s,1.037,-.54)
     assert(at('Hand'+t).distanceTo(grip)<.003)
    }
    const ankle=at('Boot.R')
    if(i===0)planted=ankle.z
    if(i<=12)assert(abs(ankle.z-i/24*1.16-planted)<.004)
    if(i===18)assert(ankle.y>.20)
   }
   for(const [forward,side] of [[0,1],[-1,0],[0,-1]]){
    Object.assign(gait,{forward,side,phase:.75})
    poseWalker(false);checkRig()
    assert(at('Boot.L').x>at('Boot.R').x)
   }
   const phase=gait.phase
   for(let i=0;i<48;i++)walkStep(.016,0,0,0,0)
   assert(gait.amount<.001 && gait.phase===phase)
  }
  for(const id of [0,1,2,3,4,5,8,9]){
   unit=id;up=kits[id];fit(id);driver.visible=true;machineTick(false)
   if(id===4){assert(!driver.visible&&!walker.visible);continue}
   assert(driver.visible&&mesh.parent===driver&&!walker.visible)
   for(const turn of [-1,0,1]){
    rider.turn=turn;poseRider(id);checkRig()
    for(const [sign,name] of [[-1,'Hand.R'],[1,'Hand.L']]){
     const p=at(name).clone().multiplyScalar(driver.scale.x).add(driver.position)
     if(id===8)assert(abs(p.y-1.402)<.002)
     else{
      const [radius,y,z]=steeringRims[id]
      assert(abs(p.distanceTo(new T.Vector3(0,y,z))-radius)<.003)
     }
    }
    if(turn)assert(joints.Head.rotation.y*turn>.12)
   }
  }
  console.log('Blender rig, wardrobe, push contacts, foot placement and rider controls passed')
 }`)
}
