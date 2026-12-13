// Render a reflected view of the valley, with a perturbed projected lookup.
const mirror=new T.PerspectiveCamera(),reflectVP=new T.Matrix4(),surface=-.19
const reflection=new T.WebGLRenderTarget(576,336,{depthBuffer:true})
const lakeU={rain:{value:0},haze:{value:0},uTime:{value:0},refl:{value:reflection.texture},project:{value:reflectVP},uSun:{value:new T.Vector3()},uHaze:{value:scene.fog.color},uNight:{value:0},uLight:{value:sun.color},uSky:{value:sky.material.uniforms.hi.value},live:{value:1}}
const noiseCode=`
float hash2(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);}
`
const lakeM=new T.ShaderMaterial({uniforms:lakeU,vertexShader:`
 uniform float uTime;uniform mat4 project; varying vec3 wPos;varying vec4 proj;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 float t=uTime;
 p.y+=.027*sin(1.28*p.x+1.7*p.z-t*1.6)+.019*sin(p.x*2.-p.z*3.1-t*1.82)+.011*sin(p.z*5.+p.x+t*1.45);
 wPos=p.xyz;proj=project*p;gl_Position=projectionMatrix*viewMatrix*p;
 }`,
fragmentShader:`uniform float uTime,uNight,live,rain,haze;uniform sampler2D refl;uniform vec3 uSun,uHaze,uLight,uSky;
 varying vec3 wPos;varying vec4 proj;
 ${noiseCode}
 float wave(vec2 p,float t){
 return .35*sin(p.x*1.37-p.y*2.6-t*1.7)+.16*sin(p.y*5.2+p.x*.89+t*1.59)+.12*sin(11.*p.y+3.1*p.x-2.*t)
 +.55*noise2(p*vec2(2.,5.)-vec2(t,.5*t))+.19*noise2(p*vec2(5.,16.)+vec2(-1.23*t,.2*t));
 }
 void main(){
 vec2 p=wPos.xz;float t=uTime;vec3 eye=normalize(cameraPosition-wPos);
 float dst=distance(cameraPosition,wPos),distAtt=1.-smoothstep(8.,55.,dst);
 vec2 delta=vec2(.047,0.);float h=wave(p,t);
 vec2 der=vec2(h-wave(p+delta,t),h-wave(p+delta.yx,t));
 vec2 rp=p*1.9,dp=fract(rp)-.5;
 float age=fract(hash2(floor(rp))+t*1.82);
 float ring=sin(75.*(length(dp)-age*.46))*exp(-abs(length(dp)-age*.46)*23.)*(1.-age)*rain;
 der+=ring*normalize(dp+vec2(.001))*.49;
 vec3 n=normalize(vec3(der.x*.65,1.,der.y*.55));
 float shallow=smoothstep(2.8,6.1,abs(p.y)+.5*noise2(1.8*p));
 float fres=.13+.8*pow(1.-clamp(dot(n,eye),0.,1.),3.);
 vec2 uv=proj.xy/max(.001,proj.w)*.5+.5;
 vec2 offset=vec2(der.x,der.y)*vec2(.134,.156)*(.43+.57*distAtt);
 vec3 r=texture2D(refl,clamp(uv+offset,.003,.997)).rgb;
 vec3 skyR=mix(uHaze,uSky,smoothstep(0.,.68,reflect(-eye,n).y));
 r=mix(skyR,r,live*.93);
 float sand=noise2(p*2.+der)+.26*noise2(p*11.);
 vec3 bed=mix(vec3(.012,.088,.093),vec3(.059,.235,.207),.38*noise2(.43*p)+shallow*.67);
 bed=mix(bed,vec3(.34,.42,.21)*(.72+.4*sand),shallow*.68);
 float caustic=pow(1.-abs(sin(p.x*3.+p.y*4.+2.6*h+sin(p.y*4.-t*.7))),7.);
 bed+=vec3(.11,.16,.1)*caustic*shallow;
 bed*=mix(vec3(1.),vec3(.13,.22,.39),uNight);
 float pier=min(min(abs(abs(p.x)-36.),abs(abs(p.x)-80.)),abs(p.x));
 pier=min(pier,abs(abs(p.x)-135.));float under=1.-smoothstep(6.8,7.68,pier);
 vec3 color=mix(bed,r,clamp(fres+.09,0.,1.));
 float ndh=max(0.,dot(reflect(-normalize(uSun),n),eye));
 float sparkle=pow(ndh,330.)*2.8+pow(ndh,42.)*.31;
 color+=vec3(.19)*abs(ring)+sparkle*(1.-rain)*uLight*(1.-.77*uNight);
 float foam=smoothstep(5.58,6.,abs(p.y)+.15*h+.24*noise2(p*5.+t*.5))*smoothstep(.3,.6,noise2(p*vec2(7.,19.)+der*3.-t));
 color+=foam*vec3(.84,.98,.89)*(.61-uNight*.43);
 color*=1.-.6*under;
 float glint=exp(-abs(pier-7.21)*1.83-abs(abs(p.y)-5.)*.63)*smoothstep(-.09,.24,h);
 color+=vec3(1.,.49,.14)*glint*uNight;
 gl_FragColor=vec4(mix(color,uHaze,1.-exp(-dst*dst*haze*haze)),1.);
 #include <colorspace_fragment>
 }`})
const water=new T.Mesh(new T.PlaneGeometry(365,12.5,455,38),lakeM)
water.visible=hasRiver;water.rotation.x=-pi/2;water.position.y=surface;scene.add(water)
const aim=new T.Vector3(),axisY=new T.Vector3(0,1,0)
let lastWater=-20
function riverPass(){
 if(!hasRiver)return
 lakeU.uTime.value=clock;lakeU.uNight.value=night;lakeU.uSun.value.copy(sun.position).sub(sun.target.position).normalize()
 lakeU.live.value=quality&&abs(camera.position.z)<37&&(camera.position.z*camera.getWorldDirection(aim).z<0||abs(camera.position.z)<13)?1:0
 if(!lakeU.live.value)return
 const moved=abs(camera.position.x-mirror.position.x)+abs(camera.position.z-mirror.position.z)+abs(camera.position.y+mirror.position.y-2*surface)
 if(Math.abs(clock-lastWater)<(moved<.022?.16:.052)&&moved<1.1)return
 lastWater=clock
 mirror.position.copy(camera.position);mirror.position.y=2*surface-camera.position.y
 camera.getWorldDirection(aim);aim.y*=-1;aim.add(mirror.position)
 mirror.up.copy(axisY).applyQuaternion(camera.quaternion);mirror.up.y*=-1;mirror.lookAt(aim)
 mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.updateMatrixWorld(true)
 reflectVP.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 const temp=[water,field,greenSurface,tireMarks,bugs,butterflies,backdrop,rainGroup,snowfall]
 const flags=temp.map(o=>o.visible);temp.forEach(o=>o.visible=false)
 sky.position.copy(mirror.position);renderer.shadowMap.autoUpdate=false
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 sky.position.copy(camera.position);renderer.shadowMap.autoUpdate=true
 temp.forEach((o,i)=>o.visible=flags[i])
}
// Procedural color variation breaks up large surfaces in sun and shade.
function roughen(m,strength){
 m.customProgramCacheKey=()=>String(strength)
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 terrainP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nterrainP=(modelMatrix*vec4(transformed,1.)).xyz;')
  s.fragmentShader=noiseCode+'\nvarying vec3 terrainP;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 texCoord=terrainP.xy+terrainP.zy*vec2(.57,-.2)+terrainP.xz*vec2(.25,.7);
  float grit=noise2(texCoord*14.)*.31+noise2(texCoord*2.8)*.38+noise2(texCoord*.7)*.31;
  float grain=noise2(terrainP.xz*vec2(2.2,82.)+vec2(0.,grit*4.));
  grit+=.46*(grain-.5)*(1.-smoothstep(.03,.3,abs(terrainP.y)));
  diffuseColor.rgb*=1.+(grit-.60)*${strength.toFixed(2)};
  diffuseColor.rgb*=mix(.68,1.,smoothstep(0.,1.,terrainP.y));`)
 }
}
if(world.children.length)roughen(world.children[0].material,.61)
const marketLamp=new T.SpotLight(0xffddab,0,16,.88,.67,1.65)
scene.add(marketLamp,marketLamp.target)
function marketLighting(p,dx,dz,L){
 let closest=1e5
 depots.forEach(([x,z],i)=>{
  let dist=hypot(p.x-x,p.z-z)
  if(dist<closest){
   closest=dist;marketLamp.position.copy(marketLights[i].position);marketLamp.target.position.copy(marketLights[i].target.position)
  }
  // Keep the chase camera clear of the shed when turning away.
  const u=x-p.x,v=z-7.6-p.z,t=clamp((u*dx+v*dz)/(L*L),0,1)
  const blocked=t>.04&&abs(u-dx*t)<5.32&&abs(v-dz*t)<3.67
  for(let part of marketBuildings[i])part.visible=!blocked
 })
 marketLamp.intensity=night*104*clamp((42-closest)/12,0,1)
}
