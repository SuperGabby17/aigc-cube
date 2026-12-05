/* Pedestrian circulation and street planting in local survey metres. */
(() => {
'use strict';
const dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
function nearestOn(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],u=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
 return [a[0]+dx*u,a[1]+dz*u];
}
function inRing(p,r){
 let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;}return yes;
}
function spatial(){
 const cells=new Map();const key=(i,j)=>i+':'+j,index=x=>Math.floor(x/20);
 return {insert(a,b,r,v){for(let i=index(Math.min(a[0],b[0])-r);i<=index(Math.max(a[0],b[0])+r);i++)for(let j=index(Math.min(a[1],b[1])-r);j<=index(Math.max(a[1],b[1])+r);j++){
   const k=key(i,j);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(v);
  }},at(p){return cells.get(key(index(p[0]),index(p[1])))||[];}};
}
// Build once from the same centre lines used to draw the street and move its
// occupants. Keep the entire tree pit clear, including its corners.
window.makePlantingCheck=(network,geo,tracks,walkCircuits)=>{
 const index=spatial(),maxPlantRadius=2;
 function reserve(points,width){
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   index.insert(a,b,width+maxPlantRadius+.4,{a,b,width});
  }
 }
 for(const r of network.roads)if(!r.bridge&&!r.tunnel&&!Number(r.layer))reserve(r.path.points,r.width*.5+.25);
 for(const t of tracks){
  // The walking slab includes the tactile band, even where both move around
  // a bus stop or the pickup bay outside Rongchao.
  reserve(t.centres,t.walkWidth*.5+.25);
  if(t.cycleWidth)reserve(t.bikeLine,t.cycleWidth*.5+.35);
 }
 for(const p of geo.paths)if(p.cls==='cycleway'&&!p.tunnel&&!Number(p.layer))reserve(p.points,Math.min(3,Math.max(.8,Number(p.width)||2.25))*.5+.25);
 for(const r of FutianCycleTracks){
  const p=r.stations.map(s=>[s.x,s.z]);p.push(p[0]);reserve(p,1.10);
 }
 for(const w of walkCircuits)if(!w.civicDeck&&w.y<1)reserve(w.path.points,1.08);
 return (p,r)=>!index.at(p).some(e=>dist2(p,nearestOn(p,e.a,e.b))<(r+e.width)**2);
};
window.planPublicRealm=(geo,network,walks,hardware,{pathFrom,sample,seeded,plantingClear})=>{
 const lanes=spatial(),foot=spatial(),objects=spatial(),parks=spatial(),shells=spatial(),random=seeded(612648);
 function segments(index,rows,isRoad){
  for(const w of rows){if(w.cross||w.y>1||Number(w.layer)>0)continue;
   for(let i=1;i<w.path.points.length;i++){const a=w.path.points[i-1],b=w.path.points[i],w2=w.width*.5,r=isRoad?w2+4:34;
    index.insert(a,b,r,{a,b,w:w2});
   }
  }
 }
 segments(lanes,network.roads,true);segments(foot,walks,false);
 function indexPoly(idx,ring,holes,dis){const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);idx.insert([Math.min(...xs),Math.min(...zs)],[Math.max(...xs),Math.max(...zs)],dis,{ring,holes});}
 for(const b of geo.buildings){if((b.minHeight||0)>3)continue;const ring=b.outer.map(([x,z])=>FutianLayout.localPoint(b,x,z));indexPoly(shells,ring,[],3);}
 for(const a of geo.areas){if(a.outer&&['water','wood','garden','grass','park','pitch','playground'].includes(a.kind))indexPoly(parks,a.outer,a.holes||[],1);}
 function obstacle(x,z,r){const p=[x,z];objects.insert(p,p,r+1,{p,r});}
 for(const p of hardware.poles)obstacle(...p,.48);
 for(const p of hardware.stations)obstacle(p.x,p.z,4.9);
 const collide=(p,pad)=>objects.at(p).some(o=>dist2(p,o.p)<(o.r+pad)**2);
 const road=(p,pad)=>lanes.at(p).some(e=>dist2(p,nearestOn(p,e.a,e.b))<(e.w+pad)**2);
 const inArea=(idx,p)=>idx.at(p).some(o=>inRing(p,o.ring)&&!o.holes.some(h=>inRing(p,h)));
 function built(p,margin){
  return shells.at(p).some(o=>inRing(p,o.ring)||o.ring.some((v,i)=>dist2(p,nearestOn(p,v,o.ring[(i+1)%o.ring.length]))<margin*margin));
 }
 const garden=p=>Boolean(window.youthGardenBlocked?.(p[0],p[1]));
 const streetTrees=[],planters=[],paths=[],hosts=new Set();
 const avenues=new Set(['金田路','红荔路','福中一路','福中路','鹏程一路']);
 for(const r of network.roads){
  if(!avenues.has(r.name)||r.bridge||r.width<4)continue;
  // The kerbside is on the right of traffic. The opposite edge of a paired
  // one-way runs alongside the centre trough and has no tall planting.
  const directions=r.oneway?[Math.sign(r.oneway)]:[-1,1];
  for(const side of directions)for(let s=5.8+random()*3;s<r.path.len-3.5;s+=10.8+2.8*random()){
   const pt=sample(r.path,s);if(hardware.crossings.some(c=>Math.abs(c.x-pt.x)<8&&Math.abs(c.z-pt.z)<8))continue;
   if(hardware.junctions.some(c=>Math.hypot(c[0]-pt.x,c[1]-pt.z)<12))continue;
   const pickup=FutianRongPickup.bayWidth(r.id,pt.x);
   for(const off of [1.85,2.6,3.45,4.9,6.3,7.6,8.9,10.2,11.5,13]){
    // Put the loading bay's trees behind the cycle and walking strips. Leave
    // the axis between the double doors and waiting cars free for boarding.
    if(pickup>0&&Math.abs(pt.x+67.23)<11)break;
    const setback=pickup>0?pickup+5.2:0,lateral=side*(r.width*.5+setback+off),p=[pt.x-pt.dz*lateral,pt.z+pt.dx*lateral];
    if(built(p,2.6)||road(p,1.0)||garden(p)||collide(p,2.7)||FutianRoadSections.inCarriageway(...p,1.05)||FutianRoadSections.inOriginalDivider(...p,0))continue;
    if(!plantingClear(p,1.24)||foot.at(p).some(e=>dist2(p,nearestOn(p,e.a,e.b))<1.18**2))continue;
    if(streetTrees.some(t=>dist2(t.p,p)<7.7**2))continue;
    const sx=.75+random()*.27,sy=.88+random()*.24;
    streetTrees.push({p,x:p[0],z:p[1],sx,sy,sz:sx*(.89+random()*.16),rot:random()*6.28,variant:Math.floor(random()*3),tint:new THREE.Color().setRGB(.80,.94,.84),along:Math.atan2(pt.dx,pt.dz)});
    obstacle(...p,1.05);break;
   }
  }
 }
 // Furnished islands divide the broad east-side forecourt into a sheltered shop
 // promenade and a through route to the bus stop. Access to each shop crosses
 // between islands, with clear space at both ends.
 for(const [x,z] of [[-27.4,-104.3],[-26.8,-122.4],[-27.2,-148.8],[-27.4,-160.2],[-28.0,-179.4]]){
  const p=[x,z];
  if(!plantingClear(p,1.88)||built(p,3.0)||road(p,1.6)||collide(p,3)||FutianRoadSections.inCarriageway(...p,1.6)||FutianRoadSections.inOriginalDivider(...p,0)||foot.at(p).some(e=>dist2(p,nearestOn(p,e.a,e.b))<(e.w+.82)**2))continue;
  planters.push({x,z});streetTrees.push({p,x,z,sx:.72,sy:.89,sz:.71,rot:random()*6.28,variant:planters.length%3,tint:new THREE.Color().setRGB(.92,1,.88),along:0});
  for(const d of [-1.1,0,1.1])obstacle(x,z+d,.89);
 }
 const landmarkIds=new Set(Object.values(geo.landmarks).map(b=>b.id));
 const clear=p=>!built(p,.82)&&!road(p,1.05)&&!collide(p,.85)&&!inArea(parks,p)&&!garden(p);
 function viable(points){for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.sqrt(dist2(a,b))/.9));
  for(let j=0;j<=n;j++){const u=j/n;if(!clear([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]))return false;}
 }return true;}
 function add(points,b,kind){const path=pathFrom(points);if(path.len<8)return;paths.push({path,width:2.2,cross:false,y:.16,kind,host:b.id});hosts.add(b.id);}
 for(const b of geo.buildings){
  const isLandmark=landmarkIds.has(b.id);
  if(!isLandmark&&(!b.name&&!['office','retail','commercial','hotel','public'].includes(b.kind)||b.height<12))continue;
  const ring=b.outer.map(([x,z])=>FutianLayout.localPoint(b,x,z)),signed=ring.reduce((v,a,i)=>{const q=ring[(i+1)%ring.length];return v+a[0]*q[1]-q[0]*a[1];},0);
  const faces=[];
  ring.forEach((a,i)=>{const end=ring[(i+1)%ring.length],len=Math.sqrt(dist2(a,end));if(len<9)return;
   const tx=(end[0]-a[0])/len,tz=(end[1]-a[1])/len,nx=tz*Math.sign(signed),nz=-tx*Math.sign(signed);
   const at=(s,d)=>[a[0]+tx*s+nx*d,a[1]+tz*s+nz*d];
   for(let lo=1.4;lo<len-7;lo+=38){
    const hi=Math.min(len-1.4,lo+36),mid=(lo+hi)*.5,door=at(mid,2.35);if(!clear(door))continue;
    const neighbours=foot.at(door).map(e=>nearestOn(door,e.a,e.b)).filter(p=>dist2(p,door)<34*34).sort((p,q)=>dist2(p,door)-dist2(q,door));
    const exterior=neighbours.find(p=>viable([p,door]));if(!exterior)continue;
    const approach=[exterior,at(mid,5.8),door];const gallery=[at(lo,3.2),at(mid,2.65),at(hi,3.7)];
    faces.push({approach:viable(approach)?approach:[exterior,door],gallery:viable(gallery)?gallery:null,rank:dist2(exterior,door)});
   }
  });
  faces.sort((p,q)=>p.rank-q.rank);
  for(const f of faces.slice(0,isLandmark?20:5)){if(f.gallery)add(f.gallery,b,'frontage');if(f.approach.length>1)add(f.approach,b,'approach');}
 }
 // Public square promenades join two mapped paths across an unobstructed forecourt.
 for(const a of geo.areas.filter(v=>v.kind==='plaza'&&v.outer?.length)){
  const r=a.outer,center=[r.reduce((v,p)=>v+p[0],0)/r.length,r.reduce((v,p)=>v+p[1],0)/r.length];
  if(!inRing(center,r)||!clear(center))continue;
  const entries=[];for(const p of r){const near=foot.at(p).map(e=>nearestOn(p,e.a,e.b)).sort((a,b)=>dist2(a,p)-dist2(b,p))[0];if(near&&dist2(p,near)<12**2&&!entries.some(q=>dist2(q,near)<7**2))entries.push(near);}
  for(const p of entries.slice(0,6)){if(viable([p,center]))add([p,center],a,'square');}
 }
 // Mid-block links between the sheltered shops and Jintian Road's bus frontage.
 const shopLinks=[
  [[-32.8,-84],[-33.7,-98],[-33.2,-111],[-30.5,-121],[-31.3,-136],[-32,-153],[-32.5,-176]],
  [[-22.2,-88],[-23.2,-102],[-23.4,-118],[-23.8,-129],[-23,-144],[-24,-158],[-24.1,-174]],
  [[-23.8,-109],[-26.5,-113],[-30.2,-117],[-33.4,-125]],
  [[-23,-135],[-27,-139],[-32,-141],[-33.2,-144]],
  [[-34,-174],[-29.2,-169],[-26.2,-164],[-23,-158]]
 ];
 for(const route of shopLinks){
  let run=[];for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],n=Math.ceil(Math.sqrt(dist2(a,b)));
   for(let j=0;j<n;j++){const t=j/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    if(clear(p))run.push(p);else{if(run.length>8)add(run,{id:'jintian-front'},'shopLink');run=[];}
   }
  }if(run.length>8)add(run,{id:'jintian-front'},'shopLink');
 }
 // Use the same long shop face and its flush central doorway as cornerShop().
 const storefronts=[
  ['way/270044907',[[-22.2,-93],[-25.2,-96],[-30,-97],[-34.5,-98.7]]],
  ['way/269895567',[[-22.5,-129],[-25.1,-129.8],[-29.4,-132.1],[-31.7,-134.6]]],
  ['way/269895572',[[-23.7,-164],[-26.4,-167.7],[-29.4,-170.1],[-32.1,-171.8]]]
 ];
 const doors=[];
 for(const [id,approach] of storefronts){
  const b=geo.buildings.find(v=>v.id===id),ring=b.outer.slice(0,-1).map(([x,z])=>FutianLayout.localPoint(b,x,z));
  const side=Math.max(...ring.map(p=>p[0])),i=ring.findIndex((a,k)=>Math.min(a[0],ring[(k+1)%ring.length][0])>side-1);
  if(i<0)continue;
  const a=ring[i],q=ring[(i+1)%ring.length],mid=[(a[0]+q[0])*.5,(a[1]+q[1])*.5];
  const end=[mid[0]+1.04,mid[1]];
  const points=[...approach,end];
  if(viable(points)){add(points,b,'shopDoor');doors.push({id,x:mid[0],z:mid[1]});}
 }
 return {streetTrees,planters,doors,paths,hosts:hosts.size,blocked:(x,z)=>{const p=[x,z];return collide(p,.55)||garden(p)||road(p,.22);},clear};
};
})();
