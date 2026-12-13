function glowTexture(){
 let c=document.createElement('canvas');c.width=c.height=128
 let q=c.getContext('2d'),r=q.createRadialGradient(64,64,0,64,64,64)
 r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffff99');r.addColorStop(.52,'#ffffff39');r.addColorStop(1,'#ffffff00');q.fillStyle=r;q.fillRect(0,0,128,128)
 return new T.CanvasTexture(c)
}
const flare=glowTexture()
function halo(p,x,y,z,r,opacity=.37,col=0xffbf4b){
 let g=new T.Sprite(new T.SpriteMaterial({map:flare,depthWrite:false,transparent:true,color:col,opacity,blending:T.AdditiveBlending}));g.position.set(x,y,z);g.scale.set(r,r,1);p.add(g);return g
}
function shade(p,x,y,z,w,h,op){
 let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:flare,color:0x13230a,transparent:true,opacity:op,depthWrite:false}))
 m.rotation.x=-pi/2;m.position.set(x,y,z);p.add(m);return m
}
// Compact rounded solid geometry, reused across painted panels.
function rounded(p,f,x,y,z,w,h,d,r=.055){
 const geo=new T.BoxGeometry(w,h,d,5,5,5),a=geo.attributes.position,n=geo.attributes.normal,v=new T.Vector3(),q=v.clone(),bounds=new T.Vector3(w/2-r,h/2-r,d/2-r)
 for(let i=0;i<a.count;i++){
  v.fromBufferAttribute(a,i);q.copy(v).clamp(bounds.clone().negate(),bounds)
  v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r);a.setXYZ(i,q.x,q.y,q.z)
 }
 return mesh(p,geo,f,x,y,z,1,1,1)
}
function bake(root,gloss=.84){
 root.updateMatrixWorld(true)
 const inv=root.matrixWorld.clone().invert(),pos=[],cols=[],norm=[],v=new T.Vector3(),mx=new T.Matrix4(),nm=new T.Matrix3()
 root.traverse(o=>{
  if(!o.isMesh)return
  mx.multiplyMatrices(inv,o.matrixWorld);nm.getNormalMatrix(mx)
  let g=o.geometry,a=g.attributes.position,c=o.material.color
  for(let i=0;i<(g.index?g.index.count:a.count);i++){
   let j=g.index?g.index.getX(i):i
   v.fromBufferAttribute(a,j).applyMatrix4(mx);pos.push(v.x,v.y,v.z);cols.push(c.r,c.g,c.b)
   if(g===orb)v.fromBufferAttribute(a,j);else v.fromBufferAttribute(g.attributes.normal,j)
   v.applyNormalMatrix(nm);norm.push(v.x,v.y,v.z)
  }
 })
 root.clear()
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 let m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:gloss}));root.add(m);m.castShadow=m.receiveShadow=true
 return m
}

const cream=0xfff2cf,wood=0x955938,dark=0x24303c,leaf=0x429b51
