// South civic terrace and the two rain gardens of the public central axis.
// Landscape positions, fixtures and the entrances below are visual reconstructions.
(()=>{
 'use strict';
 const T=THREE,TAU=Math.PI*2,night={value:1};
 const centers=[[297,-765],[382,-768]];
 const beds=[[275,-619],[330.2,-606.4],[358,-608],[409,-620]];
 const square=[[262.1,-841.0],[264.3,-678.6],[416.2,-680.8],[414.0,-843.2]];
 const porches=[[289.16,-597.0],[395.04,-598.3]];
 const axisFirstZ=-830,axisPitch=24,axisRows=7,axisX=340,axisHalfWidth=13;
 const solids=[],fixtures=[],lightSites=[],uplights=[];
 const hash=(x,z)=>{let n=Math.imul(x+991,1597334677)^Math.imul(z+413,3812015801);return ((n^(n>>>13))>>>0)/4294967296;};
 let seed=47312;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const rgb=new T.Color();
 const stoneGLSL=`
 struct CivicFinish{vec3 color;float wet;float rough;};
 float civicLine(float d,float w,float aa){return 1.-smoothstep(max(0.,w-aa),w+aa,d);}
 CivicFinish civicStone(vec2 p){
   vec2 m=vec2(p.x-.015*p.y,p.y+.015*p.x);
   vec2 c=m/vec2(1.08,.54);
   vec2 aa=max(fwidth(c),vec2(.001));
   c.x+=.5*mod(floor(c.y),2.);
   vec2 edge=(.5-abs(fract(c)-.5))*vec2(1.08,.54);
   float a=max(aa.x*1.08,aa.y*.54);
   float grout=civicLine(min(edge.x,edge.y),.0038,a*.66)*(1.-smoothstep(.04,.38,a));
   vec2 t=floor(c);float cell=fract(sin(dot(mod(t,241.),vec2(7.17,19.41)))*4913.81);
   float clarity=1.-smoothstep(.09,.75,a);
   float inlay=civicLine((.5-abs(fract(m.y/8.64+.5)-.5))*8.64,.106,a*.60);
   float edgeBand=civicLine(abs(abs(p.x-342.)-12.),.31,a);
   float deposit=texture2D(civicMineral,m*.52).r;
   float mica=texture2D(civicMineral,m*2.1).g;
   float wet=.5+.21*sin(m.x*.21+sin(m.y*.28))+.17*sin(m.y*.39-.77*sin(m.x*.32))+.10*sin(dot(m,vec2(.74,.31)));
   CivicFinish f;f.wet=smoothstep(.44,.78,wet);float gray=.94+clarity*(cell-.5)*.16+.39*(deposit-.5)+.14*(mica-.5);
   f.color=mix(vec3(.35,.365,.35),vec3(.135,.165,.174),max(inlay,edgeBand))*gray*mix(1.,.73,f.wet)*mix(1.,.47,grout);
   f.rough=mix(.75,.24,f.wet)+.075*(.5-deposit)+.11*grout;return f;
 }
 `;
 let gran,reflections;
 function grain(){if(gran)return gran;const n=128,g=new Uint8Array(n*n*4);
  for(let z=0;z<n;z++)for(let x=0;x<n;x++){const i=4*(z*n+x),h=hash(x,z),f=hash(x>>1,z>>1);
   g[i]=Math.round(255*(.48+(h-.5)*.32+(f-.5)*.21+(f>.96?.18:0)-(h<.09?.12:0)));g[i+1]=Math.round(255*f);g[i+2]=128;g[i+3]=255;}
  gran=new T.DataTexture(g,n,n);gran.wrapS=gran.wrapT=T.RepeatWrapping;gran.minFilter=T.LinearMipmapLinearFilter;gran.magFilter=T.LinearFilter;gran.generateMipmaps=true;gran.anisotropy=2;gran.needsUpdate=true;return gran;
 }
 function paving(){
  const m=new T.MeshStandardMaterial({roughness:.51,metalness:.09,side:T.DoubleSide,envMapIntensity:1.15});m.name='南台基 · 烧面花岗岩与雨水缝';
  m.onBeforeCompile=s=>{
   s.uniforms.civicMineral={value:grain()};s.uniforms.courtNight=night;
   s.vertexShader='varying vec2 courtXZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourtXZ=position.xz;');
   s.fragmentShader='varying vec2 courtXZ;uniform sampler2D civicMineral;uniform float courtNight;\n'+stoneGLSL+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nCivicFinish stoneFinish=civicStone(courtXZ);diffuseColor.rgb=stoneFinish.color;')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.77,stoneFinish.rough,courtNight);')
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 cz=courtXZ;
      float entranceDistance=min(length((cz-vec2(289.16,-599.7))*vec2(.28,.41)),length((cz-vec2(395.04,-601.0))*vec2(.28,.41)));
      float wash=exp(-.63*entranceDistance);
      float lamp=0.;
      `+beds.map(([x,z])=>'lamp=max(lamp,exp(-1.0*length((cz-vec2('+x.toFixed(2)+','+(z-1.9).toFixed(2)+'))*vec2(.43,1.0))));').join('\n')+`
      vec2 shaftOffset=vec2(abs(cz.x-343.)-20.6,min(abs(cz.y+623.),abs(cz.y+612.)));
      vec2 shaftMask=shaftOffset*vec2(.29,.24);
      vec3 glow=vec3(.25,.145,.060)*(wash+.53*lamp)+vec3(.21,.17,.105)*exp(-dot(shaftMask,shaftMask));
      totalEmissiveRadiance+=courtNight*glow*(.60+.75*stoneFinish.wet);
    `);
  };m.customProgramCacheKey=()=>'civic-terrace-mineral16';return m;
 }
 // The existing ground owns the mapped paths and the bare plaza. Maintain one depth surface.
 function applyGround(shader){
  reflections=shader.uniforms;
  shader.uniforms.civicMineral={value:grain()};
  shader.fragmentShader='uniform sampler2D civicMineral;\n'+stoneGLSL+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace(' #ifdef URBAN_BASE\n if(yf.amount<.01){',` #if defined(URBAN_BASE) || defined(PAVING_STONE)
 if(p.x>262.&&p.x<416.&&p.y > -840.&&p.y < -680.){
   CivicFinish f=civicStone(p);
   float ey=clamp(normalize(cameraPosition-positionW).y,0.,1.);
   vec3 wetReturn=reflectionAt((detail.gb-.5)*1.7,pixel*1.21,lamp);
   float centerStrip=(1.-smoothstep(9.,11.,abs(p.x-340.)))*.11;
   float grazing=pow(1.-ey,2.);
   vec2 garden=p.x<339.?vec2(297.,-765.):vec2(382.,-768.);
   float col=garden.x+(p.x<339.?11.2:-11.2);
   float wick=abs(mod(p.y-garden.y+10.5,21.)-10.5);
   float lanternWash=exp(-length(vec2((p.x-col)*.54,wick*.76)))*step(abs(p.y-garden.y),23.5);
   float axisRow=clamp(floor((p.y-(${axisFirstZ}.))/${axisPitch}.+.5),0.,${axisRows-1}.);
   vec2 axisOffset=vec2(abs(p.x-${axisX}.)-${axisHalfWidth-3.2},p.y-(${axisFirstZ}.+axisRow*${axisPitch}.));
   float axisWash=exp(-dot(axisOffset*vec2(.152,.126),axisOffset*vec2(.152,.126)));
   float axisReflection=exp(-abs(abs(p.x-${axisX}.)-${axisHalfWidth-1.5})*2.3-abs(axisOffset.y)*.27);
   vec3 radiance=f.color*(vec3(.080,.097,.116)*(1.+centerStrip)+.7*lamp)+wetReturn*((.067+.41*grazing)*(.36+.73*f.wet));
   radiance+=vec3(.19,.126,.055)*lanternWash*(.66+.7*f.wet);
   radiance+=vec3(.29,.247,.166)*(axisWash*(.23+.72*f.color)+axisReflection*grazing*(.12+.38*f.wet));
   gl_FragColor=vec4(mix(radiance,vec3(.005,.010,.017),smoothstep(320.,2200.,d)*.67),1.);
   #include <colorspace_fragment>
   return;
 }
 #endif
 #ifdef URBAN_BASE
 if(yf.amount<.01){`);
 }
 class Batch{
  constructor(){this.p=[];this.c=[];this.ix=[];}
  face(points,tone){const a=this.p.length/3;for(const p of points){this.p.push(...p);rgb.set(tone);this.c.push(rgb.r,rgb.g,rgb.b);}for(let i=1;i<points.length-1;i++)this.ix.push(a,a+i,a+i+1);}
  mesh(mat,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setIndex(this.ix);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);mesh.name=name;return mesh;}
 }
 class Twigs extends Batch{
  constructor(){super();this.uv=[];}
  spray(p,tone){this.face(p,tone);this.uv.push(0,0,1,0,1,1,0,1);}
  mesh(mat,name){const m=super.mesh(mat,name);m.geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));return m;}
 }
 function foliageStamp(){
  const c=document.createElement('canvas');c.width=c.height=192;const ctx=c.getContext('2d');
  function shoot(x,y,angle,len,wide,order){
   const ax=Math.cos(angle),ay=Math.sin(angle),edgeX=x+ax*len,edgeY=y+ay*len;
   ctx.strokeStyle=order?'#777e5a':'#69764f';ctx.lineWidth=wide;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(edgeX,edgeY);ctx.stroke();
   const count=order?6:7;
   for(let i=0;i<count;i++)for(const side of [-1,1]){
    let f=(i+1)/(count+1),lx=x+f*len*ax,ly=y+f*len*ay;
    const a=angle+side*(.58+.48*rand());
    if(!order){shoot(lx,ly,a,len*(.39+.19*(1-f)),1.1,1);continue;}
    const ll=11+rand()*8,ww=3.2+rand()*2.8;
    ctx.save();ctx.translate(lx,ly);ctx.rotate(a);
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(ll*.23,-ww,ll*.55,-ww,ll,0);
    ctx.quadraticCurveTo(ll*.48,ww*1.26,0,0);ctx.fillStyle=['#608450','#789461','#88a36a','#9cae76','#6e9357','#adc18a'][Math.floor(rand()*6)];ctx.fill();
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(ll*.35,-ww*.19,ll*.86,.1);ctx.strokeStyle='#b5c985';ctx.lineWidth=.48;ctx.stroke();ctx.restore();
   }
  }
  shoot(90,164,-1.65,122,2.35,0);shoot(82,154,-2.16,74,1.6,0);shoot(101,148,-1.02,75,1.6,0);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;return t;
 }
 function box(b,x,y,z,w,h,d,color){const p=[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]];
  b.face(p.map(([a,c])=>[a,y+h,c]),color);b.face([...p].reverse().map(([a,c])=>[a,y,c]),color);
  for(let i=0;i<4;i++){const [a,c]=p[i],[e,f]=p[(i+1)%4];b.face([[a,y,c],[e,y,f],[e,y+h,f],[a,y+h,c]],color);}
 }
 function rod(batch,p,q,r1,r2,n,color){const a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a).normalize(),u=v.clone().cross(Math.abs(v.y)>.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),w=v.clone().cross(u);
  const rim=(P,r)=>Array.from({length:n},(_,i)=>P.clone().addScaledVector(u,r*Math.cos(i*TAU/n)).addScaledVector(w,r*Math.sin(i*TAU/n)).toArray());
  const k=rim(a,r1),l=rim(b,r2);for(let i=0;i<n;i++)batch.face([k[i],k[(i+1)%n],l[(i+1)%n],l[i]],color);
 }
 function rect(x,z,rx,rz,lo,hi,host){const outer=[[x-rx,z-rz],[x-rx,z+rz],[x+rx,z+rz],[x+rx,z-rz]];solids.push({host,outer,lo,hi});}
 function points(x,z,rx,rz,angle,n,amp=0){
  return Array.from({length:n},(_,i)=>{const t=i*TAU/n,a=rx*Math.cos(t)*(1+amp*Math.sin(3*t)),b=rz*Math.sin(t)*(1+amp*Math.sin(2*t+.4));return [x+a*Math.cos(angle)-b*Math.sin(angle),z+a*Math.sin(angle)+b*Math.cos(angle)];});
 }
 function band(batch,ring,inner,y,z,tone){const n=ring.length;for(let i=0;i<n;i++){
  const j=(i+1)%n,p=ring[i],q=ring[j],r=inner[j],s=inner[i];batch.face([[p[0],y,p[1]],[q[0],y,q[1]],[r[0],z,r[1]],[s[0],z,s[1]]],tone);}
 }
 function fan(batch,x,z,ring,y,c){ring.forEach(([a,b],i)=>{const [d,e]=ring[(i+1)%ring.length];batch.face([[x,y,z],[a,y,b],[d,y,e]],c);});}
 // A folded aluminium canopy conceals the LED driver. A bright inset optic
 // faces the pavement, and a slim witness strip stays visible from eye level.
 function promenadeLamp(s,lights,x,y,z,dir,low=false,faceRoad=false){
  const fromS=s.p.length,fromLights=lights.p.length;
  const h=low?4.45:6.55;
  box(s,x,y,z,.42,.11,.42,'#a2adae');
  rod(s,[x,y+.10,z],[x,y+.38,z],.155,.123,8,'#647174');
  rod(s,[x,y+.37,z],[x,y+h-.37,z],.114,.077,8,'#899595');
  for(let side of [-1,1]){
   const dz=side*.085,base=[x,y+h-.71,z+dz],elbow=[x+dir*.62,y+h-.11,z+dz],tip=[x+dir*1.52,y+h,z+dz];
   rod(s,base,elbow,.043,.032,5,'#9ea6a2');rod(s,elbow,tip,.034,.030,5,'#a4aeaa');
  }
  box(s,x+dir*1.38,y+h-.02,z,1.04,.115,.32,'#5e6e72');
  box(lights,x+dir*1.54,y+h-.048,z,.62,.035,.26,'#ffedcb');
  box(lights,x+dir*1.5,y+h+.016,z,.64,.027,.323,'#f2e1bc');
  if(faceRoad){
   for(const [p,from] of [[s.p,fromS],[lights.p,fromLights]])for(let i=from;i<p.length;i+=3){
    const dx=p[i]-x;p[i]=x-(p[i+2]-z);p[i+2]=z+dx;
   }
  }
  rect(x,z,.22,.22,y,y+h,low);
 }
 // Fuzhong Third Road crosses below the public axial footbridge. Use only
 // gaps in the existing street-light row and the outside edge of its actual
 // carriageway, which is already shifted to the compact night section.
 function crossingLights(s,lights,scene,park){
  const roads=FutianRoadSections.roads.filter(r=>r.name==='福中三路');
  const existing=scene.getObjectByName('街灯灯具')?.userData.streetLamps||[],extra=[];
  for(const x of [274,304,376,406]){
   const banks=[];
   for(const road of roads)for(let j=1;j<road.points.length;j++){
    const a=road.points[j-1],b=road.points[j],t=(x-a[0])/(b[0]-a[0]);
    if(!Number.isFinite(t)||t<0||t>1)continue;
    const z=a[1]+(b[1]-a[1])*t;banks.push(z-road.width*.5,z+road.width*.5);
   }
   if(!banks.length)continue;
   for(const side of [-1,1]){
    const z=side<0?Math.min(...banks)-1.2:Math.max(...banks)+1.2,tip=z-side*1.54;
    const adjacentPole=existing.some(l=>Math.abs(x-(l.x-l.dx*2.73))<12&&Math.abs(z-(l.z-l.dz*2.73))<3);
    if(FutianRoadSections.inCarriageway(x,z,.35)||adjacentPole)continue;
    promenadeLamp(s,lights,x,.045,z,-side,false,true);
    extra.push({x,y:6.56,z:tip,dx:0,dz:-side,color:'#ffedcb'});
   }
  }
  park.userData.streetLamps=extra;return extra.length;
 }
 function pairedBin(s,x,y,z,host){
  box(s,x,y,z,.99,.075,.51,'#596366');
  box(s,x,y+.075,z,.90,.72,.44,'#889a97');
  for(const [i,col] of ['#538e9a','#698a72'].entries()){
   const dx=x+(i-.5)*.44;
   box(s,dx,y+.18,z,.399,.54,.448,i?'#647770':'#566d71');
   box(s,dx,y+.697,z,.40,.165,.412,'#273738');
   for(const sign of [-1,1]){
    box(s,dx,y+.505,z+sign*.227,.23,.105,.013,col);
    box(s,dx,y+.548,z+sign*.236,.105,.015,.008,'#dee7db');
   }
  }
  box(s,x,y+.75,z,.04,.16,.46,'#a6b1a9');
  for(const dx of [-.442,.442])box(s,x+dx,y+.71,z,.031,.21,.44,'#7c8b88');
  box(s,x,y+.91,z,.98,.065,.57,'#99a5a0');
  rect(x,z,.50,.29,y,y+1,host);
 }
 // Four small municipal sweepers circulate on disjoint, rounded loops.
 // The entire moving fleet shares one chassis mesh, one emissive mesh and a
 // pair of independently rotating brush instances per visible robot.
 function streetSweepers(park,court,solid,luminous){
  const chassis=new Batch(),lit=new Batch(),brush=new Batch();
  const ring=(w,d,cut)=>[[-w+cut,-d],[-w,-d+cut],[-w,d-cut],[-w+cut,d],[w-cut,d],[w,d-cut],[w,-d+cut],[w-cut,-d]];
  function shell(lower,upper,y0,y1,tone,cap){
   band(chassis,lower,upper,y0,y1,tone);fan(chassis,0,0,upper,y1,cap||tone);
  }
  shell(ring(.47,.74,.14),ring(.54,.83,.14),.18,.33,'#263538');
  shell(ring(.54,.83,.14),ring(.53,.80,.14),.32,.44,'#425457');
  shell(ring(.53,.80,.14),ring(.49,.74,.17),.44,.63,'#c9d7cf','#e1e9d9');
  shell(ring(.47,.70,.17),ring(.418,.58,.15),.63,.89,'#558e7e','#7bafa1');
  shell(ring(.418,.58,.15),ring(.365,.48,.13),.89,.98,'#a9c4b5','#d2d8c0');
  box(chassis,0,.64,.673,.66,.115,.084,'#283e41');
  for(const sx of [-1,1]){
   const x=sx*.295;
   box(lit,x,.684,.719,.12,.023,.011,'#cbfbfb');
   box(lit,x,.546,-.774,.11,.039,.012,'#e97b58');
   for(const z of [-.42,.40]){
    const a=[sx*.433,.238,z],b=[sx*.54,.238,z];rod(chassis,a,b,.177,.177,12,'#263034');
    const yz=points(.238,z,.17,.17,0,12);
    chassis.face(yz.map(([y,z])=>[b[0],y,z]),'#343d40');
    box(chassis,sx*.547,.197,z,.013,.080,.080,'#8a9c95');
   }
   for(let j=0;j<4;j++)box(chassis,sx*.481,.660,-.37+j*.085,.022,.077,.035,'#334e50');
  }
  rod(chassis,[0,.978,.08],[0,1.035,.08],.10,.075,12,'#718581');
  rod(chassis,[0,1.03,.08],[0,1.12,.08],.108,.108,16,'#273e42');
  rod(chassis,[0,1.12,.08],[0,1.15,.08],.117,.10,16,'#b7c6bc');
  fan(chassis,0,.08,points(0,.08,.10,.10,0,16),1.15,'#c5d6c7');
  box(lit,.32,.917,-.12,.045,.016,.18,'#9cf4da');
  rod(brush,[0,.085,0],[0,.163,0],.146,.124,10,'#52605e');
  for(let k=0;k<17;k++){
   const a=k*TAU/17,point=(r,y,d)=>[r*Math.cos(a+d),y,r*Math.sin(a+d)];
   brush.face([point(.116,.113,-.10),point(.118,.115,.14),point(.302,.022,.25),point(.308,.019,.11)],k%3?'#637478':'#a5b5a8');
  }
  const routes=[
   {x:280.8,z:-772.2,r:1.72,len:20.6,start:2.2,speed:.57,g:park,h:.021},
   {x:334.6,z:-780,r:1.27,len:47,start:27,speed:.67,g:park,h:.021},
   {x:355.7,z:-699.4,r:1.35,len:39.6,start:11,speed:.62,g:park,h:.021},
   {x:322.55,z:-599.5,r:.89,len:16.7,start:1.6,speed:.49,g:court,h:3.425}
  ];
  const tmp=new T.Object3D(),transform=(x,y,z,yaw)=>{tmp.position.set(x,y,z);tmp.rotation.set(0,yaw,0);tmp.updateMatrix();return tmp.matrix;};
  function loop(route,time){
   const {x,z,r,len,start,speed}=route,arc=Math.PI*r,total=2*(len+arc);
   const d=(start+time*speed)%total;
   if(d<len)return [x+r,z-d,Math.PI];
   if(d<len+arc){const a=(d-len)/r;return [x+r*Math.cos(a),z-len-r*Math.sin(a),Math.PI+a];}
   if(d<2*len+arc)return [x-r,z-len+d-len-arc,0];
   const a=(d-2*len-arc)/r;return [x-r*Math.cos(a),z+r*Math.sin(a),a];
  }
  const parts=[chassis.mesh(solid,'').geometry,lit.mesh(luminous,'').geometry,brush.mesh(solid,'').geometry];
  const groups=[park,court].map(parent=>{
   const paths=routes.filter(r=>r.g===parent),draws=parts.map((g,i)=>{
    const m=new T.InstancedMesh(g,i===1?luminous:solid,paths.length*(i===2?2:1));m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.name=['自动清扫车 · 密封垃圾仓与激光雷达','自动清扫车 · 工作灯','自动清扫车 · 两侧旋扫盘'][i];parent.add(m);return m;
   });
   for(const route of paths){route.draws=draws;route.slot=-1;}
   return {paths,draws};
  });
  const read=(route,t)=>{
   const [x,z,yaw]=loop(route,t),g=route.g;
   return {x:x*g.scale.x+g.position.x,y:route.h+g.position.y,z:z*g.scale.z+g.position.z,yaw,scale:g.scale.x};
  };
  return {count:routes.length,routes,read,update(p,q,t,stats){
   stats.visibleSweepers=0;
   for(const {paths,draws} of groups){
    let n=0;
    for(const route of paths){
     route.slot=-1;
     if(route.firstPerson)continue;
     if(Math.abs(p.x-route.x)>178||p.y>105||Math.abs(p.z-route.z)>190)continue;
     const [x,z,yaw]=loop(route,t),range=Math.hypot(p.x-x,p.z-z,p.y-route.h);
     if(range>(q<.64?88:155))continue;
     route.slot=n;
     const mat=transform(x,route.h,z,yaw);draws[0].setMatrixAt(n,mat);draws[1].setMatrixAt(n,mat);
     for(let k=0;k<2;k++){
      const side=k?1:-1,u=side*.459,v=.656;
      draws[2].setMatrixAt(n*2+k,transform(x+u*Math.cos(yaw)+v*Math.sin(yaw),route.h,z-u*Math.sin(yaw)+v*Math.cos(yaw),yaw+side*t*3.3));
     }
     n++;
    }
    for(const [i,m] of draws.entries()){
     m.count=n*(i===2?2:1);m.visible=n>0;if(n){m.instanceMatrix.needsUpdate=true;stats.activeBatches++;stats.activeTriangles+=m.count*m.geometry.index.count/3;}
    }
    stats.visibleSweepers+=n;
   }
  }};
 }
 window.makeCivicCourt=(scene,geo)=>{
  const group=new T.Group(),court=new T.Group(),park=new T.Group();group.name='市民中心 · 南台基灯廊与市民广场雨水花园';scene.add(group);group.add(court,park);
  const host=geo.buildings.find(b=>b.id===geo.landmarks.civic.id);const [cx,cz]=FutianLayout.center(host),factor=FutianLayout.buildingFactor(host);
  seed=47312;solids.length=0;fixtures.length=0;lightSites.length=0;uplights.length=0;
  const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.16,side:T.DoubleSide});
  const flora=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  // A baked light cone for each shielded tree uplight; evaluated per vertex and
  // interpolated across leaves without creating additional scene lights or passes.
  flora.onBeforeCompile=s=>{
   s.uniforms.treeCourtNight=night;s.uniforms.treeCourtLights={value:uplights};
   s.vertexShader=`uniform vec3 treeCourtLights[${uplights.length}];varying float litLeaves;varying vec3 plantCoord;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   plantCoord=position;
   litLeaves=0.;
   for(int j=0;j<${uplights.length};j++){vec3 v=position-treeCourtLights[j];float h=max(v.y,0.);
    float cone=1.-smoothstep(1.+h*.43,2.3+h*.86,length(v.xz));
    float angle=.27+.73*abs(dot(normalize(normal),normalize(v+vec3(0.,.001,0.))));
    float branchShade=.83+.17*sin(dot(position,vec3(1.2,.91,.81)));
    litLeaves=max(litLeaves,cone*exp(-.115*h)*angle*branchShade);}`);
   s.uniforms.civicMineral={value:grain()};
   s.fragmentShader='uniform float treeCourtNight;uniform sampler2D civicMineral;varying float litLeaves;varying vec3 plantCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 sprayCoord=plantCoord.xz+plantCoord.y*vec2(.64,-.42);float leafShade=texture2D(civicMineral,sprayCoord*.068).r;
   float dapple=clamp(.76+1.7*(leafShade-.5)+.14*sin(dot(plantCoord,vec3(3.6,2.9,1.7))),.31,1.30);
   diffuseColor.rgb*=dapple;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   totalEmissiveRadiance+=treeCourtNight*(vec3(.006,.013,.008)+litLeaves*dapple*(vec3(.082,.098,.039)+diffuseColor.rgb*vec3(.58,.64,.28)));`);
  };flora.customProgramCacheKey=()=>'civic-grove-uplight16';
  const twigMat=new T.MeshLambertMaterial({map:foliageStamp(),vertexColors:true,side:T.DoubleSide,alphaTest:.30,alphaToCoverage:true});
  twigMat.onBeforeCompile=flora.onBeforeCompile;twigMat.customProgramCacheKey=()=>'civic-broadleaf-stamp16';
  const luminous=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
  const water=new T.MeshStandardMaterial({color:0x375b54,roughness:.20,metalness:.31,envMapIntensity:.9,side:T.DoubleSide});
  water.onBeforeCompile=s=>{
   if(!reflections)return;
   const u=reflections;s.uniforms.basinImage=u.reflection;s.uniforms.basinPrev=u.previous;s.uniforms.basinMatrix=u.projection;s.uniforms.prevBasinMatrix=u.pastProjection;s.uniforms.basinAge=u.mixAge;s.uniforms.basinTime=u.time;s.uniforms.courtNight=night;
   s.vertexShader='uniform mat4 basinMatrix,prevBasinMatrix;varying vec4 basinP,basinPrior;varying vec2 basinPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec4 basinWorld=modelMatrix*vec4(position,1.);basinP=basinMatrix*basinWorld;basinPrior=prevBasinMatrix*basinWorld;basinPos=position.xz;`);
   s.fragmentShader=`uniform sampler2D basinImage,basinPrev;uniform float basinAge,basinTime,courtNight;varying vec4 basinP,basinPrior;varying vec2 basinPos;
    vec3 basinReflection(sampler2D image,vec4 projected,vec2 ripple){
     if(projected.w<=.01)return vec3(0.);
     vec2 uv=projected.xy/projected.w+ripple,edge=min(uv,1.-uv);
     float coverage=smoothstep(0.,.037,min(edge.x,edge.y));
     return texture2D(image,clamp(uv,.003,.997)).rgb*coverage;
    }
    `+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(courtNight>.5){vec2 ripple=vec2(sin(dot(basinPos,vec2(1.5,3.7))+.55*basinTime),cos(basinPos.y*5.1+basinTime))*.0016;
     vec3 mirrorColor=basinReflection(basinImage,basinP,ripple);
     if(basinAge<.997)mirrorColor=mix(basinReflection(basinPrev,basinPrior,ripple),mirrorColor,basinAge);
     totalEmissiveRadiance+=mirrorColor*.59;
    }`);};
  const fleet=streetSweepers(park,court,solid,luminous);
  const stats={activeBatches:0,activeTriangles:0,rainGardens:2,terraceBeds:4,trees:0,benches:0,plazaLamps:0,porches:2,promenadeLamps:0,crossingLamps:0,pairedBins:0,sweepers:fleet.count,visibleSweepers:0};
  const portraits=FutianCivicPortraits.build(park,{Batch,box,rod,solids});
  stats.treeSeats=0;stats.resting=2;stats.portraitStalls=FutianCivicPortraits.stalls.length;
  const layers=[];
  function mesh(b,mat,name,holder,asLight=false,detail=false){
   if(!b.ix.length)return;const m=b.mesh(mat,name);holder.add(m);layers.push({m,holder,light:asLight,detail,count:b.ix.length/3});
  }
  for(const town of [true,false]){
   const s=new Batch(),v=new Batch(),leaves=new Twigs(),lights=new Batch(),pools=new Batch();
   const place=town?court:park;
   function planter(x,z,base,w,d){box(s,x,base,z,w,.4,d,'#858986');box(s,x,base+.40,z,w+.06,.07,d+.06,'#bebdae');box(s,x,base+.475,z,w-.55,.035,d-.55,'#4c4b3c');rect(x,z,w*.5+.03,d*.5+.03,base,base+.53,true);}
   function bench(x,y,z,w,front=1){
    for(const dx of [-w*.33,w*.33])box(s,x+dx,y,z,.16,.39,.49,'#666e6c');
    for(let j=0;j<5;j++)box(s,x,y+.39,z+(j-2)*.093,w,.074,.083,j%2?'#937a5b':'#9c8367');
    box(s,x,y+.59,z+front*.237,w,.15,.067,'#948169');
    for(const dx of [-w*.33,w*.33])box(s,x+dx,y+.42,z+front*.23,.038,.27,.052,'#66716f');
    rect(x,z,w/2,.31,y,y+.75,town);stats.benches++;
   }
   function masonrySeat(x,z){
    const size=3.08,depth=.53,half=size*.5,tones=['#85857a','#949184','#8a877d','#929088'];
    // Four masonry walls surround open soil. The bevelled coping has joints
    // between individually sawn slabs; its dry inner lip sits above the bed.
    for(let row=0;row<3;row++)for(let side=0;side<4;side++){
     const alongX=side<2,sign=side%2?1:-1,L=alongX?size:size-2*depth;
     const boundary=sign*(half-depth*.5);
     const cuts=[-L*.5];for(let p=-L*.5+.49+(row%2)*.25;p<L*.5-.13;p+=.52)cuts.push(p);cuts.push(L*.5);
     for(let k=1;k<cuts.length;k++){
      const mid=(cuts[k-1]+cuts[k])*.5,span=cuts[k]-cuts[k-1]-.009;
      box(s,x+(alongX?mid:boundary),.037+row*.124,z+(alongX?boundary:mid),alongX?span:depth,.116,alongX?depth:span,tones[(side+row+k)%4]);
     }
     if(row===2)for(let k=0;k<3;k++){
      const pos=(k-1)*L/3;
      box(s,x+(alongX?pos:boundary),.407,z+(alongX?boundary:pos),alongX?L/3-.012:depth+.055,.077,alongX?depth+.055:L/3-.012,'#b6b3a5');
     }
    }
    box(s,x,.02,z,size-1.08,.162,size-1.08,'#554f41');
    rect(x,z,half+.025,half+.025,.02,.485,false);stats.treeSeats++;stats.benches++;
   }
   function lamp(x,y,z){
    box(s,x,y,z,.27,.55,.28,'#475453');box(lights,x,y+.49,z,.274,.105,.284,'#fff0bd');
    box(s,x,y+.60,z,.31,.055,.31,'#475553');stats.plazaLamps++;lightSites.push([x,y,z]);
   }
   function bush(x,y,z,r,h,tone,blades){
    const n=8;let a=rand()*TAU;
    for(let j=0;j<n;j++,a+=TAU/n){
     const d=r*(.48+rand()*.52),ax=Math.cos(a),az=Math.sin(a),mx=x+ax*d*.66,mz=z+az*d*.66,H=y+h*(.43+rand()*.54),w=r*(.16+rand()*.09);
     const tip=[x+ax*d,H-h*.14,z+az*d],fold=[mx,H,mz],L=[mx-az*w,H-h*.14,mz+ax*w],R=[mx+az*w,H-h*.14,mz-ax*w];
     const root=[x,y,z];v.face([root,L,fold,tip],tone);v.face([root,tip,fold,R],blades);
    }
   }
   function crown(x,y,z,r,h){
    const n=9,spin=rand()*TAU,pal=['#35553e','#466548','#526d49','#567451','#63815a'],top=[x,y+h,z],bot=[x,y-h*.44,z],mid=[],upper=[];
    for(let j=0;j<n;j++){const a=spin+j*TAU/n,dr=r*(.71+.25*rand());mid.push([x+dr*Math.cos(a),y+h*(rand()*.19-.08),z+dr*Math.sin(a)]);upper.push([x+dr*.76*Math.cos(a+.13),y+h*(.45+.20*rand()),z+dr*.76*Math.sin(a+.13)]);}
    for(let j=0;j<n;j++){const k=(j+1)%n;v.face([bot,mid[k],mid[j]],pal[0]);v.face([mid[j],mid[k],upper[k],upper[j]],pal[1+(j%3)]);v.face([upper[j],upper[k],top],pal[2+(j%3)]);}
    for(let i=0;i<46;i++){
     const a=rand()*TAU,b=(rand()-.23)*Math.PI*.66,rx=Math.cos(a),rz=Math.sin(a),rad=.86+.17*rand();
     const ex=x+rx*r*rad*Math.cos(b),ez=z+rz*r*rad*Math.cos(b),ey=y+Math.sin(b)*h*.92;
     const hw=r*(.22+.24*rand()),hh=hw*(.65+.35*rand()),dx=-rz*hw,dz=rx*hw,tx=rx*hw*.30,tz=rz*hw*.30;
     leaves.spray([[ex-dx-tx,ey-hh,ez-dz-tz],[ex+dx-tx,ey-hh,ez+dz-tz],[ex+dx+tx,ey+hh,ez+dz+tz],[ex-dx+tx,ey+hh,ez-dz+tz]],['#bfcda4','#d2daba','#adb992'][i%3]);
    }
   }
   function tree(x,y,z,h){
    const lx=x+.70,lz=z-.66;box(s,lx,y+.016,lz,.32,.07,.33,'#515b58');box(lights,lx,y+.089,lz,.23,.023,.22,'#ffe7a3');
    uplights.push(new T.Vector3(lx,y+.11,lz));
    const bark='#70685b';const mid=[x+.13,y+h*.38,z-.08];rod(s,[x,y,z],mid,h*.030,h*.020,8,bark);
    for(let i=0;i<5;i++){const a=i*TAU/5+rand()*.39,r=h*(.19+.13*rand()),el=[x+r*.56*Math.cos(a),y+h*(.54+.09*rand()),z+r*.56*Math.sin(a)],end=[x+r*Math.cos(a),y+h*(.70+.13*rand()),z+r*Math.sin(a)];rod(s,mid,el,h*.018,h*.012,6,bark);rod(s,el,end,h*.012,h*.006,5,'#827861');crown(...end,h*(.15+.085*rand()),h*(.11+.05*rand()));}
    crown(x,y+h*.88,z,h*.24,h*.165);stats.trees++;
   }
   function grass(x,y,z,h,n){
    for(let i=0;i<n;i++){const a=rand()*TAU,r=h*(.29+.43*rand()),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,w=h*(.024+.019*rand());
     v.face([[x-w,y,z],[xx-w,y+h*.61,zz],[xx+.44*Math.cos(a)*r,y+h*(.77+.27*rand()),zz+.44*Math.sin(a)*r],[xx+w,y+h*.61,zz],[x+w,y,z]],i%3?'#688250':'#9c9d64');}
   }
   if(town){
    for(const side of [-1,1]){
     for(const z of [-623,-612]){promenadeLamp(s,lights,343+side*23,3.425,z,-side,true);stats.promenadeLamps++;}
     pairedBin(s,343+side*24.35,3.425,-618.4,true);stats.pairedBins++;
    }
    for(const [x,z] of beds){
     const y=3.4,w=11.2,d=3.25;planter(x,z,y,w,d);bench(x,y,z-d/2-.42,5.1,-1);
     tree(x-.85,y+.48,z,4.9+rand()*.55);
     for(let j=0;j<25;j++)bush(x+(rand()-.5)*(w-.9),y+.5,z+(rand()-.5)*(d-.85),.32+.27*rand(),.35+.32*rand(),'#618454','#42674b');
     for(const dx of [-4.25,4.25]){lamp(x+dx,y,z-d/2-.17);box(lights,x+dx,y+.12,z-d/2-.13,.64,.044,.08,'#e5c17f');}
    }
    for(const [x,z] of porches){
     const y=7.78;box(s,x,y,z-1.83,15,.33,3.72,'#737f82');box(s,x,y+.32,z-1.86,15.18,.11,3.81,'#a9a9a1');
     box(s,x,y-.14,z-3.58,14.96,.18,.11,'#45575a');
     for(let j=0;j<27;j++)box(s,x-6.93+j*.53,y-.15,z-1.83,.072,.16,3.42,'#ac9a7d');
     for(const dx of [-6.65,-3.34,0,3.34,6.65]){
      rod(s,[x+dx,y-.15,z-3.15],[x+dx,y+1.70,z+.02],.039,.046,6,'#9fa7a4');box(lights,x+dx,y-.172,z-1.93,.117,.033,2.72,'#fff1d1');}
     box(lights,x,y-.09,z-3.68,14.68,.067,.035,'#f7dbae');
     const plaqueX=x+6.44;box(s,plaqueX,3.46,z-.38,.96,2.44,.19,'#455152');box(lights,plaqueX,5.78,z-.482,.83,.034,.024,'#eddbc0');
     fixtures.push([plaqueX,4.77,z-.49]);rect(x,z-1.86,7.60,1.94,y-.18,y+.45,true);
    }
   }else{
    stats.crossingLamps=crossingLights(s,lights,scene,park);
    for(const side of [-1,1]){
     for(let j=0;j<axisRows;j++){
      const x=axisX+side*axisHalfWidth,z=axisFirstZ+j*axisPitch;
      promenadeLamp(s,lights,x,.021,z,-side);stats.promenadeLamps++;
      if(j%2===1){pairedBin(s,x+side*1.3,.024,z+1.0,false);stats.pairedBins++;}
     }
    }
    for(const [x,z] of [[280.65,-769.0],[398.65,-760.0]]){
     pairedBin(s,x,.024,z,false);stats.pairedBins++;
    }
    for(const [idx,[x,z]] of centers.entries()){
     const ang=idx?.13:-.13,rx=10.8,rz=29;
     const contour=(f)=>points(x,z,rx*f,rz*f,ang,60,.10);
     const outside=contour(1),lip=contour(.977),shelf=contour(.82),pool=contour(.62);
     band(s,outside,lip,.28,.34,'#9b9b89');band(s,lip,shelf,.34,.13,'#697653');band(s,shelf,pool,.13,.059,'#585e49');fan(pools,x,z,pool,.060,'white');
     solids.push({host:false,lo:0,hi:1.22,outer:outside});
     for(let j=0;j<93;j++){const a=TAU*rand(),f=.72+.24*rand(),dx=rx*f*Math.cos(a)*(1+.1*Math.sin(3*a)),dz=rz*f*Math.sin(a)*(1+.1*Math.sin(2*a+.4));
      const X=x+dx*Math.cos(ang)-dz*Math.sin(ang),Z=z+dx*Math.sin(ang)+dz*Math.cos(ang);
      if(j%3===0)bush(X,.14,Z,.60,.59+rand()*.29,'#4f714a','#769257');else grass(X,.14,Z,.65+rand()*.53,9);}
     const pads=['#547657','#466d51','#65855e'];for(let j=0;j<33;j++){const a=rand()*TAU,r=.49*Math.sqrt(rand()),xx=x+rx*r*Math.cos(a),zz=z+rz*r*Math.sin(a),R=.30+rand()*.23,h=.12+rand()*.13;rod(s,[xx,.06,zz],[xx+.03,h,zz],.019,.014,4,'#607853');fan(v,xx,zz,points(xx,zz,R,R*.88,.2,10),h,pads[j%3]);}
     for(let j=0;j<4;j++){
      if(j===(idx?1:2))continue;
      const Z=z-18+j*12,X=x+(idx?1:-1)*(12+.9*(j%2));
      tree(X,.018,Z,6.3+rand()*1.8);rect(X,Z,.32,.32,0,3.4,false);
      if(j===0||j===3)masonrySeat(X,Z);
      else if(j%2===1)bench(X,.04,Z+2.4,3.8);
      if(j%2===1)lamp(X+(idx?-1:1)*1.8,.04,Z+3.6);
     }
     for(const dz of [-21,0,21])lamp(x+(idx?-1:1)*11.2,.04,z+dz);
    }
   }
   mesh(s,solid,'石缘、门廊五金与格栅座椅',place);mesh(v,flora,'常绿乔木、地被与湿地',place);mesh(leaves,twigMat,'树冠轮廓的末梢叶簇',place,false,true);mesh(lights,luminous,'遮光灯具与檐下线灯',place,true);mesh(pools,water,'集雨水面',place);
   if(pools.ix.length)layers.at(-1).m.userData.civicWater=true;
  }
  const can=document.createElement('canvas');can.width=192;can.height=320;const ctx=can.getContext('2d');
  ctx.fillStyle='#354143';ctx.fillRect(0,0,192,320);ctx.fillStyle='#f0e8cc';ctx.fillRect(18,33,26,4);ctx.font='500 26px "PingFang SC",sans-serif';ctx.fillText('市民中心',18,89);ctx.font='14px sans-serif';ctx.fillText('CIVIC CENTER',18,119);ctx.fillRect(18,158,156,1);ctx.font='18px "PingFang SC",sans-serif';ctx.fillText('入口',18,214);ctx.font='14px sans-serif';ctx.fillText('ENTRANCE',18,241);ctx.fillText('↑',151,208);
  const atlas=new T.CanvasTexture(can);atlas.colorSpace=T.SRGBColorSpace;atlas.minFilter=T.LinearMipmapLinearFilter;
  if(fixtures.length){const p=[],uv=[],ix=[];for(const [x,y,z] of fixtures){let j=p.length/3;p.push(x+.43,y-.78,z,x-.43,y-.78,z,x-.43,y+.78,z,x+.43,y+.78,z);uv.push(0,0,1,0,1,1,0,1);ix.push(j,j+1,j+2,j,j+2,j+3);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
   const m=new T.Mesh(g,new T.MeshBasicMaterial({map:atlas,toneMapped:false,side:T.DoubleSide}));court.add(m);m.name='门厅导向铭牌';layers.push({m,holder:court,detail:true,count:4});}
  let on=true;
  function setNight(isNight){on=isNight;night.value=on?1:0;const f=on?factor:1;court.scale.set(f,1,f);court.position.set(cx*(1-f),0,cz*(1-f));portraits.setNight(on);}
  function update(camera,q=1,t=0){const p=camera.position;
   const dc=Math.hypot(Math.max(0,Math.abs(p.x-342)-85),Math.max(0,Math.abs(p.z+600)-43),p.y*.65);
   const dp=Math.hypot(Math.max(0,Math.abs(p.x-340)-65),Math.max(0,Math.abs(p.z+767)-35),p.y*.65);
   stats.activeBatches=stats.activeTriangles=0;
   for(const l of layers){const d=l.holder===court?dc:dp;l.m.visible=d<(l.detail?(q<.64?52:98):(q<.64?320:480))&&(!l.light||on);
    if(l.m.visible){stats.activeBatches++;stats.activeTriangles+=l.count;}}
   fleet.update(p,q,t,stats);
   portraits.update(p,q,t,stats);
  }
  return {group,stats,update,setNight,fleet,portraits};
 };
 window.FutianCivicCourt={paving,applyGround,solids,centers,beds,porches,square};
})();
