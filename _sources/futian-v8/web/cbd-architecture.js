// Survey footprints: © OpenStreetMap contributors, ODbL. Architectural references are listed in sources below.
(() => {
'use strict';
const T=THREE;
const ids={podium:'way/193921213',main:'way/776141677',west:'way/776141678',east:'way/776141679',hotel:'way/237818420',hotelBase:'way/269974974',platform:'relation/12502051',exchange:'way/529086136',exchangeLobby:'relation/12502052',exchangeSite:'way/923157986'};
Object.assign(ids,{dab:'way/612997286',fude:'way/617162834',taiping:'way/269895573'});
// Map metres. Each façade is parameterised from the viewer's left to right. The same surface is used by the LED installer.
const dabCenter=[-84.55,-1351.80],faces=['north','west','south','east'],mix=(a,b,t)=>a+(b-a)*t;
function dabPoint(face,u,y){
 const t=Math.max(0,Math.min(1,y/375.6)),p=4.35-.82*t,s=1-.055*(1-t)**5+.028*Math.sin(Math.PI*t)-.122*t**3;
 const e=(u*2-1)*Math.pow(.5,1/p),n=Math.pow(1-Math.abs(e)**p,1/p);
 const cx=dabCenter[0]+1.5*t*t,cz=dabCenter[1]+.85*Math.sin(Math.PI*t);
 const fold=Math.exp(-((u-.5)**2)/.031)*(1-Math.min(1,Math.abs((u-.5)*2))**2);
 const hollow=(face==='west'||face==='east'?3.65:1.1)*fold*t**1.7;
 if(face==='north') return [cx+23.87*s*e,y,cz+26.48*s*n-hollow];
 if(face==='west') return [cx+23.87*s*n-hollow,y,cz-26.48*s*e];
 if(face==='south') return [cx-23.87*s*e,y,cz-26.48*s*n+hollow];
 return [cx-23.87*s*n+hollow,y,cz+26.48*s*e];
}
window.FutianCbdSurfaces={dab(face,u,y){
 const a=dabPoint(face,u-.001,y),b=dabPoint(face,u+.001,y),dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);
 return {position:dabPoint(face,u,y),normal:[-dz/l,0,dx/l]};
}};
const sources={
 greatChina:['https://www.szft.gov.cn/xxgk/zwgk/gzxx/zsyz/content/post_4220865.html','https://www.skyscrapercenter.com/building/great-china-international-exchange-square/1847'],
 hotel:['https://www.wongtung.com/en/projects/futian-shangri-la-hotel-kerry-plaza/','https://thornton.s3.amazonaws.com/content_files/108/Futian_Shangrila_Project.pdf'],
 exchange:['https://www.oma.com/projects/shenzhen-stock-exchange'],
 dab:['https://www.kpf.com/project/shenzhen-center','https://www.skyscrapercenter.com/building/dabaihui-plaza/14198'],
 fude:['https://wxpt-hw.funde-ins.com/c/501/501588.shtml','https://www.skyscrapercenter.com/building/sino-life-insurance-building/14845','https://www.scraperbase.com/x/China/Shenzhen/Sino_Life_Insurance_Building'],
 taiping:['https://www.nikken.co.jp/en/about/p4iusj0000001i1f-att/NJ09_.pdf','https://www.zjszzs.com/product/617.html']
};
window.FutianCbdHosts=new Set(Object.values(ids));
window.makeCbdArchitecture=(scene,geo,far)=>{
 const group=new T.Group();group.name='大中华国际交易广场 · 福田香格里拉 · 深交所';scene.add(group);
 const buildings=new Map([...geo.buildings,...far.buildings].map(b=>[b.id,b]));
 const p=[],compact=[],kind=[],uv=[],signs=[],show=[],litHosts=new Set();let owner;
 const hostGains=new Map(),materialFamily=new Set([0,1,2,7,10,11,12]);
 const ring=b=>{const a=b.outer.slice();if(a.length&&a.at(-1)[0]===a[0][0]&&a.at(-1)[1]===a[0][1])a.pop();return a;};
 const byKey=k=>buildings.get(ids[k]);
 const assign=k=>{owner=byKey(k);return ring(owner);};
 const center=r=>[0,1].map(i=>(Math.min(...r.map(v=>v[i]))+Math.max(...r.map(v=>v[i])))*.5);
 const at=(v,y)=>[v[0],y,v[1]];
 function tri(a,b,c,r,ua,ub,uc){
  const family=owner.id===ids.west||owner.id===ids.east,showOwner=family?byKey('main'):owner.id===ids.exchange&&FutianShow.host(byKey('exchangeSite'))?byKey('exchangeSite'):owner;
  const gain=materialFamily.has(r)?FutianShow.host(showOwner)*(r===0?(family?.81:.91):r===1?.50:r>=10?.80:.59):0;
  if(gain){litHosts.add(showOwner.id);hostGains.set(owner.id,gain);}
  for(const [v,tex] of [[a,ua],[b,ub],[c,uc]]){
   const q=FutianLayout.localPoint(owner,v[0],v[2]);p.push(...v);compact.push(q[0],v[1],q[1]);
   uv.push(...(tex||[v[0],v[2]]));kind.push(r);show.push(gain,family?137:showOwner.height);
  }
 }
 function quad(a,b,c,d,r,u0=0,u1=Math.hypot(b[0]-a[0],b[2]-a[2])){
  const tx=v=>[v===a||v===d?u0:u1,v[1]];tri(a,b,c,r,tx(a),tx(b),tx(c));tri(a,c,d,r,tx(a),tx(c),tx(d));
 }
 const level=(r,y)=>r.map((v,i)=>at(v,typeof y==='function'?y(v,i):y));
 const shrink=(r,c,sx,sz=sx)=>r.map(([x,z])=>[c[0]+(x-c[0])*sx,c[1]+(z-c[1])*sz]);
 function walls(lo,hi,r){
  let u=0;for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length,w=Math.hypot(lo[j][0]-lo[i][0],lo[j][2]-lo[i][2]);quad(lo[i],lo[j],hi[j],hi[i],r,u,u+w);u+=w;}
 }
 function cap(boundary,r,holes=[]){
  const v=q=>new T.Vector2(q[0],q[2]),h=holes.map(a=>a.map(v)),all=[...boundary,...holes.flat()];
  const faces=T.ShapeUtils.triangulateShape(boundary.map(v),h);
  for(const f of faces)tri(all[f[0]],all[f[1]],all[f[2]],r);
 }
 function slab(r,base,top,material,roofMaterial=4,holes=[]){
  walls(level(r,base),level(r,top),material);
  holes.forEach(h=>walls(level(h,base),level(h,top),material));cap(level(r,top),roofMaterial,holes.map(h=>level(h,top)));
 }
 function rod(a,b,rad,r,sides=5){
  const va=new T.Vector3(...a),vb=new T.Vector3(...b),axis=vb.clone().sub(va).normalize();
  const v1=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.85?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(rad);
  const v2=new T.Vector3().crossVectors(axis,v1),lo=[],hi=[];
  for(let i=0;i<sides;i++){const t=i*Math.PI*2/sides,off=v1.clone().multiplyScalar(Math.cos(t)).addScaledVector(v2,Math.sin(t));lo.push(va.clone().add(off).toArray());hi.push(vb.clone().add(off).toArray());}walls(lo,hi,r);
 }
 function oval(c,rx,rz,n=32){return Array.from({length:n},(_,i)=>{const t=i*Math.PI*2/n;return[c[0]+rx*Math.cos(t),c[1]+rz*Math.sin(t)];});}
 function contour(r,y,rad,m){const h=level(r,y);h.forEach((q,i)=>rod(q,h[(i+1)%r.length],rad,m,4));}
 // Measured backwards from a facade to the actual OSM perimeter, used for the central applied colonnades.
 function edgeZ(r,x,north){
  const crossings=[];for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];if((a[0]>x)===(b[0]>x))continue;crossings.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]));}
  return north?Math.max(...crossings):Math.min(...crossings);
 }
 function sign(text,x,y,z,width,height,north,color){
  const cv=document.createElement('canvas');cv.width=128;cv.height=384;const ctx=cv.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
  const characters=Array.from(text);ctx.fillStyle=color;ctx.font='650 108px "PingFang SC","Microsoft YaHei",sans-serif';characters.forEach((s,i)=>ctx.fillText(s,64,384*(i+.5)/characters.length,123));
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;const material=new T.MeshBasicMaterial({map,transparent:true,alphaTest:.2,depthWrite:false,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-2});
  const m=new T.Mesh(new T.PlaneGeometry(width,height),material);m.name=text;m.rotation.y=north?0:Math.PI;m.position.set(x,y,z);group.add(m);const q=FutianLayout.localPoint(owner,x,z);signs.push({m,x,z,q});
 }
 // Curled glass feathers meet their pale roof ridges. Their long upright ribs turn through a quarter arc.
 function feather(r,base,height,main){
  const c=center(r),sx=main?.94:.85,sz=main?.92:.83,shoulder=height-17;
  const sections=[level(r,base),level(r,shoulder)];
  for(let s=1;s<=5;s++){const t=s*Math.PI/10,rr=shrink(r,c,1-(1-sx)*(1-Math.cos(t)),1-(1-sz)*(1-Math.cos(t)));sections.push(level(rr,height-17+17*Math.sin(t)));}
  for(let i=1;i<sections.length;i++)walls(sections[i-1],sections[i],0);
  cap(sections.at(-1),4);const topRing=shrink(r,c,sx,sz);contour(topRing,height+.06,.36,13);
  let accum=0;
  for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<.1)continue;
   for(let s=3.2-(accum%3.2);s<=len;s+=3.2){
    const u=s/len,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u,dx=x-c[0],dz=z-c[1];
    if(main&&Math.abs(dx)<29)continue;
    // Only the end returns carry the uninterrupted feathers; every floor of the dark center remains visible.
    const outside=main?Math.abs(dx)>58:Math.abs(dx)>17||Math.abs(dz)>16;
    if(!outside)continue;
    const q=[x+dx*.004,z+dz*.004],start=outside&&((i%5)===0)?base+1:shoulder-10;
    let last=at(q,start);const origin=at(q,shoulder);rod(last,origin,main?.24:.29,4);last=origin;
    for(let s=1;s<=5;s++){const t=s*Math.PI/10,tip=[q[0]-dx*(1-sx)*(1-Math.cos(t)),shoulder+17*Math.sin(t)+.08,q[1]-dz*(1-sz)*(1-Math.cos(t))];rod(last,tip,.32,s>2?13:4);last=tip;}
   }accum+=len;
  }
 }
 const podium=assign('podium');slab(podium,.24,28.8,6,3);contour(podium,27.4,.55,4);
 for(const north of [false,true])for(let x=45;x<146;x+=5.9){const z=edgeZ(podium,x,north);if(Number.isFinite(z))rod([x,1.8,z],[x,27.5,z],.67,4,6);}
 const court=[94,-1412],pool=oval(court,17,25,42).map(([x,z])=>[x+2.9*Math.sin((z+1410)*.1),z]);
 slab(pool,28.86,29.18,3,8);contour(pool,29.23,.32,4);
 for(const pos of [[84,-1404],[105,-1425],[87,-1432]])slab(oval(pos,2.5,4.25,12),29.2,29.7,3,9);
 for(const pos of [[72,-1414],[115,-1410],[89,-1442],[100,-1385]]){
  const [x,z]=pos;rod([x,29,z],[x,32.6,z],.11,4);
  const shade=oval(pos,2.1,2.1,8);for(let i=0;i<8;i++)tri(at(shade[i],32.15),at(shade[(i+1)%8],32.15),[x,33,z],4);
 }
 const main=assign('main'),mc=[94,-1357];
 feather(main,28.8,165,true);
 // Central crown rises independently above both shoulder wings: ribbed dark tower, open arcade, flared disk and helipad.
 const drum=oval(mc,23.8,18.4,42),rim=oval(mc,26.8,20.4,42);
 slab(drum,157.8,177.2,0,3);
 for(const north of [true,false])for(let x=74;x<=114;x+=4){
  const z=edgeZ(main,x,north);if(!Number.isFinite(z))continue;const outward=north?.4:-.4;
  rod([x,29.1,z+outward],[x,161.6,z+outward],.61,4,6);
  const theta=Math.acos((x-94)/23.8),zd=mc[1]+(north?1:-1)*18.4*Math.sin(theta);
  rod([x,161.6,z+outward],[x,177.4,zd],.65,4,6);
 }
 for(let i=0;i<22;i++){
  const t=2*Math.PI*i/22,step=2*Math.PI/22;
  const a=[mc[0]+23.4*Math.cos(t),177.3,mc[1]+18.1*Math.sin(t)],b=[mc[0]+23.4*Math.cos(t),185.4,mc[1]+18.1*Math.sin(t)];
  rod(a,b,.73,13,6);
  for(const direction of [-1,1]){const a=t+direction*step*.43;rod(b,[mc[0]+25.5*Math.cos(a),189.8,mc[1]+19.6*Math.sin(a)],.69,4,6);}
 }
 walls(level(drum,189.15),level(rim,192.5),4);slab(rim,192.5,193.3,13,3);
 const heli=oval(mc,21.2,17.5,42);slab(heli,193.31,194.8,3,3);contour(oval(mc,16.6,13),194.86,.27,4);
 for(const x of [-2.4,2.4])rod([94+x,194.94,mc[1]-4],[94+x,194.94,mc[1]+4],.32,4,4);rod([91.6,194.94,mc[1]],[96.4,194.94,mc[1]],.32,4,4);
 for(const n of [true,false])sign('大中华',94,159,n?-1336.3:-1377.7,6.5,16,n,n?'#fff4d4':'#ffdcc8');
 for(const k of ['west','east']){
  const r=assign(k),c=center(r);feather(r,28.8,125,false);
  // Two staggered feathers on each tower mirror the tiled roof terraces visible from the south.
  const rr=shrink(r,c,.80,.78).map(([x,z])=>[x,z+3.2]);feather(rr,118,137,false);
 }
 const hb=assign('hotelBase');slab(hb,.2,23.5,6,3);contour(hb,22.5,.42,4);
 const hotel=assign('hotel'),hc=center(hotel),hotelLevels=[[23.5,1],[62,.997],[125,.968],[176,.90],[187,.87],[190.4,.85]];
 let previous;
 hotelLevels.forEach(([h,s],i)=>{const rr=shrink(hotel,hc,s),upper=level(rr,v=>h+(i>=hotelLevels.length-2?.037*(v[0]-hc[0]):0));if(previous)walls(previous,upper,1);previous=upper;if(i===hotelLevels.length-1)cap(upper,4);});
 for(const [h,s] of [[62,.997],[117,.972],[180,.891]]){const r=shrink(hotel,hc,s+.008);slab(r,h,h+1.1,4,4);}
 for(let i=0;i<hotel.length;i++){const a=hotel[i],b=hotel[(i+1)%hotel.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3.6));
  for(let j=0;j<n;j++){const u=j/n,dx=(a[0]+(b[0]-a[0])*u-hc[0]),dz=(a[1]+(b[1]-a[1])*u-hc[1]);let last;
   hotelLevels.forEach(([h,s],k)=>{const pos=[hc[0]+dx*(s+.004),h+(k>=4?.037*dx:0),hc[1]+dz*(s+.004)];if(last)rod(last,pos,.14,4,4);last=pos;});}
 }
 const shaft=assign('exchange');slab(shaft,.3,245.8,2,3);
 const platform=assign('platform'),holes=owner.holes.map(h=>ring({outer:h}));slab(platform,36,64,7,3,holes);cap(level(platform,36),3,holes.map(h=>level(h,36)));
 for(const [i,a] of platform.entries()){
  const b=platform[(i+1)%platform.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(length/15));if(length<5)continue;
  for(let j=0;j<n;j++){const sample=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],s=sample(j/n),m=sample((j+.5)/n),e=sample((j+1)/n);rod(at(s,36.8),at(m,62.7),.59,3,4);rod(at(m,62.7),at(e,36.8),.59,3,4);}
 }
 for(const h of [36.5,63.3])contour(platform,h,.67,4);
 // Thin paved plinth and open plaza below the elevated platform. Do not extrude the OSM site envelope to tower height.
 const site=assign('exchangeSite');slab(site,.10,.42,3,3);
 for(let x=876;x<985;x+=35)for(let z=-812;z<-740;z+=36){if(x>897&&x<958)continue;rod([x,.5,z],[x,35.9,z],1.0,3,8);}
 for(const q of [[861,-752],[865,-801],[979,-806],[978,-745]]){slab(oval(q,6,3.3,12),64.1,64.6,3,9);}
 // Futian's three different high-rise envelopes share the city light-show projection but retain their real profiles.
 const lettering=[],planeAt=(ring,x,y,north)=>[x,y,edgeZ(ring,x,north)+(north?.28:-.28)];
 function word(text,position,normal,w,h,color){lettering.push({owner,text,position,normal,w,h,color});}
 const fudeBase=assign('fude'),fude=ring(geo.parts.find(part=>part.id==='way/617162833')),fc=center(fude);
 slab(fudeBase,.22,25,6,3);slab(fude,24.5,219,10,3);
 // Full-height blue curtain wall in nine glazed blocks, horizontally separated by recessed black service floors.
 for(const h of [27,51,72,94,117,140,162,183,204]){const band=shrink(fude,fc,1.006),tall=h===72||h===140;
  slab(band,h,h+(tall?3.20:.72),15,4);
 }
 for(const corner of [[-51.5,-233.6],[-52.1,-300.6],[-96,-300.3],[-95.4,-233.2]])rod(at(corner,26),at(corner,218.7),.28,4,4);
 const fr=shrink(fude,fc,.94);slab(fr,218.9,219.1,4,3);
 word('富德生命保险大厦',planeAt(fude,-73,208,true),[0,0,1],37,6.0,'#fff4c9');
 word('富德生命',[-51.15,202,-268],[1,0,-.008],38,6.0,'#ffe0a0');
 word('富德生命',planeAt(fude,-74,208,false),[0,0,-1],31,5.8,'#fff4c9');
 // KPF's gently swelling, deeply fluted tower and double crown. The shallow white eyebrows rise and fall independently of the floor.
 assign('dab');
 const pieces=10;
 function dabRing(y,offset=0,drop=0,wave=0){const pts=[];
  for(let f=0;f<4;f++)for(let j=0;j<pieces;j++){
   const u=j/pieces,{position:a,normal:n}=window.FutianCbdSurfaces.dab(faces[f],u,y),phase=f+u;
   pts.push([a[0]+n[0]*offset,y-drop*(.5+.5*Math.cos(phase*Math.PI*.5-.24))+wave*Math.sin(phase*Math.PI+.015*y),a[2]+n[2]*offset]);
  }return pts;
 }
 let lastDab=dabRing(.45);
 for(let i=1;i<=24;i++){const h=338*i/24,top=dabRing(h);walls(lastDab,top,11);lastDab=top;}
 // A band is glazed on its vertical edge and silver on its upper/outer lip; the horizontal floor never moves.
 for(let y=5.6;y<337;y+=4.75){const start=dabRing(y,.12,0,.61),lip=dabRing(y+.43,.45,0,.61),top=dabRing(y+.88,.26,0,.61);walls(start,lip,17);walls(lip,top,4);}
 const inner=y=>dabRing(y).map(q=>[mix(dabCenter[0],q[0],.73),q[1],mix(dabCenter[1],q[2],.73)]);
 let crownBase=inner(337);const crownInner=inner(367.6);walls(crownBase,crownInner,18);cap(crownInner,3);
 for(let y=338;y<=371;y+=4.8){const curve=dabRing(y,.14,7.1,.62),edge=dabRing(y+.75,.41,7.1,.62);walls(curve,edge,13);}
 const rimBase=dabRing(373.8,.24,7.9),rimTop=dabRing(375.6,.29,7.9);walls(rimBase,rimTop,17);
 // Exposed taller mullions form a separate outer screen; it reveals the golden inner glass drum at oblique angles.
 for(let k=0;k<rimTop.length;k+=1){const f=k/pieces|0,u=(k%pieces)/pieces,b=dabPoint(faces[f],u,334.2);rod(b,rimBase[k],k%2?.19:.29,k%4?4:13,4);}
 for(const [face,u] of [['north',.51],['south',.49]]){const m=window.FutianCbdSurfaces.dab(face,u,351);word('大百汇广场',[m.position[0]+m.normal[0]*.90,351,m.position[2]+m.normal[2]*.90],m.normal,25,4.7,'#fff5cd');}
 const taiping=assign('taiping'),tc=center(taiping),topHole=shrink(taiping,tc,.34);
 slab(taiping,.27,216,12,3,[topHole]);walls(level(topHole,215),level(topHole,226),15);
 const topGrid=level(taiping,(q,i)=>i===0||i===1?226:228);
 walls(level(taiping,215.7),topGrid,12);cap(topGrid,3,[level(topHole,225)]);
 // Nikken's triangular-section mullions modulate sunlight over large nine-sided glazing units.
 const tSmall=shrink(taiping,tc,.995);
 for(let i=0;i<4;i++){
  const a=tSmall[i],b=tSmall[(i+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],n=new T.Vector2(dz,-dx).normalize();
  if((a[0]-tc[0])*n.x+(a[1]-tc[1])*n.y<0)n.multiplyScalar(-1);
  const sample=(u,h,offset)=>[mix(a[0],b[0],u)+n.x*offset,h,mix(a[1],b[1],u)+n.y*offset];
  for(let j=0;j<=7;j++){const u=j/7,cr=j===0||j===7;
   const left=Math.max(0,u-.014),right=Math.min(1,u+.014),top=cr?227.6:221.8;
   if(right>u)quad(sample(u,8,.88),sample(right,8,.1),sample(right,top,.1),sample(u,top,.88),4);
   if(left<u)quad(sample(left,8,.1),sample(u,8,.88),sample(u,top,.88),sample(left,top,.1),17);
  }
  for(let h=10;h<220;h+=8.7){quad(sample(0,h,.1),sample(1,h,.1),sample(1,h+.55,.83),sample(0,h+.55,.83),17);quad(sample(0,h+.55,.83),sample(1,h+.55,.83),sample(1,h+1.1,.1),sample(0,h+1.1,.1),4);}
 }
 word('太平金融大厦',[762,210,-692.15],[.004,0,1],38,6.2,'#eef6ff');
 word('中国太平',[790.32,210,-717.8],[1,0,-.008],33.5,6,'#ecf5ff');
 // Atlas planes use real facade normals and share one material and one draw across the three sites.
 const sig=document.createElement('canvas');sig.width=1024;sig.height=512;const sc=sig.getContext('2d'),tile=100;
 const unique=[...new Set(lettering.map(l=>l.text))];
 const labelP=[],labelCompact=[],labelUV=[],labelIx=[];
 unique.forEach((txt,i)=>{const y=i*tile;sc.save();sc.translate(512,y+51);sc.scale(2.02,1);sc.font='700 83px "PingFang SC","Microsoft YaHei",sans-serif';sc.textAlign='center';sc.textBaseline='middle';sc.lineJoin='round';sc.fillStyle=lettering.find(l=>l.text===txt).color;
  sc.shadowColor='#081420';sc.shadowBlur=6;sc.strokeStyle='#16232e';sc.lineWidth=8;sc.strokeText(txt,0,0,480);sc.shadowBlur=0;sc.fillText(txt,0,0,480);sc.restore();});
 for(const label of lettering){const {owner:b,position:[x,y,z],normal:[nx,,nz],w,h}=label,v=unique.indexOf(label.text)*tile,idx=labelP.length/3;
  for(const [u,t] of [[0,0],[1,0],[1,1],[0,1]]){const scale=(u-.5)*w,xx=x+nz*scale,zz=z-nx*scale,yy=y+(t-.5)*h,q=FutianLayout.localPoint(b,xx,zz);labelP.push(xx,yy,zz);labelCompact.push(q[0],yy,q[1]);labelUV.push(u,1-(v+tile*(1-t))/512);}
  labelIx.push(idx,idx+1,idx+2,idx,idx+2,idx+3);}
 const labelGeo=new T.BufferGeometry(),dayLabels=new T.Float32BufferAttribute(labelP,3),nightLabels=new T.Float32BufferAttribute(labelCompact,3);
 labelGeo.setAttribute('position',dayLabels);labelGeo.setAttribute('uv',new T.Float32BufferAttribute(labelUV,2));labelGeo.setIndex(labelIx);
 const textMap=new T.CanvasTexture(sig);textMap.colorSpace=T.SRGBColorSpace;const labelMesh=new T.Mesh(labelGeo,new T.MeshBasicMaterial({map:textMap,transparent:true,alphaTest:.14,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 labelMesh.name='实景楼名 · 富德生命、大百汇广场和中国太平';group.add(labelMesh);
 const night={value:1};
 const material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.65,metalness:.13});
 material.onBeforeCompile=s=>{
  s.uniforms.night=night;
  const vary='varying vec2 st;varying float k;varying vec3 n;varying vec3 world;';
  s.vertexShader='attribute float facadeKind;'+vary+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nst=uv;k=facadeKind;n=normal;world=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader=`
  uniform float night;varying vec2 st;varying float k;varying vec3 n;varying vec3 world;
  float hash(vec2 v){return fract(sin(dot(v,vec2(21.537,49.289)))*4391.153);}
  float edge(float q,float w){float d=abs(fract(q+.5)-.5);float aa=min(.36,max(.015,fwidth(q)*.62));return 1.-smoothstep(w-aa,w+aa,d);}
  vec3 cbdSurface(){vec3 N=normalize(n);float facing=.75+.25*abs(N.x*.5+N.z*.87);float frost=.5+.5*sin(dot(world.xz,vec2(.024,.011))+.008*world.y);
  vec3 col;float bright=0.;
  if(k<2.5||k>5.5&&k<7.5||k>9.5&&k<12.5){
    float floorH=k<.5?3.45:k<1.5?4.0:k<2.5?4.2:k<6.5?4.4:4.7;float bay=k<.5?2.65:k<1.5?2.4:k<2.5?3.6:3.2;
    vec2 grid=st/vec2(bay,floorH);vec2 cell=floor(grid);float rand=hash(cell),room=hash(vec2(floor(cell.x/2.),cell.y));
    float horizontal=edge(grid.y,k<.5?.073:.052);float vertical=edge(grid.x,k<.5?.027:.047);
    vec3 black=k<.5?vec3(.065,.115,.14):k<1.5?vec3(.16,.31,.39):k<2.5?vec3(.23,.31,.33):vec3(.16,.23,.27);
    vec3 reflected=reflect(normalize(world-cameraPosition),N);float bearing=atan(reflected.x,reflected.z);
    float horizon=.12+.07*sin(bearing*14.)+.035*sin(bearing*31.);float reflectedSky=smoothstep(horizon-.06,horizon+.07,reflected.y);
    if(k>9.5&&k<10.5)black=mix(vec3(.16,.30,.36),vec3(.32,.45,.50),reflectedSky+.12*frost);
    if(k>10.5&&k<11.5)black=mix(vec3(.045,.12,.19),vec3(.21,.32,.43),reflectedSky);
    if(k>11.5){float bevel=abs(fract(st.x/7.7+.30*fract(st.y/8.7))-.5)*2.;black=mix(vec3(.12,.25,.29),vec3(.35,.49,.49),bevel*.81+.19*reflectedSky);}
    col=black*(.66+.28*frost+.14*rand+.20*reflectedSky)*facing;
    float blind=step(.76,rand)*step(fract(grid.y),.31+.22*rand);
    float lit=(1.-horizontal)*(1.-vertical)*(1.-.30*blind)*smoothstep(.62,.75,room)*(.68+.32*rand);
    if(k<.5)lit*=.42;if(k>1.5&&k<2.5)lit*=.67;if(k>9.5)lit*=.54;
    col+=lit*mix(vec3(.30,.57,.63),vec3(.97,.75,.46),step(.45,hash(cell+vec2(8.))))*(.10+night*.68);
    col=mix(col,vec3(.42,.48,.49)*(.65+.34*night)*facing,horizontal*(k<.5?.91:.50));
    col=mix(col,vec3(.54,.60,.61)*facing,vertical*(k<.5?.24:.60));
    if(k>1.5&&k<2.5){float a=max(edge(grid.x/3.,.046),edge(grid.y/3.,.055));col=mix(col,vec3(.39,.48,.48)*facing,a*.87);}
    if(k>6.5&&k<7.5){float diamond=max(edge((st.x*.063+st.y*.083),.048),edge((st.x*.063-st.y*.083),.048));col=mix(col,vec3(.55,.64,.64)*facing,diamond*.72);}
    if(k>9.5&&k<10.5)col=mix(col,vec3(.42,.51,.54)*facing,edge(st.x*.68,.06)*.39);
  }else if(k<3.5){col=vec3(.36,.40,.40)*(.65+.22*frost+.25*facing);}
  else if(k<4.5){col=mix(vec3(.76,.77,.74),vec3(.62,.68,.69),night)*(.67+.23*facing+.10*frost);bright=.032;}
  else if(k<8.5){float rip=.5+.5*sin(world.z*2.+.72*sin(world.x*1.83));col=mix(vec3(.035,.42,.51),vec3(.11,.55,.61),rip*.65);}
  else if(k<9.5){col=vec3(.12,.24,.17);}
  else if(k<13.5){col=mix(vec3(.80,.82,.78),vec3(.83,.88,.86),night)*(.84+.16*facing);bright=.28;}
  else if(k<15.5){col=vec3(.055,.095,.13)*(.80+.16*frost);}
  else if(k<17.5){col=vec3(.38,.49,.53)*(.78+.20*facing);}
  else{float lattice=max(edge(st.x*.46,.085),edge(st.y*.28,.095));col=mix(vec3(.38,.29,.16),vec3(.98,.74,.39),.44+.40*lattice);bright=.20;}
  col*=mix(1.06,.86+bright,night);
  float haze=1.-exp(-.000074*length(cameraPosition-world));col=mix(col,mix(vec3(.50,.64,.70),vec3(.055,.13,.20),night),haze);
  return pow(col,vec3(2.15));}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 cbd=cbdSurface();diffuseColor.rgb=cbd*.36;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cbd*mix(.38,.87,night);').replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nif(k<.5 && night>.5){float strip=max(edge(st.y/3.45,.087),edge(st.x/2.65,.048));totalEmissiveRadiance*=1.-.78*strip;}');
 };
 FutianShow.attach(material);
 const geometry=new T.BufferGeometry(),survey=new T.Float32BufferAttribute(p,3),nightPositions=new T.Float32BufferAttribute(compact,3);
 geometry.setAttribute('position',survey);geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setAttribute('facadeKind',new T.Float32BufferAttribute(kind,1));geometry.setAttribute('facadeShow',new T.Float32BufferAttribute(show,2));
 geometry.computeVertexNormals();geometry.computeBoundingSphere();const mesh=new T.Mesh(geometry,material);mesh.name='实景街区 · 三处建筑群';group.add(mesh);
 function setNight(on){night.value=on?1:0;geometry.setAttribute('position',on?nightPositions:survey);geometry.computeBoundingSphere();labelGeo.setAttribute('position',on?nightLabels:dayLabels);labelGeo.computeBoundingSphere();for(const {m,x,z,q} of signs)m.position.set(on?q[0]:x,m.position.y,on?q[1]:z);}
 return {group,setNight,stats:{landmarks:6,replacedFootprints:[...window.FutianCbdHosts].filter(id=>buildings.has(id)).length,triangles:p.length/9+labelIx.length/3,draws:group.children.length,showHosts:[...litHosts],showFacades:Object.fromEntries(hostGains),lettering:lettering.map(l=>[l.text,l.position])},sources};
};
})();
