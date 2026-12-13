const bugs=group(scene),butterflies=group(scene)
for(let i=0;i<Math.round(.54*density);i++)halo(bugs,rand()*24-12,.5+rand()*1.3,rand()*29-14.5,.35,.95,0xffed74)
for(let i=0;i<Math.round(.2*density);i++){
 let b=group(butterflies);b.userData={x:rand()*186-93,z:rand()*150-75}
 for(let s of [-1,1]){
  let wing=group(b);ball(wing,dark,s*.122,0,0,.155,.031,.14);ball(wing,[0xffac16,0xffedef,0x56caff][i%3],s*.122,.014,0,.13,.03,.116)
  ball(wing,cream,s*.10,.012,.11,.083,.022,.082)
  bake(wing).castShadow=false
 }
}
function animateGarden(){
 fan.rotation.z=clock*.33
 if(bugs.visible)bugs.children.forEach((v,i)=>{v.position.y=1+.62*sin(i+clock*.7);v.material.opacity=.65+.35*sin(3*clock+i)})
 if(butterflies.visible)butterflies.children.forEach((b,i)=>{
 let t=clock*.75+2*i;b.position.set(b.userData.x+1.9*cos(t),1.25+.42*sin(2.7*t)+.13*sin(t*8),b.userData.z+1.58*sin(t))
 b.rotation.y=-t;b.children[0].rotation.z=-.3-.82*sin(t*21);b.children[1].rotation.z=-b.children[0].rotation.z
 })
}
