// All dimensions are relative to the chassis. Nose, tail, roof and mount heights differ by vehicle.
const lampMounts=[
 [-1.30,1.00,1.34,.93,-1.03,1.29,.32],
 [-1.69,1.15,1.46,1.08,-1.21,1.59,.36],
 [-1.765,1.27,1.79,1.48,.12,2.60,.43],
 [-2.30,1.38,2.24,1.44,-.71,2.80,.48],
 [-1.32,.72,1.37,.79,-.89,1.08,.38],
 [-1.97,1.27,1.82,1.57,-1.49,2.69,.52],
 [-.31,.37,.63,.46,.12,.66,.236],
 [-.38,.35,.69,.49,.06,.67,.32],
 [-1.17,.78,1.25,.92,.88,2.08,.49],
 [-1.89,1.26,2.12,1.24,.21,2.84,.61]
]
function vehicleSpot(color,range,angle,falloff){
 const s=new T.SpotLight(color,0,range,angle,.68,falloff)
 mower.add(s,s.target);return s
}
const fogPair=[vehicleSpot(0xffb749,13,.83,1.38),vehicleSpot(0xffb749,13,.83,1.38)]
const reverseBeam=vehicleSpot(0xe6f6ff,12,.97,1.5)
let lightMode=get('lamps',false),fogPower=0,mainPower=0
const lenses=[],mistFans=[]
// A thin scattering volume over each low beam, feathered at the edges and the road.
function mistBeam(x,y,z,side){
 const geo=new T.CylinderGeometry(.074,2.38,7.6,24,1,true)
 geo.rotateX(pi/2);geo.translate(0,0,-3.8);geo.scale(1,.31,1)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
  uniforms:{level:{value:0}},
  vertexShader:`varying vec3 p,v,n;
  void main(){p=position;vec4 mv=modelViewMatrix*vec4(p,1.);v=-mv.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`uniform float level;varying vec3 p,v,n;
  void main(){
   float t=-p.z/7.6;
   float edge=abs(dot(normalize(v),normalize(n)));
   float a=level*(.24+.76*edge)*(1.-smoothstep(.0,1.,t))*smoothstep(-.6,-.12,p.y);
   gl_FragColor=vec4(1.,.67,.26,a*.28);
  }`
 })
 const obj=new T.Mesh(geo,mat);obj.position.set(x,y,z);obj.rotation.order='YXZ';obj.rotation.set(-.084,-side*.28,0)
 body.add(obj);mistFans.push(obj)
}
function fitLamps(id,m,k){
 lenses.length=0;mistFans.length=0
 const [z,h,tail,rearHeight,roof,top,w]=lampMounts[id]
 function panel(x,y,z,wid,ht,kind,col,dir=-1){
  rounded(m,0x171d21,x,y,z,wid+.052,ht+.052,.117,.027)
  rounded(m,0x696e6d,x,y,z+dir*.052,wid+.012,ht+.012,.031,.014)
  const lens=rounded(body,col,x,y,z+dir*.074,wid,ht,.025,.01)
  lens.material=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0,metalness:.18,roughness:.19})
  const glow=halo(body,x,y,z+dir*.109,kind==='bar'?1.43:kind==='fog'?1.16:.8,0,col)
  lenses.push({lens,glow,kind})
 }
 for(let j of [-1,1]){
  panel(j*w*.67,h,z,.207,.101,'main',0xffedc7)
  if(id>=2){
   rod(m,iron,[j*w*.55,rearHeight-.17,tail-.61],[j*w,rearHeight,tail],.046)
   panel(j*w,rearHeight,tail,.201,.074,'tail',0xff280c,1)
  }
  rod(m,black,[j*w*.49,h-.09,z+.25],[j*w*.67,h,z],.035)
  if(k[11]){
   const lh=walking(id)?.31:id===5?1.15:id===4?.49:.666,lx=j*(w+.052)
   rod(m,black,[j*w*.64,lh+.06,z+.23],[lx,lh,z],.046)
   panel(lx,lh,z-.045,.166,.098,'fog',0xffbe48)
   mistBeam(lx,lh,z-.14,j)
   const lamp=fogPair[j>0?1:0]
   lamp.position.set(lx,lh,z-.15);lamp.target.position.set(lx+j*2.23,-.16,z-6.1)
  }
  if(k[12])rod(m,iron,[j*.305,top-.31,roof+.285],[j*.305,top+.06,roof],.038)
  if(k[13]){
   rod(m,iron,[j*w*.8,rearHeight-.14,tail-.24],[j*w,rearHeight+.147,tail],.04)
   panel(j*w,rearHeight+.168,tail,.162,.088,'reverse',0xc9eaff,1)
  }
 }
 if(k[12]){
  panel(0,top+.066,roof,.866,.096,'bar',0xe6f4ff)
  for(let i=-5;i<=5;i++)box(m,black,i*.077,top+.066,roof-.092,.009,.117,.013)
 }
 if(k[14]){
  let x=-.42,y=top+.178,b=roof+.355
  rod(m,iron,[x,top-.25,b],[x,y,b],.04)
  cyl(m,black,x,y,b,.119,.062)
  const lens=cyl(body,0xff900d,x,y+.104,b,.096,.152)
  lens.material=new T.MeshStandardMaterial({color:0xff900d,emissive:0xff7700,roughness:.27})
  const glow=halo(body,x,y+.154,b,1.27,0,0xff9509)
  lenses.push({lens,glow,kind:'beacon'})
 }
 reverseBeam.position.set(0,rearHeight+.18,tail+.1);reverseBeam.target.position.set(0,-.5,tail+5.55)
}
function updateLamps(){
 const k=kits[preview],show=mode==='workshop'&&equipmentTab===4
 const [z,h,,,roof,top]=lampMounts[preview]
 const fog=show?1:smoothStep(.435,.855,mist)
 fogPower=k[11]?fog:0
 mainPower=lightMode||show?1:max(night,.71*rainfall,.68*mist,.33*flakeRate)
 const bar=k[12]*mainPower,reverse=k[13]*(show?1:smoothStep(0,.79,-speed))
 light.position.set(0,k[12]?max(h,top):h+.21,z-.14)
 light.target.position.set(0,-.24,z-(k[12]?10:7))
 light.angle=.66+(k[12]?.27:0);light.distance=17+6*k[10]+k[12]*6
 light.color.set(k[12]?0xe2f0ff:0xffebc2)
 light.intensity=(99+44*k[10]+156*k[12])*mainPower*(1-.33*fogPower)
 for(const s of fogPair)s.intensity=66*fogPower
 for(const f of mistFans){f.visible=fogPower>.005;f.material.uniforms.level.value=fogPower}
 reverseBeam.intensity=119*reverse
 const pulse=.16+.84*Math.pow(.5+.5*cos(clock*6.4),5)
 const levels={main:mainPower,fog:fogPower,bar,tail:keys[' ']?1:.17+.34*mainPower,reverse,beacon:pulse}
 for(let {lens,glow,kind} of lenses){
  const f=levels[kind]
  lens.material.emissiveIntensity=f*(kind==='tail'?1.25:2.7)
  glow.material.opacity=f*(kind==='beacon'?.83:kind==='tail'?.51:.55)
  glow.visible=f>.012
 }
}
function lampHud(){
 const fog=fogPower>.025
 $('lampLabel').textContent=fog?'Fog lights':up[13]&&speed<-.1?'Reverse':lightMode?'Lights on':mainPower>.05?'Auto lights':'Auto'
 $('lampSwitch').className=fog?'fogLit':mainPower>.05?'lampLit':''
}
function cycleLights(){
 if(mode!=='play')return
 lightMode=!lightMode;put('lamps',lightMode);lampHud()
 message((lightMode?'Headlights on':'Automatic headlights')+(up[11]?'  ·  Fog lights automatic':''))
}
$('lampSwitch').onclick=cycleLights
