function fence(x,z,n,a){
 let g=group(world,x,0,z);g.rotation.y=a
 for(let h of [.34,.97])box(g,0xe7c794,0,h,0,n,.16,.12)
 for(let i=0;i<=n*1;i++){
 let x=i*1-n*.5
 box(g,cream,x,.62,.08,.46,1.24,.13)
 box(g,cream,x,1.24,.08,.247,.247,.13).rotation.z=.785
 if(i%8===0){box(g,cream,x,.77,0,.32,1.54,.32);box(g,wood,x,1.55,0,.4,.11,.4)}
 }
}
