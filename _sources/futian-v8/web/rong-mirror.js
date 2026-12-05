// Only the moving receptionist and the freestanding sign are re-rendered.
// Static architecture is supplied separately by the pair of HDR room probes.
window.makeRongActorMirror=function(scene,renderer,cast,lights){
 const T=THREE,mirror=new T.PerspectiveCamera(),tint=new T.Color(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
 const mask=7,pass=new T.Vector2(),reflectProject=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const U=FutianRongRadiance.uniforms;
 let target,marked=false,previous=-Infinity;
 return function(camera,location,q,night,now){
  U.rongActorsOn.value=0;
  if(!night||q<.85||!cast.personParts.length||!cast.root.visible||camera.position.y>7||
     location.v< -3.2||location.v>18||Math.abs(location.u)>13){previous=-Infinity;return;}
  if(!marked){
   cast.root.traverse(o=>{if(o.isMesh&&o.material.depthWrite!==false)o.layers.enable(mask);});
   for(const l of lights)l.layers.enable(mask);marked=true;
  }
  if(!target){target=new T.WebGLRenderTarget(128,128,{depthBuffer:true});mirror.layers.set(mask);}
  const interval=q>=1?0:1/30;
  if(now+.001<previous+interval){U.rongActorsOn.value=1;return;}
  previous=interval&&now-previous<1.5*interval?previous+interval:now;
  renderer.getDrawingBufferSize(pass);
  const k=Math.min(1,448/Math.max(pass.x,pass.y)),px=Math.max(64,Math.round(pass.x*k)),py=Math.max(64,Math.round(pass.y*k));
  if(px!==target.width||py!==target.height)target.setSize(px,py);
  camera.getWorldDirection(dir);dir.y=-dir.y;mirror.position.copy(camera.position);mirror.position.y=.3-camera.position.y;
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up);mirror.lookAt(dir.add(mirror.position));
  mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);mirror.updateMatrixWorld();
  reflectProject.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  // Vertex positions seen by the atrium shader are in the entrance's local frame.
  cast.root.updateWorldMatrix(true,false);
  U.rongActorProjection.value.copy(reflectProject).multiply(cast.root.matrixWorld);
  const before=renderer.getRenderTarget(),bg=scene.background,alpha=renderer.getClearAlpha(),scissor=renderer.getScissorTest();
  renderer.getClearColor(tint);
  try{scene.background=null;renderer.setScissorTest(false);renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.render(scene,mirror);}
  finally{renderer.setRenderTarget(before);renderer.setClearColor(tint,alpha);renderer.setScissorTest(scissor);scene.background=bg;}
  U.rongActorTex.value=target.texture;U.rongActorsOn.value=1;U.rongActorPixel.value.set(1/px,1/py);
 };
};
