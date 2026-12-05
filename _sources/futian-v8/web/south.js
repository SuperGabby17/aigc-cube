// The southern CBD is rendered in the same WGS84 metre frame as Jintian Road.
(() => {
'use strict';
const T=THREE;
window.makeSouthCBD=(scene,data)=>{
 const root=new T.Group(),meshData=Array.from({length:3},()=>({p:[],uv:[],c:[],nightP:[],show:[]}));root.name='平安金融中心及周边 · OSM';scene.add(root);
 const tower=data.landmarks.pingan,mainBuilding=data.buildings.find(b=>b.id===tower.id);
 let owner=mainBuilding,recordSkin=false;const skin=[],switches=[],surveyWalls=new Set();
 const xy=p=>new T.Vector2(p[0],p[1]);
 function tri(buf,ps,uv,color){
  if(recordSkin)skin.push(ps.map(p=>new T.Vector3(...p)));
  for(let i=0;i<3;i++){
   const [x,y,z]=ps[i],q=FutianLayout.localPoint(owner,x,z);
   buf.show.push(FutianShow.host(owner),owner.height);buf.p.push(x,y,z);buf.nightP.push(q[0],y,q[1]);buf.uv.push(...uv[i]);buf.c.push(color.r,color.g,color.b);
  }
 }
 function add(b,center,part){
  owner=part?mainBuilding:b;recordSkin=part;
  const rim=b.outer.slice();if(rim[0][0]===rim.at(-1)[0]&&rim[0][1]===rim.at(-1)[1])rim.pop();if(rim.length<3)return;
  const bottom=b.minHeight||0,top=b.height||22,base=top-(part?(b.roofHeight||0):0);
  const cx=rim.reduce((s,p)=>s+p[0],0)/rim.length,cz=rim.reduce((s,p)=>s+p[1],0)/rim.length;
  const azimuth=Number(b.roofDirection)*Math.PI/180;
  const rx=Number.isFinite(azimuth)?-Math.sin(azimuth):cx-center.x,rz=Number.isFinite(azimuth)?Math.cos(azimuth):cz-center.z,dist=Math.hypot(rx,rz)||1;
  const projection=rim.map(p=>((p[0]-center.x)*rx+(p[1]-center.z)*rz)/dist);
  const lo=Math.min(...projection),hi=Math.max(...projection);
  const ht=projection.map(p=>base+(top-base)*T.MathUtils.clamp((hi-p)/(hi-lo||1),0,1));
  if(b.roofShape==='pyramidal')ht.fill(base);
  const id=Number(b.id.split('/').at(-1)),wall=new T.Color(part?0xc7d1d3:[0x8395a2,0x9aa6a4,0x84949a,0xa8a5a0,0x7f959d][id%5]);
  const slab=new T.Color(part?0xaebdc4:0x909a9b);
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length,a=rim[i],e=rim[j],run=Math.hypot(e[0]-a[0],e[1]-a[1]),ps=[[a[0],bottom,a[1]],[e[0],bottom,e[1]],[e[0],ht[j],e[1]],[a[0],ht[i],a[1]]];
   // Neighbouring OSM outlines can claim the same, equally tall facade. Only
   // collapse it when the night layout also leaves both edges in survey space.
   if(!part&&FutianLayout.buildingFactor(b)===1){
    const key=[a[0],a[1],e[0],e[1],bottom,ht[i],ht[j]].join('/');
    if(surveyWalls.has(key))continue;
    surveyWalls.add(key);
   }
   const phase=part?0:(id%31)/31,levelOffset=part?0:(id%13)/13;
   const uv=[[phase,bottom/52+levelOffset],[run/30+phase,bottom/52+levelOffset],[run/30+phase,ht[j]/52+levelOffset],[phase,ht[i]/52+levelOffset]];
   for(const ids of [[0,1,2],[0,2,3]])tri(meshData[0],ids.map(k=>ps[k]),ids.map(k=>uv[k]),wall);
  }
  if(b.roofShape==='pyramidal'){
   for(let i=0;i<rim.length;i++){const a=rim[i],e=rim[(i+1)%rim.length];tri(meshData[1],[[a[0],base,a[1]],[cx,top,cz],[e[0],base,e[1]]],[[0,0],[0,1],[1,0]],slab);}
  }else{
   for(const ids of T.ShapeUtils.triangulateShape(rim.map(xy),[])){const ps=ids.map(i=>[rim[i][0],ht[i],rim[i][1]]);
    tri(meshData[part?0:1],ps,ps.map(([x,y,z])=>[(Math.abs(rx)>Math.abs(rz)?z:x)/30,y/52]),slab);}
  }
 }
 for(const b of data.buildings)if(b.id!==tower.id&&!window.FutianCbdHosts?.has(b.id)&&!window.FutianHospitalPlan?.ids.has(b.id))add(b,tower,false);
 for(const b of data.parts)if(b.parentId===tower.id)add(b,tower,true);
 function glazingSheet(scale){
 const cv=document.createElement('canvas');cv.width=256*scale;cv.height=512*scale;const c=cv.getContext('2d');c.scale(scale,scale);
 c.fillStyle='#283845';c.fillRect(0,0,256,512);let seed=1922;const rng=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
 for(let f=0;f<13;f++){
  const occupancy=.25+rng()*.51,band=f===5;let suite=0,warm=false,occupied=false;
  for(let i=0;i<14;i++){
   if(suite===0){suite=1+Math.floor(rng()*4);warm=rng()>.42;occupied=rng()<occupancy;}
   const x=i*256/14,y=f*512/13,light=occupied&&!band&&rng()>.09;
   const grad=c.createLinearGradient(x,y,x,y+32);
   grad.addColorStop(0,light?(warm?'#f6d3a3':'#c3e8e6'):'#4b6474');
   grad.addColorStop(.20,light?(warm?'#d2b78a':'#a2c5ca'):'#354959');
   grad.addColorStop(1,light?(warm?'#586566':'#4e6772'):'#273746');
   c.fillStyle=grad;c.fillRect(x+.8,y+1.4,16.4,34.5);
   c.fillStyle='#263945';c.fillRect(x,y,1.25,39.5);
   if(light){c.fillStyle='#ebdfbd';c.fillRect(x+2,y+3,9+rng()*5,1.0);if(rng()>.64){c.fillStyle='#41535e';c.fillRect(x+8,y+19,3,12);}}
   if(scale>1){
    c.fillStyle='rgba(13,23,29,.61)';c.fillRect(x+1.29,y+1.3,.64,34.7);c.fillRect(x+1.8,y+1.3,15.6,.61);
    c.fillStyle='rgba(177,197,204,.60)';c.fillRect(x+.46,y,.44,37);c.fillRect(x+1.55,y+35.9,15.7,.54);
    // A selectively lowered blind and the office fit-out sit behind the glazing.
    if(light&&(i+f*3)%5===2){
     c.fillStyle=warm?'rgba(168,149,121,.77)':'rgba(134,158,167,.74)';c.fillRect(x+2,y+2.6,14.8,8.2);
     c.fillStyle='rgba(72,84,89,.65)';for(let k=0;k<4;k++)c.fillRect(x+2,y+4.2+k*1.72,14.8,.48);
    }
    if(light&&(f+i)%4===1){c.fillStyle='rgba(34,43,49,.54)';c.fillRect(x+4.2,y+24.4,5.5,2.8);c.fillRect(x+3.1,y+28.1,10.2,.8);}
   }
   suite--;
  }
  c.fillStyle=band?'#334554':'#70818b';c.fillRect(0,f*512/13+36,256,band?3:1.3);
 }
 return cv;
 }
 const baseSheet=glazingSheet(1);let detailedSheet;
 const map=new T.CanvasTexture(baseSheet);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 function selectSheet(){
  const q=FutianQuality.value,high=q>.85;
  if(high&&!detailedSheet)detailedSheet=glazingSheet(2);
  const sheet=high?detailedSheet:baseSheet;
  if(map.image!==sheet){map.dispose();map.image=sheet;}
  map.anisotropy=high?6:q>.65?2:1;map.needsUpdate=true;
 }
 selectSheet();FutianQuality.onChange(selectSheet);
 const walls=new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xaab9c8,emissiveIntensity:.32,metalness:.36,roughness:.4,side:T.DoubleSide,vertexColors:true});
 const roof=new T.MeshStandardMaterial({roughness:.39,metalness:.36,side:T.DoubleSide,vertexColors:true});
 const metal=new T.MeshStandardMaterial({color:0xe3ddd2,vertexColors:true,metalness:.72,roughness:.29,side:T.DoubleSide});
 const litMetal=new T.MeshBasicMaterial({color:0xa8e0ff,transparent:true,opacity:.85,depthWrite:false});
 // Trace the real OSM shell at each elevation so the silver crown and its ribs stay on the facade.
 const ray=new T.Ray(),hit=new T.Vector3(),levels=[8,63,120,220,325,406.9,466.9,512,556.9,575,589.9,595,598.6];
 function surfaceAt(y,theta){
  const dx=Math.sin(theta),dz=Math.cos(theta);ray.origin.set(tower.x,y,tower.z);ray.direction.set(dx,0,dz);
  let reach=0;for(const [a,b,c] of skin)if(ray.intersectTriangle(a,b,c,false,hit))reach=Math.max(reach,hit.distanceTo(ray.origin));
  return reach?[tower.x+dx*(reach+.30),y,tower.z+dz*(reach+.30)]:null;
 }
 recordSkin=false;owner=mainBuilding;const inlay={p:[],uv:[],c:[],nightP:[],show:[]},pale=new T.Color('#dcdbd2');
 for(let side=0;side<4;side++)for(const flank of [-1,1]){
  const az=side*Math.PI/2+flank*.59;
  let previous=null;
  for(const level of levels){
   const a=az+flank*.105*Math.min(1,level/470);
   const center=surfaceAt(level,a);if(!center)continue;
   const width=(level>560?.52:1.30);
   const cross=[Math.cos(a)*width,0,-Math.sin(a)*width],point=(p,f)=>[p[0]+cross[0]*f,p[1],p[2]+cross[2]*f];
   const section={l:point(center,-1),r:point(center,1),m:[center[0]+Math.sin(a)*.4,level,center[2]+Math.cos(a)*.4]};
   if(previous){
    const face=(buf,a,b,c,d,col)=>{tri(buf,[a,b,c],[[0,0],[1,0],[1,1]],col);tri(buf,[a,c,d],[[0,0],[1,1],[0,1]],col);};
    face(meshData[2],previous.l,previous.m,section.m,section.l,pale);face(meshData[2],previous.m,previous.r,section.r,section.m,pale);
    const stripe=(q,dir)=>q.m.map((v,k)=>v+(q[dir][k]-v)*.34);
    face(inlay,stripe(previous,'l'),stripe(previous,'r'),stripe(section,'r'),stripe(section,'l'),pale);
   }
   previous=section;
  }
 }
 function batch(b,material){
  const g=new T.BufferGeometry(),survey=new T.Float32BufferAttribute(b.p,3),compact=new T.Float32BufferAttribute(b.nightP,3);
  FutianShow.attach(material);g.setAttribute('facadeShow',new T.Float32BufferAttribute(b.show,2));g.setAttribute('position',survey);g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeVertexNormals();
  const m=new T.Mesh(g,material);root.add(m);switches.push(on=>{g.setAttribute('position',on?compact:survey);g.computeBoundingSphere();});return m;
 }
 meshData.forEach((b,i)=>batch(b,[walls,roof,metal][i]));const trace=batch(inlay,litMetal);
 return {night(enabled){trace.visible=enabled;walls.emissiveIntensity=enabled?.58:.04;switches.forEach(fn=>fn(enabled));}};

};
})();
