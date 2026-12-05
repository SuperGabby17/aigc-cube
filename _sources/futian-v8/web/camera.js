(() => {
'use strict';
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), clamp=T.MathUtils.clamp, rad=T.MathUtils.degToRad, deg=T.MathUtils.radToDeg;
const ease=u=>u*u*u*(10-15*u+6*u*u);
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function inPoly(x,z,p){
 let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(((a[1]>z)!==(b[1]>z))&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;
}
window.makeMetricCamera=(camera,geo,street,far,moonDirection,skateCamera)=>{
 const landmark=geo.landmarks,pa=far.landmark||far.landmarks?.pingan;
 const targetKey=pa?.id||'way/535860513',tower=far.buildings.find(b=>b.id===targetKey)||far.buildings.find(b=>b.height>590);
 const extent=b=>{const xs=b.outer.map(p=>p[0]),zs=b.outer.map(p=>p[1]);return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};};
 const ext=extent(tower),px=(ext.x0+ext.x1)/2,pz=(ext.z0+ext.z1)/2;
 const buildingFor=key=>geo.buildings.find(b=>b.id===landmark[key].id);
 const civicBounds=extent(buildingFor('civic'));
 const roofAxis=(civicBounds.x0+civicBounds.x1)/2;
 const marks=[{key:'rongchao',label:'荣超大厦',x:landmark.rongchao.x,y:landmark.rongchao.height,z:landmark.rongchao.z,shot:1},
 {key:'youth',label:'少年宫',x:151,y:25,z:-76,shot:2},{key:'civic',label:'市民中心',x:roofAxis,y:66,z:landmark.civic.z,shot:3},
 {key:'pingan',label:'平安金融中心',x:px,y:tower.height,z:pz,shot:4}];
 const civic=buildingFor('civic'),parts=geo.parts.filter(b=>b.parentId===civic.id);
 const plinth=parts.find(p=>p.id==='relation/10837978'),wing=FutianCulturePlan.civicProfile(civicBounds.x0,civicBounds.x1);
 const streetLevel=1.79,bodyRadius=.48,tile=48;
 function nearRing(x,z,r,pad){
  if(!pad)return false;
  for(let i=0,j=r.length-1;i<r.length;j=i++){
   const a=r[i],b=r[j],dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
   const f=l?clamp(((x-a[0])*dx+(z-a[1])*dz)/l,0,1):0;
   if((x-a[0]-f*dx)**2+(z-a[1]-f*dz)**2<=pad*pad)return true;
  }return false;
 }
 function touches(s,x,z,pad){
  if(x<s.x0-pad||x>s.x1+pad||z<s.z0-pad||z>s.z1+pad)return false;
  if(!inPoly(x,z,s.o))return nearRing(x,z,s.o,pad);
  for(const h of s.holes)if(inPoly(x,z,h))return nearRing(x,z,h,pad);
  return true;
 }
 function buildIndex(night){
  const grid=new Map(),key=(x,z)=>Math.floor(x/tile)*65536+Math.floor(z/tile);
  const ring=(host,r)=>night&&host?r.map(([x,z])=>FutianLayout.localPoint(host,x,z)):r;
  function insert(host,b,lo,hi,roof=false,tower=false,roofWalk=false){
   const o=ring(host,b.outer),s={o,holes:(b.holes||[]).map(r=>ring(host,r)),lo,hi,roof,tower,roofWalk,terrace:b===plinth,...extent({outer:o})};
   for(let x=Math.floor((s.x0-3)/tile);x<=Math.floor((s.x1+3)/tile);x++)for(let z=Math.floor((s.z0-3)/tile);z<=Math.floor((s.z1+3)/tile);z++){
    const k=x*65536+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(s);
   }
  }
  function box(host,x0,x1,z0,z1,lo,hi){
   insert(host,{outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]},lo,hi);
  }
  for(const b of [...geo.buildings,...far.buildings]){
   if(b.id===civic.id)continue;
   if(b.id===FutianRongPlan.host.id){
    insert(b,b,9.90,b.height);FutianRongPlan.buildBounds(night,(shape,lo,hi)=>insert(null,shape,lo,hi));continue;
   }
   if(!FutianCulturePlan.bookBuilding(b)){
    const top=b.id==='way/559067036'?59.5:b.id==='way/559067029'?52:b.height;
    insert(b,b,b.minHeight||0,top||0);continue;
   }
   const court=FutianCulturePlan.court(b);
   insert(b,{outer:b.outer,holes:court?[court]:[]},b.minHeight||0,b.height,false,false,true);
   if(!court)continue;
   const north=b.id==='way/183019559',cx=north?350:346,cz=north?-123:-319;
   const minZ=north?-192:-401,maxZ=north?-52:-237;
   // The low parapet, skylights, planter walls and reading benches in the
   // Book City roof garden occupy the same coordinates as civic-culture.js.
   // The centre of the courtyard is open all the way down to the garden.
   const rim=s=>court.map(([x,z])=>[cx+(x-cx)*s,cz+(z-cz)*s]);
   insert(b,{outer:rim(1.04),holes:[rim(.985)]},9.35,11.1);
   for(const side of [-1,1]){
    const skyX=cx+side*22.9,bedX=cx+side*35.2,benchX=cx+side*13.6;
    box(b,skyX-3.32,skyX+3.32,minZ+3,maxZ-3,10.38,12.52);
    for(let z=minZ+6;z<maxZ-8;z+=15)if(inPoly(bedX+side*4.2,z-6,b.outer)&&inPoly(bedX+side*4.2,z+6,b.outer))
     box(b,bedX-4.1,bedX+4.1,z-6.35,z+6.35,10.02,10.42);
    for(let z=cz-52;z<=cz+52;z+=17.3)if(Math.abs(z-cz)>=17)box(b,benchX-.25,benchX+.25,z-1.41,z+1.41,10.06,10.59);
   }
  }
  // The civic relation is the roof's outline. Its survey parts, including
  // individual ground halls, courtyard holes and raised galleries, occupy
  // different vertical intervals beneath the curved wing.
  for(const b of parts){
   const roof=b.roofColor?.toLowerCase()==='#1860af',tower=['way/616988599','way/616988601'].includes(b.id);
   insert(civic,b,b.minHeight||0,tower?civic.height:b.height,roof,tower);
  }
  for(const b of window.FutianCivicWalkSolids||[])insert(civic,b,b.lo??0,b.hi);
  for(const s of window.FutianCivicAccess?.solids||[])box(null,s.minX,s.maxX,s.minZ,s.maxZ,s.lo,s.hi);
  for(const s of FutianCivicCourt.solids)insert(s.host?civic:null,s,s.lo,s.hi);
  for(const [x0,x1,z0,z1,y0,y1] of FutianCulturePlan.frontSolids||[])box(null,x0,x1,z0,z1,y0,y1);
  for(const s of [...FutianHospitalPlan.fenceSolids,FutianHospitalPlan.gatehouseSolid])insert(null,s,s.lo,s.hi);
  for(const {x,z} of street.mobility.ground.medians.poles)
   box(null,x-.14,x+.14,z-.14,z+.14,.16,8.79);
  for(const s of FutianKiosks.solids)insert(null,s,s.lo,s.hi);
  for(const s of street.mobility.tram.solids||[])insert(null,s,s.lo,s.hi);
  for(const s of FutianSummit.obstructions)box(null,s.minX,s.maxX,s.minZ,s.maxZ,s.lo,s.hi);
  return {at:(x,z)=>grid.get(key(x,z))||[],plinth:plinth?ring(civic,plinth.outer):[]};
 }
 const dayGrid=buildIndex(false),nightGrid=buildIndex(true),current=()=>FutianLayout.scale===1?dayGrid:nightGrid;
 function high(s,x){return s.roof?wing([x])+.65:s.hi;}
 function low(s,x){return s.roof?wing([x])-4.75:s.lo;}
 function blocked(x,z,bottom,top,pad=bodyRadius){
  return current().at(x,z).some(s=>top>low(s,x)+.01&&bottom<high(s,x)-.015&&touches(s,x,z,pad));
 }
 function decks(x,z){
  const bridge=window.FutianCivicAccess?.surfaceAt(x,z);
  const base=plinth&&inPoly(x,z,current().plinth)?plinth.height:0;
  let y=Math.max(base,Number.isFinite(bridge)?bridge:0,FutianRongPlan.floor(x,z));
  if(FutianSummit.onPlaza(x,z))y=Math.max(y,FutianSummit.pavingHeight(x,z));
  else if(z>65)y=Math.max(y,FutianSummit.accessHeight(x,z)??FutianSummit.slopeHeight(x,z)??(FutianSummit.terrain(x,z)-.30));
  for(const s of current().at(x,z))if(s.roofWalk&&touches(s,x,z,0))y=Math.max(y,s.hi+.035);
  return Math.max(y,FutianRoadSections.medianStepHeight(x,z));
 }
 let walkFloor=0,walkMode=false,jumpHeight=0,jumpSpeed=0;
 const gravity=14.5;
 function support(x,z,previous=walkFloor,maxStep=.38){
  if(FutianSummit.onPlanting(x,z)||FutianSummit.hitsRail(x,z))return null;
  const top=decks(x,z),fits=f=>!blocked(x,z,f+.16,f+streetLevel+.17);
  if(top>0&&Math.abs(top-previous)<=maxStep&&fits(top))return top;
  // A pedestrian below an elevated bridge stays on the street until a
  // connected ramp or stair approaches their current foot elevation.
  if(previous<=maxStep&&(top<.25||top>streetLevel+.55)&&fits(0))return 0;
  return null;
 }
 const clear=(x,z)=>support(x,z)!==null;
 function presentFloor(p){
  const top=decks(p.x,p.z),foot=p.y-streetLevel;
  if(top>.05&&Math.abs(foot-top)<Math.abs(foot))return top;
  return support(p.x,p.z,0,.38)??0;
 }
 let travel=null,index=0,screen=1,frame=1,yaw=0,pitch=0,fov=40,shift=0,wantYaw=0,wantPitch=0,wantFov=40;
 let chaseAngle=.66,chaseLift=2.9;
 let subject=null,followHeading=0,orbit=0,elevation=0,rangeScale=1,boomFraction=1,returnNotice=null;
 let mounted=false,lookYaw=0,lookPitch=0,lensScale=1;
 let avoidYaw=0,avoidGoal=0,nextSurvey=0;
 const followEye=V(0,0,0),focus=V(0,0,0),focusVector=V(0,0,0);
 const movingShot={p:followEye,at:focus,yaw:0,pitch:0,fov:54,shift:0,frame:0};
 const validPose=a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.z);
 // Fallback anchors for actors without an authored socket. Offsets are fractions
 // of the actor's bounds, measured upwards and along its native direction of travel.
 const mounts={
  person:[.85,.08,-.024],cycle:[.85,.12,-.062],car:[.74,.10,-.026],bus:[.72,.38,-.038],
  tram:[.70,.46,-.045],drone:[.31,.41,-.15],flyingCar:[.72,.16,-.075],
  airliner:[.40,.41,-.092],airship:[.68,.45,-.14],sweeper:[.75,.34,-.055]
 };
 function eyeHeading(a){
  if(Number.isFinite(a.eye?.yaw))return a.eye.yaw;
  return Math.hypot(a.dx||0,a.dz||0)>.0001?Math.atan2(a.dx,a.dz):followHeading;
 }
 function mountedView(a,dt){
  const mount=mounts[subject.kind]||mounts.person,bearing=eyeHeading(a);
  // Damp the viewing direction only. Position follows the eye or cockpit exactly,
  // even through a tight corner or at aircraft speed.
  followHeading+=angle(followHeading,bearing)*(1-Math.exp(-dt*9));
  if(validPose(a.eye))followEye.copy(a.eye);
  else {
   const nose=(a.length||1)*mount[1];
   followEye.set(a.x+Math.sin(bearing)*nose,a.y+(a.height||1)*mount[0],a.z+Math.cos(bearing)*nose);
  }
  const tilt=Number.isFinite(a.eye?.pitch)?a.eye.pitch:mount[2];
  movingShot.yaw=followHeading+Math.PI+lookYaw;
  movingShot.pitch=clamp(tilt+lookPitch,-1.27,1.24);
  movingShot.fov=clamp((screen<.8?78:66)*lensScale,46,96);
  return movingShot;
 }
 // Retract the boom before it crosses a wall or a hillside, leaving a small near-plane margin.
 function openBoom(x,y,z,ox,oy,oz,inside){
  const distance=Math.hypot(ox,oy,oz),steps=clamp(Math.ceil(distance/1.1),5,96);
  for(let i=1;i<=steps;i++){
   const f=i/steps,xx=x+ox*f,zz=z+oz*f,yy=y+oy*f;
   const solid=current().at(xx,zz).some(s=>!inside.includes(s)&&yy+.12>low(s,xx)&&yy-.12<high(s,xx)&&touches(s,xx,zz,.12));
   if(solid||(zz>65&&yy<decks(xx,zz)+.16))return Math.max(.01,(i-.85)/steps);
  }
  return 1;
 }
 function followView(a,dt){
  const k=1-Math.exp(-3.8*dt);
  if(Math.hypot(a.dx||0,a.dz||0)>.0001)followHeading+=angle(followHeading,Math.atan2(a.dx,a.dz))*k;
  const kind=subject.kind,air=kind==='airliner'||kind==='airship'||kind==='drone'||kind==='flyingCar';
  const height=Math.max(.32,a.height||1),width=Math.max(.3,a.width||1),length=Math.max(.3,a.length||1);
  const vf=screen<.78?59:50,tan=Math.tan(rad(vf*.5));
  // Use the projected width of the oriented body; a portrait phone viewing the tram
  // broadside needs more room than the same phone approaching its nose.
  const relative=Math.abs(Math.sin(orbit)),body=length*relative+width*Math.abs(Math.cos(orbit));
  const depth=(length*Math.abs(Math.cos(orbit))+width*relative)*.5;
  const boom=Math.max(2.4,height*.77/tan,depth+.5*body/(tan*Math.max(.34,screen)*.81),.82*length)*rangeScale;
  const up=clamp((air?.19:kind==='tram'?.33:kind==='person'?.19:.31)+elevation,-.20,.92);
  const az=followHeading+orbit,flat=boom*Math.cos(up),oy=Math.sin(up)*boom;
  focus.set(a.x,a.y+height*(kind==='person'?.57:.48),a.z);
  // Some walkable glass halls share their coarse exterior footprint with the subject.
  // Only ignore the containing volume, retaining adjacent walls, decks and other buildings.
  const inside=current().at(focus.x,focus.z).filter(s=>focus.y>low(s,focus.x)&&focus.y<high(s,focus.x)&&touches(s,focus.x,focus.z,0));
  const clearance=offset=>openBoom(focus.x,focus.y,focus.z,Math.sin(az+offset)*flat,oy,Math.cos(az+offset)*flat,inside);
  nextSurvey-=dt;
  if(nextSurvey<=0){
   nextSurvey=.22;let best=clearance(0);avoidGoal=0;
   if(best<.72)for(const bias of [-.78,.78,-1.57,1.57,Math.PI]){
    const available=clearance(bias)-.04*Math.abs(bias)-.035*Math.abs(angle(avoidYaw,bias));
    if(available>best+.04){avoidGoal=bias;best=available;}
   }
   if(!dt)avoidYaw=avoidGoal;
  }
  avoidYaw+=angle(avoidYaw,avoidGoal)*k;
  const ox=Math.sin(az+avoidYaw)*flat,oz=Math.cos(az+avoidYaw)*flat;
  const free=clearance(avoidYaw);
  boomFraction=Math.min(free,boomFraction+(1-boomFraction)*(1-Math.exp(-dt*4)));
  followEye.set(focus.x+ox*boomFraction,focus.y+oy*boomFraction,focus.z+oz*boomFraction);
  if(!air)followEye.y=Math.max(followEye.y,Math.min(decks(followEye.x,followEye.z),a.y+.6)+.24);
  focusVector.copy(focus).sub(followEye).normalize();
  movingShot.yaw=Math.atan2(-focusVector.x,-focusVector.z);movingShot.pitch=Math.asin(clamp(focusVector.y,-1,1));movingShot.fov=vf;
  return movingShot;
 }
 const animatedViews=new Set([5,38,39,44,45]);
 let lastShotId=-1,lastAspect=0,lastScale=0,lastShot;
 function descriptor(id){
  if(animatedViews.has(id))return buildShot(id);
  const scale=FutianLayout.scale;
  if(id!==lastShotId||screen!==lastAspect||scale!==lastScale){
   lastShot=buildShot(id);lastShotId=id;lastAspect=screen;lastScale=scale;
  }
  return lastShot;
 }
 function buildShot(id){
  if(id===0){
   // Look due south, with a level optical axis. Perspective shift gives the towers headroom.
   const aspect=Math.max(screen,1.84),eye=V(roofAxis,64,1370),points=marks.map(m=>V(m.x,m.y,m.z));
   const envelopes=[buildingFor('rongchao'),buildingFor('civic'),buildingFor('youth'),tower];
   const maxH=Math.max(...envelopes.flatMap(b=>b.outer.map(([x,z])=>Math.abs((x-eye.x)/(eye.z-z)))))*1.09;
   const upper=Math.max(...points.map(p=>(p.y-eye.y)/(eye.z-p.z)))*1.12;
   const lower=-.108;const tanHalf=Math.max((upper-lower)*.5,maxH/aspect);
   const center=(upper+lower)*.5;
   return {p:eye,yaw:0,pitch:0,fov:deg(2*Math.atan(tanHalf*aspect/screen)),shift:center/(tanHalf*aspect/screen),frame:1};
  }
  let p,at,vf;
  if((id>=46&&id<=49)||id===61||id===62){
   const P=FutianRongPlan.point,portrait=screen<.78;
   // The curbside view establishes the two banking signs and the door below
   // the LED. The following shots cross its threshold at pedestrian height.
   if(id===46){
    p=portrait?P(8.8,-49.5,2.18):P(9.6,-46.5,2.45);
    at=portrait?P(0,1.10,10.9):P(0,1.3,12.9);vf=portrait?67:54;
   }
   if(id===47){p=portrait?P(.35,.64,1.82):P(1.55,1.35,1.87);at=portrait?P(-1.45,12.4,2.38):P(-4.2,15.9,2.8);vf=portrait?77:72;}
   if(id===48){p=P(portrait?-.30:.80,10.25,1.83);at=P(portrait?.28:-.65,18.9,1.95);vf=portrait?67:69;}
   if(id===49){p=portrait?P(1,2.18,1.70):P(.20,3.65,1.70);at=portrait?P(3.03,6.75,1.24):P(2.93,6.90,1.27);vf=portrait?56:43;}
   if(id===61){p=P(portrait?6.8:8.4,14.05,1.76);at=P(21.25,14.0,portrait?3.75:3.65);vf=portrait?71:62;}
   if(id===62){p=P(portrait?-7.2:-8.4,12.15,1.82);at=P(-24.1,14.45,portrait?3.3:3.7);vf=portrait?73:66;}
  }
  if(id===1){p=V(2,6,23);at=V(-67,35,-59);vf=57;}
  if(id===2){p=V(192,8,-25);at=V(119,19,-100);vf=55;}
  if(id===3){p=V(333,23,-845);at=V(341,46,-549);vf=48;}
  if(id===4){p=V(px-240,125,pz+520);at=V(px,288,pz);vf=62;}
  if(id===45){
   const a=street.followCar(),portrait=Math.max(1,.86/screen);
   const angle=chaseAngle-.66,side=(4.45*Math.cos(angle)+4.1*Math.sin(angle))*portrait,lead=(4.1*Math.cos(angle)-4.45*Math.sin(angle))*portrait;
   p=V(a.x+a.dz*side+a.dx*lead,1.38+Math.max(-.45,chaseLift-2.9),a.z-a.dx*side+a.dz*lead);
   at=V(a.x+a.dx*.12,.80,a.z+a.dz*.12);vf=screen<.78?45:44;
  }
  if(id===5){
   const a=street.followCar(),c=a.camera,rot=chaseAngle-.66,tram=a.key==='tram';
   const radiusScale=screen<.78?(a.key==='tram'?1.50:1.34):1;
   const offset=tram?(screen<.78?-14:-21):c.side,along=tram?(screen<.78?28:22):c.back;
   const side=(offset*Math.cos(rot)+along*Math.sin(rot))*radiusScale;
   const lead=(along*Math.cos(rot)-offset*Math.sin(rot))*radiusScale,base=a.y||0;
   p=V(a.x+a.dz*side+a.dx*lead,base+(tram?11.4:c.lift)+chaseLift-2.9,a.z-a.dx*side+a.dz*lead);
   at=V(a.x,base+c.aimY,a.z);vf=tram?(screen<.78?63:50):a.key==='shuttle'&&screen<.78?61:51;
  }
  if(id===6){p=screen<.78?V(13,12,-156):V(20,11,-181);at=screen<.78?V(83,16,-246):V(99,17,-262);vf=screen<.78?67:51;}
  if(id===53){p=V(50.2,1.77,-.55);at=V(-78,7.4,-9.1);vf=60;}
  if(id===54){p=V(-3,15,-45);at=V(-8,1.8,-116);vf=52;}
  if(id===50){p=screen<.78?V(54.3,18,-193):V(49,14,-187.5);at=screen<.78?V(53.2,20.3,-237):V(55.8,20.2,-237);vf=screen<.78?62:47.5;}
  if(id===51){const s=FutianHospitalPlan.shots.boundary;p=V(...s.p);at=V(...s.at);vf=s.fov;}
  if(id===52){p=V(187,6,-19);at=V(123,13,-60);vf=screen<.78?63:52;}
  if(id===41){p=V(73,11,-194);at=screen<.78?V(75.6,21,-236):V(83,21,-241);vf=screen<.78?56:48;}
  if(id===40){p=V(276.7,2.4,-782.8);at=V(292.8,2.5,-758.6);vf=screen<.78?54:57;}
  if(id===42){p=V(321.8,5.4,-616.8);at=V(331.4,8.3,-594.1);vf=screen<.78?51:53;}
  if(id===9){p=V(-4,1.9,-108);at=V(-17.23,1.55,-116.6);vf=42;}
  if(id===8){p=V(-22.8,1.86,-93);at=V(-27.8,5.8,-162);vf=62;}
  if(id===7){p=V(13,21,-365);at=V(-81,90,-504);vf=64;}
  if(id===15){p=V(280,27,-47);at=V(351,11,-145);vf=54;}
  if(id===16){p=V(px-47,368,pz+195);at=V(px-4,386,pz+26);vf=56;}
  if(id===18){p=V(85,178,-1122);at=V(-85,219,-1352);vf=68;}
  if(id===19){p=V(58,129,3);at=V(-75,114,-269);vf=60;}
  if(id===20){p=V(653,131,-452);at=V(762,117,-720);vf=64;}
  if(id===22){p=V(321.8,12.45,-76.8);at=V(314.5,12.9,-102.5);vf=60;}
  if(id===23){p=V(448,2.1,-117.1);at=V(401,5.8,-118);vf=58;}
  if(id===26){
   p=V(roofAxis-12,143,1080);
   const horizontalAim=screen<.78?.84:.51;
   at=V(p.x+moonDirection.x*horizontalAim*1000,p.y+Math.max(.074,moonDirection.y*.70)*1000,p.z+moonDirection.z*1000);
   vf=23;
  }
  if(id===25){p=V(189,1.78,-135.6);at=V(150,6.1,-107);vf=62;}
  if(id===24){
   if(screen<.78){p=V(-22,77,49);at=V(-68,70,-49);vf=50;}
   else{p=V(-20,75,13);at=V(-69,70,-47);vf=38;}
  }
  if(id===28){
   const views=FutianHospitalPlan.shots,portrait=screen<.78,s=portrait?views.overviewPortrait:views.overview;
   p=V(...s.p);at=V(...s.at);
   vf=portrait?deg(2*Math.atan(Math.tan(rad(s.fov)*.5)*Math.max(1,.5/screen)))-9:s.fov;
  }
  if(id===30){p=V(890.5,2.35,-202);at=V(892,10,-145);vf=58;}
  if(id===29){const S=FutianSummit;p=V(S.x-4.2,S.upper+3.37,S.z-17.4);at=V(S.x,S.upper+4.80,S.z);vf=43;}
  if(id===32){const S=FutianSummit;p=V(S.x-11,S.upper+31,S.z-73);at=V(S.x,S.upper+1.0,S.z-7);vf=screen<.78?88:51;}
  if(id===33){const S=FutianSummit;p=V(S.x-34.1,S.upper+2.35,S.z-27);at=V(S.x-6.1,S.upper+2.4,S.z-2);vf=screen<.78?74:51;}
  if(id===31){const S=FutianSummit;p=V(S.x+1.85,S.upper+2.70,S.z+25.5);at=V(S.x,S.upper+2.79,S.z+15.7);vf=screen<.78?78:66;}
  if(id===21){p=V(365,136,720);at=V(360,97,500);vf=55;}
  if(id===17){p=V(158,212,-1685);at=V(94,86,-1401);vf=50;}
  if(id===14){p=V(207,4.7,-174);at=V(134,13,-121);vf=58;}
  if(id===10){
   if(screen<.78){p=V(-61,40,35);at=V(-67.5,41,-43.8);vf=deg(2*Math.atan(.39/screen))-9;}
   else{p=V(-39.5,37,-3);at=V(-64,42,-44);vf=42;}
  }
  if(id===11){p=V(184,26,-34);at=V(149,8,-79);vf=48;}
  if(id===12){p=V(232,20,-659);at=V(287,40,-602);vf=52;}
  if(id===27){
   // The north approach is the mapped pedestrian connection from Book City.
   // Its actual bridge surface climbs towards the bookshop's accessible roof.
   const z=-418.3,x=344.05+(345.23-344.05)*(z+468.61)/63.97;
   p=V(x,decks(x,z)+streetLevel,z);at=V(343.8,34,-540);
   vf=Math.max(68,deg(2*Math.atan(.55/Math.max(.34,screen))));
  }
  if(id===34){p=V(175.4,5.35,-112);at=V(167.3,.92,-122);vf=screen<.78?76:52;}
  if(id===35){p=V(303,6.2,-630.4);at=V(309,4.52,-614.8);vf=screen<.78?72:55;}
  if(id===36){p=V(-18,2.07,-149.4);at=V(-27.75,1.48,-154.25);vf=screen<.78?58:40;}
  if(id===37){p=V(350,44.2,-773);at=V(338,44.3,-751);vf=screen<.78?54:45;}
  if(id===43){p=screen<.78?V(317.9,2.46,-28):V(306.7,1.91,-33.1);at=screen<.78?V(313.7,2.45,-42):V(315.8,2.05,-41.5);vf=screen<.78?60:55;}
  if(id===38||id===39||id===44){const view=skateCamera(id===44?'book':id===39?'civic':'youth',screen);p=view.p.clone();at=view.at.clone();vf=view.fov-(screen<.78?9:0);}
  if(id===60){
   p=screen<.78?V(272.25,1.79,-753.85):V(270.65,1.94,-752.90);
   at=V(275.95,1.25,-756);vf=screen<.78?66:58;
  }
  if(id===13){p=V(px+85,545,pz+119);at=V(px,550,pz);vf=46;}
  const vec=at.clone().sub(p).normalize();
  return {p,yaw:Math.atan2(-vec.x,-vec.z),pitch:Math.asin(vec.y),fov:vf+(screen<.78&&id!==4?9:0),shift:0,frame:0};
 }
 const apply=()=>{
  camera.rotation.set(pitch,yaw,0,'YXZ');camera.fov=fov;camera.aspect=screen;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]+=shift;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld();
 };
 const pose=to=>{camera.position.copy(to.p);wantYaw=yaw=to.yaw;wantPitch=pitch=to.pitch;wantFov=fov=to.fov;shift=to.shift;frame=to.frame;apply();};
 const pathPoint=(tr,s)=>tr.a.clone().lerp(tr.b,s).addScaledVector(tr.side,Math.sin(s*Math.PI)**2);
 function makeFlight(to,velocity){
  const a=camera.position.clone(),b=to.p.clone(),length=a.distanceTo(b),duration=clamp(2.4+length/680,2.5,5.8);
  const v=V(b.z-a.z,0,-(b.x-a.x)).normalize().multiplyScalar(Math.min(65,length*.085));
  const tr={a,b,side:v,startYaw:yaw,startPitch:pitch,startFov:fov,startShift:shift,startFrame:frame,duration,elapsed:0,velocity};
  // Precompute a smooth clearance envelope from actual building footprints along this route.
  const samples=Math.max(100,Math.ceil(length/2.5)),bumps=[],ceilings=[];
  // Fly above intervening roofs. Only an overhang actually sheltering an
  // endpoint can require a low approach or departure.
  const overhead=new Set();
  for(const end of [a,b])for(const obstacle of current().at(end.x,end.z)){
   if(end.y+1<low(obstacle,end.x)&&touches(obstacle,end.x,end.z,1.35))overhead.add(obstacle);
  }
  for(let i=1;i<samples;i++){
   const u=i/samples,s=ease(u),p=pathPoint(tr,s);
   p.addScaledVector(velocity,duration*u*(1-u)**4);let required=0,ceiling=Infinity;
   for(const o of current().at(p.x,p.z)){
    // Aerial transits over the complete complex clear its roof. Flights wholly
    // beneath a roof may use the actual empty space between its columns.
    if(overhead.has(o)&&p.y+1<low(o,p.x)){
     if(touches(o,p.x,p.z,1.35))ceiling=Math.min(ceiling,low(o,p.x)-p.y-.8);
     continue;
    }
    // Maintain a normal eye height above walkable roofs and terraces. A
    // six-metre building standoff here could lift the lens into a lintel.
    if(touches(o,p.x,p.z,1.25))required=Math.max(required,high(o,p.x)+(o.terrace||o.roofWalk?1.2:6)-p.y);
   }
   const deck=decks(p.x,p.z);
   if(p.z>65&&deck>0)required=Math.max(required,deck+1.1-p.y);
   if(deck>0&&p.y>deck-1.4)required=Math.max(required,deck+.65-p.y);
   if(required>0)bumps.push([s,required]);
   if(Number.isFinite(ceiling))ceilings.push([s,ceiling]);}
  tr.bumps=bumps;tr.ceilings=ceilings;tr.ceilingBlend=clamp(9/Math.max(length,1),.008,.12);return tr;
 }
 let vel=V(0,0,0),prev=V(0,0,0);
 // Crossing this tower's envelope always follows the public doorway. On the
 // inside, a straight segment keeps the lens in the carpet's clear aisle.
 function lobbyLeg(to,previousVelocity){
  const P=FutianRongPlan,eye=camera.position,a=P.local(eye),b=P.local(to.p);
  const insideA=P.inLobby(eye),insideB=P.inLobby(to.p);
  const portalView=(u,v,enter)=>{
   const p=P.point(u,v,1.87),ahead=P.point(u,v+(enter?5:-5),1.95),dir=ahead.sub(p).normalize();
   return {p,yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(dir.y),fov:62,shift:0,frame:0};
  };
  const route=[];
  if(insideA!==insideB){
   if(insideB){
    if(a.v>-.1||a.v<-14||Math.abs(a.u)>3.2||eye.y>3.15)route.push(portalView(0,-7,true));
    route.push(portalView(0,.60,true));
   }else{
    if(a.v>3||Math.abs(a.u)>1.7)route.push(portalView(0,2.6,false));
    route.push(portalView(0,-6.80,false));
   }
  }
  route.push(to);
  const legs=[];
  let previous=eye;
  for(const stop of route){
   if(P.inLobby(previous)&&P.inLobby(stop.p)){
    const from=P.local(previous),dest=P.local(stop.p),turns=P.walkTurns(from,dest);
    for(let i=0;i<turns.length;i++){
     const t=turns[i],next=turns[i+1]||dest,node=portalView(t.u,t.v,true);
     const aim=P.point(next.u,next.v,1.90).sub(node.p);
     node.yaw=Math.atan2(-aim.x,-aim.z);legs.push(node);
    }
   }
   if(previous.distanceTo(stop.p)>.08||stop===to)legs.push(stop);
   previous=stop.p;
  }
  const next=()=>{
   const dest=legs.shift();
   const localA=P.local(camera.position),localB=P.local(dest.p);
   const near=camera.position.y<3.65&&dest.p.y<3.65&&Math.abs(localA.u)<P.right+.2&&Math.abs(localB.u)<P.right+.2&&
    localA.v>=-14&&localB.v>=-14&&localA.v<P.back&&localB.v<P.back;
   const tr=makeFlight(dest,near?V(0,0,0):previousVelocity);previousVelocity=V(0,0,0);
   if(near){tr.side.set(0,0,0);tr.bumps=[];tr.ceilings=[];tr.duration=clamp(.36+tr.a.distanceTo(tr.b)/6.8,.42,3.4);}
   tr.stop=dest;tr.next=legs.length?next:null;return tr;
  };
  return next();
 }
 // Join a distant aerial flight through the nearest open edge of the civic
 // roof. A single rise over the towers followed by a dive under the same roof
 // cannot pass through both halves of the complex without crossing the wing.
 function civicGateway(eye,other){
  if(eye.distanceToSquared(other)<40**2)return null;
  const roof=current().at(eye.x,eye.z).find(o=>o.roof&&eye.y+1<low(o,eye.x)&&touches(o,eye.x,eye.z,1.35));
  if(!roof||other.y+1<low(roof,other.x)&&touches(roof,other.x,other.z,1.35))return null;
  let best=null,limit=90;
  for(let i=0;i<24;i++){
   const dx=Math.sin(i*Math.PI/12),dz=Math.cos(i*Math.PI/12);
   for(let d=.65;d<limit;d+=.65){
    const x=eye.x+dx*d,z=eye.z+dz*d;
    if(blocked(x,z,eye.y-.28,eye.y+.28,.65))break;
    if(current().at(x,z).some(o=>high(o,x)>eye.y-.3&&touches(o,x,z,2.5)))continue;
    best=V(x,eye.y,z);limit=d;break;
   }
  }
  return best;
 }
 function civicFlight(to,velocity){
  const entry=civicGateway(to.p,camera.position),exit=civicGateway(camera.position,to.p);
  if(!entry&&!exit)return makeFlight(to,velocity);
  const stops=[exit,entry].filter(Boolean);
  function next(){
   const waypoint=stops.shift(),dest=descriptor(index);
   const shot=waypoint?{...dest,p:waypoint}:dest;
   const tr=makeFlight(shot,velocity);velocity=V(0,0,0);
   if(waypoint){tr.stop=shot;tr.next=next;}
   return tr;
  }
  return next();
 }
 function go(id,animate){subject=null;mounted=false;walkMode=false;index=id;if(id===45)street.selectFollowVehicle('taxi');if(id===5||id===45)street.followCar(true);const to=descriptor(id);
  if(!animate){travel=null;pose(to);prev.copy(camera.position);vel.set(0,0,0);return;}
  const velocity=travel?vel.clone().clampLength(0,100):V(0,0,0);
  travel=FutianRongPlan.inLobby(camera.position)||FutianRongPlan.inLobby(to.p)?lobbyLeg(to,velocity):civicFlight(to,velocity);prev.copy(camera.position);
 }
 function followTarget(handle,initialAzimuth){
  const a=handle?.read();
  if(!validPose(a))return false;
  const previousVelocity=travel||subject?vel.clone().clampLength(0,115):V(0,0,0);
  subject=handle;mounted=false;walkMode=false;
  followHeading=Math.atan2(a.dx??0,a.dz??1);
  orbit=angle(followHeading,initialAzimuth??Math.atan2(camera.position.x-a.x,camera.position.z-a.z));
  elevation=0;rangeScale=1;boomFraction=1;avoidYaw=avoidGoal=nextSurvey=0;
  const to=followView(a,0),distance=camera.position.distanceTo(to.p);
  travel=makeFlight(to,previousVelocity);
  travel.duration=clamp(.78+distance/255,.8,4.5);
  prev.copy(camera.position);
  return true;
 }
 function firstPerson(handle){
  const a=handle?.read();
  if(!validPose(a))return false;
  subject=handle;mounted=true;walkMode=false;
  followHeading=eyeHeading(a);lookYaw=lookPitch=0;lensScale=1;
  const to=mountedView(a,0),distance=camera.position.distanceTo(to.p);
  // A picked actor is already in sight. Approach along that sightline, ending at
  // the live socket, without an orbit arc or a clearance hump at street level.
  travel={mount:true,a:camera.position.clone(),startYaw:yaw,startPitch:pitch,startFov:fov,
   startShift:shift,startFrame:frame,elapsed:0,duration:clamp(.56+distance/360,.56,1.7),
   yawTurn:angle(yaw,to.yaw)-(to.yaw-yaw)};
  prev.copy(camera.position);return true;
 }
 function advance(dt,walk){
  let tracked=null;
  if(subject){
   const a=subject.read();
   if(validPose(a))tracked=mounted?mountedView(a,dt):followView(a,dt);
   else{const oldTarget=subject;go(index,true);returnNotice?.(oldTarget);}
  }
  if(travel?.mount&&tracked){
   const tr=travel,u=Math.min(1,(tr.elapsed+=dt)/tr.duration),s=ease(u);
   camera.position.lerpVectors(tr.a,tracked.p,s);
   yaw=T.MathUtils.lerp(tr.startYaw,tracked.yaw+tr.yawTurn,s);
   pitch=T.MathUtils.lerp(tr.startPitch,tracked.pitch,s);fov=T.MathUtils.lerp(tr.startFov,tracked.fov,s);
   shift=T.MathUtils.lerp(tr.startShift,0,s);frame=T.MathUtils.lerp(tr.startFrame,0,s);
   if(u>=1){pose(tracked);travel=null;}
  }else if(travel){
   const tr=travel;tr.elapsed+=dt;const u=Math.min(1,tr.elapsed/tr.duration),s=ease(u),to=tracked||tr.walkTo||tr.stop||descriptor(index),p=pathPoint(tr,s);
   let y=0;for(const [mid,h] of tr.bumps){const spread=Math.min(.215,mid,1-mid);const offset=Math.abs(s-mid)/spread;if(offset<1)y=Math.max(y,h*(.5+.5*Math.cos(offset*Math.PI)));}
   // An adjacent obstacle's clearance curve must stay under a nearer
   // overhang or a public bridge while the camera is passing below it.
   let room=y;
   if(y>0)for(const [mid,h] of tr.ceilings){
    const span=Math.abs(s-mid)/tr.ceilingBlend;
    if(span<1&&y>h)room=Math.min(room,h+(y-h)*ease(span));
   }
   p.y+=room;p.addScaledVector(tr.velocity,tr.duration*u*Math.pow(1-u,4));p.addScaledVector(to.p.clone().sub(tr.b),s);
   camera.position.copy(p);
   let aimYaw=to.yaw,aimPitch=to.pitch;
   if(tracked){
    focusVector.copy(tracked.at).sub(p).normalize();
    aimYaw=Math.atan2(-focusVector.x,-focusVector.z);aimPitch=Math.asin(clamp(focusVector.y,-1,1));
   }
   yaw=tr.startYaw+angle(tr.startYaw,aimYaw)*s;pitch=T.MathUtils.lerp(tr.startPitch,aimPitch,s);
   fov=T.MathUtils.lerp(tr.startFov,to.fov,s);shift=T.MathUtils.lerp(tr.startShift,to.shift,s);frame=T.MathUtils.lerp(tr.startFrame,to.frame,s);
   if(u>=1){pose(to);travel=tr.next?tr.next():null;}
  }else if(tracked){pose(tracked);}
  else if(animatedViews.has(index)&&!walk){pose(descriptor(index));}
  else{const k=1-Math.exp(-dt*18);yaw+=(wantYaw-yaw)*k;pitch+=(wantPitch-pitch)*k;fov+=(wantFov-fov)*k;}
  if(dt>0)vel.copy(camera.position).sub(prev).multiplyScalar(1/dt);prev.copy(camera.position);apply();
 }
 function stroll(){
  if(subject){subject=null;mounted=false;travel=null;}
  jumpHeight=jumpSpeed=0;
  walkMode=true;
  if([21,28,29,30,31,32,33].includes(index)){
   const targetId=index===28?30:[21,32].includes(index)?29:index;
   const shot=descriptor(targetId),p=shot.p.clone();
   if(index===33){p.set(FutianSummit.x-28,FutianSummit.upper,FutianSummit.z-18);}
   walkFloor=decks(p.x,p.z);p.y=walkFloor+streetLevel;
   const target={...shot,p,fov:58};
   if(travel||camera.position.distanceTo(p)>.12){travel=makeFlight(target,V(0,0,0));travel.walkTo=target;prev.copy(camera.position);}
   return;
  }
  if(index===3||index===12||index===27){
   const rear=index===27;
   const x=rear?descriptor(27).p.x:340.53,z=rear?-418.3:-690.0;
   walkFloor=decks(x,z);
   const target=rear?descriptor(27):{p:V(x,walkFloor+streetLevel,z),yaw:Math.PI,pitch:rad(12),fov:64,shift:0,frame:0};
   if(travel||camera.position.distanceTo(target.p)>.6){travel=makeFlight(target,V(0,0,0));travel.walkTo=target;prev.copy(camera.position);}
   return;
  }
  const p=camera.position;
  walkFloor=presentFloor(p);
  // A tracking shot can place the lens just above a planter or a bench. Start
  // the walk on the adjacent clear paving at its actual level.
  if(support(p.x,p.z,walkFloor)===null){
   for(let d=.42;d<4;d+=.42)for(let i=0;i<16;i++){
    const x=p.x+d*Math.sin(i*Math.PI/8),z=p.z+d*Math.cos(i*Math.PI/8),y=support(x,z,walkFloor);
    if(y===null)continue;
    const dest=V(x,y+streetLevel,z),samples=Math.ceil(d/.20);
    let open=true;
    for(let k=1;k<=samples&&open;k++){
     const q=p.clone().lerp(dest,k/samples);
     open=!blocked(q.x,q.z,q.y-.18,q.y+.18,.22);
    }
    if(!open)continue;
    const target={p:dest,yaw,pitch,fov,shift:0,frame:0},tr=makeFlight(target,V(0,0,0));
    tr.side.set(0,0,0);tr.bumps=[];tr.ceilings=[];tr.duration=.55;tr.walkTo=target;travel=tr;walkFloor=y;prev.copy(p);return;
   }
  }
 }
 function jump(){
  if(!walkMode||travel||subject||jumpHeight>0||jumpSpeed!==0)return false;
  jumpSpeed=4.6;
  return true;
 }
 function land(){
  if(walkMode&&!travel&&!subject)camera.position.y-=jumpHeight;
  jumpHeight=jumpSpeed=0;
 }
 function strideFloor(x,z){
  const floor=support(x,z);
  if(floor!==null&&jumpHeight>0&&blocked(x,z,floor+.16,floor+streetLevel+.17+jumpHeight))return null;
  return floor;
 }
 function advanceJump(dt,baseEye){
  const p=camera.position;
  let ceiling=Infinity;
  if(jumpSpeed>0){
   const head=baseEye+.17;
   for(const solid of current().at(p.x,p.z)){
    const underside=low(solid,p.x);
    if(underside>=head-.02&&underside-head<ceiling&&touches(solid,p.x,p.z,bodyRadius))
     ceiling=Math.max(0,underside-head);
   }
  }
  // An analytic arc gives the same takeoff and landing on 30/60/120 Hz displays.
  // If the head strikes a soffit, spend the remaining frame falling from it.
  const upTime=clamp(jumpSpeed/gravity,0,dt);
  if(upTime>0&&jumpHeight+upTime*(jumpSpeed-.5*gravity*upTime)>=ceiling){
   const distance=Math.max(0,ceiling-jumpHeight);
   dt-=Math.min(dt,2*distance/(jumpSpeed+Math.sqrt(Math.max(0,jumpSpeed*jumpSpeed-2*gravity*distance))));
   jumpHeight=ceiling;jumpSpeed=0;
  }
  jumpHeight+=dt*(jumpSpeed-.5*gravity*dt);jumpSpeed-=gravity*dt;
  if(jumpHeight<=0&&jumpSpeed<=0)jumpHeight=jumpSpeed=0;
 }
 function step(dx,dz,dt){
  const p=camera.position;
  if(!walkMode){walkMode=true;walkFloor=presentFloor(p);}
  const fromFloor=walkFloor,baseEye=p.y-jumpHeight;
  const count=Math.ceil(Math.hypot(dx,dz)/.22);
  for(let i=0;i<count;i++){
   const x=p.x+dx/count,z=p.z+dz/count,both=strideFloor(x,z);
   if(both!==null){p.x=x;p.z=z;walkFloor=both;continue;}
   const east=strideFloor(x,p.z);
   if(east!==null){p.x=x;walkFloor=east;}
   const north=strideFloor(p.x,z);
   if(north!==null){p.z=z;walkFloor=north;}
  }
  const groundedEye=walkFloor+streetLevel+(baseEye-fromFloor-streetLevel)*Math.exp(-6*dt);
  if(jumpSpeed!==0||jumpHeight>0)advanceJump(dt,groundedEye);
  p.y=groundedEye+jumpHeight;
 }
 return {go,advance,stroll,clear,marks,px,pz,followTarget,firstPerson,get isFirstPerson(){return mounted;},get following(){return subject;},set onFollowEnd(fn){returnNotice=fn;},
 step,jump,land,get jumpHeight(){return walkMode&&!travel&&!subject?jumpHeight:0;},
 aimWalk(heading,tilt){
  if(!walkMode||travel||subject)return;
  wantYaw=yaw+angle(yaw,heading);wantPitch=clamp(tilt,-1.35,1.31);
 },
 surfaceAt:decks,canStand:(x,z,floor=0)=>support(x,z,floor)!==null,
 resize(aspect){const rotated=Math.abs(screen-aspect)>.001;screen=aspect;if(!subject&&!travel&&!walkMode&&(rotated||index===0)&&[0,2,6,10,26,27,28,29,30,31,32,33,34,35,36,37,38,39,46,47,48,49,50,51,52,53,54,60,61,62].includes(index))pose(descriptor(index));else apply();},
 look(dx,dy,walking){if(travel)return;
  if(mounted){lookYaw=clamp(lookYaw-dx*.0042,-2.12,2.12);lookPitch=clamp(lookPitch-dy*.0035,-1.16,1.18);return;}
  if(subject){orbit-=dx*.006;elevation=clamp(elevation+dy*.003,-.35,.66);return;}
  if((index===5||index===45)&&!walking){chaseAngle-=dx*.006;chaseLift=clamp(chaseLift+dy*.016,.75,6);return;}
  wantYaw-=dx*.0035;wantPitch=clamp(wantPitch+(walking?-dy:dy)*.0032,-1.35,1.31);},
 zoom(mult){if(travel)return;if(mounted)lensScale=clamp(lensScale*mult,.6,1.47);else if(subject)rangeScale=clamp(rangeScale*mult,.72,2.5);else wantFov=clamp(wantFov*mult,25,146);},
 get yaw(){return yaw;},get pitch(){return pitch;},get fov(){return fov;},get frame(){return frame;},get travelling(){return !!travel;},get index(){return index;},get motion(){return Math.abs(wantYaw-yaw)+Math.abs(wantPitch-pitch)+Math.abs(wantFov-fov)*.02>.0001;}
 };
};
})();
