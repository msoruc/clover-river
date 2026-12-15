// The four workshop builds use the same metre units as the imported vehicles.
function wheelAssembly(id,side,x,z,r,width,swivel,color){
 const hub=group(body,x*side,r-.009,z),rubber=group(hub),metal=group(hub)
 const axle=(p,c,d,rad,length)=>cyl(p,c,d*side,0,0,rad,length).rotation.z=pi/2
 axle(rubber,tyre,0,r*.96,width)
 for(let i=0;i<26;i++){
  let a=i*pi/13
  for(let s of [-1,1]){
   let tread=group(rubber,s*width*.237,0,0);tread.rotation.x=a
   box(tread,0x292b2a,0,r*.964,0,width*.55,r*.083,r*.117).rotation.y=s*.37
  }
 }
 axle(metal,iron,0,r*.68,width*1.04)
 axle(metal,color,width*.5,r*.58,width*.12)
 axle(metal,steel,width*.54,r*.26,width*.22)
 axle(metal,black,width*.66,r*.189,.017)
 for(let i=0;i<6;i++)cyl(metal,steel,width*.588*side,.396*r*sin(i*pi/3),.396*r*cos(i*pi/3),r*.057,.022).rotation.z=pi/2
 surfaceMesh(bake(rubber),'rubber');surfaceMesh(bake(metal),'metal')
 extraWheels[id].push([hub,r,swivel])
}
function buildMachine(id,color,p,m,g){
 const sides=[-1,1],pin=0xf6bc36
 if(walking(id)){
  const twin=id===7,w=width(id),x=twin?.55:.324
  rounded(g,tyre,0,.117,-.05,w,.143,.736,.053)
  rounded(p,color,0,.202,-.05,w,.136,.731,.064)
  rounded(g,vinyl,0,.354,.46,.53,.38,.63,.082).rotation.x=-.14
  rounded(p,color,0,.548,.46,.563,.081,.654,.038).rotation.x=-.14
  for(let j=-4;j<=4;j++)box(m,iron,j*.056,.36,.789,.014,.214,.012)
  for(let s of sides){
   wheelAssembly(id,s,x,.32,.178,.095,false,steel)
   wheelAssembly(id,s,x,-.342,.132,.079,false,steel)
   rod(m,iron,[s*x,.16,.321],[s*.29,.27,.25],.032)
   rod(m,steel,[s*.289,.239,.24],[s*.314,1.039,1.083],.021)
   rod(g,tyre,[s*.314,.91,.95],[s*.314,1.039,1.083],.031)
   cyl(m,steel,s*.318,.371,.366,.041,.074).rotation.z=pi/2
   if(twin){
    rounded(g,black,s*.205,.369,-.077,.36,.238,.48,.044)
    rounded(p,color,s*.205,.454,-.077,.34,.11,.49,.04)
    for(let j=0;j<4;j++)box(m,0xaadb44,s*.205+(j-1.5)*.039,.514,-.018,.028,.012,.048)
   }
  }
  rod(g,tyre,[-.327,1.037,1.083],[.327,1.037,1.083],.034)
  rod(p,pin,[-.277,1.074,1.064],[.277,1.074,1.064],.012)
  const cable=new T.CatmullRomCurve3([[-.26,1.04,1.06],[-.34,.63,.76],[-.34,.48,.19],[-.16,.361,0]].map(a=>new T.Vector3(...a)))
  mesh(g,new T.TubeGeometry(cable,22,.008,6),black,0,0,0,1,1,1)
  if(!twin){
   for(let j=0;j<6;j++)cyl(m,j%2?steel:iron,0,.266+.018*j,-.063,.177,.018)
   cyl(p,color,0,.407,-.063,.201,.11)
   cyl(g,black,0,.473,-.063,.151,.035)
   for(let j=0;j<16;j++){
    let a=j*pi/8
    box(m,iron,.11*sin(a),.494,-.063+.11*cos(a),.016,.009,.072).rotation.y=a
   }
   cyl(m,steel,0,.497,-.063,.043,.017)
   rounded(g,tyre,.174,.352,.109,.145,.156,.182,.029);cyl(p,pin,.18,.44,.118,.043,.03)
  }
  gait.steer=gait.amount=0
  return
 }
 const atlas=id===9
 driver.scale.setScalar(atlas?.89:.91);driver.position.z=atlas?.06:.226
 const seat=atlas?1.46:1.03,z=atlas?.24:.4
 rounded(m,iron,0,atlas?.72:.51,0,atlas?1.95:1.24,.31,atlas?4.12:2.32,.11)
 rounded(g,vinyl,0,seat-.08,z,.68,.19,.65,.079)
 rounded(g,vinyl,0,seat+.29,z+.32,.684,.79,.172,.081).rotation.x=.12
 for(let j=-3;j<=3;j++)box(g,0x444640,j*.079,seat+.31,z+.229,.023,.5,.022).rotation.x=.12
 if(!atlas){
  rounded(p,color,0,.729,.933,1.19,.41,.699,.112)
  cyl(m,iron,0,.956,.986,.274,.093)
  for(let i=-4;i<=4;i++)box(g,black,i*.05,1.014,.99,.03,.02,.29)
  for(let s of sides){
   wheelAssembly(id,s,.71,.58,.478,.36,false,cream)
   wheelAssembly(id,s,.667,-1.027,.241,.154,true,iron)
   rounded(p,color,s*.723,1,.438,.41,.121,1.11,.058)
   rod(m,iron,[s*.55,.87,.853],[s*.55,2.086,.959],.05)
   rod(m,steel,[s*.51,.481,.03],[s*.423,1.402,-.156],.033)
   rod(g,vinyl,[s*.423,1.402,-.156],[s*.103,1.402,-.11],.041)
   rod(m,iron,[s*.67,.3,-1.07],[s*.49,.56,-.75],.04)
   box(m,steel,s*.31,.635,-.54,.38,.04,.92)
  }
  rod(m,iron,[-.55,2.086,.959],[.55,2.086,.959],.05)
 }else{
  rounded(p,color,0,1.083,1.25,1.94,.87,1.89,.133)
  rounded(p,color,0,1.12,-1.18,1.96,.635,1.49,.128)
  rounded(p,color,0,2.761,.082,2.28,.198,2.15,.084)
  for(let s of sides){
   for(let axle of [-1.49,0,1.49]){
    wheelAssembly(id,s,1.105,axle,.654,.532,axle<0,0xbfc8c9)
    rounded(p,color,s*1.17,1.363,axle,.589,.128,1.44,.051)
   }
   for(let a of sides)rod(m,iron,[s*.97,1.04,a*.862],[s*.969,2.74,a*.88+.074],.053)
   rod(m,steel,[s*.72,.72,-1.38],[s*1.02,.31,-2.57],.079)
   for(let j=0;j<7;j++)box(g,black,s*.982,1.44,1.237+j*.118,.024,.11,.052)
  }
  for(let j=0;j<11;j++)box(m,iron,0,.81+j*.06,2.202,1.52,.031,.051)
  rod(m,iron,[0,1,-.622],[0,1.76,-.326],.051)
  mesh(g,new T.TorusGeometry(.279,.026,8,28),black,0,1.79,-.32,1,1,1).rotation.x=1.03
  cyl(m,iron,-.839,1.98,1.254,.09,1.47)
  cyl(m,steel,-.839,2.29,1.254,.108,.521)
 }
}

// Two equal bones solve to an ankle or handle. Project the bend direction
// into the joint plane so the knee points forward even when stepping sideways.
const walker=group(mower),waist=group(walker),torso=group(waist)
torso.scale.setScalar(.813);torso.position.y=-.9
const gait={phase:0,amount:0,steer:0,side:0,forward:0,grade:0,stamp:'',limbs:[]}
function walkStep(dt,dx,dz,da,grade){
 const sideways=dx*cos(yaw)-dz*sin(yaw)+da*1.56
 const forward=-dx*sin(yaw)-dz*cos(yaw),dist=hypot(sideways,forward)
 const blend=1-Math.exp(-dt*14),k=dist>.00001?1/dist:0
 gait.phase=(gait.phase+dist/1.14)%1
 gait.amount+=(min(1,dist/dt*2.6)-gait.amount)*blend
 gait.side+=(sideways*k-gait.side)*blend;gait.forward+=(forward*k-gait.forward)*blend
 gait.grade+=((speed<0?-grade:grade)-gait.grade)*blend
}
function rigWalker(){
 for(const limb of gait.limbs){limb.root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});walker.remove(limb.root)}
 gait.limbs=[];gait.stamp=profile.join(',')
 makeDriver(torso,profile,false,true)
 function chain(root,c,r){
  const parts=[group(root),group(root)]
  for(const [i,b] of parts.entries()){
   cyl(b,c,0,0,0,r*(1-i*.13),1)
   // Baked unit shaft. Joint caps stay round and do not stretch.
   bake(b)
  }
  const joint=group(root);ball(joint,c,0,0,0,r,r,r);bake(joint)
  return (a,b,pole,length)=>{
   const dir=b.clone().sub(a),half=dir.length()*.5
   dir.normalize();pole.addScaledVector(dir,-dir.dot(pole)).normalize()
   const mid=joint.position.copy(a).lerp(b,.5).addScaledVector(pole,Math.sqrt(max(.0003,length*length-half*half)))
   function set(o,u,v){
    const delta=v.clone().sub(u)
    o.position.copy(u).lerp(v,.5);o.scale.y=delta.length()
    o.quaternion.setFromUnitVectors(axisUp,delta.normalize())
   }
   set(parts[0],a,mid);set(parts[1],mid,b)
  }
 }
 for(const s of [-1,1]){
  const root=group(walker),boot=group(root)
  rounded(boot,0x493527,0,-.034,-.048,.183,.156,.283,.056)
  rounded(boot,0x242424,0,-.107,-.051,.19,.043,.296,.02)
  for(let i=0;i<3;i++)box(boot,0xb4a78d,0,.04-i*.009,-.077-i*.028,.114,.011,.016)
  bake(boot)
  let hand=new T.Vector3(.218*s,1.04,1.083)
  const glove=group(root,...hand.toArray())
  ball(glove,vinyl,0,0,0,.068,.066,.087);ball(glove,vinyl,-s*.052,.017,-.048,.032,.03,.053);bake(glove)
  gait.limbs.push({root,s,boot,hand,leg:chain(root,swatchColors[3][profile[4]],.09),arm:chain(root,swatchColors[2][profile[3]],.072)})
 }
}
function poseWalker(menu){
 if(gait.stamp!==profile.join(','))rigWalker()
 const a=menu?0:gait.amount,f=gait.phase,load=a*gait.forward
 const ground=(x,z)=>{
  const p=new T.Vector3(x,0,z).applyQuaternion(mower.quaternion).add(mower.position)
  return clamp(altitude(p.x,p.z)+.015-p.y,-.16,.16)
 }
 waist.position.set(.03*sin(f*pi*2)*a,.883+ground(0,1.56)-.038*a*cos(4*pi*f),1.56)
 waist.rotation.set(-.075-load*.113-clamp(gait.grade,-.3,.3)*a*.23,.068*a*sin(f*2*pi),.06*gait.side*a)
 for(const {s,boot,leg,arm,hand} of gait.limbs){
  const phase=(f+(s>0?.5:0))%1,swing=max(0,2*phase-1)
  const offset=(phase<.5?phase-.25:.25-.5*smoothStep(0,1,swing))*1.14*a
  const x=.145*s-gait.side*offset,z=1.56+gait.forward*offset
  boot.position.set(x,.131+ground(x,z)+.154*sin(pi*swing)*a,z)
  boot.rotation.x=-.32*sin(2*pi*swing)*load;boot.rotation.y=.093*s
  const local=(x,y)=>new T.Vector3(x,y,0).applyQuaternion(waist.quaternion).add(waist.position)
  leg(local(.118*s,0),boot.position,new T.Vector3(.135*s,0,-1),.4)
  arm(local(.184*s,.462),hand,new T.Vector3(.51*s,-1,.44),.273)
 }
}
