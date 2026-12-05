// A snap queries one pixel of the same city geometry that the visitor is looking at.
window.makeFutianLandmarkInspector=({scene,camera,renderer,geo,far,layout,depth})=>{
 const T=THREE,MIXED=1;
 const names=['','','荣超大厦','市民中心','深圳市少年宫','平安金融中心','深圳市当代艺术与城市规划馆','深圳书城中心城','深圳市儿童医院','莲花山公园','邓小平铜像'];
 const records=new Map(),buildings=new Map([...geo.buildings,...far.buildings].map(b=>[b.id,b]));
 for(const record of [...Object.values(geo.landmarks),...Object.values(far.landmarks)])records.set(record.id,record.name);
 for(const tower of window.FutianTowerGuide||[])records.set(tower.id,tower.label);
 const groups=[
  ['深圳书城中心城',['way/183019557','way/183019558','way/183019559']],
  ['大中华国际交易广场',['way/193921213','way/776141678','way/776141679']],
  ['深圳证券交易所',['relation/12502051','relation/12502052','way/529086136','way/923157986']],
  ['福田香格里拉大酒店',['way/237818420','way/269974974']],
  ['深圳市儿童医院',[...(window.FutianHospitalPlan?.ids||[])]]
 ];
 for(const [name,ids] of groups)for(const id of ids)records.set(id,name);
 const shapes=[];
 for(const b of buildings.values()){
  const name=records.get(b.id)||(/(?:图书馆|音乐厅|美术馆|广场|大厦|中心城|酒店|博物馆|交易所)$/.test(b.name||'')?b.name:'');
  const [cx,cz]=layout.center(b),xs=b.outer.map(p=>p[0]),zs=b.outer.map(p=>p[1]);
  shapes.push({name,b,cx,cz,factor:layout.buildingFactor(b),x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
 }
 // The architectural batches combine many buildings. Resolve their visible surface
 // in survey metres, respecting holes, podiums, the current presentation scale
 // and adjacent anonymous blocks. Stand-alone authored meshes carry a direct tag.
 function ringAt(x,z,ring){
  let inside=false,dist2=Infinity;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const [ax,az]=ring[j],[bx,bz]=ring[i],dx=bx-ax,dz=bz-az;
   if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
   dist2=Math.min(dist2,(x-ax-t*dx)**2+(z-az-t*dz)**2);
  }
  return {inside,edge:Math.sqrt(dist2)};
 }
 function buildingAt(point,scale){
  const X=point.x/scale,Z=point.z/scale;
  let best=Infinity,name='';
  for(const s of shapes){
   const f=scale===1?1:s.factor,x=s.cx+(X-s.cx)/f,z=s.cz+(Z-s.cz)/f,b=s.b;
   if(x<s.x0-3||x>s.x1+3||z<s.z0-3||z>s.z1+3||point.y<(b.minHeight||0)-1||point.y>b.height+9)continue;
   const r=ringAt(x,z,b.outer);if(!r.inside&&r.edge>3)continue;
   if((b.holes||[]).some(h=>ringAt(x,z,h).inside))continue;
   const score=r.inside?Math.min(r.edge,Math.abs(point.y-b.height)):r.edge+.1;
   if(score<best){best=score;name=s.name;}
  }
  return name;
 }
 function tag(o){
  for(let n=o;n&&n!==scene;n=n.parent){
   const k=n.name||'';
   if(!k)continue;
   if(k==='市民中心'||k==='深圳市民中心')return 3;
   if(k==='荣超大厦'||/^荣超大厦 · (双层|北立面|顶部|正门外侧)/.test(k)||k==='深蓝主屏 · AIGC 先锋学会')return 2;
   if(k.startsWith('少年宫双体球幕')||k==='深圳市少年宫')return 4;
   if(k.startsWith('平安塔冠'))return 5;
   if(k.startsWith('深圳两馆 ·')||k.startsWith('暗壳 AI & 光域奖'))return 6;
   if(k.startsWith('北馆 · 雨后花岗岩前场')||k.startsWith('北馆 · 檐下防滑砖'))return 0;
   if(k.startsWith('中心书城 · 北馆'))return 7;
   if(k.startsWith('深圳市儿童医院 ·'))return 8;
   if(k.startsWith('莲花山 · 邓小平铜像'))return 10;
   if(k==='莲花山 · 公园高程')return 9;
   if(k==='建筑合批'||k==='平安金融中心及周边 · OSM'||k.startsWith('大中华国际交易广场 ·')||
     k.startsWith('市民中心与深圳书城中心城 ·')||k==='楼宇可编辑竖屏'||k==='楼群影像与夜间文化灯箱'||k==='夜间虚构楼宇媒体')return MIXED;
  }
  return 0;
 }
 const shaderVertex=`varying float metres;
  void main(){vec4 viewPos=modelViewMatrix*vec4(position,1.);metres=-viewPos.z;gl_Position=projectionMatrix*viewPos;}`;
 const shaderFragment=`varying float metres;
  uniform float tagId,inverseFar;uniform bool compareDepth;uniform sampler2D cityDepth;uniform vec2 sampleUV;
  void main(){
   if(compareDepth && abs(texture2D(cityDepth,sampleUV).r-gl_FragCoord.z)>.00000025)discard;
   float d=floor(clamp(metres*inverseFar,0.,1.)*16777215.+.5);
   gl_FragColor=vec4(tagId,floor(d/65536.),mod(floor(d/256.),256.),mod(d,256.))/255.;
  }`;
 const probe=new T.PerspectiveCamera(),mask=new T.Scene(),materials=new Map(),proxies=new WeakMap(),registered=[];
 probe.matrixAutoUpdate=false;probe.matrixWorldAutoUpdate=false;
 mask.matrixAutoUpdate=false;mask.matrixWorldAutoUpdate=false;
 const uniforms={inverseFar:{value:1},compareDepth:{value:false},cityDepth:{value:null},sampleUV:{value:new T.Vector2()}};
 const buffer=new T.Vector2(),crop=new T.Matrix4(),ray=new T.Raycaster(),forward=new T.Vector3(),color=new T.Color(),ndc=new T.Vector2();
 const itemMask=new T.Scene();
 let target,itemProxy;
 function maskFor(id,side){
  const key=id*3+side;
  if(!materials.has(key))materials.set(key,new T.ShaderMaterial({uniforms:{...uniforms,tagId:{value:id}},side,blending:T.NoBlending,vertexShader:shaderVertex,fragmentShader:shaderFragment,toneMapped:false}));
  return materials.get(key);
 }
 function refreshMask(){
  for(const p of registered)p.visible=false;
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.geometry.isInstancedBufferGeometry)return;
   let p=proxies.get(o);
   if(p===undefined){
    const id=tag(o),m=o.material;
    p=id&&m&&!Array.isArray(m)&&m.depthTest&&m.depthWrite?new T.Mesh(o.geometry,maskFor(id,m.side)):null;
    proxies.set(o,p);
    if(p){p.matrixAutoUpdate=false;p.matrixWorldAutoUpdate=false;p.frustumCulled=o.frustumCulled;mask.add(p);registered.push(p);}
   }
   if(p){p.geometry=o.geometry;p.visible=o.material.visible;p.matrix.copy(o.matrixWorld);p.matrixWorld.copy(o.matrixWorld);}
  });
 }
 function readPixel(deferred){
  const bytes=new Uint8Array(4);
  if(!deferred||!renderer.capabilities.isWebGL2){
   renderer.readRenderTargetPixels(target,0,0,1,1,bytes);return bytes;
  }
  // Queue four bytes into GPU-owned storage. Poll the fence on later frames
  // so a busy mobile GPU cannot hold up the hand animation at tap time.
  const gl=renderer.getContext(),pack=gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.bufferData(gl.PIXEL_PACK_BUFFER,4,gl.STREAM_READ);
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
  return new Promise(resolve=>{
   function collect(){
    const lost=gl.isContextLost(),status=lost||!fence?gl.WAIT_FAILED:gl.clientWaitSync(fence,0,0);
    if(status===gl.TIMEOUT_EXPIRED){requestAnimationFrame(collect);return;}
    if(status!==gl.WAIT_FAILED){
     gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    }
    if(!lost){if(fence)gl.deleteSync(fence);gl.deleteBuffer(pack);}resolve(bytes);
   }
   requestAnimationFrame(collect);
  });
 }
 function sample(deferred,item=null,x=0,y=0){
  const tex=depth?.(),im=tex?.image;
  if(im?.width&&im?.height)buffer.set(im.width,im.height);else renderer.getDrawingBufferSize(buffer);
  const pixelCenter=(n,size)=>(Math.min(size-1,Math.max(0,Math.floor((n+1)*.5*size)))+.5)/size;
  const px=pixelCenter(x,buffer.x),py=pixelCenter(y,buffer.y);
  ndc.set(px*2-1,py*2-1);uniforms.sampleUV.value.set(px,py);
  crop.makeScale(buffer.x,buffer.y,1);crop.elements[12]=-ndc.x*buffer.x;crop.elements[13]=-ndc.y*buffer.y;
  probe.matrixWorld.copy(camera.matrixWorld);probe.matrixWorldInverse.copy(camera.matrixWorldInverse);
  probe.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix);probe.projectionMatrixInverse.copy(probe.projectionMatrix).invert();
  probe.near=camera.near;probe.far=camera.far;probe.layers.mask=camera.layers.mask;
  probe.position.setFromMatrixPosition(camera.matrixWorld);
  if(!target)target=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true,stencilBuffer:false});
  const prev=renderer.getRenderTarget(),auto=renderer.autoClear,alpha=renderer.getClearAlpha(),bg=scene.background;
  renderer.getClearColor(color);
  let pixel;
  try{
   renderer.autoClear=false;renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();
   if(!tex){
    // The day view draws directly to the display. Replay only the requested pixel
    // to get current actor, glass and foliage occlusion with their real shaders.
    scene.background=null;renderer.render(scene,probe);renderer.clear(true,false,false);
   }
   uniforms.compareDepth.value=!!tex;uniforms.cityDepth.value=tex||null;uniforms.inverseFar.value=1/camera.far;
   if(item){
    if(!itemProxy){itemProxy=new T.Mesh(item.geometry,maskFor(255,T.FrontSide));itemProxy.matrixAutoUpdate=false;itemMask.add(itemProxy);}
    itemProxy.geometry=item.geometry;itemProxy.matrix.copy(item.matrixWorld);itemProxy.matrixWorldNeedsUpdate=true;
    renderer.render(itemMask,probe);
   }else{refreshMask();renderer.render(mask,probe);}
   pixel=readPixel(deferred);
  }finally{
   scene.background=bg;renderer.setClearColor(color,alpha);renderer.autoClear=auto;renderer.setRenderTarget(prev);
  }
  if(item)return pixel[0]===255;
  ray.setFromCamera(ndc,camera);camera.getWorldDirection(forward);
  const origin=ray.ray.origin.clone(),delta=ray.ray.direction.clone().multiplyScalar(camera.far/ray.ray.direction.dot(forward)),scale=layout.scale;
  function decode(bytes){
   if(bytes[0]!==MIXED)return names[bytes[0]]||'';
   const depth01=(bytes[1]*65536+bytes[2]*256+bytes[3])/16777215;
   return buildingAt(origin.addScaledVector(delta,depth01),scale);
  }
  return pixel instanceof Promise?pixel.then(decode):decode(pixel);
 }
 return {centerName:()=>sample(false),centerNameAsync:()=>Promise.resolve(sample(true)),isMeshVisibleAt:(item,x,y)=>sample(false,item,x,y)};
};
