// Rotate about the vehicle's vertical steering axis, then roll around the
// steered axle. With XYZ order the spinning axle also rotates the steering axis.
function addWheel(id,hub,radius,steer){
 hub.rotation.order='YXZ'
 extraWheels[id].push([hub,radius,steer])
}
const trackTravel=[0,0]
function advanceWheels(dx,dz,angle,turn,dt){
 const mid=yaw-angle*.5,forward=-dx*sin(mid)-dz*cos(mid),lateral=dx*cos(mid)-dz*sin(mid)
 if(unit===3){
  trackTravel[0]+=forward-.875*angle
  trackTravel[1]+=forward+.875*angle
 }
 const steering=turn*.30*(speed<-.05?-1:1)*(unit===5?-1:1)
 for(const [hub,radius,steer] of extraWheels[unit]){
  if(steer)hub.rotation.y+=(steering-hub.rotation.y)*(1-Math.exp(-12*dt))
  const {x,z}=hub.position,a=hub.rotation.y
  const distance=(forward+angle*x)*cos(a)-(lateral+angle*z)*sin(a)
  hub.rotation.x=(hub.rotation.x-distance/radius)%(2*pi)
 }
}

// Fieldmaster tires use a closed carcass. Each curved tread bar follows the
// shoulder so the entire rolling surface stays within one radius of the hub.
function fieldWheel(side,front){
 const r=front?.552:.706,w=front?.365:.51
 const hub=group(body,side*(front?.785:.745),r-.014,front?-.846:1.226)
 const rubber=group(hub),metal=group(hub)
 function turn(parent,tint,section){
  const geo=new T.LatheGeometry(section.map(([radius,width])=>new T.Vector2(radius*r,width*w)),64)
  mesh(parent,geo,tint,0,0,0,1,1,1).rotation.z=-side*pi/2
 }
 const wall=[[.486,.401],[.521,.44],[.56,.46],[.58,.47],[.635,.495],[.72,.51],
  [.801,.492],[.869,.46],[.91,.411],[.933,.348],[.94,.274],[.943,.15]]
 turn(rubber,0x262728,[...wall.map(([d,x])=>[d,-x]),[.946,0],...wall.slice().reverse(),[.486,-.401]])
 for(const radius of [.56,.655,.717,.788,.827]){
  const x=radius<.6?.46:radius<.78?.506:radius<.8?.494:.48
  turn(rubber,0x333332,[[radius+.009,x-.013],[radius,x+.009],[radius-.009,x-.011]])
 }
 const tread=[],indices=[]
 const cross=[[-.061,-.033],[-.049,.032],[-.034,.051],[.035,.051],[.05,.034],[.061,-.033]]
 const rows=front?16:19
 for(let j=0;j<rows;j++)for(const flank of [-1,1]){
  const start=tread.length/3,n=cross.length
  // The mirrored shoulder has the opposite winding.
  function face(a,b,c){
   if(flank>0)indices.push(a,c,b)
   else indices.push(a,b,c)
  }
  // Stagger the two rows, with the leading edge of the V at the centre line.
  for(const [i,[x,arc,base]] of [[.016,0,.946],[.19,.105,.942],[.344,.216,.933],[.424,.292,.893],[.48,.346,.812]].entries()){
   for(const [k,[d,h]] of cross.entries()){
    const a=2*pi*j/rows+flank*.033+arc+d
    const radius=(base+h)*r
    tread.push(x*w*flank,radius*cos(a),radius*sin(a))
    if(i){
     const u=start+(i-1)*n+k,v=start+(i-1)*n+(k+1)%n
     face(u,u+n,v);face(v,u+n,v+n)
    }
   }
  }
  for(let k=1;k<n-1;k++){
   const end=start+4*n
   face(start,start+k,start+k+1);face(end,end+k+1,end+k)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(tread,3));geo.setIndex(indices);geo.computeVertexNormals()
 mesh(rubber,geo,0x343535,0,0,0,1,1,1)
 const gold=0xe8ad27
 turn(metal,gold,[[.001,-.25],[.37,-.25],[.462,-.415],[.527,-.447],[.528,.414],[.536,.468],[.53,.491],
  [.503,.49],[.49,.465],[.483,.32],[.453,.268],[.414,.246],[.345,.249],[.279,.31],[.236,.355],[.001,.358]])
 function cap(tint,offset,rad,depth,y=0,z=0,sides=32){
  const g=new T.CylinderGeometry(rad,rad,depth,sides)
  mesh(metal,g,tint,side*w*offset,y,z,1,1,1).rotation.z=pi/2
 }
 cap(0x9d7022,.354,r*.24,.036)
 cap(gold,.391,r*.217,.034)
 cap(0x343536,.449,r*.133,.114)
 cap(0x5c5d58,.447+.058/w,r*.086,.013)
 for(let j=0;j<8;j++){
  const a=j*pi/4,y=cos(a)*r*.179,z=sin(a)*r*.179
  cap(0x574731,.391+.019/w,.029,.012,y,z,14)
  cap(0xb9b7a7,.391+.032/w,.021,.019,y,z,6)
 }
 surfaceMesh(bake(rubber,.92),'rubber')
 surfaceMesh(bake(metal,.43),'metal')
 addWheel(2,hub,r,front)
}
