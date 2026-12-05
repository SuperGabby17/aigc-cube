// Original survey coordinates stay in metres. Only the night presentation uses a compact horizontal layout.
(() => {
 const horizontal=.88, info=new WeakMap(), shapes=[...MetricGeo.buildings,...MetricSkyline.buildings];
 function bounds(ring){
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(const [x,z] of ring){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);}
  return {x0,x1,z0,z1};
 }
 const gap=(a,b)=>Math.hypot(Math.max(0,b.x0-a.x1,a.x0-b.x1),Math.max(0,b.z0-a.z1,a.z0-b.z1));
 const boxes=shapes.map(b=>bounds(b.outer));
 const roadSegments=[];
 for(const road of MetricGeo.roads){
  for(let i=1;i<road.points.length;i++){
   const a=road.points[i-1],b=road.points[i],ex=road.width*.5;
   roadSegments.push({x0:Math.min(a[0],b[0])-ex,x1:Math.max(a[0],b[0])+ex,z0:Math.min(a[1],b[1])-ex,z1:Math.max(a[1],b[1])+ex});
  }
 }
 shapes.forEach((b,i)=>{
  const box=boxes[i],cx=(box.x0+box.x1)/2,cz=(box.z0+box.z1)/2;
  const radius=Math.max(1,Math.hypot(box.x1-box.x0,box.z1-box.z0)/2);
  let clearance=9;
  for(let j=0;j<boxes.length&&clearance>0;j++)if(i!==j)clearance=Math.min(clearance,gap(box,boxes[j]));
  for(const edge of roadSegments){if(!clearance)break;clearance=Math.min(clearance,gap(box,edge));}
  // Keep real gaps in adjoining facades. Isolated towers retain more of their mapped breadth.
  // The only accessible office tower keeps survey-metre interiors and facade
  // widths even while the night scene compresses the surrounding streets.
  const factor=b.id===MetricGeo.landmarks.rongchao.id?1/horizontal:
    1+Math.min(.085,Math.max(0,clearance-.4)*.34/radius,2.8/radius);
  info.set(b,{center:[cx,cz],factor});
 });
 function center(b){return info.get(b).center;}
 function buildingFactor(b){return info.get(b).factor;}
 function localPoint(b,x,z){
  const {center:[cx,cz],factor}=info.get(b);return [cx+(x-cx)*factor,cz+(z-cz)*factor];
 }
 function billboard(anchor,building){
  const [x,y,z]=anchor.position,p=localPoint(building,x,z);
  return {...anchor,position:[p[0],y,p[1]],width:anchor.width*buildingFactor(building)};
 }
 const scaleRoot=new THREE.Group();scaleRoot.name='雨夜街距与日间测图尺度';
 const NDCdirection=new THREE.Vector3(),worldUp=new THREE.Vector3(0,1,0);
 let scale=1;
 function setNight(on){scale=on?horizontal:1;scaleRoot.scale.set(scale,1,scale);scaleRoot.updateMatrixWorld(true);}
 function world(p){p.x*=scale;p.z*=scale;return p;}
 function syncCamera(source,target,frame){
  target.position.copy(source.position);world(target.position);
  source.getWorldDirection(NDCdirection);NDCdirection.x*=scale;NDCdirection.z*=scale;
  target.up.copy(worldUp);target.lookAt(NDCdirection.add(target.position));
  target.aspect=source.aspect;
  const radians=THREE.MathUtils.degToRad(source.fov);
  target.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(radians/2)*(1+(1/scale-1)*frame)));
  target.updateProjectionMatrix();target.projectionMatrix.elements[9]=source.projectionMatrix.elements[9];
  target.projectionMatrixInverse.copy(target.projectionMatrix).invert();target.updateMatrixWorld(true);
 }
 window.FutianLayout={horizontal,scaleRoot,center,buildingFactor,localPoint,billboard,setNight,world,syncCamera,get scale(){return scale;}};
})();
