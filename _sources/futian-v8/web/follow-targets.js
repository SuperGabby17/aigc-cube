// Picking runs once per hold. The normal animation loop only records its current instance slots.
window.makeFollowTargets=function({scene,camera,canvas,street,cyclists,plazaLife,mountain,skyTraffic,airliner,airship,civicCourt,rongWelcome,rongAtrium,clock}){
 const T=THREE,layout=FutianLayout,mob=street.mobility,air=skyTraffic.actors;
 const models=[],dynamic=new Set(mob.bodyMeshes),visible=object=>{for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;};
 cyclists.group.traverse(o=>{if(o.isInstancedMesh)dynamic.add(o);});
 dynamic.add(air.quad);dynamic.add(air.farQuad);
 const carLabels=['轿跑','蓝白的士','旅行车','商务车','电动公交','无人小巴','出租车'];
 function record(id,label,kind,read,shown,parts,slot,skin,wheelCar,brushRoute){
  const handle={id,label,kind,read,pose:read};
  models.push({handle,shown,parts,slot,skin,wheelCar,brushRoute});return handle;
 }
 const data=(x,y,z,dx,dz,width,height,length)=>({x,y,z,dx,dz,width,height,length});
 const mapScale=()=>layout.scale;
 // Horizontal offsets here use map metres, vertical offsets use physical metres.
 function mount(p,height,forward=0,left=0,pitch=0){
  p.eye={x:p.x+p.dx*forward+p.dz*left,y:p.y+height,z:p.z+p.dz*forward-p.dx*left,pitch};
  return p;
 }
 let active=null;
 function setFirstPerson(handle){
  if(handle===active)return;
  active?.mask?.(false);active=handle||null;active?.mask?.(true);
 }
 const receptionist=record('rong:welcome','荣超迎宾客服','person',()=>{
  const p=FutianRongPlan.point(2.55,8.45,.15);
  return mount(data(p.x,p.y,p.z,.895,-.446,.64/mapScale(),1.69,.5/mapScale()),1.57,.085/mapScale());
 },()=>visible(rongWelcome.root)&&rongWelcome.personParts.length>0,()=>rongWelcome.personParts);
 receptionist.mask=on=>{for(const mesh of rongWelcome.personParts)mesh.visible=!on;};
 for(const [i,p] of civicCourt.portraits.people.entries()){
  const parts=p.arm?[p.mesh,p.arm]:[p.mesh];
  for(const mesh of parts)dynamic.add(mesh);
  const person=record('portrait:'+i,p.name,'person',()=>mount(
   data(p.x,p.y,p.z,Math.sin(p.yaw),Math.cos(p.yaw),.62,p.height,.56),p.eye,.083),
   ()=>visible(p.mesh),()=>parts);
  person.mask=hidden=>{for(const mesh of parts)mesh.visible=!hidden;};
 }
 mob.cars.forEach((car,i)=>{
  const size=mob.vehicleSizes[car.kind],bus=car.kind===4||car.kind===5;
  const shuttle=car.kind===5;
  const h=record('road:'+i,carLabels[car.kind],bus?'bus':'car',()=>{const p=car.pose,s=mapScale();
   const a=data(p.x,.025,p.z,p.dx,p.dz,size.w*2/s,size.hh+(car.kind===1?.22:0),size.l*2/s);
   if(shuttle)return mount(a,1.722,1.754/s,.600/s); // Front passenger of this driverless shuttle.
   if(bus)return mount(a,2.03,(size.l-1.03)/s,.61/s);
   return mount(a,size.hh*.79,size.l*.215/s,.36/s);
  },()=>car.pickFrame===mob.drawFrame,()=>car.pickParts,()=>car.pickSlot,null,car);
  h.vehicleKind=car.kind;h.seat=shuttle?'passenger':'driver';h.mask=on=>{car.firstPerson=on;};
 });
 mob.people.forEach((person,i)=>{
  const h=person.height,umbrella=!person.child&&person.kind!==4;
  const walker=record('walker:'+i,person.child?'小朋友':'行人','person',()=>{
   const p=mob.personPose(person,clock()),f=person.walk,y=f.civicDeck?(FutianCivicAccess.surfaceAt(p.x,p.z)??f.y):f.y;
   return mount(data(p.x,y,p.z,p.dx,p.dz,(umbrella?1.57:.66)*h/mapScale(),(umbrella?2.08:person.child?1.23:1.72)*h,(umbrella?1.47:.57)*h/mapScale()),
    (person.child?1.11:1.57)*h,.085*h/mapScale());
  },()=>person.pickFrame===mob.drawFrame,()=>person.pickParts,()=>person.pickSlot);
  walker.child=person.child;
  walker.mask=on=>{person.firstPerson=on;};
 });
 const tram=mob.tram;tram.train.traverse(o=>dynamic.add(o));
 let cabEnd=0;
 const rail=record('tram:0','深圳电车','tram',()=>{const p=tram.follow(),end=cabEnd||p.motionDz;
  const a=data(p.x,p.y,p.z,p.motionDx,p.motionDz,p.width,p.height,p.length);
  a.eye={x:p.x+.35*end,y:p.y+2.13,z:p.z+16.51*end,yaw:end>0?0:Math.PI,pitch:-.015};return a;
 },
  ()=>visible(tram.train),()=>tram.train.children);
 rail.mask=on=>{cabEnd=on?tram.follow().motionDz:0;tram.train.visible=!on;};
 let featuredCourier;
 cyclists.riders.forEach(r=>{
  const handle=record('cycle:'+r.id,r.courier?'美团外卖骑手':'骑行者','cycle',()=>{
   const p=r.route.pose(clock()+r.offset);
   return mount(data(p.x,cyclists.surface(p.x,p.z),p.z,p.dx,p.dz,.77*r.size/mapScale(),1.74*r.size,(r.courier?2.04:1.94)*r.size/mapScale()),
    (r.courier?1.560:1.593)*r.size,(r.courier?.080:.263)*r.size/mapScale(),-.08);
  },()=>r.pickFrame===cyclists.drawFrame,()=>r.pickParts,()=>r.pickSlot);
  handle.sleeveColor=r.courier?'#edbd32':r.color;
  handle.raiseHand=on=>{r.reaching=on;};
  handle.mask=on=>{r.firstPerson=on;};
  if(!featuredCourier&&r.courier&&r.route.sector==='金田路')featuredCourier=handle;
 });
 const plazaNames={street:'街舞舞者',audience:'围观者',square:'广场舞者',skate:'滑板手'};
 for(const s of plazaLife.sites){
  dynamic.add(s.close);dynamic.add(s.medium);dynamic.add(s.boards.model);
  s.people.forEach(p=>{
   const performer=record('plaza:'+s.i+':'+p.id,p.child?'小朋友':plazaNames[p.kind],'person',()=>{
    const q=plazaLife.readActor(s,p,clock()),angle=p.kind==='skate'?q.track.h:q.yaw;
    const a=data(s.anchor.x+q.x,s.anchor.y+q.y,s.anchor.z+q.z,Math.sin(angle),Math.cos(angle),1.75*p.scale,1.9*p.scale,p.kind==='skate'?1.48:1.24*p.scale);
    // Follow the current animated pose while smoothing the eye-line by omitting head twists and rolls.
    return mount(a,p.scale*(q.hip+.126+.484*Math.cos(q.lean)+(p.child?.162:.145)),
     p.scale*(.12+.484*Math.sin(q.lean)),0,-.028);
   },()=>visible(s.group),()=>p.kind==='skate'?s.boards.model:null,()=>p.i,{s,p});
   performer.child=p.child;
   performer.mask=on=>{s.ownPerformer.value=on?(p.id+.5)/s.people.length:-1;};
  });
 }
 const summit=mountain.visitors;
 for(const batch of summit.batches){dynamic.add(batch.mesh);batch.people.forEach((p,i)=>{
  const visitor=record('summit:'+p.id,p.child?'小朋友':'山顶访客','person',()=>{
   const q=summit.pose(p,clock()),a=FutianSummit;
   const torso=p.child?.56:.79,hip=p.child?.57:.88;
   return mount(data(a.x+q.x,a.upper+q.y,a.z+q.z,Math.sin(q.yaw),Math.cos(q.yaw),.75*p.scale,(p.child?1.25:1.86)*p.scale,.75*p.scale),
    (hip+torso*Math.cos(q.bow))*p.scale,(.093+torso*Math.sin(q.bow))*p.scale,0,-.32*q.bow);
  },()=>visible(summit.group),()=>batch.mesh,()=>i);
  visitor.child=p.child;
  visitor.mask=on=>{p.firstPerson=on;};
 });}
 const fleet=civicCourt.fleet,sweeperHandles=[];
 fleet.routes.forEach((route,i)=>{
  route.draws.forEach(draw=>dynamic.add(draw));
  const h=record('sweeper:'+i,'自动清扫机器人','sweeper',()=>{
   const p=fleet.read(route,clock());
   return mount(data(p.x,p.y,p.z,Math.sin(p.yaw),Math.cos(p.yaw),1.53*p.scale,1.15,1.86*p.scale),.689,.736*p.scale,0,-.055);
  },()=>route.slot>=0&&visible(route.draws[0]),()=>route.draws.slice(0,2),()=>route.slot,null,null,route);
  h.mask=on=>{route.firstPerson=on;};sweeperHandles.push(h);
 });
 const droneHandles=[];
 air.routes.forEach((r,i)=>{
  droneHandles[i]=record('drone:'+i,'无人机','drone',()=>{
   const p=air.positions[i],a=air.headings[i];
   return mount(data(p.x,p.y-.3*r.scale,p.z,Math.sin(a),Math.cos(a),2.35*r.scale,.75*r.scale,1.78*r.scale),
    .026*r.scale,.433*r.scale,0,-.18);
  },()=>Boolean(air.beaconOnly[i])||air.droneSlots[i]>=0&&visible(air.meshFor[i]),()=>air.meshFor[i],()=>air.droneSlots[i]);
  droneHandles[i].mask=on=>{r.firstPerson=on;};
 });
 dynamic.add(air.cab);dynamic.add(airliner.body);
 airship?.root.traverse(o=>dynamic.add(o));
 // Each flyby owns a separate identity even when its mesh is reused by the next scheduled flight.
 const flights=new Map();
 function currentFlights(){
  const result=[];
  function flight(key,getCycle,label,kind,shown,read,parts,mask){
   const cycle=getCycle(),last=flights.get(key);let entry=last;
   if(!last||last.cycle!==cycle){
    const live=()=>getCycle()===cycle?read():null;
    entry={cycle,handle:{id:key+':'+cycle,kind,label,read:live,pose:live,mask},shown,parts};flights.set(key,entry);
   }
   if(entry.shown())result.push(entry);
  }
  flight('aircab',()=>Math.floor(air.seconds/skyTraffic.stats.period),'飞行汽车','flyingCar',()=>visible(air.cab)&&air.carActive,()=>{
   if(!air.carActive)return null;const p=air.cab.position,a=air.cab.rotation.y;
   return mount(data(p.x,p.y-.62,p.z,Math.sin(a),Math.cos(a),6.05,1.77,6.4),1.57,.37,.33,-.085);
  },()=>air.cab,on=>{air.cab.userData.firstPerson=on;});
  flight('airliner',()=>airliner.inspect().cycle,'民航客机','airliner',()=>visible(airliner.body)&&airliner.inspect().fade>.035,()=>{
   if(!airliner.group.visible)return null;const p=airliner.group.position,a=airliner.group.rotation.y,s=mapScale();
   return mount(data(p.x/s,p.y-4.2,p.z/s,Math.sin(a),Math.cos(a),61/s,13.5,65/s),5.4,24.6/s,1.12/s,-.105);
  },()=>airliner.body,on=>{for(const child of airliner.group.children)child.visible=!on;});
  if(airship?.visible){
   flight('airship',()=>airship.pass,'飞空艇舰桥','airship',()=>airship.visible,
    ()=>airship.visible?airship.bridgePose():null,
    ()=>{const parts=[];airship.root.traverseVisible(o=>{if(o.isMesh&&o.material.depthWrite!==false)parts.push(o);});return parts;},
    on=>airship.setMounted(on));
  }
  return result;
 }
 const caster=new T.Raycaster(),ndc=new T.Vector2(),pos=new T.Vector3(),camSpace=new T.Vector3(),scratch=new T.Mesh();
 const tempMat=new T.Matrix4(),hits=[],padded=new T.Box3(),boxCenter=new T.Vector3();
 const layers=layout.scaleRoot,blockers=[];
 // Animated/instanced actors compete by depth below. Static structures supply occlusion.
 layers.traverse(o=>{
  if(!o.isMesh||o.userData.distantBackdrop||o.geometry.isInstancedBufferGeometry||dynamic.has(o))return;
  const ms=Array.isArray(o.material)?o.material:[o.material];
  if(!ms.some(m=>m&&m.visible&&m.depthTest&&m.depthWrite&&(!m.transparent||m.opacity>=.72)))return;
  blockers.push(o);
 });
 const skinned=new T.BufferGeometry();
 function skinPerson(entry){
  const {s,p}=entry.skin,src=(s.close.visible?s.close:s.medium).geometry,attr=src.attributes;
  let dst=skinned.getAttribute('position');
  if(!dst||dst.count!==attr.position.count){dst=new T.BufferAttribute(new Float32Array(attr.position.count*3),3);skinned.setAttribute('position',dst);}
  const raw=attr.position.array,out=dst.array,joints=attr.jointId.array,styles=attr.styleId.array,bones=s.texture.image.data;
  for(let i=0,k=0;i<dst.count;i++,k+=3){
   const j=joints[i],idx=(p.id*15+j)*16,style=styles[i];
   const show=style===0||style===1&&p.hair||style===2&&p.hat===1||style===3&&p.hat===2;
   const x=show?raw[k]*(j===2&&p.child?1.22:1):0,y=show?raw[k+1]:0,z=show?raw[k+2]*(j===2&&p.child?1.22:1):0;
   for(let c=0;c<3;c++)out[k+c]=bones[idx+12+c]+x*bones[idx+c]+y*bones[idx+4+c]+z*bones[idx+8+c];
  }
  skinned.index=src.index;skinned.boundingSphere=null;skinned.boundingBox=null;
  scratch.geometry=skinned;scratch.material=s.close.material;scratch.matrixWorld.copy(s.group.matrixWorld);
  scratch.raycast(caster,hits);
 }
 function intersectParts(entry){
  hits.length=0;const parts=entry.parts(),slot=entry.slot?.();
  // Beyond the body LOD the visible emitter is a single pixel-sized beacon.
  // Reuse the projected target and normal depth/occlusion tests for this one light.
  if(slot<0&&entry.handle.kind==='drone'){
   const p=entry.handle.read(),s=mapScale();
   pos.set(p.x*s,p.y+p.height*.48,p.z*s);
   if(caster.ray.distanceSqToPoint(pos)<(p.width*s*.55)**2)return pos.distanceTo(caster.ray.origin);
   return Infinity;
  }
  const list=!parts?[]:parts.isMesh?[parts]:Array.isArray(parts)?parts:Object.values(parts);
  for(const part of list){
   if(!part.visible)continue;
   if(part.isInstancedMesh){
    if(slot==null){part.raycast(caster,hits);continue;}
    if(slot<0||slot>=part.count)continue;
    part.getMatrixAt(slot,tempMat);scratch.matrixWorld.multiplyMatrices(part.matrixWorld,tempMat);
    scratch.geometry=part.geometry;scratch.material=part.material;scratch.raycast(caster,hits);
   }else part.raycast(caster,hits);
  }
  if(entry.wheelCar){
   const car=entry.wheelCar,part=car.wheelMesh;
   if(part?.visible)for(let j=0;j<4;j++){
    part.getMatrixAt(car.wheelSlot+j,tempMat);scratch.matrixWorld.multiplyMatrices(part.matrixWorld,tempMat);
    scratch.geometry=part.geometry;scratch.material=part.material;scratch.raycast(caster,hits);
   }
  }
  if(entry.brushRoute){
   const route=entry.brushRoute,part=route.draws[2];
   for(let j=0;j<2;j++){
    part.getMatrixAt(2*route.slot+j,tempMat);scratch.matrixWorld.multiplyMatrices(part.matrixWorld,tempMat);
    scratch.geometry=part.geometry;scratch.material=part.material;scratch.raycast(caster,hits);
   }
  }
  if(entry.skin)skinPerson(entry);
  let distance=Infinity;for(const h of hits)distance=Math.min(distance,h.distance);
  return distance;
 }
 function sampleRows(){
  const rect=canvas.getBoundingClientRect(),out=[];
  const focal=rect.height*camera.projectionMatrix.elements[5]*.5,s=mapScale();
  const live=[...models.filter(m=>m.shown()),...currentFlights()];
  for(const m of live){
   if(m.handle===active)continue;
   const p=m.handle.read();if(!p)continue;
   pos.set(p.x*s,p.y+p.height*.48,p.z*s);
   camSpace.copy(pos).applyMatrix4(camera.matrixWorldInverse);
   const depth=-camSpace.z,r=Math.hypot(p.width*s,p.length*s,p.height)*.59;
   if(depth+r<camera.near||depth-r>camera.far)continue;
   pos.project(camera);
   const x=rect.left+(pos.x+1)*rect.width/2,y=rect.top+(1-pos.y)*rect.height/2;
   const radius=r*focal/Math.max(camera.near,depth-r);
   if(x+radius<rect.left||x-radius>rect.right||y+radius<rect.top||y-radius>rect.bottom)continue;
   out.push({m,x,y,radius,depth});
  }
  return {rect,out};
 }
 function blockedBy(mesh,box,matrix){
  padded.copy(box).applyMatrix4(matrix);
  const ray=caster.ray;
  if(!ray.intersectBox(padded,boxCenter))return false;
  if(!padded.containsPoint(ray.origin)&&boxCenter.distanceTo(ray.origin)>caster.far)return false;
  hits.length=0;mesh.raycast(caster,hits);return hits.length>0;
 }
 function occluded(distance){
  const margin=Math.min(.045,distance*.00015+.008);caster.far=distance-margin;
  for(const o of blockers){
   if(!visible(o))continue;
   const g=o.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   // Test each currently rendered kiosk, tree or other static instance in its own world transform.
   if(o.isInstancedMesh){
    scratch.geometry=g;scratch.material=o.material;
    for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,tempMat);scratch.matrixWorld.multiplyMatrices(o.matrixWorld,tempMat);
     if(blockedBy(scratch,g.boundingBox,scratch.matrixWorld)){caster.far=Infinity;return true;}
    }
   }else if(blockedBy(o,g.boundingBox,o.matrixWorld)){caster.far=Infinity;return true;}
  }
  caster.far=Infinity;return false;
 }
 function pick(clientX,clientY,pointerType='touch'){
  if(rongAtrium.root.visible&&rongAtrium.root.children.length&&!rongAtrium.root.userData.pickReady){
   const known=new Set(blockers),actorParts=new Set(rongWelcome.personParts);
   for(const root of [rongAtrium.root,rongWelcome.root])root.traverse(o=>{
    if(o.isMesh&&!known.has(o)&&!actorParts.has(o)&&o.material.depthWrite!==false){blockers.push(o);known.add(o);}
   });
   rongAtrium.root.userData.pickReady=rongWelcome.personParts.length>0;
  }
  const {rect,out}=sampleRows();
  if(clientX<rect.left||clientX>rect.right||clientY<rect.top||clientY>rect.bottom)return null;
  const tolerance=pointerType==='mouse'?3.5:9;
  const candidates=out.filter(c=>Math.hypot(c.x-clientX,c.y-clientY)<=c.radius+tolerance);
  if(!candidates.length)return null;
  function cast(x,y){
   ndc.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
   caster.setFromCamera(ndc,camera);caster.near=camera.near;caster.far=Infinity;
   let best=null,min=Infinity;
   for(const c of candidates){
    if(Math.hypot(c.x-x,c.y-y)>c.radius)continue;
    const d=intersectParts(c.m);if(d<min){best=c.m.handle;min=d;}
   }
   return best&&!occluded(min)?best:null;
  }
  let target=cast(clientX,clientY);if(target)return target;
  // Before probing either side of an edge, try tiny distant objects at their projected centre.
  candidates.sort((a,b)=>Math.hypot(a.x-clientX,a.y-clientY)-Math.hypot(b.x-clientX,b.y-clientY)||a.depth-b.depth);
  for(const c of candidates){
   if(Math.hypot(c.x-clientX,c.y-clientY)>tolerance)break;
   target=cast(c.x,c.y);if(target)return target;
  }
  for(const [dx,dy] of [[-.62,0],[.62,0],[0,-.62],[0,.62],[-.69,-.69],[.69,-.69],[-.69,.69],[.69,.69]]){
   target=cast(clientX+dx*tolerance,clientY+dy*tolerance);if(target)return target;
  }
  return null;
 }
 function samples(kind){
  return sampleRows().out.filter(c=>!kind||c.m.handle.kind===kind).sort((a,b)=>a.depth-b.depth).map(c=>({
   id:c.m.handle.id,label:c.m.handle.label,kind:c.m.handle.kind,clientX:c.x,clientY:c.y,depth:c.depth
  }));
 }
 return {pick,samples,setFirstPerson,courier:()=>featuredCourier,drone:()=>droneHandles[3],sweeper:()=>sweeperHandles[3]};
};
