// Street sections are in cadastral metres. Rebuild both the walking surface and its
// pedestrian paths from the same outer curb, while leaving building entrances fixed.
(() => {
 'use strict';
 const T=THREE;
 const corridorNames=new Set(['金田路','红荔路','福中一路','福中路','福中三路','海田路','彩田路','鹏程五路','福华一路','深南大道辅路']);
 const stopsByRoad={'少年宫':'红荔路','少年宫东':'金田路','市民中心东':'金田路','关山月美术馆 ②':'红荔路','市民中心':'福中路'};
 const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const shift=(p,d)=>[p.x-p.dz*d,p.z+p.dx*d];
 const dot=(a,b)=>a.dx*b.dx+a.dz*b.dz;
 function lineHit(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
  const ux=dx/length,uz=dz/length,t=Math.max(0,Math.min(length,(x-a[0])*ux+(z-a[1])*uz));
  const px=a[0]+t*ux,pz=a[1]+t*uz;
  return {x:px,z:pz,dx:ux,dz:uz,t,dist:Math.hypot(x-px,z-pz)};
 }
 function create(scene,geo,roads,walkingPaths,inside,kit){
  const {pathFrom,sample,closestPoint,walk,curb,GroundBatch}=kit,sections=FutianRoadSections;
  const cycle=new GroundBatch(),tactile=new GroundBatch(),backfill=new GroundBatch(),coping=new GroundBatch();
  const pickupPaving=new GroundBatch(),pickupFrames=[];
  const tactileUV=[],planted=[],tracks=[],cells=new Map(),stopSites=new Map(),cellSize=32;
  const stats={runs:0,walkingMetres:0,cycleMetres:0,streetWidths:{},retainedAccesses:0,plantingMetres:0,platforms:0};
  for(const stop of geo.furniture||[]){
   if(stop.kind!=='bus_stop')continue;
   const roadName=stopsByRoad[stop.name],hit=closestPoint(roadName?roads.filter(r=>r.name===roadName):roads,stop.x,stop.z,44);
   if(!hit||!corridorNames.has(hit.road.name))continue;
   const side=hit.road.divided?hit.road.outerSide:Math.sign((stop.x-hit.x)*-hit.dz+(stop.z-hit.z)*hit.dx)||1;
   const anchor={...hit,side};stopSites.set(stop.id,anchor);
  }
  const entry=FutianRongPlan.point(0,0,0,true);
  const accessPaths=geo.paths.filter(w=>w.points?.length&&!w.layer&&!w.tunnel&&w.footway!=='sidewalk'&&w.cls!=='steps').flatMap(w=>w.points.slice(1).map((b,i)=>[w.points[i],b]));
  const tile=(x,z)=>Math.floor(x/cellSize)*65536+Math.floor(z/cellSize);
  function addToIndex(t){
   for(let i=1;i<t.centres.length;i++){
    const a=t.centres[i-1],b=t.centres[i],r=22;
    for(let x=Math.floor((Math.min(a[0],b[0])-r)/cellSize);x<=Math.floor((Math.max(a[0],b[0])+r)/cellSize);x++){
     for(let z=Math.floor((Math.min(a[1],b[1])-r)/cellSize);z<=Math.floor((Math.max(a[1],b[1])+r)/cellSize);z++){
      const k=x*65536+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push({a,b,t});
     }
    }
   }
  }
  function nearby(x,z,dx,dz){
   let found=null;const entries=cells.get(tile(x,z))||[];
   for(const {a,b,t} of entries){
    const h=lineHit(x,z,a,b);
    if(h.dist>19||Math.abs(h.dx*dx+h.dz*dz)<.82||found&&h.dist>=found.dist)continue;
    // Only merge a surveyed sidewalk from the same street side.
    const sideGap=((x-h.x)*-h.dz+(z-h.z)*h.dx)*t.side;
    if(sideGap< -t.walkOffset-.7)continue;
    found=h;
   }
   return found;
  }
  function joinQuad(batch,a,b,side,lo,hi,y){
   if(side===1)batch.quad(shift(a,lo(a)),shift(a,hi(a)),shift(b,hi(b)),shift(b,lo(b)),y);
   else batch.quad(shift(a,-hi(a)),shift(a,-lo(a)),shift(b,-lo(b)),shift(b,-hi(b)),y);
  }
  for(const r of roads){
   if(!corridorNames.has(r.name)||Number(r.layer)>0||r.bridge||r.tunnel||r.width<4.9)continue;
   const sides=r.divided?[r.outerSide]:Number(r.oneway)?[Math.sign(r.oneway)]:[-1,1];
   const jintian=r.name==='金田路';
   const walkWidth=jintian?3:r.width>=8?2.8:2.55,cycleWidth=r.width>=6?(jintian?1.5:2.45):0,half=r.width/2;
   const verge=jintian?1.0:.62;
   const runStops=[...stopSites.values()].filter(h=>h.road===r);
   for(const side of sides){
    const stops=runStops.filter(s=>s.side===side);
    let run=[],roadChain=0;
    function finish(){
     if(run.length<2){run=[];return}
     const walkLine=run.map(p=>shift(p,side*(p.start+walkWidth/2))),path=pathFrom(walkLine);
     if(path.len<3.5){run=[];return}
     const bikeLine=run.map(p=>shift(p,side*(half+p.buffer+cycleWidth/2)));
     const t={centres:walkLine,bikeLine,side,road:r,cycleWidth,walkWidth,walkOffset:half+verge+cycleWidth+.14+walkWidth/2};
     tracks.push(t);addToIndex(t);
     walkingPaths.push({id:r.id+'-curb-'+side+'-'+roadChain++,kind:'throughWalk',path,width:walkWidth,cross:false,y:.15});
     stats.runs++;stats.walkingMetres+=path.len;stats.cycleMetres+=cycleWidth?path.len:0;
     stats.streetWidths[r.name]=walkWidth;
     for(let i=1;i<run.length;i++){
      const a=run[i-1],b=run[i];
      joinQuad(walk,a,b,side,p=>p.start,p=>p.start+walkWidth,.145);
      joinQuad(tactile,a,b,side,p=>p.start+.51,p=>p.start+.78,.150);
      tactileUV.push(0,a.s/.3,1,a.s/.3,1,b.s/.3,0,b.s/.3);
      // Recess the kerb for the two stopped vehicles. Both walking and cycling
      // paths follow the same taper as their actual paved surfaces.
      if(a.pickup||b.pickup){
       joinQuad(pickupPaving,a,b,side,()=>half,p=>half+p.pickup+.012,.015);
       for(const [p,outer] of [[a,false],[a,true],[b,true],[b,false]]){
        const offset=outer?p.pickup:0;
        pickupFrames.push(offset-1.6,p.s,offset+half*2,p.pickup-offset);
       }
      }
      joinQuad(curb,a,b,side,p=>half+p.pickup+.01,p=>half+p.pickup+.19,.132);
      const ca=shift(a,side*(half+a.pickup+.01)),cb=shift(b,side*(half+b.pickup+.01));
      curb.riser(pathFrom([ca,cb]),0,.018,.132);
      if(Math.min(a.buffer,b.buffer)>verge+.01||!jintian)
       joinQuad(coping,a,b,side,p=>half+p.pickup+.19,p=>half+p.buffer,.128);
      else{
       joinQuad(backfill,a,b,side,()=>half+.19,p=>half+p.buffer,.128);
       planted.push([shift(a,side*(half+.6)),shift(b,side*(half+.6)),.70]);
      }
      if(cycleWidth){
       joinQuad(cycle,a,b,side,p=>half+p.buffer,p=>half+p.buffer+cycleWidth,.136);
       joinQuad(coping,a,b,side,p=>half+p.buffer+cycleWidth,p=>p.start,.139);
      }
      if(a.bed&&b.bed){
       joinQuad(backfill,a,b,side,p=>p.start+walkWidth+.07,p=>p.start+walkWidth+p.bed,.153);
       stats.plantingMetres+=Math.abs(a.s-b.s);
       planted.push([shift(a,side*(a.start+walkWidth+a.bed*.48)),shift(b,side*(b.start+walkWidth+b.bed*.48)),Math.min(a.bed,b.bed)]);
      }
     }
     run=[];
    }
    const chain=[0];for(let k=1;k<r.path.ends.length;k++){
     const a=r.path.ends[k-1],b=r.path.ends[k],steps=Math.max(1,Math.ceil((b-a)/3.7));
     for(let j=1;j<=steps;j++)chain.push(a+(b-a)*j/steps);
    }
    for(const s of chain){
     const p=sample(r.path,s);p.s=s;
     const before=sample(r.path,Math.max(0,s-.18)),after=sample(r.path,Math.min(r.path.len,s+.18));
     const tangent=Math.hypot(after.x-before.x,after.z-before.z);
     if(tangent>.01){p.dx=(after.x-before.x)/tangent;p.dz=(after.z-before.z)/tangent;}
     const stopDist=Math.min(Infinity,...stops.map(h=>Math.abs(h.s-s)));
     const platform=Math.max(0,Math.min(1,(23-stopDist)/7));p.buffer=verge+(3.55-verge)*platform*platform*(3-2*platform);
     p.pickup=FutianRongPickup.bayWidth(r.id,p.x);
     p.buffer+=p.pickup;
     p.start=half+p.buffer+cycleWidth+.14;
     const middle=shift(p,side*(p.start+walkWidth/2)),back=shift(p,side*(p.start+walkWidth+.04)),inner=shift(p,side*(half+.50));
     if(inside(...back)||inside(...middle)||sections.inCarriageway(...middle,walkWidth/2+.08)||sections.inCarriageway(...inner,.03)){
      finish();continue;
     }
     // Break planting at public approaches, corners and bus platforms. An entrance has
     // direct level access from the walking band to the shop apron between these beds.
     const bed=1.5,outer=shift(p,side*(p.start+walkWidth+bed));
     const frontage=Math.abs(outer[0]-entry.x)<35&&Math.abs(outer[1]-entry.z)<5.8;
     const regularGap=(s+Math.abs(Math.round(r.path.points[0][0])))%24<7.7;
     p.bed=s>9&&s<r.path.len-9&&!regularGap&&!frontage&&!platform&&!inside(...outer)&&!sections.inCarriageway(...outer,.3)?bed:0;
     if(p.bed&&accessPaths.some(([a,b])=>{
      if(outer[0]<Math.min(a[0],b[0])-3||outer[0]>Math.max(a[0],b[0])+3||outer[1]<Math.min(a[1],b[1])-3||outer[1]>Math.max(a[1],b[1])+3)return false;
      const h=lineHit(...outer,a,b);return h.dist<2.8&&Math.abs(dot(h,p))<.8;
     }))p.bed=0;
     run.push(p);
    }
    finish();
   }
  }
  stats.platforms=stopSites.size;
  const pickupAsphalt=new T.MeshStandardMaterial({color:0x263139,roughness:.28,metalness:.18,side:T.DoubleSide});
  pickupAsphalt.userData.roadPaving=true;
  const pickup=pickupPaving.finish(scene,'红荔路 · 荣超大厦路边临停港',pickupAsphalt);
  if(pickup)pickup.geometry.setAttribute('laneFrame',new T.Float32BufferAttribute(pickupFrames,4));
  cycle.finish(scene,'路缘骑行带',new T.MeshStandardMaterial({color:0x50615d,roughness:.64,metalness:.08,side:T.DoubleSide}));
  coping.finish(scene,'路缘设施带与公交候车港',new T.MeshStandardMaterial({color:0x767d78,roughness:.70,metalness:.13,side:T.DoubleSide}));
  // One repeated guide tile: its long raised bars run in the direction of travel.
  const tileCanvas=document.createElement('canvas');tileCanvas.width=tileCanvas.height=72;
  const tilePaint=tileCanvas.getContext('2d');tilePaint.fillStyle='#8d805c';tilePaint.fillRect(0,0,72,72);
  for(let x=7;x<70;x+=17){
   tilePaint.fillStyle='#70674f';tilePaint.fillRect(x-2,6,10,62);
   tilePaint.fillStyle='#bcaa76';tilePaint.fillRect(x,5,7,60);
   tilePaint.fillStyle='#cabe92';tilePaint.fillRect(x,5,1.8,60);
  }
  const guide=new T.CanvasTexture(tileCanvas);guide.colorSpace=T.SRGBColorSpace;guide.wrapT=T.RepeatWrapping;guide.anisotropy=2;
  const guideMesh=tactile.finish(scene,'步道窄幅导向盲道',new T.MeshStandardMaterial({map:guide,roughness:.72,side:T.DoubleSide}));
  if(guideMesh)guideMesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(tactileUV,2));
  const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=96;
  const leaf=leafCanvas.getContext('2d');leaf.fillStyle='#556b50';leaf.fillRect(0,0,96,96);
  let seed=27275;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<1650;i++){
   leaf.fillStyle=['#416149','#687b55','#657d5e','#859168'][i%4];
   leaf.fillRect(rand()*96,rand()*96,.9+rand()*2.5,.8+rand()*1.6);
  }
  const leaves=new T.CanvasTexture(leafCanvas);leaves.colorSpace=T.SRGBColorSpace;leaves.wrapS=leaves.wrapT=T.RepeatWrapping;leaves.repeat.set(5,5);
  backfill.finish(scene,'道路退界低植床',new T.MeshStandardMaterial({map:leaves,color:0xabc69f,roughness:.90,side:T.DoubleSide}));
  // Tall trees use the existing street-tree system. This one mesh supplies the
  // shallow, intermittent groundcover silhouettes around the paving entrances.
  const positions=[],indices=[],colors=[];
  const tints=[0x536852,0x64735a,0x597468,0x486558].map(v=>new T.Color(v));
  let count=0;
  for(const [a,b,w] of planted){
   if(a[0]<-230||a[0]>205||a[1]<-640||a[1]>110)continue;
   const distance=gap(a,b),dx=(b[0]-a[0])/distance,dz=(b[1]-a[1])/distance;
   for(let i=0;i<Math.floor(distance/.65);i++){
    const u=(i+.5)*.65,side=(i%2-.51)*w*.54,x=a[0]+dx*u-dz*side,z=a[1]+dz*u+dx*side;
    const id=positions.length/3,t=tints[(i+count)%4],h=.19+(i%3)*.029;
    for(let k=0;k<3;k++){const a0=k*2.094+count*.34;positions.push(x+.25*Math.cos(a0),.155,z+.25*Math.sin(a0));colors.push(t.r*.68,t.g*.68,t.b*.68);}
    positions.push(x+.055,h+.11,z-.04);colors.push(t.r,t.g,t.b);indices.push(id,id+1,id+3,id+1,id+2,id+3,id+2,id,id+3);count++;
   }
  }
  if(positions.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name='街边退界 · 低地被';scene.add(m);}
  for(const k of ['walkingMetres','cycleMetres','plantingMetres'])stats[k]=Math.round(stats[k]);
  function mappedWalk(way,raw){
   if(way.footway!=='sidewalk')return [raw];
   const paths=[];let prev=null,run=[];
   function finish(){if(run.length>=2){const q=pathFrom(run);if(q.len>.8)paths.push(q);}run=[];}
   const n=Math.ceil(raw.len/2);
   for(let i=0;i<=n;i++){
    const p=sample(raw,raw.len*i/n),match=nearby(p.x,p.z,p.dx,p.dz);
    if(match){if(run.length){run.push([match.x,match.z]);finish();stats.retainedAccesses++;}}
    else{
     if(prev){run.push([prev.x,prev.z]);stats.retainedAccesses++;}
     run.push([p.x,p.z]);
    }
    prev=match;
   }finish();return paths;
  }
  return {mappedWalk,tracks,stats,stopSites};
 }
 window.FutianStreetWalks={create,stopsByRoad};
})();
