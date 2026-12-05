// Book City garden types and roof-axis daylighting follow the Shenzhen Gazetteer.
// Dimensions within the mapped roof outlines are photographic approximations.
(() => {
 'use strict';
 const T=THREE, north='way/183019559', middle='way/183019558', south='way/183019557';
 const bookBuilding=b=>[north,middle,south].includes(b.id);
 const tau=Math.PI*2;
 function court(b){
  if(b.id===south)return [[332,-333],[360,-333],[360,-305],[332,-305]];
  if(b.id===north)return Array.from({length:40},(_,i)=>[350+15*Math.cos(i*tau/40),-123+15*Math.sin(i*tau/40)]);
  return null;
 }
 function civicProfile(lo,hi){
  const knots=[[0,38.7],[.065,32],[.15,30.8],[.215,32],[.3,38.5],[.38,50.4],[.5,66]];
  const gradients=knots.map((_,i)=>{const a=knots[Math.max(0,i-1)],b=knots[Math.min(knots.length-1,i+1)];return i===knots.length-1?0:(b[1]-a[1])/(b[0]-a[0]);});
  return ([x])=>{
   const u=Math.max(0,Math.min(x-lo,hi-x)/(hi-lo));
   for(let i=1;i<knots.length;i++){
    const [a,ha]=knots[i-1],[b,hb]=knots[i];if(u>b)continue;
    const d=b-a,t=(u-a)/d,t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*ha+(t3-2*t2+t)*d*gradients[i-1]+(3*t2-2*t3)*hb+(t3-t2)*d*gradients[i];
   }
   return 66;
  };
 }
 const plazaTower=b=>/^way\/78153698[789]$|^way\/78153699[012]$/.test(b.id);
 window.FutianCulturePlan={civicProfile,bookBuilding,court,plazaTower};
 const rgb=new T.Color();
 class Batch {
  constructor(){this.points=[];this.colors=[];this.index=[];}
  face(points,tint){
   rgb.set(tint);const start=this.points.length/3;
   for(const p of points){this.points.push(...p);this.colors.push(rgb.r,rgb.g,rgb.b);}
   for(let j=1;j<points.length-1;j++)this.index.push(start,start+j,start+j+1);
  }
  mesh(mat,name){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
   g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.name=name;return m;
  }
 }
 function rect(batch,x0,x1,z0,z1,y,c){batch.face([[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]],c);}
 function box(batch,x,y,z,w,h,d,c){
  const a=x-w/2,b=x+w/2,k=z-d/2,l=z+d/2,t=y+h;
  rect(batch,a,b,k,l,t,c);
  const points=[[a,k],[a,l],[b,l],[b,k]];
  for(let i=0;i<4;i++){const p=points[i],q=points[(i+1)%4];batch.face([[p[0],y,p[1]],[q[0],y,q[1]],[q[0],t,q[1]],[p[0],t,p[1]]],c);}
 }
 function inside(x,z,r){
  let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[j],[c,d]=r[i];if((d>z)!==(b>z)&&x<(a-c)*(z-d)/(b-d)+c)yes=!yes;}return yes;
 }
 function crossings(r,x){
  const z=[];for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[j],b=r[i];if((a[0]<=x&&x<b[0])||(b[0]<=x&&x<a[0]))z.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));}return z;
 }
 window.makeCivicCulture=(scene,geo)=>{
  const group=new T.Group();group.name='市民中心与深圳书城中心城 · 建筑细部及夜景';scene.add(group);
  const solidMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lampMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const lightState={value:0};
  const atriumGlass=new T.MeshStandardMaterial({vertexColors:true,metalness:.46,roughness:.19,side:T.DoubleSide});
  atriumGlass.onBeforeCompile=shader=>{
   shader.uniforms.bookNight=lightState;
   shader.vertexShader='varying vec3 bookPosition;varying vec3 bookWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbookPosition=position;bookWorld=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader='varying vec3 bookPosition;varying vec3 bookWorld;uniform float bookNight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    // A virtual ceiling sits below the glass. Its independent parallax lets
    // reflected sky, mullions and the warm gallery below read as separate layers.
    vec3 look=normalize(cameraPosition-bookWorld);
    vec2 ceilPt=bookPosition.xz-look.xz*(2.8/max(.25,abs(look.y)));
    vec2 cell=ceilPt*vec2(.44,.27),w=max(fwidth(cell),vec2(.008));
    vec2 joint=1.-smoothstep(vec2(.018)-w,vec2(.038)+w,abs(fract(cell)-.5));
    float shade=.76+.22*sin(floor(cell.y)*1.73+floor(cell.x)*3.51);
    float light=.10+.21*shade+.26*(1.-smoothstep(.03,.19,abs(fract(cell.x*.31)-.5)));
    totalEmissiveRadiance+=bookNight*(1.-.55*max(joint.x,joint.y))*(vec3(.80,.50,.24)*light+vec3(.016,.045,.06));
   `);
  };
  const nightOnly=[],mounted=[],signMaterials=[];
  const stats={bookCourts:0,skylightBays:0,roofGardenBeds:0,plazaLuminaires:0,plazaGlassTowers:geo.buildings.filter(plazaTower).length,eaveLength:0,additionalPointLights:0};
  function host(b){
   const pivot=new T.Group();group.add(pivot);
   const [cx,cz]=FutianLayout.center(b);mounted.push({pivot,cx,cz,factor:FutianLayout.buildingFactor(b)});return pivot;
  }
  function add(host,data,mat,name,night=false){
   if(!data.index.length)return;
   const mesh=data.mesh(mat,name);host.add(mesh);if(night)nightOnly.push(mesh);return mesh;
  }
  const civic=geo.buildings.find(b=>b.id===geo.landmarks.civic.id),pivot=host(civic);
  const gold=new Batch(),blue=new Batch(),metal=new Batch(),plaza=new Batch(),pavement=new Batch();
  const civicParts=geo.parts.filter(p=>p.parentId===civic.id);
  const sheets=civicParts.filter(p=>p.roofColor?.toLowerCase()==='#1860af'),wings=sheets.map(p=>p.outer);
  const xs=civic.outer.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs),roof=civicProfile(x0,x1);
  // Intersect the mapped roof, which has an inset south entrance. At the two
  // corners one short return follows the setback, preserving a continuous fascia.
  function eaves(x){const cuts=wings.flatMap(r=>crossings(r,x));return [Math.min(...cuts),Math.max(...cuts)];}
  const trace=[x0+.06,...wings.flatMap(r=>r.map(p=>p[0])).filter(x=>x>x0+.06&&x<x1-.06),x1-.06];
  for(let x=x0+2;x<x1-2;x+=3)trace.push(x);const slices=[...new Set(trace)].sort((a,b)=>a-b);
  for(const side of [-1,1]){
   let prev;
   for(const x of slices){
    const z=eaves(x)[side<0?0:1];if(!Number.isFinite(z))continue;
    const now=[x,z];
    if(prev){
     const dz=z-prev[1],dx=x-prev[0],l=Math.hypot(dx,dz),nx=-side*dz/l,nz=side*dx/l;
     const v=(p,spread,h)=>[p[0]+nx*spread,roof(p)+h,p[1]+nz*spread];
     const band=(batch,n1,h1,n2,h2,color)=>batch.face([v(prev,n1,h1),v(now,n1,h1),v(now,n2,h2),v(prev,n2,h2)],color);
     band(metal,.83,.26,.83,-1.45,'#8f9697');
     band(blue,-4.1,.65,-.08,.46,'#3f81b2');
     band(gold,.87,.12,.87,-.76,'#ffdeb1');
     band(gold,.87,-.76,.23,-1.08,'#ddab73');
     // A cooler folded drip sill separates the luminous edge from the steel soffit.
     band(blue,.88,-1.10,.36,-1.45,'#417292');stats.eaveLength+=l;
    }prev=now;
   }
  }
  // Cross ribs follow the uninterrupted sheet intervals. This preserves the
  // light wells and tower cut-outs instead of drawing trim through open air.
  const bearingParts=civicParts.filter(p=>p.height>=10&&p.height<=19&&(p.minHeight||0)<.1&&p.roofShape!=='skillion');
  function intervals(x){
    const spans=[];
    for(const part of sheets){
      const points=[part.outer,...(part.holes||[])].flatMap(r=>crossings(r,x)).sort((a,b)=>a-b);
      for(let i=1;i<points.length;i+=2)spans.push([points[i-1],points[i]]);
    }
    spans.sort((a,b)=>a[0]-b[0]);const united=[];
    for(const span of spans){const prev=united.at(-1);if(prev&&span[0]<prev[1]+.055)prev[1]=Math.max(prev[1],span[1]);else united.push(span);}
    return united;
  }
  for(let x=x0+12.5;x<x1-8;x+=12.5){
    const soffitY=roof([x])-1.32;
    for(const [from,to] of intervals(x)){
      if(to-from<5)continue;
      const start=from+.55,end=to-.55,z=(start+end)/2,d=end-start;
      box(metal,x,soffitY-.54,z,.19,.57,d,'#8c999d');
      box(metal,x,soffitY-.64,z,.41,.10,d,'#a8b1b1');
    }
  }
  for(const x of [142,211,470,544])for(const z of [-582,-530]){
    const host=bearingParts.find(p=>inside(x,z,p.outer)&&!(p.holes||[]).some(h=>inside(x,z,h)));
    if(!host||!intervals(x).some(([a,b])=>z>a+2&&z<b-2))continue;
    const base=host.height,top=roof([x])-1.29;
    box(metal,x,base,z,1.86,.34,1.86,'#929a99');
    box(metal,x,base+.34,z,.82,top-base-.64,.82,'#a6afaF');
    box(metal,x,top-.32,z,1.64,.35,1.64,'#69767a');
  }
  add(pivot,metal,solidMat,'市民中心 · 双翼折边、屋盖横肋与支座');add(pivot,blue,lampMat,'屋脊蓝灰洗墙光',true);add(pivot,gold,lampMat,'双翼南北通长暖白檐灯',true);
  // Plaza fixture placement follows walkable mapped paths on the civic park.
  const park=geo.areas.find(a=>a.id==='way/183106115');
  function groundLamp(x,z){
   const n=10,ring=(r,y)=>Array.from({length:n},(_,i)=>[x+Math.cos(i*tau/n)*r,y,z+Math.sin(i*tau/n)*r]);
   pavement.face(ring(.36,.149),'#757b7b');pavement.face(ring(.275,.15),'#b8b9af');
   plaza.face(ring(.235,.158),'#ffdbaf');stats.plazaLuminaires++;
  }
  const plazas=[];
  if(park)for(const way of geo.paths){
   if(!['pedestrian','footway','path'].includes(way.cls||way.highway||way.kind))continue;
   let next=8;
   for(let j=1;j<way.points.length;j++){const a=way.points[j-1],b=way.points[j],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.1)continue;
    for(;next<=l;next+=17){const x=a[0]+dx/l*next+dz/l*1.21,z=a[1]+dz/l*next-dx/l*1.21;if(!inside(x,z,park.outer)||plazas.some(p=>Math.hypot(x-p[0],z-p[1])<9))continue;plazas.push([x,z]);groundLamp(x,z);}next-=l;
   }
  }
  add(group,pavement,solidMat,'市民广场 · 钢制埋地灯');add(group,plaza,lampMat,'市民广场 · 步行线地灯',true);
  const gardens=window.makeBookGardens(group,geo);
  const bookMeshes=geo.buildings.filter(bookBuilding);
  for(const b of bookMeshes){
   const h=host(b),skin=new Batch(),glass=new Batch(),glow=new Batch(),yc=10.035;
   if(b.id===middle){
    // A publicly traversable roof is continuous over the elevated link.
    rect(skin,335,359,-233.1,-195.2,yc,'#a6a197');
    for(let z=-229;z<-195;z+=4.1)rect(skin,335,359,z,z+.055,yc+.015,'#737974');
    add(h,skin,solidMat,'书城生态长廊 · 跨街平台');continue;
   }
   const ring=court(b),northHall=b.id===north,cz=northHall?-123:-319,cx=northHall?350:346,minZ=northHall?-192:-401,maxZ=northHall?-52:-237;
   stats.bookCourts++;
   // Chamfered parapet, inner balcony and a ring of warm sconces frame the open court.
   for(let i=0;i<ring.length;i++){
    const a=ring[i],q=ring[(i+1)%ring.length],n=(p,s,y)=>[cx+(p[0]-cx)*s,y,cz+(p[1]-cz)*s];
    skin.face([n(a,1.019,10),n(q,1.019,10),n(q,1.019,11.1),n(a,1.019,11.1)],'#c8c5b7');
    skin.face([n(a,.985,11.1),n(q,.985,11.1),n(q,1.04,11.1),n(a,1.04,11.1)],'#dfdacb');
    skin.face([n(a,.985,11.1),n(q,.985,11.1),n(q,.985,9.35),n(a,.985,9.35)],'#a0a39c');
    skin.face([n(a,.92,4.9),n(q,.92,4.9),n(q,1.007,4.9),n(a,1.007,4.9)],'#b9bdb2');
    glass.face([n(a,.976,1),n(q,.976,1),n(q,.976,4.62),n(a,.976,4.62)],'#90a8a4');
    glass.face([n(a,.977,5.12),n(q,.977,5.12),n(q,.977,9.3),n(a,.977,9.3)],'#94aaa8');
    glow.face([n(a,.981,10.4),n(q,.981,10.4),n(q,.981,10.14),n(a,.981,10.14)],'#ffd99e');
   }
   const garden=gardens.roof(h,b,cx,cz);
   for(const side of [-1,1]){
    // Long pitched strip skylights flank the promenade. Split framing preserves
    // each glass bay and reveals internal mullions below the ridge at night.
    const x=cx+side*22.9,st=minZ+3,en=maxZ-3,count=Math.ceil((en-st)/7.4),bay=(en-st)/count;
    for(let j=0;j<count;j++){
     const z=st+j*bay,z2=z+bay-.12,w=3.32;
     glass.face([[x-w,10.4,z],[x-w,10.4,z2],[x,12.48,z2],[x,12.48,z]],j%3?'#708d91':'#8b9ea1');
     glass.face([[x,12.48,z],[x,12.48,z2],[x+w,10.4,z2],[x+w,10.4,z]],j%4?'#58767c':'#788b87');
     for(const n of [-1,1]){
      skin.face([[x,12.51,z],[x,12.51,z+.13],[x+n*w,10.45,z+.13],[x+n*w,10.45,z]],'#aeb6ae');
      glow.face([[x+n*(w-.22),10.58,z+.21],[x+n*(w-.22),10.58,z2-.1],[x+n*(w-.43),10.71,z2-.1],[x+n*(w-.43),10.71,z+.21]],'#e0bd88');
     }stats.skylightBays++;
    }
    for(let z=minZ+4;z<maxZ-4;z+=1.85){
     const nearCourt=Math.abs(z-cz)<(northHall?17:16);
     if(!nearCourt)rect(skin,cx-11.6,cx+11.6,z,z+.041,yc+.014,'#717974');
    }
    const bedX=cx+side*35.2;
    for(let z=minZ+6;z<maxZ-8;z+=15){
     if(!inside(bedX+side*4.2,z-6,b.outer)||!inside(bedX+side*4.2,z+6,b.outer))continue;
     box(skin,bedX,yc,z,8.2,.34,12.7,'#899187');
     gardens.roofBed(garden,bedX,10.42,z,stats.roofGardenBeds++);
    }
    // Reading benches line the garden edge, with clear circulation toward the courts.
    for(let z=cz-52;z<=cz+52;z+=17.3){
     if(Math.abs(z-cz)<17)continue;
     const x=cx+side*13.6;
     for(let k=0;k<4;k++)box(skin,x+k*.12-.18,10.49,z,.095,.10,2.82,'#917e68');
     for(const dz of [-.94,.94])box(skin,x,10.06,z+dz,.45,.42,.16,'#67746f');
     box(skin,x+side*1.1,10.06,z+2.9,.21,.87,.22,'#5d6864');
     box(glow,x+side*1.1,10.78,z+2.9,.225,.12,.235,'#e7c7a1');
    }
   }
   const zoneLo=cz-(northHall?16:15),zoneHi=cz+(northHall?16:15);
   for(const [a,z] of [[minZ,zoneLo],[zoneHi,maxZ]])rect(skin,cx-11.6,cx+11.6,a,z,yc,'#b3aa97');
   if(northHall){
    const z=-93,x=299.8,sign=document.createElement('canvas');sign.width=768;sign.height=128;
    const ctx=sign.getContext('2d');ctx.fillStyle='#f7dfac';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='600 73px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillText('深圳书城 · 中心城',384,64);
    const tex=new T.CanvasTexture(sign);tex.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false});
    const letters=new T.Mesh(new T.PlaneGeometry(22.8,3.8),mat);letters.name='深圳书城中心城 · 东侧檐口标识';
    letters.rotation.y=-Math.PI/2;letters.position.set(x-1.52,7.83,z);h.add(letters);signMaterials.push(mat);
    box(skin,x-.69,5.83,z,1.52,3.92,24,'#524e42');
   }
   add(h,skin,solidMat,northHall?'中心书城北区 · 圆庭与纵向采光带':'中心书城南区 · 方庭与生态长廊');
   add(h,glass,atriumGlass,'中心书城 · 夹层书廊和纵向天窗玻璃');
   add(h,glow,lampMat,'书城 · 庭院檐槽与书廊灯带',true);
  }
  gardens.finish();stats.planting=gardens.stats;
  const northFront=makeBookFront(group);FutianCulturePlan.frontSolids=northFront.solids;
  function setNight(on){
   for(const m of nightOnly)m.visible=on;
   lightState.value=on?1:0;
   gardens.setNight(on);northFront.setNight(on);
   for(const m of signMaterials)m.color.setScalar(on?1:.60);
   for(const {pivot,cx,cz,factor} of mounted){const s=on?factor:1;pivot.scale.set(s,1,s);pivot.position.set((1-s)*cx,0,(1-s)*cz);}
  }
  stats.eaveLength=Math.round(stats.eaveLength);
  return {group,setNight,update(cam,q,t){gardens.update(cam,q);northFront.update(cam,t);},stats};
 };
})();
