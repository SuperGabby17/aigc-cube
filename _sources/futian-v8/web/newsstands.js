// Fictional roadside newsstands. Positions are in mapped metres; the closest
// pedestrian routes pass more than four metres from each footprint's centre.
(() => {
 'use strict';
 const sites=[
  {road:'金田路',x:-27.75,z:-154.25,yaw:1.5926},
  {road:'福中路',x:262,z:-418.25,yaw:-3.1265},
  {road:'福中一路',x:-49,z:-228,yaw:.0196},
  {road:'福中一路',x:265.75,z:-196.5,yaw:-3.1276}
 ];
 function corner(s,x,z){return [s.x+Math.cos(s.yaw)*x+Math.sin(s.yaw)*z,s.z-Math.sin(s.yaw)*x+Math.cos(s.yaw)*z];}
 window.FutianKiosks={sites,solids:sites.map(s=>({outer:[[-2,-1.09],[-2,1.36],[2,1.36],[2,-1.09]].map(([x,z])=>corner(s,x,z)),lo:.12,hi:2.94}))};
 function atlas(){
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d'),sans='"PingFang SC","Microsoft YaHei",sans-serif',serif='"Songti SC","Noto Serif CJK SC",serif';
  g.fillStyle='#fff';g.fillRect(0,0,1024,1024);
  function text(v,x,y,sz,color,face=sans,weight=600){g.fillStyle=color;g.font=weight+' '+sz+'px '+face;g.fillText(v,x,y);}
  g.fillStyle='#164f40';g.fillRect(4,4,1016,154);g.strokeStyle='#b5c1a6';g.lineWidth=2;g.strokeRect(11,12,1001,137);
  // Enamel fascia and a small open-book device, both printed into one atlas.
  g.fillStyle='#e8ecd8';g.beginPath();g.moveTo(45,41);g.lineTo(92,48);g.lineTo(92,115);g.lineTo(45,107);g.fill();
  g.beginPath();g.moveTo(98,48);g.lineTo(141,39);g.lineTo(141,104);g.lineTo(98,115);g.fill();
  text('鹏 城 报 刊 亭',178,110,73,'#f6f2dc',serif,700);text('报 纸  ·  杂 志',740,73,25,'#f0eada');text('SHENZHEN PRESS',740,110,19,'#c6d7bf',sans,500);
  g.fillStyle='#e3d7b9';g.fillRect(4,172,1016,118);text('今 日 到 刊',42,252,56,'#214438',serif);text('阅读深圳  /  READ THE CITY',520,241,26,'#526255');
  const colors=['#ccd9d4','#f5e8d3','#4886a0','#b74f52','#49694f','#ebc997','#a3ced6','#d1bcc9','#b9c0a6','#405c86','#e3d4ba','#f5e3d9'];
  const titles=['鹏城日报','特区晨讯','城市建筑','飞行手册','南方草木','昨日街道','海岸线','印象福田','设计现场','观星指南','少年科学','漫游'];
  let r=439;const rnd=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  const covers=[];
  for(let i=0;i<12;i++){
   const x=8+i%6*168,y=312+Math.floor(i/6)*306,w=150,h=274;
   g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=colors[i];g.fillRect(x,y,w,h);
   const paper=i<2||i===10,ink=paper?'#333832':(i===2||i===3||i===4||i===9?'#fff5da':'#283d44');
   text(titles[i],x+7,y+33,paper?27:26,ink,paper?serif:sans,800);text('深 圳  /  S Z',x+7,y+53,11,ink);
   if(paper){
    g.fillStyle='#a54c42';g.fillRect(x+5,y+61,w-10,3);
    g.fillStyle='#577884';g.fillRect(x+7,y+78,w-14,71);
    for(let j=0;j<13;j++){const ht=10+rnd()*47;g.fillStyle=j%2?'#7e9a96':'#b5bfa9';g.fillRect(x+8+j*11,y+147-ht,8,ht);}
    for(let row=0;row<12;row++)for(let col=0;col<3;col++){g.fillStyle=row===0?'#565348':'#77796b';g.fillRect(x+7+col*47,y+163+row*8,29+rnd()*13,row===0?4:1.7);}
   }else{
    g.fillStyle=ink;g.globalAlpha=.77;
    for(let j=0;j<9;j++){const b=x+8+j*16,v=y+86+Math.sin(j*.76+i)*26;
     g.beginPath();g.moveTo(b,y+231);g.lineTo(b+7,v);g.lineTo(b+13,v+10);g.lineTo(b+12,y+232);g.fill();}
    g.globalAlpha=1;text('FUTIAN',x+8,y+249,14,ink,sans,600);
   }
   g.fillStyle='#e9e7dd';g.fillRect(x+102,y+h-17,40,11);for(let j=0;j<12;j++){g.fillStyle='#2b3332';g.fillRect(x+104+j*3,y+h-16,1+rnd()*.7,8);}
   g.restore();covers.push([x+1,y+1,w-2,h-2]);
  }
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return {tex,covers};
 }
 function kioskGeometry(covers){
  const pos=[],idx=[],uv=[],color=[],light=[],C=new THREE.Color(),paper=[5,5,1013,152],strip=[5,173,1013,116];
  function face(a,b,c,d,col,lit=0,tile=null){
   const start=pos.length/3;C.set(col);const [x,y,w,h]=tile||[985,974,1,1];
   for(const p of [a,b,c,d]){pos.push(...p);color.push(C.r,C.g,C.b);light.push(lit);}
   uv.push(x/1024,1-(y+h)/1024,(x+w)/1024,1-(y+h)/1024,(x+w)/1024,1-y/1024,x/1024,1-y/1024);
   idx.push(start,start+1,start+2,start,start+2,start+3);
  }
  function box(x,y,z,w,h,d,col,lit=0){
   const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
   const a=[x0,y0,z1],b=[x1,y0,z1],c=[x1,y1,z1],e=[x0,y1,z1],f=[x0,y0,z0],g=[x1,y0,z0],j=[x1,y1,z0],k=[x0,y1,z0];
   face(a,b,c,e,col,lit);face(g,f,k,j,col,lit);face(f,a,e,k,col,lit);face(b,g,j,c,col,lit);face(e,c,j,k,col,lit);face(f,g,b,a,col,lit);
  }
  function front(x,y,z,w,h,col,lit,tile,lean=0){face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z-lean],[x-w/2,y+h,z-lean],col,lit,tile);}
  const green='#245649',metal='#84928b',edge='#536d5e';
  box(0,.06,0,4.48,.12,2.55,'#8a8a7e');box(0,.18,0,3.97,.16,2.0,'#35413e');
  box(0,.63,.01,3.84,.90,1.89,green);box(0,1.74,-.915,3.86,1.48,.13,'#59655b');
  for(const x of [-1.87,1.87]){box(x,1.74,.0,.115,1.54,1.85,green);for(const z of [-.91,.90])box(x,1.66,z,.13,2.60,.14,'#326958');}
  // Rounded sheet-metal hood, stainless drip edge and warm light under the soffit.
  for(const [y,w,d,t,h] of [[2.44,4.08,2.18,green,.13],[2.58,4.20,2.29,'#17483d',.28],[2.73,4.25,2.33,metal,.055],[2.81,4.11,2.17,edge,.12],[2.89,3.94,1.97,'#446257',.07]])box(0,y,.065,w,h,d,t);
  front(0,2.465,1.219,3.98,.231,'#ffffff',.58,paper);
  const awL=-2.02,awR=2.02;
  face([awL,2.37,1.35],[awR,2.37,1.35],[awR,2.48,1.11],[awL,2.48,1.11],'#567868');
  box(0,2.352,1.346,4.07,.049,.045,metal);box(0,2.392,.93,3.59,.038,.08,'#ffe2a3',2.1);
  box(0,1.01,1.00,4.01,.084,.39,'#949d8c');box(0,.962,1.17,3.92,.058,.055,'#465854');
  // Newspapers laid open and a stepped magazine rack behind the service window.
  for(let row=0;row<2;row++){
   const y=1.045+row*.57,z=.35-row*.28;box(0,y,z-.12,3.62,.055,.40,'#aa9475',.27);
   for(let i=0;i<7;i++){
    const x=(i-3)*.49;box(x,y+.19,z-.128,.40,.37,.074,'#c9c9b5',.18);
    front(x,y+.02,z+.064,.425,.45,'#fff5e0',.67,covers[(row*7+i)%12],.115);
   }
   box(0,y+.065,z+.07,3.60,.027,.025,metal);
  }
  front(0,2.19,-.823,3.55,.18,'#fff5e0',.43,strip);
  for(let j=0;j<15;j++)box(-1.68+j*.237,.63,.963,.011,.66,.01,'#50705f');
  for(let j=0;j<5;j++)box(0,2.22+j*.041,.937,3.66,.024,.045,'#8a9387');
  for(const i of [-1,0,1]){
   const x=i*.62;box(x,1.092,1.02,.48,.080,.29,'#d7d2bb',.32);
   face([x-.238,1.134,1.155],[x+.238,1.134,1.155],[x+.238,1.134,.88],[x-.238,1.134,.88],'#f2edde',.54,covers[i+1]);
  }
  for(const side of [-1,1]){
   const x=side*1.94;box(x,1.66,.0,.045,1.00,1.52,'#8e9c8c');box(x+side*.028,1.66,0,.02,.94,1.45,'#3c504c');
   for(let j=0;j<3;j++){const z=(j-1)*.46,k=x+side*.041,v=side*.202;
    face([k,1.3,z+v],[k,1.3,z-v],[k,2.0,z-v],[k,2.0,z+v],'#f0ebd6',.49,covers[(j+6+(side>0?3:0))%12]);}
  }
  for(let i=0;i<11;i++)box((i-5)*.34,1.47,-.99,.018,1.97,.03,'#4c6458');
  const g=new THREE.BufferGeometry();
  for(const [name,arr,n] of [['position',pos,3],['color',color,3],['uv',uv,2],['kioskLight',light,1]])g.setAttribute(name,new THREE.Float32BufferAttribute(arr,n));
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 window.makeNewsstands=scene=>{
  const T=THREE,{tex,covers}=atlas(),night={value:1};
  const m=new T.MeshStandardMaterial({map:tex,vertexColors:true,roughness:.49,metalness:.19,side:T.DoubleSide});
  m.onBeforeCompile=s=>{s.uniforms.kioskNight=night;s.vertexShader='attribute float kioskLight; varying float shelfLight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshelfLight=kioskLight;');
   s.fragmentShader='uniform float kioskNight; varying float shelfLight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(shelfLight*vec3(.96,.83,.59)+vec3(.022,.035,.028))*kioskNight;');};
  const mesh=new T.InstancedMesh(kioskGeometry(covers),m,sites.length),dummy=new T.Object3D();mesh.name='深绿色报刊亭 · 街边阅报窗口';mesh.frustumCulled=false;scene.add(mesh);
  const stats={total:sites.length,visible:0,trianglesPerKiosk:mesh.geometry.index.count/3};
  return {stats,setNight(on){night.value=+on;},update(camera,q){
   let n=0;for(const s of sites){if(camera.position.distanceToSquared(dummy.position.set(s.x,1.5,s.z))>(q<.65?165:320)**2)continue;
    dummy.position.set(s.x,.135,s.z);dummy.rotation.set(0,s.yaw,0);dummy.updateMatrix();mesh.setMatrixAt(n++,dummy.matrix);
   }mesh.count=n;mesh.visible=!!n;if(n)mesh.instanceMatrix.needsUpdate=true;stats.visible=n;
  }};
 };
})();
