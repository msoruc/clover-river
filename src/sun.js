const sky=new T.Mesh(new T.SphereGeometry(248,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{cloud:{value:0},drift:{value:0},hi:{value:new T.Color()},lo:{value:new T.Color()},axis:{value:new T.Vector3()},darkness:{value:0}},
vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`uniform vec3 hi,lo,axis;uniform float darkness,drift,cloud;varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54);}
float cNoise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
float clouds(vec2 p){
 float cloud=0.;float strength=.56;mat2 m=mat2(1.63,1.17,-1.17,1.63);
 for(int i=0;i<5;i++){cloud+=cNoise(p)*strength;strength*=.49;p=m*p+vec2(7.,13.);}
 return cloud;
}
void main(){
 vec3 a=normalize(v);
 vec3 color=mix(lo,hi,smoothstep(-.025,.47,a.y));
 float d=distance(a,axis),m=distance(a,-axis);
 color+=(1.-cloud)*vec3(1.,.58,.23)*(.48*exp(-6.*d)+.9*exp(-17.*d)+1.35*(1.-smoothstep(.051,.054,d)));
 vec2 uv=vec2(atan(a.z,a.x),asin(a.y))*71.;
 float st=hash(floor(uv));
 color+=(1.-cloud)*vec3(.76,.88,1.)*darkness*(smoothstep(.954,1.,st)*(1.-smoothstep(.012,.13,length(fract(uv)-.5)))+.27*exp(-10.*m)+1.15*(1.-smoothstep(.057,.06,m)));
 if(a.y>.022){
 vec2 coord=a.xz/(a.y+.075)*1.15+vec2(drift*.007,drift*.003);
 float v=clouds(coord);
 float cloudsVisible=smoothstep(.5,.73,v)*smoothstep(.02,.22,a.y);
 float rim=(1.-smoothstep(.51,.72,v))*exp(-1.98*d);
 float glow=.66+.31*smoothstep(.51,.88,v)+rim*.45;
 vec3 cloudsCol=mix(mix(vec3(.91,.95,1.),lo,.38)*glow,vec3(.1,.125,.22)*glow,darkness);
 cloudsCol+=vec3(.55,.34,.21)*rim*(1.-darkness);
 color=mix(color,cloudsCol,cloudsVisible*.88);color=mix(color,mix(lo,hi,smoothstep(.02,.4,a.y))*(.5+.76*v),cloud*smoothstep(.02,.16,a.y));
 }
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}`}))
scene.add(sky);scene.add(sun.target)
const tones=[
 [0,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012],
 [4.9,0x151940,0x675592,0x91b7ff,0xa0abfc,0x8d80a5,1.1,1,.014],
 [6.2,0xb488ac,0xffab6d,0xffb184,0xffddca,0xd6acbd,2.3,1.39,.016],
 [8.2,0x609bc9,0xcaeeff,0xffefcd,0xfffafa,0xf6dbb9,2.75,1.64,.012],
 [13,0x548ec2,0xc9f1ff,0xfff8e0,0xf0faff,0xe6c495,2.69,1.78,.011],
 [16.2,0x6499be,0xffedcd,0xffe4aa,0xfff5dd,0xeabcbc,2.8,1.63,.012],
 [17.9,0xbe6591,0xffb453,0xffb15d,0xffe6e4,0xebbbbe,3.15,1.38,.016],
 [19.3,0x352756,0xaf6f9e,0xb4bbff,0xbabafa,0xb994b4,1.28,1.1,.013],
 [20.7,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012],
 [24,0x101d45,0x505e95,0x94baff,0x87a8ff,0x817eb2,1.32,1.23,.012]
]
const tempColor=new T.Color()
function lighting(){
 let i=1;while(i<tones.length-1&&time>tones[i][0])i++
 let a=tones[i-1],b=tones[i],t=(time-a[0])/(b[0]-a[0]);t=t*t*(3-2*t)
 let u=sky.material.uniforms;u.drift.value=clock
 ;[u.hi.value,u.lo.value,sun.color,hemi.color,hemi.groundColor].forEach((o,j)=>o.set(a[j+1]).lerp(tempColor.set(b[j+1]),t))
 const val=j=>a[j]+(b[j]-a[j])*t
 scene.fog.color.copy(u.lo.value);scene.fog.density=val(8)*.71;sun.intensity=val(6);hemi.intensity=val(7)
 const theta=(time-6)*pi/12,p=mower.position,daylight=sin(theta)
 night=clamp((.13-daylight)*3,0,1);u.darkness.value=night
 u.axis.value.set(cos(theta),daylight,-.38).normalize()
 sun.target.position.copy(p);sun.position.set(cos(theta)*(1-2*night),.43+abs(daylight)*.78,-.55).normalize().multiplyScalar(43).add(p)
 light.distance=headlamp();light.intensity=night*(88+up[10]*46);lampMat.emissiveIntensity=.12+night*2.4
 glows.visible=night>.05;bugs.visible=night>.28;butterflies.visible=night<.7
 if(glows.visible)for(let s of glows.children)s.material.opacity=night*.87
}
