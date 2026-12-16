const assert=require('assert')
module.exports=function testWheels(code){
 eval(code+`{
  const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b)
  function checkWheel([hub,r,steer]){
   const label=models[unit].name+' '+hub.position.toArray()
   assert.equal(hub.parent,body)
   assert.equal(hub.rotation.order,'YXZ')
   assert.equal(steer,unit===5?hub.position.z>0:!walking(unit)&&hub.position.z<0,label)
   // Measure all moving vertices in axle space. A piece of sheet metal
   // accidentally parented to a tire would exceed this envelope.
   hub.updateWorldMatrix(true,true)
   const inverse=hub.matrixWorld.clone().invert(),matrix=new T.Matrix4()
   const q=new T.Vector3(),box=new T.Box3()
   let outer=0
   hub.traverse(o=>{
    if(!o.isMesh)return
    matrix.multiplyMatrices(inverse,o.matrixWorld)
    const positions=o.geometry.attributes.position
    for(let i=0;i<positions.count;i++){
     q.fromBufferAttribute(positions,i).applyMatrix4(matrix)
     box.expandByPoint(q)
     outer=max(outer,hypot(q.y,q.z))
    }
   })
   assert(outer>.98*r&&outer<1.025*r,label+' radius')
   for(const v of [box.min.y,box.min.z,box.max.y,box.max.z])
    assert(abs(abs(v)/r-1)<.025,label+' center')
   assert(max(abs(box.min.x),abs(box.max.x))<.70*r,label+' width')
   assert(abs(hub.position.y-outer)<.024,label+' ground')
   if(centerPanels[unit]){
    const [front,rear]=centerPanels[unit],z=hub.position.z
    assert(z+outer<front||z-outer>rear,label+' center deck')
   }
   if(walking(unit))close(abs(hub.position.x),width(unit)/2-.061)
  }
  function rig(id){
   unit=id;up=kits[id];fit(id)
   const hubs=extraWheels[id]
   assert.equal(hubs.length,id===3?0:id===9?6:4)
   assert.equal(new Set(hubs.map(([hub])=>hub.position.toArray().join(','))).size,hubs.length)
   for(const wheel of hubs)checkWheel(wheel)
   const centers=hubs.map(([h])=>h.position.clone())
   yaw=0;speed=1
   advanceWheels(0,-.11,0,0,1/60)
   for(const [hub,r] of hubs)close(hub.rotation.x,-.11/r)
   speed=-1
   advanceWheels(0,.11,0,0,1/60)
   for(const [hub] of hubs)close(hub.rotation.x,0)
   // Pivot without throttle. The opposite sides must roll in opposite directions.
   speed=0;yaw=.1
   advanceWheels(0,0,.1,0,1/60)
   for(const [hub,r] of hubs)close(hub.rotation.x,-.1*hub.position.x/r)
   if(id===3){
    close(trackTravel[0],-.0875);close(trackTravel[1],.0875)
    scrollTracks()
    assert(cleats.instanceMatrix.array.every(Number.isFinite))
    assert.equal(cleats.count,128)
   }
   // Sweep both steering locks through several full rotations in each direction.
   const axis=new T.Vector3()
   for(const direction of [1,-1])for(const turn of [1,-1]){
    speed=direction
    for(let i=0;i<60;i++){
     const angle=turn*.02
     yaw+=angle
     advanceWheels(-.18*speed*sin(yaw),-.18*speed*cos(yaw),angle,turn,1/60)
     hubs.forEach(([hub,r,steer],j)=>{
      close(hub.position.distanceTo(centers[j]),0)
      axis.set(1,0,0).applyQuaternion(hub.quaternion)
      close(axis.y,0)
      if(!steer)close(hub.rotation.y,0)
      else if(i===59)assert(hub.rotation.y*turn*direction*(id===5?-1:1)>.29)
     })
    }
   }
  }
  for(let id=0;id<models.length;id++)rig(id)
  for(const id of [6,7]){
   kits[id][0]=bounds[0];kits[id][5]=bounds[5]
   rig(id)
  }
 }`)
}
