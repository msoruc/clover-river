// The blue channel of the elevation texture holds drainage. Both the grass roots and
// the surface sample this so a puddle stays put when the camera moves or grass is cut.
function drainNoise(x,z){
 const h=(i,j)=>{let u=Math.imul(i,1597334677)^Math.imul(j,3812015801);u=Math.imul(u^(u>>>16),2246822507);return ((u^(u>>>13))>>>0)/4294967295}
 const i=Math.floor(x),j=Math.floor(z),a=smoothStep(0,1,x-i),b=smoothStep(0,1,z-j)
 return (1-b)*((1-a)*h(i,j)+a*h(i+1,j))+b*((1-a)*h(i,j+1)+a*h(i+1,j+1))
}
function buildDrainage(){
 for(let j=1;j<hz-1;j++)for(let i=1;i<hx-1;i++){
  const id=i+j*hx,x=i*.5-W,z=j*.5-H
  if(hasRiver&&abs(z)<6.35)continue
  const grade=hypot(elevation[id-1]-elevation[id+1],elevation[id-hx]-elevation[id+hx])
  const u=x*.86+z*.52,v=z*.86-x*.52
  const basin=drainNoise(u*.235+3.41,v*.316+14.12)*.54+drainNoise(x*.76,z*.83)*.31+drainNoise(u*1.67,v*1.75)*.15
  const low=(altitude(x-2,z)+altitude(x+2,z)+altitude(x,z-2)+altitude(x,z+2))*.25-elevation[id]
  heights[4*id+2]=Math.round(255*clamp(basin+clamp(low*.38,-.08,.07)-.28*smoothStep(.09,.39,grade),0,1))
 }
 elevTex.needsUpdate=true
}
buildDrainage()
const puddleTarget=new T.WebGLRenderTarget(480,300,{depthBuffer:true})
const puddleMirror=new T.PerspectiveCamera(),wetVP=new T.Matrix4()
const wetU={poolMap:{value:elevTex},filled:{value:0},poolMirror:{value:puddleTarget.texture},wetVP:{value:wetVP},wetHeight:{value:0},wetLive:{value:0},rainTime:breeze,showers:lakeU.rain,skyLight:sky.material.uniforms.lo,skyZenith:sky.material.uniforms.hi}
const deepWet=`
uniform float filled;
float floodLevel(float basin){return basin-.815+filled*.231;}
`
const rainSurface=`
uniform sampler2D poolMap,poolMirror;
uniform float wetHeight,wetLive,rainTime,showers;
uniform vec3 skyLight,skyZenith;
uniform mat4 wetVP;
varying vec3 wetPos;
// Random impact points, each with a small central splash and two expanding wave fronts.
vec3 circles(vec2 p,float t){
 vec2 cell=floor(p);
 float offset=hash2(cell+13.723);
 t*=.69+.59*hash2(cell+5.234);
 float age=fract(offset+t);
 vec2 c=fract(p)-.5-.29*(vec2(hash2(cell+floor(t+offset)),hash2(cell-2.55))-.5);
 float r=length(c),d=r-(.18+offset*.21)*age;
 float ring=(exp(-abs(d)*49.)-.56*exp(-abs(d+.062)*41.))*(1.-age);
 float peak=exp(-r*29.)*(1.-smoothstep(.02,.33,age));
 return vec3(c*ring/(.002+r),abs(ring)*.6+peak);
}
vec3 poolLight(vec3 ground,vec3 ripples,float shine){
 vec3 eye=normalize(cameraPosition-wetPos);
 vec3 up=normalize(vec3(ripples.x,1.,ripples.y));
 vec3 refl=reflect(-eye,up);
 vec3 cloud=mix(skyLight,skyZenith,smoothstep(.0,.85,refl.y));
 vec4 xy=wetVP*vec4(wetPos.x,wetHeight,wetPos.z,1.);
 vec2 rv=xy.xy/max(.01,xy.w)*.5+.5+ripples.xy*.11;
 vec2 edge=min(rv,1.-rv);
 float useImage=wetLive*smoothstep(.0,.085,min(edge.x,edge.y))*(1.-smoothstep(.4,2.65,abs(wetHeight-wetPos.y)));
 vec3 env=mix(cloud,texture2D(poolMirror,clamp(rv,.003,.997)).rgb,useImage*.83);
 float f=pow(1.-clamp(dot(eye,up),0.,1.),3.);
 vec3 bed=ground*vec3(.27,.29,.28)+vec3(.008,.014,.017);
 return bed+env*(.44+.51*f)+vec3(.63,.84,1.)*ripples.z*(.17+shine);
}
`
let lastWetPass=-1
function mirrorPuddles(){
 wetU.wetLive.value=0
 if(!quality||wetU.filled.value<.045||!greenSurface||view===2&&mode==='play')return
 const p=mower.position
 // Render only the nearby scene. The flat reflection fades to sky on slopes and distant hills.
 wetU.wetLive.value=1
 if(abs(clock-lastWetPass)<.073)return
 lastWetPass=clock
 const cam=puddleMirror,y=wetU.wetHeight.value=altitude(p.x,p.z)+.036
 cam.position.copy(camera.position);cam.position.y=2*y-camera.position.y
 camera.getWorldDirection(aim);aim.y*=-1;aim.add(cam.position)
 cam.up.copy(axisY).applyQuaternion(camera.quaternion);cam.up.y*=-1;cam.lookAt(aim)
 cam.projectionMatrix.copy(camera.projectionMatrix);cam.updateMatrixWorld(true)
 wetVP.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const hide=[water,field,greenSurface,tireMarks,bugs,butterflies,backdrop,rainGroup,snowfall,...mistFans]
 const flags=hide.map(o=>o.visible);hide.forEach(o=>o.visible=false)
 sky.position.copy(cam.position);renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(puddleTarget);renderer.render(scene,cam);renderer.setRenderTarget(null)
 sky.position.copy(camera.position);renderer.shadowMap.autoUpdate=true
 hide.forEach((o,i)=>o.visible=flags[i])
}
// Each falling drop and its kick-up share a world-space landing point and impact time.
// Streaks are tapered camera-facing quads. Four droplets rebound with different velocities.
const rainU={t:breeze,intensity:lakeU.rain,elev:{value:elevTex},cover:{value:gridTex},filled:wetU.filled,lightness:{value:1},pixel:{value:1},focus:{value:new T.Vector3()}}
const rainLanding=`
 uniform sampler2D elev,cover;
 uniform float t,intensity,pixel,lightness;
 uniform vec3 focus;
 attribute vec4 randomDrop;
 varying float alpha;
 ${deepWet}
 void landing(out vec3 point,out float phase,out float fall,out float pool){
  float cycle=.87+.55*randomDrop.z;
  float ts=t/cycle+randomDrop.w;
  phase=fract(ts);fall=cycle;
  vec2 seed=randomDrop.xy*36.+vec2(13.754,7.591)*floor(ts);
  point.xz=mod(seed-focus.xz,36.)-18.+focus.xz;
  vec2 uv=point.xz/vec2(336.,288.)+.5;
  vec3 h=texture2D(elev,(uv*vec2(672.,576.)+.5)/vec2(673.,577.)).rgb;
  pool=smoothstep(-.024,.03,floodLevel(h.z));
  float grass=texture2D(cover,uv).r*(1.-pool);
  point.y=dot(h.xy,vec2(65280.,255.))/1500.+.034+grass*(.12+.14*randomDrop.z);
  if(${hasRiver?'true':'false'}&&abs(point.z)<6.33){
   float pier=min(min(abs(abs(point.x)-36.),abs(abs(point.x)-80.)),abs(point.x));
   pier=min(pier,abs(abs(point.x)-135.));
   point.y=pier<7.2?.042:-.112;
  }
  float pick=fract(randomDrop.x*43.51+randomDrop.y*39.4);
  alpha=smoothstep(.82*pick,.82*pick+.18,intensity)*(1.-smoothstep(12.,18.,distance(point.xz,focus.xz)));
 }`
function initRain(){
 const ct=12400,values=new Float32Array(4*ct)
 for(let i=0;i<values.length;i++)values[i]=Math.random()
 const seed=new T.InstancedBufferAttribute(values,4)
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('randomDrop',seed)
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));geo.setIndex([0,1,2,2,1,3])
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:rainU,
 vertexShader:rainLanding+`
 varying vec2 strip;
 void main(){
  vec3 hit;float phase,fall,pool;landing(hit,phase,fall,pool);
  float h=max(0.,1.-phase-.135)*16.;
  vec3 path=vec3(-(.055+.128*intensity+.043*sin(t*.59)),1.,.045);
  vec3 p=hit+path*h;
  vec4 eye=viewMatrix*vec4(p,1.);
  float len=(.12+.26*randomDrop.x)*(.83+.4*intensity);
  vec3 v=mat3(viewMatrix)*path;
  vec2 axis=normalize(v.xy+vec2(.0001));
  float w=max(.0045,(-eye.z)/pixel*.98);
  eye.xyz+=v*position.y*len;
  eye.xy+=vec2(-axis.y,axis.x)*position.x*w;
  strip=position.xy;
  alpha*=smoothstep(.0,.12,h)*smoothstep(.55,2.15,-eye.z)*(.29+.26*randomDrop.z)*lightness;
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`varying float alpha;varying vec2 strip;
 void main(){float a=(1.-abs(strip.x))*(1.-strip.y)*smoothstep(.0,.18,strip.y);
 gl_FragColor=vec4(.83,.916,1.,a*alpha);}`})
 m.forceSinglePass=true;streaks=new T.Mesh(geo,m)
 const dots=new T.InstancedBufferGeometry()
 dots.setAttribute('randomDrop',seed)
 dots.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,2,0,0,3,0,0],3))
 const mistM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainU,
 vertexShader:rainLanding+`
 void main(){
  vec3 hit;float phase,fall,pool;landing(hit,phase,fall,pool);
  float age=clamp((phase-.865)/.135,0.,1.);
  float a=position.x*2.37+randomDrop.x*93.;
  float r=age*(.06+.132*randomDrop.y);
  hit.xz+=r*vec2(cos(a),sin(a));
  hit.y+=age*(1.-age)*(.15+.34*fract(a));
  vec4 v=viewMatrix*vec4(hit,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(pixel*(.013+.019*randomDrop.z)/max(.1,-v.z),1.2,6.);
  alpha*=step(.865,phase)*(1.-age)*(.55+.25*pool)*lightness*(1.-smoothstep(5.,15.,-v.z));
 }`,
 fragmentShader:`varying float alpha;
 void main(){gl_FragColor=vec4(.82,.928,1.,alpha*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`})
 splash=new T.Points(dots,mistM)
 streaks.frustumCulled=splash.frustumCulled=false
 rainGroup.add(streaks,splash)
}
function placeRain(){
 rainU.focus.value.copy(camera.position)
 rainU.lightness.value=1-night*.41
 rainU.pixel.value=innerHeight*min(devicePixelRatio,1.21)
 streaks.geometry.instanceCount=quality?12400:6800
 splash.geometry.instanceCount=quality?8000:4200
}
// Throw fine droplets out from the wheel tracks only where the tires actually meet water.
function standingWater(x,z){
 const id=snowIndex(x,z)
 if((hasRiver&&abs(z)<6.4)||puddles<.06||(hasSnow()&&buried(id)))return 0
 const i=clamp(Math.round((x+W)*2),0,hx-1),j=clamp(Math.round((z+H)*2),0,hz-1)
 return smoothStep(-.027,.064,heights[4*(i+j*hx)+2]/255-.815+.231*puddles)
}
const sprayTyres=(()=>{
 const g=new T.BufferGeometry(),count=700
 const pos=new T.BufferAttribute(new Float32Array(3*count),3),vel=new T.BufferAttribute(new Float32Array(3*count),3)
 const age=new T.BufferAttribute(new Float32Array(count).fill(-10),1)
 g.setAttribute('position',pos);g.setAttribute('launch',vel);g.setAttribute('birth',age)
 const spray=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:rainU,
  vertexShader:`uniform float t,pixel,lightness;attribute vec3 launch;attribute float birth;varying float a;
  void main(){
   float dt=clamp(t-birth,0.,.65);
   vec3 p=position+dt*launch;p.y-=4.905*dt*dt;
   vec4 mv=viewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*mv;
   gl_PointSize=clamp(pixel*(.029+.055*dt)/max(.4,-mv.z),1.,10.);
   a=lightness*(1.-smoothstep(.09,.53,dt))*smoothstep(-.02,.05,p.y-position.y);
  }`,fragmentShader:`varying float a;
  void main(){gl_FragColor=vec4(.76,.89,1.,a*.74*(1.-smoothstep(.03,.5,length(gl_PointCoord-.5))));}`
 }))
 spray.frustumCulled=false;scene.add(spray)
 let k=0,last=-100
 return dt=>{
  spray.visible=mode==='play'&&clock-last<.65
  if(mode!=='play'||abs(speed)<1.25||puddles<.06)return
  const p=mower.position,c=cos(yaw),s=sin(yaw),v=abs(speed),w=[.64,.72,.78,.95,.68,1.02,.324,.55,.71,1.105][unit]
  let written=false
  for(let side of [-1,1])for(let axle of [-1,1]){
   const d=axle*chassisDepth(unit)*.56
   const x=p.x+w*side*c+s*d,z=p.z-w*side*s+c*d
   const amount=standingWater(x,z)
   const n=Math.floor(min(18,v*dt*29*amount)+Math.random())
   for(let j=0;j<n;j++){
    const lateral=side*(.27+Math.random()*min(3.94,.39*v)),back=speed*(.04+.26*Math.random())
    pos.setXYZ(k,x+c*lateral*.06,altitude(x,z)+.05,z-s*lateral*.06)
    vel.setXYZ(k,c*lateral+s*back,.35+Math.random()*min(2.49,v*.25),-s*lateral+c*back)
    age.setX(k,clock-Math.random()*dt);k=(k+1)%count;written=true
   }
  }
  if(written){last=clock;pos.needsUpdate=vel.needsUpdate=age.needsUpdate=spray.visible=true}
 }
})()
