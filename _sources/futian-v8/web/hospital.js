/* Survey footprint © OpenStreetMap contributors, ODbL 1.0. */
(() => {
'use strict';
const T=THREE, ids=new Set([29,32,34,35,36,38,40,41,43].map(n=>'way/5590670'+n));
const boundary=[[1023.9,-209.47],[742.74,-206.65],[722.46,-189.04],[723.02,-64.28],[745.3,-44.95],[1015.07,-73.42],[1034.87,-89.59],[1033.10,-196.11]];
const record={
  name:'深圳市儿童医院 · 福田院区',
  verified:['福田区益田路7019号，北靠红荔西路，南侧从福中一路进院。','A座门诊楼与B座住院楼均为蝶形平面，东西并列，由中间的医技楼与连廊连接。','城区地名志记载新住院楼于2013年底投入使用，福田区项目资料记载住院大楼为地上14层。'],
  inferred:['墙体标高、屋顶设备间、门窗细部、入口景观及室内灯光按院方福田实景照片估算。','围合沿公开地图院界布置；栏杆式样、柱距、街边院名石墙与入口小亭为场景复原设计。','西侧科教综合楼未纳入此次建成院区模型。'],
  sources:[
    {label:'深圳政府在线 · 福田院区地址与建筑实照',url:'https://www.sz.gov.cn/hospital/ssyy/szetyy/content/post_9384153.html'},
    {label:'市卫健委 · 医院2026年招生简章的福田院区实景照',url:'https://wjw.sz.gov.cn/attachment/1/1693/1693376/12682697.pdf#page=1'},
    {label:'福田区政府 · 住院楼地上14层',url:'https://www.szft.gov.cn/xxgk/zwgk/gzxx/zdjsxm/xmjz/content/post_3965977.html'},
    {label:'深圳市政府 · 区分福田西侧科教楼项目',url:'https://www.sz.gov.cn/cn/xxgk/zfxxgj/tzgg/content/mpost_12896063.html'},
    {label:'OpenStreetMap · 福田院区用地及医疗楼轮廓',url:'https://www.openstreetmap.org/way/559067019'}
  ]
};
// Cut the south and east portals at their actual driveway axes. Collision and rendering
// share these runs, so adjusting the gate or one sloping boundary edge never leaves a phantom wall.
const fenceSolids=[];
function fenceRun(a,b) {
 const d=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[1]-a[1])*.30/d,dz=(a[0]-b[0])*.30/d;
 fenceSolids.push({a,b,lo:0,hi:2.12,outer:[[a[0]+dx,a[1]+dz],[b[0]+dx,b[1]+dz],[b[0]-dx,b[1]-dz],[a[0]-dx,a[1]-dz]]});
}
boundary.forEach((a,i)=>{
 const b=boundary[(i+1)%boundary.length],axis=i===2?1:0;
 const gate=i===0?[902.5,878.3]:i===2?[-125,-109]:null;
 if(!gate){fenceRun(a,b);return;}
 const point=v=>{const t=(v-a[axis])/(b[axis]-a[axis]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
 fenceRun(a,point(gate[0]));fenceRun(point(gate[1]),b);
});
const southPavilion=[[870.8,-205.4],[870.8,-201.5],[876.4,-201.5],[876.4,-205.4]];
const gatehouseSolid={outer:southPavilion,lo:0,hi:3.30};
const shots={
 overview:{p:[893,42,-283],at:[897,20,-124],fov:61},
 overviewPortrait:{p:[879,140,-285],at:[879,20,-117],fov:126},
 entrance:{p:[890.5,2.35,-202],at:[892,10,-145],fov:58},
 boundary:{p:[927,2.65,-227],at:[909,3.9,-205],fov:62}
};
window.FutianHospitalPlan={ids,boundary,fenceSolids,gatehouseSolid,center:[891,-119],entrances:[[891,-207.88],[722.78,-118]],record,shots};
window.makeFutianHospital=(scene,geo,far)=>{
 const group=new T.Group();group.name=record.name;scene.add(group);
 const mapped=far.buildings.filter(b=>ids.has(b.id)),parts=new Map(mapped.map(b=>[Number(b.id.slice(-2)),b]));
 if(mapped.length!==9)throw Error('儿童医院地图轮廓不完整');
 const data=()=>({p:[],uv:[],c:[],k:[],index:[]}),meshData=data(),signData=data();
 const night={value:0}, palette=new Map(), white='#dfe0d7',warmWhite='#dcd9ce',metal='#a7b1ac';
 const rgb=t=>{if(!palette.has(t))palette.set(t,new T.Color(t));return palette.get(t);};
 const ring=b=>b.outer.slice(0,-1),mix=(p,q,s)=>p.map((v,i)=>v+(q[i]-v)*s),len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const at=(p,y)=>[p[0],y,p[1]],rect=(x0,x1,z0,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
 const coords=[[0,0],[1,0],[1,1],[0,1]],stats={mappedBuildings:mapped.length,wingFloors:[13,14],triangles:0,batches:0,nightPointLights:0,trees:0,entrances:2};
 function polygon(batch,points,tone,uv=coords,kind=0){
  const first=batch.p.length/3,col=rgb(tone);
  for(let i=0;i<points.length;i++){batch.p.push(...points[i]);batch.uv.push(...uv[i]);batch.c.push(col.r,col.g,col.b);batch.k.push(kind);}
  for(let i=1;i<points.length-1;i++)batch.index.push(first,first+i,first+i+1);
 }
 function cap(r,y,c,kind=0){
  const vec=r.map(p=>new T.Vector2(...p));
  for(const tri of T.ShapeUtils.triangulateShape(vec,[])){const pts=tri.map(i=>at(r[i],y));
   polygon(meshData,pts,c,tri.map(i=>r[i]),kind);}
 }
 function wall(a,b,low,high,tone,kind=0,pane=2.6,row=0){
  if(high-low<.001||len(a,b)<.03)return;
  const start=kind>0?Math.round((a[0]-a[1])*.173):0,u=len(a,b)/pane;
  polygon(meshData,[at(a,low),at(b,low),at(b,high),at(a,high)],tone,[[start,row],[start+u,row],[start+u,row+1],[start,row+1]],kind);
 }
 function edges(r,fn){r.forEach((a,i)=>fn(a,r[(i+1)%r.length],i));}
 function prism(r,low,high,color,kind=0,roofColor=color){
  edges(r,(a,b)=>wall(a,b,low,high,color,kind));cap(r,high,roofColor);
 }
 function inside([x,z],r){
  let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[u,v]=r[j];
   if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)c=!c;}return c;
 }
 function outward(r,a,b,t=.5){
   const m=mix(a,b,t),d=len(a,b),nx=(b[1]-a[1])/d,nz=(a[0]-b[0])/d;
   return inside([m[0]+nx*.12,m[1]+nz*.12],r)?[-nx,-nz]:[nx,nz];
 }
 function off(p,n,d){return [p[0]+n[0]*d,p[1]+n[1]*d];}
 const heights=new Map([[29,46.8],[32,15.7],[34,15],[35,15.4],[36,54.4],[38,18.0],[40,18.0],[41,18.8],[43,15]]);
 const shells=mapped.map(b=>({key:Number(b.id.slice(-2)),r:ring(b)}));
 function buried(r,a,b,key){
  const c=off(mix(a,b,.5),outward(r,a,b),.14);
  const neighbor=shells.find(s=>s.key!==key&&inside(c,s.r));
  return neighbor?(neighbor.key===41?0:heights.get(neighbor.key)):0;
 }
 function foot(b,top){const r=ring(b);prism(r,.07,.47,'#abb0a4');cap(r,top,'#a1a7a2');}
 function trim(a,b,n,y,depth,thick,c){
  const A=off(a,n,depth),B=off(b,n,depth);
  polygon(meshData,[at(a,y),at(b,y),at(B,y),at(A,y)],c);
  wall(A,B,y-thick,y,c);polygon(meshData,[at(A,y-thick),at(B,y-thick),at(b,y-thick),at(a,y-thick)],'#87918e');
 }
 function blade(a,b,n,s0,s1,base,height,depth,color){
  const A=mix(a,b,s0),B=mix(a,b,s1),C=off(B,n,depth),D=off(A,n,depth);
  prism([A,B,C,D],base,height,color);
 }
 function section(key){
  const ward=key===36,r=ring(parts.get(key)),top=heights.get(key),levels=ward?14:13,floorTop=i=>i?5.05+(top-5.05)*(i-1)/(levels-1):.35;
  const tips=ward?[0,10,16,22]:[2,12,18,25];
  edges(r,(a,b,i)=>{
   const n=outward(r,a,b),d=len(a,b),from=buried(r,a,b,key),tip=tips.includes(i);
   if(tip){
    const mid1=mix(a,b,ward?.39:.24),mid2=mix(a,b,ward?.75:.83);
    for(let f=0;f<levels;f++){const y=Math.max(from,floorTop(f)),hi=floorTop(f+1);if(hi<=y)continue;
     wall(a,mid1,y,hi,white);wall(mid2,b,y,hi,white);
     wall(mid1,mid2,y,y+(hi-y)*.26,white);wall(mid1,mid2,y+(hi-y)*.26,y+(hi-y)*.82,'#78969e',ward?1:2,2.20,f);
     wall(mid1,mid2,y+(hi-y)*.82,hi,white);
    }
    const lift=ward?3.1:1.1;
    blade(a,b,n,.02,.31,Math.max(.35,from),top+lift,ward?.68:.37,white);
    blade(a,b,n,.84,.99,Math.max(.35,from),top+lift*.55,.30,warmWhite);
    const c=off(a,n,-4.6),e=off(b,n,-4.6);prism([a,b,e,c],top,top+lift,white,0,'#b6b9af');
    return;
   }
   for(let f=0;f<levels;f++){
    const y0=floorTop(f),hi=floorTop(f+1),y=Math.max(from,y0);if(hi<=y)continue;
    const h=hi-y0,sill=y0+h*(f===0?.12:ward?.20:.245),head=hi-h*(ward?.12:.215);
    if(sill>y)wall(a,b,y,sill,ward?white:warmWhite);
    if(head>Math.max(y,sill))wall(a,b,Math.max(y,sill),head,ward?'#5f8091':'#8b9b9e',f===0?3:ward?1:2,ward?2.25:2.1,f);
    if(hi>Math.max(head,y))wall(a,b,Math.max(head,y),hi,white);
    if(d>12&&f>0)trim(a,b,n,hi,.185,ward?.15:.10,ward?'#c8d1cf':'#d8d8cc');
   }
   if(d>16&&from<top-2)for(const t of [.02,.98])blade(a,b,n,t-.012,t+.012,Math.max(.35,from),top,.17,metal);
  });
  foot(parts.get(key),top);edges(r,(a,b)=>wall(a,b,top,top+.50,white));cap(r,top+.50,'#acb0a7');
  const x=ward?966:824,z=ward?-124:-117;
  prism(rect(x-14,x+14,z-6,z+6),top+.48,top+(ward?4.7:3.35),white,0,'#a6afa9');
  for(const dx of [-7,4])prism(rect(x+dx,x+dx+3.5,z-1,z+2.7),top+2.7,top+5,'#a7b1ae');
  if(!ward){const drum=Array.from({length:14},(_,j)=>[x+5.3*Math.cos(j*.448799),z+8+5.3*Math.sin(j*.448799)]);
   prism(drum,top+.48,top+3.05,'#7296a0',1,'#b8c2bb');}
  const crown=top+(ward?4.7:3.35);
  for(const side of [-1,1]){
   const zface=z+side*6.02;
   for(let y=top+1.05;y<crown-.24;y+=.34){
    for(const dx of [-9.5,0,9.5]){
     const a=[x+dx-2.72,zface],b=[x+dx+2.72,zface];
     wall(a,b,y,y+.20,'#657774');trim(a,b,[0,side],y+.20,.16,.07,'#c6cdc5');
    }
   }
   trim([x-14.18,zface],[x+14.18,zface],[0,side],crown+.20,.33,.19,'#c8cdc2');
  }
  // The ward has a dark glazed podium and long bands of glass; the clinic's
  // shorter punched windows sit behind deep, pale jambs, especially on its wing ends.
  for(const i of tips){
   const a=r[i],b=r[(i+1)%r.length],n=outward(r,a,b),length=len(a,b);
   const t=ward?.79:.17;
   blade(a,b,n,t,t+.47/length,Math.max(2,buried(r,a,b,key)),top+(ward?1.80:.55),.49,'#b7c2bd');
   if(!ward){
    for(let f=3;f<levels;f++){
     const base=floorTop(f)+.50;
     const A=mix(a,b,.37),B=mix(a,b,.62);
     trim(A,B,n,base,.48,.17,'#c5cbc1');
    }
   }
  }
 }
 function ancillary(key){
  const b=parts.get(key),r=ring(b),top=heights.get(key),levels=4;
  edges(r,(a,b)=>{
   const low=buried(r,a,b,key),n=outward(r,a,b),long=len(a,b)>7;
   for(let f=0;f<levels;f++){const y0=.3+(top-.3)*f/levels,hi=.3+(top-.3)*(f+1)/levels,y=Math.max(y0,low);
    if(hi<=y)continue;
    const sill=y0+(hi-y0)*(f===0?.12:.19),head=hi-.43;
    if(sill>y)wall(a,b,y,sill,white);if(head>Math.max(y,sill))wall(a,b,Math.max(y,sill),head,key>=38?'#688b95':'#92a2a1',f===0?3:1,2.1,f);
    if(hi>Math.max(head,y))wall(a,b,Math.max(head,y),hi,white);
    if(long&&f>0)trim(a,b,n,hi,.23,.13,metal);
   }
   if(low<top&&long&&key!==43){
    const count=Math.max(2,Math.round(len(a,b)/5.2));for(let j=0;j<count;j++){const pos=(j+.15)/count;blade(a,b,n,pos,pos+.18/len(a,b),Math.max(1,low),top+.58,.28,'#b6c1bf');}
   }
  });
  foot(b,top);edges(r,(a,b)=>wall(a,b,top,top+.65,white));cap(r,top+.65,'#a6afa4');
  // The photograph shows a continuous silver fascia over the glass ward podium.
  // Wrap it over the chamfered footprint and slightly bow its face above the drop-off.
  if(key===40||key===34){
   const ward=key===40,lo=ward?5.65:5.2,hi=ward?13.25:10.38;
   for(const i of [0,1,2]){
    const a=r[i],b=r[i+1],n=outward(r,a,b),count=Math.ceil(len(a,b)/2.65);
    for(let j=0;j<count;j++){
     const t=j/count,u=(j+1)/count;
     const project=t=>off(mix(a,b,t),n,.31+(i===1?.54:.16)*Math.sin(t*Math.PI));
     const p=project(t),q=project(u);
     wall(p,q,lo,hi,ward?'#546f7d':'#779095',1,2.65,j);
     blade(p,q,n,.004,.042,lo,hi,.12,'#b8c2bf');
     trim(p,q,n,lo+.12,.12,.14,'#a5b1b0');
     if(ward){
      wall(p,q,hi,top-.18,'#b6c2c3',7);
      blade(p,q,n,.009,.021,hi,top-.18,.028,'#95a29f');
      trim(p,q,n,top-.16,.18,.10,'#d7d9c9');
      trim(p,q,n,hi-.02,.17,.16,'#8d9f9e');
     }
    }
   }
  }
 }
 const central=ring(parts.get(41));
 function buildingLink(){
  const [a,b,c,d,e,f,g,h,i,j,k,l,m,n]=central;
  const hall=[a,b,h,i,j];
  prism(hall,.13,4.72,'#6e909a',3);prism(hall,4.72,5.28,white);
  prism(hall,5.28,11.1,'#72979d',1);prism(hall,11.1,11.65,'#b3bfc3');
  prism(hall,11.65,18.23,'#456e7e',1);prism(hall,18.23,18.8,white);
  for(const deck of [[c,d,e,f,g,h],[k,l,m,n]]){
   prism(deck,6.4,7.08,'#abb9b9');cap(deck,6.4,'#85939a');
   prism(deck,7.08,12.4,'#7195a1',1);prism(deck,12.4,12.95,white);
   prism(deck,12.95,16.35,'#6a8b94',1);prism(deck,16.35,16.9,white);
   edges(deck,(p,q)=>{const distance=len(p,q);if(distance<13)return;
    const n=outward(deck,p,q),panels=Math.max(2,Math.round(distance/2.35));
    for(let i=1;i<panels;i++)blade(p,q,n,(i-.055)/panels,(i+.055)/panels,7.08,16.40,.16,'#c3cbc4');
    trim(p,q,n,7.16,.27,.14,'#cad1c7');trim(p,q,n,16.88,.32,.20,'#b9c5bf');
   });
  }
 }
 const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=512;
 const s=signCanvas.getContext('2d'),signTiles=[];
 function panelText(label,sub,ink,paper,vertical=false){
  const index=signTiles.length;
  const tile=vertical?[900,0,95,512]:[0,index*82,896,80];
  const [x,y,w,h]=tile;
  s.save();s.translate(x,y);if(paper){s.fillStyle=paper;s.fillRect(0,0,w,h);}
  s.fillStyle=ink;s.textAlign='center';s.textBaseline='middle';
  if(vertical){s.font='600 51px "PingFang SC","Microsoft YaHei",sans-serif';[...label].forEach((v,i)=>s.fillText(v,47,26+i*53));s.font='600 33px sans-serif';s.fillText('B',48,466);}
  else{s.font='600 48px "PingFang SC","Microsoft YaHei",sans-serif';s.fillText(label,w/2,32);
   if(sub){s.font='500 14px sans-serif';s.fillText(sub,w/2,67);}}
  s.restore();signTiles.push(tile);return index;
 }
 const name=panelText('深 圳 市 儿 童 医 院','SHENZHEN CHILDREN’S HOSPITAL','#27958b',null);
 const entryName=panelText('深圳市儿童医院','SHENZHEN CHILDREN’S HOSPITAL','#f3c48a','#263d43');
 const clinic=panelText('A　门 诊 楼','OUTPATIENT BUILDING','#f4f0d6','#487c79');
 const ward=panelText('B　住 院 楼','INPATIENT BUILDING','#eff0db','#3b656d');
 const yellow=panelText('儿童友好　｜　门诊服务','OUTPATIENT SERVICES','#6c542d','#e7bb50');
 const lobby=panelText('门诊　 ·　住院','OUTPATIENTS   /   INPATIENTS','#f1ede1','#35595b');
 const tall=panelText('深圳市儿童医院','','#288e85',null,true);
 function sign(a,b,n,y,h,slot,offset=.08){
  let P=off(a,n,offset),Q=off(b,n,offset);if((Q[0]-P[0])*n[1]-(Q[1]-P[1])*n[0]<0)[P,Q]=[Q,P];
  const [x,top,w,ht]=signTiles[slot],lo=(x+.5)/1024,hi=(x+w-.5)/1024,v0=1-(top+ht-.5)/512,v1=1-(top+.5)/512;
  polygon(signData,[at(P,y),at(Q,y),at(Q,y+h),at(P,y+h)],'#ffffff',[[lo,v0],[hi,v0],[hi,v1],[lo,v1]]);
 }
 function towerSigns(){
  const b=ring(parts.get(36));
  for(const i of [10,16]){
   const a=b[i],q=b[(i+1)%b.length],n=outward(b,a,q);sign(mix(a,q,.025),mix(a,q,.29),n,10.4,39.5,tall,.73);
  }
  sign([950,-130],[982,-130],[0,-1],55.7,3.12,name);
  sign([950,-118],[982,-118],[0,1],55.7,3.12,name);
  const A=ring(parts.get(29)),a=A[13],q=A[14],n=outward(A,a,q);
  sign(mix(a,q,.04),mix(a,q,.93),n,42.7,2.1,clinic,.23);
  sign([879.65,-145.70],[904.55,-145.85],[0,-1],12.6,3.37,entryName,.24);
  sign([881.6,-80.00],[903.9,-80.24],[0,1],12.6,3.17,entryName,.24);
 }
 function canopy(key,from,to,y,depth,slot){
  const r=ring(parts.get(key)),edge=[r[from],r[to]],n=outward(r,...edge);
  const a=mix(...edge,.03),b=mix(...edge,.97),p=off(a,n,depth),q=off(b,n,depth),slab=[a,b,q,p];
  prism(slab,y-.4,y,'#82938d',0,'#aeb5a7');cap(slab,y-.4,'#8e9e94');
  for(const t of [.075,.34,.66,.925]){const v=off(mix(a,b,t),n,depth-.48);prism(rect(v[0]-.19,v[0]+.19,v[1]-.19,v[1]+.19),.12,y-.37,metal);}
  const count=Math.max(2,Math.round(len(a,b)/3.0));
  for(let j=0;j<=count;j++){
   const p=off(mix(a,b,j/count),n,.13);prism(rect(p[0]-.065,p[0]+.065,p[1]-.065,p[1]+.065),.18,y-.38,'#aac1ba');
  }
  for(const t of [.27,.49,.71]){const x=mix(a,b,t),P=off(x,n,.13);
   prism(rect(P[0]-.075,P[0]+.075,P[1]-.075,P[1]+.075),.91,1.74,'#d3d1be');}
  sign(mix(a,b,.22),mix(a,b,.80),n,y+.25,1.38,slot,.13);
  for(const t of [.15,.4,.67,.86]){const X=off(mix(a,b,t),n,depth-.65);cap(rect(X[0]-.44,X[0]+.44,X[1]-.16,X[1]+.16),y-.435,'#e5ceb1',4);}
 }
 function strip(a,b,width,y,c){
  const d=len(a,b),dx=(b[1]-a[1])*width*.5/d,dz=(a[0]-b[0])*width*.5/d;
  cap([[a[0]+dx,a[1]+dz],[b[0]+dx,b[1]+dz],[b[0]-dx,b[1]-dz],[a[0]-dx,a[1]-dz]],y,c);
 }
 function fenceBand(a,b,width,lo,hi,color,kind=0){
  const d=len(a,b),dx=width*.5*(b[1]-a[1])/d,dz=width*.5*(a[0]-b[0])/d;
  prism([[a[0]+dx,a[1]+dz],[b[0]+dx,b[1]+dz],[b[0]-dx,b[1]-dz],[a[0]-dx,a[1]-dz]],lo,hi,color,kind);
 }
 function campusGates(){
  function pillar(p,gateway){
   const w=gateway?.40:.22,h=gateway?2.53:2.03;
   prism(rect(p[0]-w,p[0]+w,p[1]-w,p[1]+w),.10,h-.14,'#abb6af',5);
   prism(rect(p[0]-w-.045,p[0]+w+.045,p[1]-w-.045,p[1]+w+.045),h-.14,h,'#d5d8c9');
   if(gateway)prism(rect(p[0]-.27,p[0]+.27,p[1]-.27,p[1]+.27),h,h+.08,'#d5d5b7',4);
  }
  const panels=[],pickets=[],farD={p:[],uv:[],i:[]},pillarPoints=new Set();
  for(const {a,b} of fenceSolids){
   const d=len(a,b),bays=Math.max(1,Math.round(d/3.35)),bayLength=d/bays;
   const n=[(b[1]-a[1])/d,(a[0]-b[0])/d],step=bayLength/14;
   fenceBand(a,b,.39,.07,.47,'#869894',5);
   fenceBand(a,b,.46,.47,.56,'#c4c7b6');
   for(const h of [.77,1.79])fenceBand(a,b,.065,h,h+.08,'#658482');
   for(let i=0;i<=bays;i++){
    const p=mix(a,b,i/bays),key=p[0].toFixed(2)+','+p[1].toFixed(2);
    if(i%3===0||i===bays){if(!pillarPoints.has(key)){
     const gateway=(i===0||i===bays)&&!boundary.some(v=>len(v,p)<.01);
     pillar(p,gateway);pillarPoints.add(key);}
    }else fenceBand(off(p,n,-.07),off(p,n,.07),.095,.54,1.99,'#638481');
   }
   for(let start=0;start<bays;start+=9){
    const end=Math.min(start+9,bays),p=mix(a,b,start/bays),q=mix(a,b,end/bays);
    const rods=[];
    for(let bay=start;bay<end;bay++)for(let j=1;j<=14;j++){
     const t=(bay+(j-.5)/14)/bays;rods.push(mix(a,b,t));
    }
    pickets.push({p,q,rods,angle:Math.atan2(n[0],n[1])});
   }
   const A=mix(a,b,0),B=mix(a,b,1),v=farD.p.length/3;
   farD.p.push(...at(A,.56),...at(B,.56),...at(B,1.95),...at(A,1.95));
   farD.uv.push(0,0,d/step,0,d/step,1,0,1);farD.i.push(v,v+1,v+2,v,v+2,v+3);
   panels.push(bays);
  }
  // Granite name wall beside the south portal. Its base overlaps the mapped fence, away from the driveway.
  const g0=[903,-208.21],g1=[917.3,-208.36];
  fenceBand(g0,g1,.58,.15,2.04,'#516868',5);fenceBand(g0,g1,.65,2.04,2.14,'#bec6b8');
  sign([903.7,-208.21],[916.7,-208.35],[0,-1],.72,1.02,entryName,.32);
  // Entry pavilion with recessed glazing and slender mullions, plus a low accessible side path.
  prism(southPavilion,.11,.62,'#a4b0a7',5);
  prism(southPavilion,.62,2.63,'#628289',3);
  for(const x of [870.84,872.8,874.5,876.32])for(const z of [-205.43,-201.51])
   prism(rect(x-.055,x+.055,z-.055,z+.055),.60,2.68,'#506d70');
  prism(rect(870.45,876.78,-205.88,-201.13),2.63,2.91,'#81958e');
  prism(rect(870.40,876.84,-205.93,-201.08),2.91,3.08,'#c8cdbc');
  cap(rect(870.55,876.65,-205.75,-205.6),2.62,'#e9dcbd',4);
  strip([717,-111.55],[745,-111.55],2.54,.114,'#b4b9ac');
  for(const x of [879.25,901.45])strip([x,-215.0],[x,-197.3],1.55,.111,'#b4b9ac');
  // Render distant subpixel balusters as prefiltered coverage. Nearby sections gain
  // actual square-section blades with side highlights, without thousands of draw calls.
  const mask=document.createElement('canvas');mask.width=128;mask.height=4;
  const c=mask.getContext('2d');c.fillStyle='#ffffff';c.fillRect(53,0,22,4);
  const tex=new T.CanvasTexture(mask);tex.wrapS=T.RepeatWrapping;tex.anisotropy=2;
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(farD.p,3));
  fg.setAttribute('uv',new T.Float32BufferAttribute(farD.uv,2));fg.setIndex(farD.i);fg.computeVertexNormals();fg.computeBoundingSphere();
  const silhouette=new T.Mesh(fg,new T.MeshBasicMaterial({map:tex,color:0x78908e,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}));
  silhouette.name='医院围栏 · 远景栏片';group.add(silhouette);
  stats.triangles+=farD.i.length/3;stats.batches++;
  const rod=new T.BoxGeometry(.044,1.39,.058),steel=new T.MeshStandardMaterial({color:0x6b8786,roughness:.40,metalness:.45});
  const matrix=new T.Object3D();
  for(const chunk of pickets){
   const mesh=new T.InstancedMesh(rod,steel,chunk.rods.length);
   for(const [i,p] of chunk.rods.entries()){
    matrix.position.set(p[0],1.255,p[1]);matrix.rotation.y=chunk.angle;matrix.updateMatrix();mesh.setMatrixAt(i,matrix.matrix);
   }
   mesh.computeBoundingSphere();mesh.name='医院围栏 · 实体竖杆';mesh.visible=false;group.add(mesh);chunk.mesh=mesh;
  }
  Object.assign(stats,{fenceRuns:fenceSolids.length,fenceMetres:Math.round(fenceSolids.reduce((s,v)=>s+len(v.a,v.b),0)),
   fenceBays:panels.reduce((s,v)=>s+v,0),stonePiers:pillarPoints.size,fencePickets:pickets.reduce((s,v)=>s+v.rods.length,0),
   gatehouse:1,fenceNearBatches:0,fenceLod:'prefiltered distant rail infill / instanced nearby bars'});
  let cx=Infinity,cy=Infinity,cz=Infinity,lastQuality=-1;
  return (cam,q)=>{
   const p=cam.position;
   if(Math.abs(p.x-cx)+Math.abs(p.y-cy)+Math.abs(p.z-cz)<3&&q===lastQuality)return;
   cx=p.x;cy=p.y;cz=p.z;lastQuality=q;
   const threshold=q>.9?92:q>.65?68:46;
   let visible=0,count=0;
   for(const v of pickets){
    const middle=mix(v.p,v.q,.5),dist=Math.hypot(p.x-middle[0],p.y-1.2,p.z-middle[1]);
    v.mesh.visible=dist<threshold+len(v.p,v.q)*.5;
    if(v.mesh.visible){visible++;count+=v.mesh.count;}
   }
   stats.fenceNearBatches=visible;stats.fenceNearTriangles=count*12;
   stats.batches=stats.staticBatches+visible;stats.triangles=stats.staticTriangles+stats.fenceNearTriangles;
  };
 }
 const drives=[
  [[743,-118],[743,-128],[769,-153],[775,-158],[784,-163],[790,-164],[807,-164],[875,-165],[875,-154]],
  [[743,-118],[744,-115],[756,-109],[766,-103],[777,-79],[785,-72],[798,-71],[908,-73],[914,-74],[1006,-83],[1016,-88],[1022,-99],[1022,-167]],
  [[743,-128],[742,-187],[747,-193],[753,-196],[806,-197],[807,-180],[807,-164]],
  [[884,-221],[884,-212],[885,-192]],[[897,-192],[897,-213],[897,-221]],
  [[931,-192],[908,-192],[897,-192],[885,-192],[875,-192],[854,-192]],[[908,-192],[908,-166],[908,-128]],
  [[875,-192],[875,-165]],[[710,-118],[719,-118],[743,-118]]
 ];
 function tree(x,z,height,rad,seed){
  const trunk=Array.from({length:7},(_,j)=>[x+.22*Math.cos(j*2*Math.PI/7),z+.22*Math.sin(j*2*Math.PI/7)]);
  prism(trunk,.18,height*.62,'#6c6655');
  const tones=['#435f50','#526e54','#5b7858','#66825f','#526b51'];
  for(let lobe=0;lobe<4;lobe++){
   const az=seed*1.29+lobe*2.08,dx=lobe?Math.cos(az)*rad*.49:0,dz=lobe?Math.sin(az)*rad*.49:0;
   const size=rad*(lobe?.56:.83),cy=height*.70+(lobe?-.16:.16)*rad;
   const rings=[[-.68,.12],[-.38,.80],[.05,1],[.43,.81],[.75,.12]].map(([h,r],k)=>
    Array.from({length:9},(_,j)=>{
     const az=j*2*Math.PI/9+k*.12+seed*.43,reach=size*r*(1+.14*Math.sin(seed+3.8*j+lobe+k));
     return [x+dx+Math.cos(az)*reach,cy+h*size*(1+.22*Math.sin(j*3+lobe)),z+dz+Math.sin(az)*reach];
    }));
   for(let k=1;k<rings.length;k++)for(let i=0;i<9;i++){
    const j=(i+1)%9;polygon(meshData,[rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]],tones[(i+2*k+lobe+seed)%5]);}
   cap(rings.at(-1).map(p=>[p[0],p[2]]),cy+.73*size,tones[3]);
  }
  stats.trees++;
 }
 function site(){
  cap(boundary,.025,'#8f9996');
  // The public pavement meets both portals flush. Keep the drives open, with a
  // kerb and tactile edge only between the openings, and actual landscaped soil behind it.
  for(const s of fenceSolids){
   const d=len(s.a,s.b),n=outward(boundary,s.a,s.b);
   const roadSide=s.a[1]<-195&&s.b[1]<-195||s.a[0]<727&&s.b[0]<727;
   if(!roadSide)continue;
   const width=3.75,ap=off(s.a,n,width),bp=off(s.b,n,width);
   cap([s.a,s.b,bp,ap],.128,'#a7b2ac',6);fenceBand(ap,bp,.21,.069,.166,'#c7c6b9');
   const tactile=[off(s.a,n,2.8),off(s.b,n,2.8)];
   strip(...tactile,.30,.14,'#ac9c67');
   // Long planter islands behind the fence maintain sight lines at portals and turns.
   const beds=Math.floor(d/22);
   for(let i=0;i<beds;i++){
    const u=(i+.20)/beds,v=(i+.83)/beds,near=off(mix(s.a,s.b,u),n,-2.65),far=off(mix(s.a,s.b,v),n,-2.65);
    if(Math.abs((near[0]+far[0])*.5-873)<12&&near[1]<-190)continue;
    fenceBand(near,far,2.15,.035,.34,'#929e93');fenceBand(near,far,1.87,.34,.56,'#52674d');
    for(let k=0;k<7;k++){
     const pos=mix(near,far,(k+.5)/7),sz=.73+.19*Math.sin(i*3+k);
     const base=Array.from({length:7},(_,j)=>[pos[0]+Math.cos(j*.8976)*sz,pos[1]+Math.sin(j*.8976)*sz]);
     const top=base.map(p=>mix(p,pos,.30));const h=.78+.11*Math.sin(k*3+i);
     edges(base,(a,b,j)=>polygon(meshData,[at(a,.48),at(b,.48),at(top[(j+1)%7],h),at(top[j],h)],['#547257','#657f57','#536c4c'][(j+k)%3]));
     cap(top,h,'#758c64');
    }
   }
  }
  for(const path of drives){for(let i=1;i<path.length;i++)strip(path[i-1],path[i],6.4,.074,'#566467');
   for(const p of path.slice(1,-1)){const oct=Array.from({length:9},(_,i)=>[p[0]+3.2*Math.cos(i*.698132),p[1]+3.2*Math.sin(i*.698132)]);cap(oct,.077,'#566467');}}
  for(let i=0;i<7;i++){const x=880+i*3.58;cap(rect(x,x+1.4,-198.1,-194.7),.095,'#c4c6b6');}
  // The two side driveways lead past the planted forecourt to the covered
  // drop-offs. Keep a centre pedestrian path and a clear sight line through it.
  for(const x of [882.2,900.8])for(const z of [-184,-173,-162]){
   const r=rect(x-2.4,x+2.4,z-3.9,z+3.9);prism(r,.026,.61,'#b1b4a1',0,'#557856');
   const p=rect(x-2.12,x+2.12,z-3.60,z+3.6);prism(p,.61,1.00,'#67845b',0,'#83976b');
  }
  // From the pedestrian island to the shared south foyer the stone path has
  // flush thresholds, alternating paver courses and rest benches facing inward.
  cap(rect(887.9,893.1,-209,-149),.108,'#b1b2a4');
  for(let z=-208;z< -151;z+=4.75)cap(rect(887.9,893.1,z,z+.075),.116,'#778781');
  for(const x of [885.4,897.5])for(const z of [-180,-159]){
    prism(rect(x-.32,x+.32,z-2.0,z+2.0),.59,.79,'#927d60',0,'#b09b79');
    for(const k of [-1.50,1.50])prism(rect(x-.22,x+.22,z+k-.11,z+k+.11),.09,.60,'#777e75');
  }
  const garden=[
   [750,-80,9,4.8],[760,-68,7.2,4],[778,-60,8.9,4.8],[798,-55,9.4,5],[842,-58,7.3,4.1],[865,-61,8.4,5],
   [925,-69,8.5,4.5],[950,-73,7,3.8],[979,-76,7.3,3.8],[1027,-119,8.8,4],[1029,-158,8,4],
   [738,-169,9,4],[747,-198,9.2,4.4],[766,-201,7.5,4],[784,-204,8.7,5],[809,-200,7.8,4],
   [827,-201,8.2,4],[847,-198,7,3.8],[860,-198,6,3.3],[919,-197,7,3.3],[940,-201,8.9,4.2],
   [959,-198,8,4.2],[875,-150,4.5,1.9],[912,-147,5.2,2.4],[930,-162,6.8,3.3],[858,-165,6,2.5]
  ];garden.forEach(([x,z,h,r],i)=>tree(x,z,h,r,i));
  for(const [x,z] of [[879.3,-189],[903.9,-182],[879.3,-172],[903.9,-161],[850,-157],[934,-159]]){
   prism(rect(x-.10,x+.10,z-.1,z+.1),.12,3.7,'#747d78');
   prism(rect(x-.31,x+.31,z-.24,z+.24),3.7,3.87,'#dedac6',4,'#d6ddd0');
  }
 }
 site();section(29);section(36);for(const key of [32,34,35,38,40,43])ancillary(key);buildingLink();towerSigns();
 const updateFence=campusGates();
 canopy(34,1,2,4.32,4.65,clinic);canopy(40,1,2,4.62,4.84,ward);
 canopy(35,1,2,4.01,3.5,clinic);
 canopy(41,8,9,5.28,4.30,lobby);
 const A=ring(parts.get(34));sign(mix(A[1],A[2],.02),mix(A[1],A[2],.98),outward(A,A[1],A[2]),11.75,2.9,yellow,.29);
 const rooms=document.createElement('canvas');rooms.width=512;rooms.height=256;
 const ctx=rooms.getContext('2d'),tints=[
 ['#b9baad','#6f8888','#f0e9d5'],['#c4b09a','#88745e','#ffe6b4'],['#8caaab','#59747c','#dbece7'],['#4f6671','#435761','#91a8a7'],
 ['#b9adaa','#79817e','#ebdbc6'],['#a0b4b5','#778e8b','#edf0dd'],['#788d92','#586e78','#c4cecc'],['#324754','#293a44','#97a8a6']];
 tints.forEach(([wallColor,base,lamp],i)=>{
  const x=(i%4)*128,y=Math.floor(i/4)*128;ctx.save();ctx.translate(x,y);
  const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const back=ctx.createLinearGradient(0,0,0,128);back.addColorStop(0,base);back.addColorStop(.3,wallColor);back.addColorStop(.84,wallColor);back.addColorStop(1,base);fill(0,0,128,128,back);
  fill(0,0,128,18,base);fill(7,11,83,2,lamp);fill(0,101,128,4,base);
  if(i%3===0){fill(12,35,42,55,base);fill(14,37,38,51,'#71888b');for(let j=0;j<8;j++)fill(14,38+j*5,38,2,'#afbab1');}
  if(i%3===1){for(let k=0;k<7;k++)fill(k*11+4,20,5,90,k%2?base:wallColor);}
  fill(91,28,27,75,base);fill(93,30,23,70,wallColor);fill(95,47,18,12,base);
  fill(17,86,51,7,'#696f67');fill(21,92,3,19,base);fill(62,92,3,19,base);fill(24,77,21,8,'#aeb6a6');
  ctx.restore();
 });
 const roomTexture=new T.CanvasTexture(rooms);roomTexture.colorSpace=T.SRGBColorSpace;roomTexture.wrapS=roomTexture.wrapT=T.ClampToEdgeWrapping;
 const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62,metalness:.055,envMapIntensity:.58});
 mat.onBeforeCompile=shader=>{
  shader.uniforms.hospNight=night;shader.uniforms.hospRooms={value:roomTexture};
  shader.vertexShader='attribute float hospitalSurface; varying float vHosp;varying vec2 vHosUv;varying vec3 vHosPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHosp=hospitalSurface;vHosUv=uv;vHosPoint=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='uniform float hospNight; uniform sampler2D hospRooms; varying float vHosp;varying vec2 vHosUv;varying vec3 vHosPoint;\n'+shader.fragmentShader
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(vHosp>.5&&vHosp<3.5)roughnessFactor=.28;else if(vHosp>6.5)roughnessFactor=.34;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(vHosp>6.5)metalnessFactor=.50;')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(vHosp>.5&&vHosp<3.5){
     vec2 coordinate=vHosUv,cell=floor(coordinate),p=fract(coordinate),fw=max(fwidth(coordinate),vec2(.006));
     vec2 e=min(p,1.-p);
     float recess=vHosp>1.5&&vHosp<2.5?.095:.022;
     vec2 cut=smoothstep(vec2(recess,.029)-fw*.5,vec2(recess+.022,.055)+fw*.5,e);
     float pane=cut.x*cut.y;
     vec3 V=normalize(cameraPosition-vHosPoint),N=inverseTransformDirection(normal,viewMatrix);
     float vn=max(.13,abs(dot(N,V))),fres=pow(1.-vn,2.);
     vec2 interior=vec2(coordinate.x-dot(V,vec3(N.z,0.,-N.x))*.22/vn,p.y-V.y*.07/vn);
     float seed=fract(sin(dot(vec2(floor(interior.x*.6),cell.y),vec2(41.23,13.71)))*1734.93);
     float id=floor(seed*7.99);
     vec2 atlas=(vec2(mod(id,4.),floor(id*.25))+clamp(vec2(fract(interior.x*.6),interior.y),vec2(.012),vec2(.988)))/vec2(4.,2.);
     vec3 room=texture2D(hospRooms,atlas).rgb;
     vec3 exterior=mix(vec3(.12,.22,.27),vec3(.33,.48,.51),fres);
     if(vHosp>1.5&&vHosp<2.5)diffuseColor.rgb=mix(vec3(.74,.74,.66),diffuseColor.rgb*mix(.58,.28,hospNight),pane);
     else diffuseColor.rgb*=mix(.84,.43,pane);
     totalEmissiveRadiance+=pane*room*.13*(1.-fres*.65);
     if(hospNight>.5){
      // Fixed suites and nurses' stations keep the lights in the same bays as the viewer moves.
      float suite=floor(coordinate.x*.5),floorNo=cell.y;
      float h=fract(52.9829189*fract(dot(vec2(suite,floorNo),vec2(.06711056,.00583715))));
      float station=1.-step(1.,mod(suite+floorNo*2.,7.));
      float lit=max(station,smoothstep(.26,.55,h));
      if(vHosp>2.5)lit=max(lit,.76);
      vec3 tint=mix(vec3(.90,1.02,1.05),vec3(1.20,.93,.67),smoothstep(.47,.91,h));
      vec3 roomLight=mix(vec3(.006,.009,.011),tint*(1.40*room+.17),lit);
      // A ceiling luminaire reads as a soft line near the glass. Below pixel scale,
      // blend to its integrated energy and keep window frames from swallowing the entire bay.
      float distant=smoothstep(.19,.94,max(fw.x,fw.y));
      float tube=1.-smoothstep(.026,.084,abs(p.y-.84));
      tube*=smoothstep(.06,.13,p.x)*(1.-smoothstep(.83,.94,p.x));
      roomLight*=mix(.71,1.06,distant);
      roomLight+=tint*mix(.05,.57,lit)*mix(tube,.080,distant);
      float coverage=mix(pane,1.-2.*(recess+.016),smoothstep(.42,1.4,fw.x));
      totalEmissiveRadiance+=coverage*(roomLight*(1.-fres*.34)+exterior*(.05+.19*fres));
     }
    }else if(vHosp>3.5&&vHosp<4.5){totalEmissiveRadiance+=hospNight*vec3(1.0,.80,.53);}
    else if(vHosp>6.5){
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float sheen=pow(1.-abs(dot(N,normalize(cameraPosition-vHosPoint))),2.);
      totalEmissiveRadiance+=hospNight*diffuseColor.rgb*(.15+.10*sheen);
    }else if(vHosp>5.5){
      vec2 tile=vHosPoint.xz*vec2(1.52,2.65);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 fw=max(fwidth(vHosPoint.xz*vec2(1.52,2.65)),vec2(.005)),e=min(fract(tile),1.-fract(tile));
      vec2 seam=(1.-smoothstep(vec2(.006),vec2(.016)+.48*fw,e))*(1.-smoothstep(vec2(.14),vec2(.80),fw));
      diffuseColor.rgb*=1.-.23*max(seam.x,seam.y);
      totalEmissiveRadiance+=hospNight*diffuseColor.rgb*.14;
    }else if(vHosp>4.5){
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      float front=.5+.5*max(-N.z,-N.x);
      float metres=mix(1.,.88,hospNight);
      float key=exp(-.15*min(abs(vHosPoint.x-891.*metres),abs(vHosPoint.z+118.*metres)));
      totalEmissiveRadiance+=hospNight*diffuseColor.rgb*(.12+.09*front+.27*key);
    }
    else{
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      if(abs(N.y)<.7&&min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))>.40){
       vec2 tile=vec2(dot(vHosPoint,vec3(N.z,0.,-N.x))/.72,vHosPoint.y/.34);
       vec2 fw=max(fwidth(tile),vec2(.004)),edge=min(fract(tile),1.-fract(tile));
       vec2 joint=(1.-smoothstep(vec2(.006),vec2(.012)+fw*.52,edge))*(1.-smoothstep(vec2(.12),vec2(.75),fw));
       diffuseColor.rgb*=1.-.12*max(joint.x,joint.y);
      }
      float bounce=.035+.052*smoothstep(-.45,.9,-N.z);
      totalEmissiveRadiance+=hospNight*diffuseColor.rgb*bounce;
    }`);
 };
 mat.customProgramCacheKey=()=>'futian-hospital-floor-light';
 const labelTex=new T.CanvasTexture(signCanvas);labelTex.colorSpace=T.SRGBColorSpace;labelTex.anisotropy=2;
 const labelMat=new T.MeshStandardMaterial({map:labelTex,emissiveMap:labelTex,emissive:0xffffff,emissiveIntensity:.14,side:T.DoubleSide,alphaTest:.22,roughness:.58});
 function commit(d,material,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));g.setAttribute('hospitalSurface',new T.Float32BufferAttribute(d.k,1));g.setIndex(d.index);g.computeVertexNormals();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,material);mesh.name=name;group.add(mesh);stats.triangles+=d.index.length/3;stats.batches++;}
 commit(meshData,mat,'福田院区 · 蝶形双楼、医技连廊与南门庭院');commit(signData,labelMat,'福田院区 · 楼名与门诊住院导视');
 stats.staticTriangles=stats.triangles;stats.staticBatches=stats.batches;
 return {group,stats,record,update:updateFence,setNight(on){night.value=on?1:0;labelMat.emissiveIntensity=on?1.0:.08;}};
};
})();
