const assert=require('assert')
module.exports=function testTrees(code){
 eval(code+`
  const oak=obstacles.find(([x,z])=>x===-13&&z===23)
  const fir=obstacles.find(([x,z])=>x===-8&&z===40)
  const rock=obstacles.find(([x,z])=>x===10&&z===10)
  assert(!canopyTrees.has(rock))
  for(const o of [oak,fir]){
   const tree=canopyTrees.get(o)
   for(const [i,mesh] of tree.children.entries()){
    assert(mesh.customDepthMaterial)
    const levels=mesh.geometry.userData.levels
    assert.equal(levels.length,3)
    for(const level of levels){
     const {tgBend,tgLeaf,position}=level.attributes
     assert.equal(tgBend.count,position.count)
     assert.strictEqual(tgBend,levels[0].attributes.tgBend)
     if(i===2){
      assert(tgLeaf.normalized)
      assert.equal(tgLeaf.getX(0),0)
      assert.equal(tgLeaf.getX(2),1)
     }
     if(i===0){
      let rooted=0
      for(let n=0;n<position.count;n++)if(position.getY(n)<.35){
       assert.equal(tgBend.getX(n)+tgBend.getY(n),0);rooted++
      }
      assert(rooted>0)
     }
    }
    for(const mat of [mesh.material,mesh.customDepthMaterial]){
     const program={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:''}
     mat.onBeforeCompile(program)
     assert.strictEqual(program.uniforms.tgHits,treeWind.tgHits)
     assert(program.vertexShader.includes('tgShock'))
     assert.equal(program.vertexShader.includes('tgTip'),i===2)
    }
   }
  }
  updateTreeMotion()
  const calm=treeWind.tgStrength.value
  rainfall=1;updateTreeMotion();assert(treeWind.tgStrength.value>calm*2)
  snowDepth=1;updateTreeMotion();assert(treeWind.tgFlutter.value<.4)
  snowDepth=rainfall=0
  state('play')
  mower.position.set(-13,0,26);yaw=0;speed=10
  assert(!clearPose(-13,23,0));assert(!treeHits.some(h=>h.tree))
  moveSafe(0,2)
  const hit=treeHits.find(h=>h.tree===oak)
  assert(hit&&leafFall.length>0)
  assert.equal(treeHits.filter(h=>h.tree).length,1)
  assert(clearPose(mower.position.x,mower.position.z,yaw))
  assert.equal(hp(1),95)
  const start=hit.start
  elapsed+=.14;updateTreeMotion()
  assert(hit.vector.w<0);assert.equal(hit.vector.x,-13);assert.equal(hit.vector.y,23)
  assert.equal(leafBatch.count,leafFall.length)
  speed=10;moveSafe(0,1);assert.equal(hit.start,start)
  elapsed+=.35;updateTreeMotion();assert(hit.vector.w>0)
  elapsed+=10;updateTreeMotion();assert(!hit.tree);assert.equal(leafBatch.count,0)
  speed=-4;moveSafe(0,-1);speed=4;moveSafe(0,1.5)
  assert(treeHits.some(h=>h.tree===oak))
  const before=leafFall.length
  treeImpact([0,1,rock],0);assert.equal(leafFall.length,before)
  snowDepth=1;mower.position.set(-8,0,36);yaw=pi;speed=9;moveSafe(0,3)
  assert(treeHits.some(h=>h.tree===fir))
  assert.equal(leafFall.at(-1).tint.getHex(),0xe9f4ff)
  console.log('Tree roots, wind, shadows, contact, recovery and shedding passed')
 `)
}
