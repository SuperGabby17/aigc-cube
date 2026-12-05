// Regional planting study for the roof gardens and the four mapped cultural parks.
// Species, individual crowns and seasonal flowers are illustrative, not a tree survey.
(() => {
 'use strict';
 const T=THREE,tau=Math.PI*2,parkIds=['way/488708061','way/527644858','way/776182783','way/527644859'];
 const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function leafAtlas(){
  const cv=document.createElement('canvas');cv.width=768;cv.height=512;
  const c=cv.getContext('2d'),random=rng(829304),tiles=256;
  function leaf(x,y,a,len,w,col){
   c.save();c.translate(x,y);c.rotate(a);c.fillStyle=col;
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w*.16,-len*.21,-w,-len*.58,.42,-len);
   c.bezierCurveTo(w*.72,-len*.63,w*.48,-len*.26,0,0);c.fill();
   if(len>9){c.beginPath();c.moveTo(.1,-1);c.lineTo(.15,-len*.86);c.lineWidth=.42;c.strokeStyle='rgba(218,236,162,.42)';c.stroke();}c.restore();
  }
  const palettes=[
   ['#48735c','#629675','#345d4b','#548261','#83aa72'],
   ['#647b48','#839658','#425d40','#77975c','#99ac75'],
   ['#556f46','#7e9356','#6b8753','#405e46','#a1aa64'],
   ['#2c5d4e','#467e68','#5c9972','#39684b','#81a179'],
   ['#536c42','#7e9258','#a5aa6b','#687e48','#b1b77b'],
   ['#426a4f','#78925b','#6b8654','#54724b','#92a565']
  ];
  for(let tile=0;tile<6;tile++){
   c.save();c.translate((tile%3)*tiles,Math.floor(tile/3)*tiles);c.beginPath();c.rect(4,4,248,248);c.clip();c.lineCap='round';
   const pal=palettes[tile],choose=()=>pal[Math.floor(random()*pal.length)];
   if(tile===4){
    // Strap-leaf grasses bend under the rain and taper individually.
    for(let i=0;i<120;i++){const side=random()-.5,base=127+side*39,len=75+random()*135,tip=127+side*(100+random()*155),y=240-len*(1-Math.abs(side)*.27),w=1+random()*2.8;
     c.fillStyle=choose();c.beginPath();c.moveTo(base-w,238);c.quadraticCurveTo(base+(tip-base)*.38,y+6,tip,y+(Math.abs(side)*34));c.quadraticCurveTo(base+(tip-base)*.33,y+13,base+w,238);c.closePath();c.fill();}
   }else{
    const n=tile===3?9:tile===2?12:15;
    for(let arm=0;arm<n;arm++){
     const a=(arm+.48)/n*2.44-1.22+(random()-.5)*.18,h=(139+random()*86)*(1-Math.abs(Math.sin(a))*.15);
     const rootX=126+(random()-.5)*18,rootY=239-random()*7;
     const point=t=>[rootX+Math.sin(a)*h*t*(.76+.24*t),rootY-Math.cos(a)*h*t+(tile===2?28:10)*t*t];
     const end=point(1),mid=point(.55);c.strokeStyle=tile===3?'#617459':'#696e54';c.lineWidth=tile===2?.98:1.54;
     c.beginPath();c.moveTo(rootX,rootY);c.quadraticCurveTo(mid[0],mid[1]-3,end[0],end[1]);c.stroke();
     const count=tile===3?19:tile===2?18:14;
     for(let i=2;i<=count;i++){const t=i/(count+1),p=point(t),s=Math.sin(Math.PI*t);
      for(const side of [-1,1]){
       const angle=a+side*(tile===3?.99:tile===2?.68:.72+random()*.34);
       const l=(tile===2?14:tile===3?6:9)+s*(tile===3?24:tile===2?23:15)*(.74+.39*random());
       const w=l*(tile===3?.11:tile===2?.115:tile===1?.45:.31);
       leaf(p[0]+(random()-.5)*3,p[1],angle,l,w,choose());
       if(tile===5&&i>count*.60&&random()<.18){const ex=p[0]+Math.sin(angle)*l*.75,ey=p[1]-Math.cos(angle)*l*.75;for(let f=0;f<3;f++)leaf(ex,ey,f*tau/3+.2,4+random()*4,3.2,['#b26985','#ce8491','#9d5c79'][f]);}
      }
     }
    }
   }
   c.restore();
  }
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
 }
 function bounds(points){
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);return {x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
 }
 function inRing(x,z,r){
  let inside=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[c,d]=r[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;}return inside;
 }
 function segmentDist(x,z,p,q){
  const dx=q[0]-p[0],dz=q[1]-p[1],f=clamp(((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(x-p[0]-dx*f,z-p[1]-dz*f);
 }
 function ringDist(x,z,r){let d=Infinity;for(let i=1;i<r.length;i++)d=Math.min(d,segmentDist(x,z,r[i-1],r[i]));return Math.min(d,segmentDist(x,z,r[r.length-1],r[0]));}
 function protection(geo){
  const exclusions=[...geo.buildings,...geo.areas.filter(a=>['plaza','water','playground','pitch','parking'].includes(a.kind))].filter(a=>a.outer).map(a=>({r:a.outer,b:bounds(a.outer)})).filter(o=>o.b.x1>190&&o.b.x0<490&&o.b.z1>-423&&o.b.z0<-20);
  const segs=[];for(const r of [...geo.roads,...geo.paths]){
   const w=Math.max(.65,(r.width||2.4)*.5);
   for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];if(Math.min(a[0],b[0])>495||Math.max(a[0],b[0])<195||Math.max(a[1],b[1])<-430||Math.min(a[1],b[1])>-20)continue;
    segs.push([a,b,w]);}
  }
  return function clearance(p,x,z){
   if(!inRing(x,z,p.outer))return -1;
   let free=ringDist(x,z,p.outer);
   for(const r of p.holes||[]){if(inRing(x,z,r))return -1;free=Math.min(free,ringDist(x,z,r));}
   for(const {r,b} of exclusions){
    if(x<b.x0-free||x>b.x1+free||z<b.z0-free||z>b.z1+free)continue;
    if(inRing(x,z,r))return -1;free=Math.min(free,ringDist(x,z,r));
   }
   for(const [a,b,w] of segs){
    if(x<Math.min(a[0],b[0])-w-free||x>Math.max(a[0],b[0])+w+free||z<Math.min(a[1],b[1])-w-free||z>Math.max(a[1],b[1])+w+free)continue;
    free=Math.min(free,segmentDist(x,z,a,b)-w);
   }
   return free;
  };
 }
 class Geometry {
  constructor(){this.pos=[];this.tint=[];this.uv=[];this.idx=[];this.norm=[];}
  face(v,color){
   const s=this.pos.length/3,c=new T.Color(color);for(const p of v){this.pos.push(...p);this.tint.push(c.r,c.g,c.b);}
   for(let i=1;i<v.length-1;i++)this.idx.push(s,s+i,s+i+1);
  }
  card(x,y,z,w,h,az,lean,tile,tint,phase){
   const sx=Math.cos(az)*w*.5,sz=Math.sin(az)*w*.5,kx=Math.sin(az)*lean,kz=-Math.cos(az)*lean,twist=(phase-.5)*.24;
   const start=this.pos.length/3;this.face([[x-sx,y,z-sz],[x+sx,y,z+sz],[x+sx*(1+twist)+kx,y+h,z+sz*(1+twist)+kz],[x-sx*(1-twist)+kx,y+h,z-sz*(1-twist)+kz]],tint);
   // A small UV inset prevents mipmapping from borrowing neighbouring species.
   const u=(tile%3)/3,v=1-Math.floor(tile/3)/2;
   this.uv.push(u+.010,v-.488,u+.323,v-.488,u+.323,v-.010,u+.010,v-.010);
   for(let j=0;j<4;j++){const dx=Math.sin(az)*(.30+phase*.19)+(j%2?.20:-.20)*Math.cos(az),dz=-Math.cos(az)*(.3+phase*.19)+(j%2?.20:-.20)*Math.sin(az);const ny=j<2?.57:.87,d=Math.hypot(dx,ny,dz);this.norm.push(dx/d,ny/d,dz/d);}
   return start;
  }
  mesh(name,material){
   if(!this.idx.length)return null;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));g.setIndex(this.idx);
   if(this.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
   if(this.norm.length)g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3));else g.computeVertexNormals();g.computeBoundingSphere();
   const m=new T.Mesh(g,material);m.name=name;return m;
  }
 }
 window.makeBookGardens=(group,geo)=>{
  const random=rng(183019559),atlas=leafAtlas(),night={value:0},zones=[];
  const soil=document.createElement('canvas');soil.width=soil.height=256;
  const sc=soil.getContext('2d'),rnd=rng(472210),groundColor=sc.createImageData(256,256);
  for(let i=0;i<256*256;i++){const x=i%256,z=Math.floor(i/256),grain=(rnd()-.5)*40;
   const shade=5*Math.sin(x*tau/256*3+Math.cos(z*tau/256*2))+4*Math.sin(z*tau/256*4)+grain;
   groundColor.data.set([80+shade*.86,90+shade,65+shade*.77,255],i*4);}
  sc.putImageData(groundColor,0,0);
  for(let i=0;i<3700;i++){const x=rnd()*256,z=rnd()*256,green=rnd()>.18;
   sc.strokeStyle=green?'rgba(164,173,118,.44)':'rgba(132,102,70,.54)';sc.lineWidth=green?.49:.87;
   sc.beginPath();sc.moveTo(x,z);sc.lineTo(x+(rnd()-.5)*5,z-1-rnd()*2.5);sc.stroke();}
  const lawnTexture=new T.CanvasTexture(soil);lawnTexture.colorSpace=T.SRGBColorSpace;lawnTexture.wrapS=lawnTexture.wrapT=T.RepeatWrapping;lawnTexture.anisotropy=2;
  const patch=document.createElement('canvas');patch.width=384;patch.height=512;
  const pc=patch.getContext('2d');pc.fillStyle='white';pc.fillRect(0,0,384,512);
  const ao=new T.CanvasTexture(patch);ao.flipY=false;
  const aoBounds={x:202,z:-422,w:288,h:405};
  function groundShadow(x,z,rx,rz,strength){
   pc.save();pc.translate((x-aoBounds.x)*384/aoBounds.w,(z-aoBounds.z)*512/aoBounds.h);
   pc.scale(rx*384/aoBounds.w,rz*512/aoBounds.h);const gradient=pc.createRadialGradient(0,0,0,0,0,1);
   gradient.addColorStop(0,'rgba(0,0,0,'+strength+')');gradient.addColorStop(.43,'rgba(0,0,0,'+strength*.66+')');gradient.addColorStop(1,'rgba(0,0,0,0)');pc.fillStyle=gradient;pc.fillRect(-1,-1,2,2);pc.restore();
  }
  function grassSurface(mat,park){
   const previous=mat.onBeforeCompile;
   mat.onBeforeCompile=(s,renderer)=>{
    previous.call(mat,s,renderer);s.uniforms.gardenLawn={value:lawnTexture};s.uniforms.gardenAO={value:ao};s.uniforms.gardenNight=night;
    s.vertexShader='varying vec3 soilPoint;'+(park?'attribute float culturalLawn;varying float isLawn;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsoilPoint=position;'+(park?'isLawn=culturalLawn;':''));
    s.fragmentShader='uniform sampler2D gardenLawn;uniform sampler2D gardenAO;uniform float gardenNight;varying vec3 soilPoint;'+(park?'varying float isLawn;':'')+'\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float leafFloor=IS_FLOOR;float shadeFromTrees=1.;
    if(leafFloor>.5){
     vec2 p=soilPoint.xz;
     shadeFromTrees=texture2D(gardenAO,(p-vec2(202.,-422.))/vec2(288.,405.)).r;
     vec3 grass=texture2D(gardenLawn,p*.23).rgb;
     float variation=.82+.19*sin(p.y*.17+sin(p.x*.16))+.075*cos(p.x*.51-p.y*.06);
     diffuseColor.rgb=grass*variation*(.50+.50*shadeFromTrees);
    }`.replace('IS_FLOOR',park?'isLawn':'1.-step(.004,abs(soilPoint.y-10.429))')).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(leafFloor>.5)totalEmissiveRadiance+=gardenNight*diffuseColor.rgb*(.12+.28*shadeFromTrees);
   `);
   };
   mat.customProgramCacheKey=()=>park?'culture-park-ground':'book-mulch-and-tree-bark';mat.needsUpdate=true;
  }
  const stats={parks:0,groundTrees:0,roofTrees:0,courtTrees:0,understoryGroups:0,leafSprays:0,parkPlantings:[],nearFoliageZones:0,draws:0,activeTriangles:0,overlapViolations:0,minGroundClearance:Infinity};
  const foliage=new T.MeshLambertMaterial({map:atlas,vertexColors:true,alphaTest:.28,side:T.DoubleSide});
  foliage.onBeforeCompile=s=>{
   s.uniforms.gardenNight=night;
   s.vertexShader='varying vec3 foliageWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfoliageWorld=position;');
   s.fragmentShader='varying vec3 foliageWorld; uniform float gardenNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float pool=.50+.50*cos(foliageWorld.z*.165+sin(foliageWorld.x*.16)*1.5);
    float wet=.42+.58*pool*pool;
    totalEmissiveRadiance+=gardenNight*diffuseColor.rgb*(vec3(.092,.14,.15)+vec3(.44,.32,.17)*wet);
   `);
  };
  const woodMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  grassSurface(woodMat,false);
  const distantMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  distantMat.onBeforeCompile=s=>{s.uniforms.gardenNight=night;s.fragmentShader='uniform float gardenNight;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gardenNight*diffuseColor.rgb*.31;');};
  function zone(parent,name){const o={parent,name,wood:new Geometry(),sprays:new Geometry(),distant:new Geometry(),x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity};zones.push(o);return o;}
  function locate(o,x,z,r){o.x0=Math.min(o.x0,x-r);o.z0=Math.min(o.z0,z-r);o.x1=Math.max(o.x1,x+r);o.z1=Math.max(o.z1,z+r);}
  function branch(g,a,b,r0,r1,tint){
   const sides=5,p=(q,i,r)=>[q[0]+r*Math.cos(i*tau/sides),q[1],q[2]+r*Math.sin(i*tau/sides)];
   for(let i=0;i<sides;i++)g.face([p(a,i,r0),p(b,i,r1),p(b,i+1,r1),p(a,i+1,r0)],tint);
  }
  function farCrown(g,x,y,z,w,h,type,shift,low=false){
   const pal=[['#2d5145','#466d52','#5f7c54'],['#3d5540','#667951','#78905d'],['#445a43','#677e53','#83905a'],['#395b48','#537558','#6e8965'],['#546846','#708056','#8d985f'],['#485e48','#647951','#8a7967']][type];
   const n=low?5:6,point=(i,v,r)=>{const a=i*tau/n+shift,j=1+.10*Math.sin(a*3+shift);return [x+Math.cos(a)*w*r*j,y+v*h,z+Math.sin(a)*w*.91*r*j];};
   for(let i=0;i<n;i++){
    if(!low)g.face([[x,y+.06*h,z],point(i+1,.51,1),point(i,.51,1)],pal[0]);
    g.face([point(i,low?.18:.51,1),[x+.08*w,y+h,z],point(i+1,low?.18:.51,1)],pal[i%3===0?1:2]);
   }
  }
  function sprays(o,x,y,z,w,h,n,tile){
   const col=new T.Color(),jitter=random()*tau;
   for(let j=0;j<n;j++){
    const a=j*2.39996+jitter,rr=(j===n-1?.07:.5+.39*random()),spread=w*rr;
    const rngShade=.73+random()*.30,rad=1.12+random()*.27;
    col.setRGB(rngShade*.95,rngShade,rngShade*.91);
    o.sprays.card(x+Math.cos(a)*spread*.63,y+h*(j===n-1?.19:random()*.24),z+Math.sin(a)*spread*.62,
     w*rad*(j===n-1?1.16:1.35),h*(.77+.24*random()),a+Math.PI/2+(random()-.5)*.35,w*(.26+random()*.34),tile,col,random());
   }
   stats.leafSprays+=n;
  }
  function under(o,x,y,z,w,h,tile){
   groundShadow(x,z,w*1.44,w*.97,.45);
   locate(o,x,z,w);farCrown(o.distant,x,y,z,w,h,tile,random()*tau,true);sprays(o,x,y,z,w,h,tile===4?3:5,tile);stats.understoryGroups++;
  }
  function tree(o,x,y,z,w,h,type,place){
   groundShadow(x+.27*w,z-.17*w,w*1.52,w*1.19,.64);groundShadow(x,z,w*.42,w*.38,.65);
   locate(o,x,z,w);stats[place+'Trees']++;
   const ct=type===1?6:5,tone=type===1?'#8a8073':'#79766a',lean=(random()-.5)*.34,base=[x,y,z],fork=[x+lean,y+h*.46,z+lean*.4];
   branch(o.wood,base,fork,h*.024,h*.016,tone);
   for(let j=0;j<ct;j++){
    const a=j*2.39996+random()*.45,r=j===ct-1?.05:w*(.28+.31*random()),top=j===ct-1;
    const cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r,bottom=y+h*(top?.64:.40+random()*.11);
    const ww=w*(type===2?.50:.52+random()*.15),hh=h*(top?.38:type===2?.55:.41);
    if(j%2===0||top)branch(o.wood,fork,[cx,bottom+hh*.42,cz],h*.012,h*.004,tone);
    farCrown(o.distant,cx,bottom,cz,ww,hh,type,a);
    sprays(o,cx,bottom,cz,ww,hh,type===2?5:7,type);
   }
  }
  function roof(parent,b,cx,cz){
   const o=zone(parent,'书城屋顶和庭园 '+b.id),courtyard=o;
   for(const [dx,dz,w,h,t] of [[-3.5,-3.0,3.1,9.2,0],[4.2,1.5,2.4,7.3,2],[-.8,5.7,2.15,6.0,1]])tree(courtyard,cx+dx,.30,cz+dz,w,h,t,'court');
   for(let j=0;j<26;j++){
    const a=j*2.39996,r=2.5+Math.sqrt(random())*7.2;
    under(courtyard,cx+Math.cos(a)*r,.31,cz+Math.sin(a)*r,.7+random()*.8,.7+random()*1.27,[3,4,5,3][j%4]);
   }
   return o;
  }
  function roofBed(o,x,y,z,i){
   o.wood.face([[x-3.90,10.429,z-6.14],[x-3.90,10.429,z+6.14],[x+3.90,10.429,z+6.14],[x+3.90,10.429,z-6.14]],'#637952');
   const main=i%4!==1,offsetSeed=random()>.5?1:-1;
   if(main)tree(o,x+offsetSeed*(.48+random()*.75),y,z+(random()-.5)*3.0,1.8+random()*.60,3.6+random()*2.1,[0,2,1,0][i%4],'roof');
   const types=i%4===0?[3,3,4,0,5]:i%4===1?[4,2,4,5,4]:i%4===2?[1,3,0,3,4]:[3,3,5,0,4];
   for(let j=0;j<16;j++){
    const gx=(j%3-1)*2.05+(random()-.5)*.76,gz=-4.8+Math.floor(j/3)*1.82+(random()-.5)*.65;
    const kind=types[(j+i)%types.length],w=.69+random()*.38,h=kind===4?.55+random()*.55:kind===0||kind===1?.87+random()*.7:.72+random()*.59;
    under(o,x+gx,y,z+gz,w,h,kind);
   }
  }
  const clearance=protection(geo);
  for(const [idIndex,id] of parkIds.entries()){
   const area=geo.areas.find(a=>a.id===id);if(!area)continue;
   const o=zone(group,'书城两翼文化公园 '+id),b=bounds(area.outer),trees=[],audit={id,trees:0,shrubs:0};stats.parks++;stats.parkPlantings.push(audit);
   // Retain mapped clearings, children's play space and entrance paths. Test
   // the full planted radius and an extra margin for the drainage edge.
   const record=(x,z,r)=>{const c=clearance(area,x,z)-r;stats.minGroundClearance=Math.min(stats.minGroundClearance,c);if(c<0)stats.overlapViolations++;};
   for(let gz=b.z0+7;gz<b.z1-5;gz+=10.8)for(let gx=b.x0+6;gx<b.x1-5;gx+=10.3){
    const x=gx+(random()-.5)*7.1,z=gz+(random()-.5)*7.1,r=2.5+random()*1.65;
    if(random()<.19||clearance(area,x,z)<r*1.35+.56||trees.some(t=>Math.hypot(x-t[0],z-t[1])<r+t[2]+1.16))continue;
    const type=[0,0,1,2,0,1,2][(audit.trees+idIndex*2)%7];
    tree(o,x,.09,z,r,6.1+random()*3.5,type,'ground');trees.push([x,z,r]);audit.trees++;record(x,z,r*1.35);
   }
   for(let gz=b.z0+4;gz<b.z1-3;gz+=8.9)for(let gx=b.x0+4;gx<b.x1-3;gx+=8.7){
    const x=gx+(random()-.5)*5,z=gz+(random()-.5)*5,choice=random();
    if(choice<.41)continue;
    const n=choice>.84?6:3;
    for(let j=0;j<n;j++){const a=j*2.4,d=j===0?0:1.1+random()*.82,px=x+Math.cos(a)*d,pz=z+Math.sin(a)*d,r=.75+random()*.52;
     if(clearance(area,px,pz)<r*1.35+.48||trees.some(t=>Math.hypot(px-t[0],pz-t[1])<.65))continue;
     const tile=[3,4,5,4,3,2][(j+idIndex+Math.floor(choice*4))%6];
     under(o,px,.055,pz,r,.64+random()*.88,tile);audit.shrubs++;record(px,pz,r*1.35);
    }
   }
  }
  function finish(){
   // The four lawns already have a park surface in the street mesh. Tag only
   // their mapped vertices, preserving crossings and avoiding stacked polygons.
   const parkMesh=group.parent?.getObjectByName('OSM 公园用地');
   if(parkMesh){
    const key=(x,z)=>Math.round(x*100)+','+Math.round(z*100);
    const mapped=new Set(geo.areas.filter(a=>parkIds.includes(a.id)).flatMap(a=>[a.outer,...a.holes||[]].flat().map(p=>key(...p))));
    const pos=parkMesh.geometry.attributes.position,mask=new Uint8Array(pos.count);
    for(let i=0;i<pos.count;i++)mask[i]=Number(mapped.has(key(pos.getX(i),pos.getZ(i))));
    parkMesh.geometry.setAttribute('culturalLawn',new T.Uint8BufferAttribute(mask,1));grassSurface(parkMesh.material,true);
   }
   ao.needsUpdate=true;
   for(const o of zones){
    for(const [key,mat,label] of [['wood',woodMat,'树干分枝'],['sprays',foliage,'细叶叶簇'],['distant',distantMat,'远景树冠']]){
     const m=o[key].mesh(o.name+' · '+label,mat);o[key]=m;if(m){m.visible=key!=='sprays';o.parent.add(m);}
    }o.level=null;
   }
   stats.minGroundClearance=Math.round(100*stats.minGroundClearance)/100;
  }
  function update(cam,quality=1){
   if(!cam)return;
   stats.nearFoliageZones=0;stats.draws=0;stats.activeTriangles=0;
   const p=cam.position,admit=quality<.70?100:162;
   for(const o of zones){
    const d=Math.hypot(Math.max(0,o.x0-p.x,p.x-o.x1),Math.max(0,o.z0-p.z,p.z-o.z1),Math.max(0,p.y-15));
    const near=d<(o.level===1?admit+10:admit),level=near?1:d<930?0:-1;
    if(level===1)stats.nearFoliageZones++;
    if(level!==o.level){if(o.wood)o.wood.visible=level>=0;if(o.sprays)o.sprays.visible=near;if(o.distant)o.distant.visible=level===0;o.level=level;}
    for(const m of [o.wood,o.sprays,o.distant])if(m?.visible){stats.draws++;stats.activeTriangles+=m.geometry.index.count/3;}
   }
  }
  return {roof,roofBed,finish,update,stats,setNight:on=>{night.value=on?1:0;}};
 };
})();
