// Shenzhen MOCAUP. Original geometric reconstruction from its mapped outline and published exterior photographs.
window.makeFutianMuseum=(scene,geo)=>{
 'use strict';
 const T=THREE,group=new T.Group();group.name='深圳两馆 · 穿孔银幕与北入口';
 const host=geo.buildings.find(b=>b.id===geo.landmarks.museum.id),[cx,cz]=FutianLayout.center(host);
 const mix=(a,b,t)=>a+(b-a)*t, clip=(n,a,b)=>Math.max(a,Math.min(b,n));
 const scaled=(p,f,y)=>[cx+(p[0]-cx)*f,y,cz+(p[1]-cz)*f];
 const pts=host.outer.slice(0,-1),night={value:1},wind={value:0},batches=new Map();
 scene.add(group);
 function mat(color,roughness,metalness){
  return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,vertexColors:true});
 }
 const stone=mat(0xffffff,.67,.09),steel=mat(0xffffff,.29,.61),metal=mat(0xffffff,.77,.70),glass=mat(0xffffff,.30,.30),inner=mat(0xffffff,.22,.35);
 const lit=mat(0xffffff,.39,.15);lit.emissive.set('#ffdeb0');
 const soffit=mat(0xffffff,.81,.62),cloudMat=mat(0xffffff,.20,.74);
 const clear=new T.MeshStandardMaterial({color:'#adc2c3',roughness:.17,metalness:.30,opacity:.27,transparent:true,depthWrite:false,side:T.DoubleSide,vertexColors:true});
 // A small repeatable bead-blast sample. Mip filtering averages the grain to neutral
 // beyond arm's length, so the finish cannot glitter when the camera is moving.
 const side=128,grainBytes=new Uint8Array(side*side*4);let seed=0x3c9ef10b;
 for(let i=0;i<grainBytes.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const level=seed>>>24;grainBytes[i]=grainBytes[i+1]=grainBytes[i+2]=level;grainBytes[i+3]=255;
 }
 const grainMap=new T.DataTexture(grainBytes,side,side,T.RGBAFormat);
 grainMap.wrapS=grainMap.wrapT=T.RepeatWrapping;grainMap.generateMipmaps=true;
 grainMap.minFilter=T.LinearMipmapLinearFilter;grainMap.magFilter=T.LinearFilter;grainMap.needsUpdate=true;
 const uvShader=shader=>{
  shader.vertexShader='varying vec2 mocUv;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmocUv=uv;');
  shader.fragmentShader=`varying vec2 mocUv;
   float joint(float p,float w){
    float fw=max(fwidth(p),.004),d=abs(fract(p+.5)-.5);
    return (1.-smoothstep(w,w+fw*.72,d))*(1.-smoothstep(.16,.6,fw));
   }
   float hashCell(vec2 p){return fract(sin(dot(p,vec2(23.18,73.7)))*1244.53);}
  `+shader.fragmentShader;
 };
 function silver(m){
  m.name='喷砂银灰铝板';m.envMapIntensity=.80;
  m.customProgramCacheKey=()=>'mocaup-satin-aluminium';
  m.onBeforeCompile=shader=>{
   uvShader(shader);shader.uniforms.mocGrain={value:grainMap};
   shader.fragmentShader='uniform sampler2D mocGrain;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec2 bay=mocUv/vec2(4.8,2.8),course=vec2(bay.x+.29*bay.y,bay.y);
     float seam=max(joint(course.x,.0035),joint(course.y,.0045));
     float fold=joint(course.x-course.y,.0028);
     float resolved=1.-smoothstep(.13,.48,max(fwidth(course.x),fwidth(course.y)));
     float plate=(hashCell(floor(course))-.5)*resolved;
     float grit=texture2D(mocGrain,mocUv/.42).g-.5;
     diffuseColor.rgb*=1.+.055*plate+.058*grit-.24*max(seam,.54*fold);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+.055*plate+.095*grit,.70,.86);`);
  };
 }
 silver(metal);silver(soffit);metal.name='外壳与屋面 · 喷砂银灰铝板';soffit.name='拱腹 · 喷砂银灰铝板';
 // Only the occupied concourse glows through its recessed glazing at night.
 inner.onBeforeCompile=shader=>{
  uvShader(shader);shader.uniforms.mocNight=night;
  shader.fragmentShader='uniform float mocNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 gv=mocUv/vec2(2.56,4.15);float edge=max(joint(gv.x,.014),joint(gv.y,.015));
   float pane=hashCell(floor(gv));
   diffuseColor.rgb*=mix(vec3(.43,.55,.60),vec3(.75,.84,.87),pane)*(1.-edge*.61);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(.67,.57,.39)*(.11+.08*pane+.15*pow(1.-fract(gv.y),4.))*(1.-.91*edge)*mocNight;`);
 };
 inner.customProgramCacheKey=()=>'mocaup-concourse-glazing';
 for(const [surface,finish] of [[metal,'satin'],[soffit,'satin'],[glass,'glass'],[stone,'stone']]){
  FutianLandmarkFloods.wrap(surface,'museum',finish);
 }
 function holder(m){
  if(!batches.has(m))batches.set(m,{p:[],c:[],uv:[]});return batches.get(m);
 }
 const colors=new Map();function rgb(hex){if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex);}
 function tri(m,a,b,c,col,uv=[[0,0],[1,0],[1,1]]){
  const g=holder(m),v=rgb(col);
  for(const [i,p] of [a,b,c].entries()){g.p.push(...p);g.c.push(v.r,v.g,v.b);g.uv.push(...uv[i]);}
 }
 function quad(m,a,b,c,d,col,uv=[[0,0],[1,0],[1,1],[0,1]]){
  tri(m,a,b,c,col,[uv[0],uv[1],uv[2]]);tri(m,a,c,d,col,[uv[0],uv[2],uv[3]]);
 }
 function cuboid(m,x,y,z,w,h,d,col){
  const pts=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([sx,sz])=>[x+w*sx*.5,y-h*.5,z+d*sz*.5]),up=pts.map(v=>[v[0],v[1]+h,v[2]]);
  for(let i=0;i<4;i++){const j=(i+1)%4;quad(m,pts[i],pts[j],up[j],up[i],col);}
  quad(m,...up,col);quad(m,...pts,col);
 }
 function rod(a,b,r,col,m=steel){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),forward=end.clone().sub(start).normalize();
  const at=Math.abs(forward.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
  const side=at.cross(forward).normalize().multiplyScalar(r),other=forward.clone().cross(side);
  let lo=[],hi=[];
  for(let i=0;i<5;i++){
   const delta=side.clone().multiplyScalar(Math.cos(i*Math.PI*.4)).addScaledVector(other,Math.sin(i*Math.PI*.4));
   lo.push(start.clone().add(delta).toArray());hi.push(end.clone().add(delta).toArray());
  }
  for(let i=0;i<5;i++){const j=(i+1)%5;quad(m,lo[i],lo[j],hi[j],hi[i],col);}
 }
 const ring=[];
 for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.9);
  for(let j=0;j<n;j++)ring.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)]);
 }
 function evalEdge(p){
  const [x,z]=p,n=clip((z+276)/33,0,1),t=clip((x-82)/72,0,1);
  const arch=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.76)*n;
  const hem=.65+arch*24.4;
  const mainRoof=33.8+4.8*Math.sin((z+396)*.018)**2+1.4*Math.cos((x-87)*.037);
  const roof=mix(mainRoof,Math.max(hem+6.3,16.1+17.3*arch),n*clip((x-99)/18,0,1));
  const wing=clip((99-x)/19,0,1)*n;
  const diag=(q,dx,dz)=>{q[0]+=dx*wing;q[2]+=dz*wing;return q;};
  return {hem,wing,p0:diag(scaled(p,.966,hem),12,-5),p1:diag(scaled(p,.989+wing*.017,hem+(roof-hem)*.39),7,-1.6),p2:diag(scaled(p,1.014+wing*.013,hem+(roof-hem)*.76),1.5,0),p3:diag(scaled(p,.974+wing*.026,roof),-3.1,1.4),p4:scaled(p,.787,roof-2.4),inside:scaled(p,.771,.64)};
 }
 const edge=ring.map(evalEdge),roofs=[],roofUV=[];
 const panels=['#b9bbbc','#bbbdbf','#bdbfc0'];
 let u=0;
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length,a=ring[i],b=ring[j],A=edge[i],B=edge[j],span=Math.hypot(a[0]-b[0],a[1]-b[1]),v=u+span;
  const surf=(m,low,high,col)=>{
   const l=A[low],r=B[low],tl=A[high],tr=B[high];
   quad(m,l,r,tr,tl,col,[[u,l[1]],[v,r[1]],[v,tr[1]],[u,tl[1]]]);
  };
  surf(metal,'p0','p1',panels[0]);
  surf(metal,'p1','p2',panels[1]);
  surf(metal,'p2','p3',panels[2]);
  surf(metal,'p3','p4','#9da7aa');
  // The folded soffit follows the rising lip into the entrance, separate from the rear curtain wall.
  const rows=[0,.19,.42,.69,1],recess=(P,f)=>{
   const end=[P.inside[0],Math.max(.67,P.hem-2.9),P.inside[2]];
   return [mix(P.p0[0],end[0],f),mix(P.hem,end[1],f)+Math.sin(f*Math.PI)*1.15,mix(P.p0[2],end[2],f)];
  };
  for(let k=1;k<rows.length;k++){
   const t0=rows[k-1],t1=rows[k];quad(soffit,recess(A,t0),recess(B,t0),recess(B,t1),recess(A,t1),'#b4b6b7',[[u,t0*18],[v,t0*18],[v,t1*18],[u,t1*18]]);
  }
  if(A.hem>1||B.hem>1){
   const tl=recess(A,1),tr=recess(B,1);
   quad(clear,A.inside,B.inside,tr,tl,'#c4d1cc',[[u,0],[v,0],[v,tr[1]],[u,tl[1]]]);
   if(A.hem>8&&i%2===0){
    for(const f of [.34,.70]){const s=recess(A,f);cuboid(lit,s[0],s[1]-.09,s[2],.30,.09,.30,'#fff6e1');}
    rod(A.inside,tl,.10,'#435155');
   }
  }
  if(i%2===0&&A.hem>8){
   const end=recess(A,1);for(let yy=4;yy<end[1];yy+=4)rod([A.inside[0],yy,A.inside[2]],[B.inside[0],yy,B.inside[2]],.075,'#798184');
  }
  rod(A.p3,B.p3,.105,'#9da3a4');roofs.push(A.p4);roofUV.push([A.p4[0],A.p4[2]]);
  u=v;
 }
 const roofFaces=T.ShapeUtils.triangulateShape(roofs.map(p=>new T.Vector2(p[0],p[2])),[]);
 for(const [a,b,c] of roofFaces)tri(metal,roofs[a],roofs[b],roofs[c],'#b0b2b4',[roofUV[a],roofUV[b],roofUV[c]]);
 // A raised ribbon of roof glazing marks the joint between the two exhibition volumes.
 function roofLevel(x,z){
  for(const f of roofFaces){
   const [a,b,c]=f.map(i=>roofs[i]),den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<.001)continue;
   const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den;
   const v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den;
   if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return u*a[1]+v*b[1]+(1-u-v)*c[1];
  }
  return 33;
 }
 const ribbon=[];
 for(let j=0;j<=41;j++){
  const t=j/41,z=-258-110*t,x=109+15*Math.sin(t*Math.PI*1.9-.63),span=1.9+3.95*Math.sin(Math.PI*t);
  const left=[x-span,roofLevel(x-span,z)+.24,z],right=[x+span,roofLevel(x+span,z)+.24,z],ridge=[x,roofLevel(x,z)+1.82,z];
  if(ribbon.length){
   const [pl,pr,pc]=ribbon[ribbon.length-1],uz=j*2.7;
   quad(glass,pl,pc,ridge,left,'#9eadb4',[[0,uz-2.7],[span,uz-2.7],[span,uz],[0,uz]]);
   quad(glass,pc,pr,right,ridge,'#a2afb7',[[span,uz-2.7],[span*2,uz-2.7],[span*2,uz],[span,uz]]);
   rod(pl,left,.13,'#7a858a');rod(pr,right,.13,'#7a858a');rod(pc,ridge,.15,'#aab0af');
  }
  if(j%2===0){rod(left,ridge,.10,'#a7a9a6');rod(ridge,right,.10,'#a7a9a6');}
  ribbon.push([left,right,ridge]);
 }
 // North stairs and the lit concourse under the raised shell.
 const stairX=120,front=-236.8,steps=31,sWidth=23.3,depth=.56,rise=.252;
 for(let i=0;i<steps;i++){
  const z=front-i*depth,y=.38+rise*i;
  cuboid(stone,stairX,y+rise*.5,z,sWidth,rise,depth,'#b8b4a6');
  if(i%5===1)cuboid(lit,stairX,y+.15,z+depth*.5+.023,sWidth-.45,.062,.036,'#fff0ce');
 }
 for(const dx of [-11.87,-.0,11.87]){
  rod([stairX+dx,1.38,front+.2],[stairX+dx,9.06,front-steps*depth],.084,'#99998f');
  for(let i=1;i<steps;i+=5){const z=front-i*depth,y=.63+rise*i;rod([stairX+dx,y,z],[stairX+dx,y+.91,z],.059,'#90988e');}
 }
 cuboid(stone,stairX,7.83,-257.90,30,.89,9.7,'#c3c3b5');
 cuboid(lit,stairX,7.78,-252.98,29,.095,.065,'#fff3dd');
 cuboid(steel,stairX,11.71,-260.1,24,.34,1.16,'#717979');
 for(let i=0;i<6;i++){
  const x=stairX-11.6+i*3.88,c='#9da7a9';rod([x,8.28,-259.75],[x,11.64,-259.75],.084,c);
  quad(inner,[x,8.29,-259.84],[x+3.66,8.29,-259.84],[x+3.66,11.6,-259.84],[x,11.6,-259.84],'#a4b6b7',[[i*3.8,0],[(i+1)*3.8,0],[(i+1)*3.8,3.29],[i*3.8,3.29]]);
 }
 // The atrium's metallic cloud is visible through the entrance glazing above its illuminated landings.
 cuboid(inner,120,13,-277,60,23,1.0,'#929d98');
 cuboid(stone,122,8.05,-266,50,.60,21,'#b5b7ab');
 cuboid(stone,124,13.1,-272,48,.65,4.7,'#c2c1b4');
 cuboid(lit,124,13.01,-269.48,48,.15,.18,'#f8e1b5');
 cuboid(lit,120,19.16,-276.3,55,.25,.24,'#fff3d6');
 for(let i=0;i<12;i++){const x=97.5+i*4.1;rod([x,8.23,-272],[x,20.8,-276],.095,'#69767d');}
 const cloud=(u,v)=>{
  const h=Math.PI*(v-.5),az=u*Math.PI*2,band=Math.cos(h),sweep=Math.sin(az+.55);
  return [119+9.0*band*Math.cos(az)*(1+.11*Math.cos(az*2)),16.3+3.05*Math.sin(h)+band*1.0*sweep, -267+4.35*band*Math.sin(az)+.75*Math.cos(h*2)];
 };
 for(let i=0;i<28;i++)for(let j=0;j<10;j++){
  const a=i/28,b=(i+1)/28,c=j/10,d=(j+1)/10;
  quad(cloudMat,cloud(a,c),cloud(b,c),cloud(b,d),cloud(a,d),'#cad2d0');
 }
 const fabric=mat(0xffffff,.89,.015);
 function exhibition(){
  const c=document.createElement('canvas');c.width=768;c.height=1024;const g=c.getContext('2d');
  g.fillStyle='#102c63';g.fillRect(0,0,768,1024);
  const grad=g.createLinearGradient(0,275,731,692);grad.addColorStop(0,'#ff8c66');grad.addColorStop(.30,'#ffcb81');grad.addColorStop(.60,'#ffd6aa');grad.addColorStop(.91,'#ff785a');grad.addColorStop(1,'#d98e79');
  g.fillStyle=grad;
  // Closely spaced, changing sections form a single continuous architectural ribbon.
  g.save();g.beginPath();g.rect(0,168,768,598);g.clip();
  for(let i=0;i<92;i++){
   const a=i/92,d=i/92*Math.PI*2;g.beginPath();g.moveTo(-150+80*a,539+184*Math.sin(d));
   g.bezierCurveTo(158+211*a,651-387*a,104+130*Math.sin(d),189+73*Math.cos(d),421+104*a,272+125*Math.sin(d*.88));
   g.bezierCurveTo(640+28*Math.cos(d),321+210*a,682+24*Math.sin(d),477-126*a,866,411-96*a);
   g.lineWidth=1.2+2.05*Math.sin(a*Math.PI);g.strokeStyle=grad;g.stroke();
  }
  g.restore();
  const txt=(s,x,y,sz,color='#ffefdb',weight='650',face='sans-serif')=>{g.fillStyle=color;g.font=weight+' '+sz+'px "PingFang SC","Microsoft YaHei",'+face;g.fillText(s,x,y);};
  txt('MOCAUP',45,67,40,'#ffdcbb','750');g.textAlign='right';txt('展览回顾   /   ARCHIVE',718,63,24);g.textAlign='left';g.fillStyle='#adc0bc';g.fillRect(45,91,678,2);
  txt('ARCHITECTURE OF POSSIBILITY',45,139,31,'#f6ead1','500');txt('建筑无垠',35,797,142,'#fff2d7','750');
  txt('扎哈·哈迪德建筑事务所设计展',43,857,43);g.fillStyle='#adc0bc';g.fillRect(45,887,678,2);
  txt('2025.12.12 — 2026.04.10',43,943,42,'#fff2dc','600');txt('深圳市当代艺术与城市规划馆',45,988,24,'#ccd9e6','500');
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
 }
 fabric.map=exhibition();
 fabric.onBeforeCompile=s=>{
  s.uniforms.mocWind=wind;s.uniforms.mocNight=night;s.vertexShader='uniform float mocWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=.055*sin(uv.x*14.+mocWind*.8+uv.y*3.)*(1.-uv.y);');
  s.fragmentShader='uniform float mocNight;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 thread=vMapUv*vec2(1220.,1950.);vec2 fw=fwidth(thread);
    float weave=(1.-smoothstep(.16,.63,fw.x))*.017*cos(thread.x*6.283)+(1.-smoothstep(.16,.63,fw.y))*.018*cos(thread.y*6.283);
    diffuseColor.rgb*=1.+weave;`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    float throwWeight=smoothstep(0.,1.,vMapUv.y);
    reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.32,.31,.29)*(.49+.51*throwWeight)*mocNight;`);
 };
 fabric.customProgramCacheKey=()=>'mocaup-banner-woven';
 const bannerX=76.2,bannerZ=-233.42,bw=18.4,bh=25.8,head=34.7,nx=20,ny=26;
 const sheet=(u,v)=>[bannerX+(u-.5)*bw,head-v*bh-.10*Math.sin(Math.PI*u),bannerZ+.07*Math.cos(u*Math.PI*10)+.38*v*v*Math.sin(u*Math.PI*4.1+.25)+.12*v*Math.sin(u*Math.PI*9+.22)-.09*v];
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const u=i/nx,U=(i+1)/nx,v=j/ny,V=(j+1)/ny;
  quad(fabric,sheet(u,V),sheet(U,V),sheet(U,v),sheet(u,v),'#ffffff',[[u,1-V],[U,1-V],[U,1-v],[u,1-v]]);
 }
 for(const y of [head+.11,head-bh-.11])rod([bannerX-bw*.5-.3,y,bannerZ],[bannerX+bw*.5+.3,y,bannerZ],.13,'#9aa3a4');
 for(let i=0;i<5;i++){
  const x=bannerX+(i/4-.5)*(bw-.25);rod([x,head+.08,bannerZ],[x,37.45,-236],.052,'#b1b3aa');
  rod([x,37.45,-236],[x,37.45,-245.4],.135,'#787f7f');
 }
 for(const side of [-1,1])rod([bannerX+side*bw*.5,head-bh,bannerZ],[bannerX+side*(bw*.5+.8),head-bh-.9,-242.4],.032,'#8f9697');
 const invitation=makeMocapeInvitation({T,group,rod,cuboid,steel,lit,night,wind});
 let triangles=invitation.triangles;
 for(const [material,g] of batches){
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(g.p,3));geom.setAttribute('color',new T.Float32BufferAttribute(g.c,3));geom.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2));geom.computeVertexNormals();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,material);group.add(mesh);triangles+=g.p.length/9;
 }
 const stats={exhibition:'建筑无垠｜扎哈·哈迪德建筑事务所设计展',dates:'2025.12.12—2026.04.10',banner:[bw,bh],invitation,triangles,draws:batches.size+invitation.draws};
 function setNight(on){
  night.value=on?1:0;const s=on?FutianLayout.buildingFactor(host):1;group.scale.set(s,1,s);group.position.set(cx*(1-s),0,cz*(1-s));lit.emissiveIntensity=on?1.12:.10;
 }
 function update(time){wind.value=time;}
 return {group,setNight,update,stats};
};
