// Performances in three public spaces. The routines, people and board routes
// are an original contemporary interpretation. All coordinates are map metres.
(() => {
 'use strict';
 const T=THREE,TAU=2*Math.PI,clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
 const ease=v=>{v=clamp(v);return v*v*(3-2*v);},mix=(a,b,t)=>a+(b-a)*t;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const hipHopBPM=104,squareBPM=113;
 const youth={x:167.5,y:.028,z:-121.8},civic={x:308,y:3.435,z:-615},book={x:313,y:.032,z:-40};
 const outfits=['#e05a44','#62a7a4','#d6a449','#6b9385','#d0b19d','#536c89','#da9690','#688f9c','#c3b288','#89817f','#a890a3','#76966b','#666c79','#9a8473'];
 const skinPalette=['#c59476','#cf9e80','#dcad8d','#b8886f','#daa687'];
 const jeansPalette=['#394550','#505851','#5e646d','#464955','#424852'];
 const Bone={pelvis:0,chest:1,head:2,lThigh:3,lShin:4,lShoe:5,rThigh:6,rShin:7,rShoe:8,lArm:9,lFore:10,lHand:11,rArm:12,rFore:13,rHand:14};
 const bones=15;
 function geometry(far,bookSite){
  const pos=[],cols=[],bi=[],fabric=[],option=[],ix=[];
  function rings(rows,n,color,b,part=0,style=0){
   if(far&&rows.at(-1)[0]-rows[0][0]<.27)return;
   if(far&&rows.length>3)rows=[rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)];
   const base=pos.length/3,c=new T.Color(color);n=far?Math.max(4,Math.min(6,Math.round(n*.43))):n;
   for(const [y,x,z,w,d] of rows)for(let i=0;i<n;i++){
    const a=i*TAU/n;pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a));cols.push(c.r,c.g,c.b);bi.push(b);fabric.push(part);option.push(style);
   }
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const a=base+(j-1)*n+i,q=base+(j-1)*n+(i+1)%n;ix.push(a,q,q+n,a,q+n,a+n);}
   const k=base+(rows.length-1)*n;for(let i=1;i<n-1;i++)ix.push(base,base+i+1,base+i,k,k+i,k+i+1);
  }
  const p=Bone;
  // Geometry axis 0..1 runs up each articulated segment. Elliptical pelvic
  // and shoulder sections overlap the underlying joints during deep movement.
  rings([[-.06,0,0,.158,.119],[.14,0,-.003,.189,.13],[.64,0,-.002,.182,.133],[1,0,0,.165,.127]],12,'#f5f1ea',p.pelvis,2);
  rings([[-.04,0,.003,.17,.123],[.14,0,.009,.206,.145],[.35,0,.018,.201,.147],[.72,0,.021,.211,.139],[.89,0,.017,.239,.117],[.972,0,.014,.188,.103],[1.06,0,.009,.085,.077]],16,'#f0eee7',p.chest,1);
  rings([[.04,0,.007,.177,.121],[.10,0,.008,.207,.146],[.148,0,.008,.209,.147]],14,'#c1bfb9',p.chest,1);
  rings([[.979,0,.007,.081,.072],[1.075,0,.008,.073,.071],[1.12,0,.011,.064,.067]],10,'#ece1cd',p.chest,3);
  rings([[.02,0,.023,.045,.061],[.127,0,.018,.081,.083],[.37,0,.025,.092,.089],[.59,0,.019,.098,.094],[.79,0,.007,.096,.087],[.94,0,.006,.079,.074],[1,0,.003,.040,.061]],14,'#f0e7da',p.head,3);
  rings([[.57,0,-.005,.093,.094],[.72,0,-.002,.102,.101],[.86,0,.003,.100,.094],[.987,0,.003,.079,.078],[1.035,0,.004,.043,.055]],13,'#302b29',p.head);
  if(!far){
   rings([[.385,0,.107,.016,.014],[.48,0,.117,.020,.011],[.595,0,.103,.009,.009]],8,'#dfc4ab',p.head,3);
   for(const s of [-1,1]){
    rings([[.407,s*.092,.004,.011,.012],[.565,s*.096,.006,.019,.021],[.64,s*.090,.002,.015,.013]],7,'#e1bca2',p.head,3);
    rings([[.58,s*.038,.102,.010,.003],[.604,s*.038,.105,.018,.004],[.62,s*.038,.101,.014,.003]],7,'#574d46',p.head);
    rings([[.24,s*.075,.042,.006,.006],[.39,s*.092,.036,.006,.006],[.60,s*.098,.027,.006,.006],[.70,s*.103,.024,.007,.007]],6,'#494a48',p.head,0,3);
    rings([[.76,s*.177,.009,.043,.063],[.82,s*.193,.007,.081,.086],[.90,s*.193,.004,.089,.092],[.98,s*.177,.004,.067,.070],[1.015,s*.162,.003,.038,.047]],9,'#ece9e4',p.chest,1);
   }
   rings([[.268,0,.098,.021,.004],[.286,0,.106,.030,.006],[.298,0,.101,.027,.003]],8,'#a97d69',p.head,3);
   rings([[.06,0,-.094,.038,.035],[.27,0,-.104,.049,.051],[.51,0,-.109,.047,.042],[.67,0,-.091,.046,.047]],9,'#38332f',p.head,0,1);
   rings([[.73,0,.054,.108,.107],[.77,0,.056,.113,.117]],14,'#5e6667',p.head,0,2);
   if(bookSite){
    // Six-panel caps and stitched jacket seams pick up the canopy lights
    // in close shots. Colour variation stays in the shared garment tint.
    rings([[.70,0,-.002,.105,.108],[.77,0,-.004,.107,.110],[.93,0,-.009,.094,.095],
     [1.03,0,-.007,.050,.053],[1.045,0,-.007,.023,.024]],12,'#78908d',p.head,0,2);
    rings([[.141,0,.006,.207,.147],[.166,0,.006,.207,.148]],14,'#abaead',p.chest,1);
   }
  }
  rings([[.672,0,0,.107,.106],[.73,0,0,.114,.114],[.89,0,0,.108,.105],[1.04,0,-.002,.081,.081],[1.082,0,-.005,.038,.048]],14,'#657c82',p.head,0,3);
  for(const [th,sh,shoe,ar,fo,ha] of [[3,4,5,9,10,11],[6,7,8,12,13,14]]){
   rings([[-.047,0,.013,.076,.073],[.18,0,0,.086,.084],[.52,0,-.006,.102,.102],[.84,0,0,.106,.105],[1.02,0,0,.099,.098]],10,'#ebe9e3',th,2);
   rings([[.00,0,.003,.062,.061],[.14,0,.005,.070,.066],[.53,0,.002,.082,.082],[.83,0,.002,.081,.071],[1.058,0,.003,.077,.073]],10,'#e2e1db',sh,2);
   rings([[.01,0,.047,.077,.127],[.25,0,.054,.080,.137],[.43,0,.043,.078,.138],[.76,0,.008,.070,.103],[1.03,0,-.017,.061,.071]],12,'#d4d9d3',shoe);
   rings([[.014,0,.051,.080,.137],[.21,0,.055,.081,.140]],12,'#969f99',shoe);
   rings([[-.10,0,0,.049,.049],[-.049,0,0,.074,.069],[.20,0,0,.081,.071],[.65,0,0,.099,.083],[.92,0,0,.088,.083],[1.04,0,0,.069,.070]],10,'#f3f0ed',ar,1);
   rings([[-.02,0,0,.047,.050],[.20,0,0,.055,.060],[.72,0,0,.070,.069],[1.04,0,0,.071,.068]],10,'#e4e3df',fo,1);
   rings([[-.02,0,0,.045,.049],[.13,0,0,.054,.055],[.18,0,0,.055,.055]],9,'#b2b3ad',fo,1);
   rings([[0,0,.005,.029,.018],[.18,0,.002,.044,.024],[.58,0,.001,.046,.031],[.84,0,0,.040,.028],[1.02,0,0,.032,.028]],9,'#efddcd',ha,3);
   if(bookSite&&!far){
    rings([[.71,0,.022,.064,.065],[.79,0,.036,.077,.068],[.94,0,.037,.081,.071],[1.07,0,.017,.067,.057]],
     10,'#38424b',sh,0,3);
    rings([[.82,0,.083,.049,.027],[.90,0,.088,.059,.030],[1.0,0,.071,.049,.025]],9,'#687078',sh,0,3);
    rings([[.057,0,.001,.053,.051],[.177,0,.001,.056,.054],[.222,0,.001,.050,.050]],8,'#48545c',fo,0,3);
   }
  }
  const g=new T.InstancedBufferGeometry();for(const [name,a,size] of [['position',pos,3],['color',cols,3],['jointId',bi,1],['clothId',fabric,1],['styleId',option,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,size));
  g.setIndex(ix);g.computeVertexNormals();return g;
 }
 function colorAttr(g,name,colors){const a=[];for(const val of colors){const c=new T.Color(val);a.push(c.r,c.g,c.b);}g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(a),3));}
 function bodyBatch(site,people,far){
  const g=geometry(far,site.i===2),count=people.length;
  colorAttr(g,'topColor',people.map(p=>p.shirt));colorAttr(g,'pantColor',people.map(p=>p.pants));colorAttr(g,'fleshColor',people.map(p=>skinPalette[p.id%5]));
  const pi=new Float32Array(count*4);people.forEach((p,i)=>pi.set([(i+.5)/count,p.hair,p.child?1:0,p.hat],4*i));
  g.setAttribute('performer',new T.InstancedBufferAttribute(pi,4));g.instanceCount=count;
  const texture=site.texture;luminance(site);
  site.ownPerformer=site.ownPerformer||{value:-1};
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});m.name='广场访客 · 自然肤色及织物';
  const byBookstore=site.i===2;
  m.customProgramCacheKey=()=>byBookstore?'plaza-skin-book-eaves':'plaza-skin-v1';
  m.onBeforeCompile=shader=>{
   shader.uniforms.plazaBones={value:texture};shader.uniforms.plazaGlow=site.glow;
   shader.uniforms.ownPerformer=site.ownPerformer;
   shader.vertexShader='attribute float jointId,clothId,styleId;attribute vec4 performer;attribute vec3 topColor,pantColor,fleshColor;uniform sampler2D plazaBones;varying float plazaFabric;\n'+shader.vertexShader;
   shader.vertexShader='uniform float ownPerformer;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`
    float boneU=(jointId*4.+.5)/60.;vec2 key=vec2(boneU,performer.x);
    vec3 BX=texture2D(plazaBones,key).xyz;key.x+=1./60.;
    vec3 BY=texture2D(plazaBones,key).xyz;key.x+=1./60.;
    vec3 BZ=texture2D(plazaBones,key).xyz;key.x+=1./60.;vec3 BT=texture2D(plazaBones,key).xyz;
    vec3 objectNormal=normal.x*BX/max(.00001,dot(BX,BX))+normal.y*BY/max(.00001,dot(BY,BY))+normal.z*BZ/max(.00001,dot(BZ,BZ));`);
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
    float show=step(styleId,.1);
    if(styleId==1.)show=step(.5,performer.y);if(styleId==2.)show=step(.5,performer.w)*(1.-step(1.5,performer.w));if(styleId==3.)show=step(1.5,performer.w);
    vec3 p=position;if(jointId==2.)p.xz*=1.+.22*performer.z;
    vec3 transformed=BT+show*(p.x*BX+p.y*BY+p.z*BZ);
    if(abs(performer.x-ownPerformer)<.00001&&jointId==2.)transformed=BT;
    plazaFabric=clothId;`);
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    if(clothId==1.)vColor.xyz*=topColor;else if(clothId==2.)vColor.xyz*=pantColor;else if(clothId==3.)vColor.xyz*=fleshColor;`);
   shader.fragmentShader='uniform float plazaGlow;varying float plazaFabric;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance+=plazaGlow*diffuseColor.rgb*(plazaFabric==3.?.29:.21);`);
   if(byBookstore){
    // These dancers use a bone palette, so the fixture direction must follow
    // the posed normal. Four warm downlights sit on the north reading gallery.
    shader.vertexShader='varying vec3 galleryFill;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      float lampX=-6.+11.6667*clamp(floor((transformed.x+6.)/11.6667+.5),0.,3.);
      vec3 deltaLamp=vec3(lampX,4.8,-7.85)-transformed;
      float lampDist=max(.12,dot(deltaLamp,deltaLamp));
      float facing=max(0.,dot(normalize(objectNormal),deltaLamp*inversesqrt(lampDist)));
      float pool=42./(26.+lampDist);
      galleryFill=vec3(.052,.066,.085)+(.19+.81*facing)*pool*vec3(.79,.55,.31);
    `);
    shader.fragmentShader='varying vec3 galleryFill;\n'+shader.fragmentShader.replace('diffuseColor.rgb*(plazaFabric==3.?.29:.21)','diffuseColor.rgb*galleryFill');
   }
  };
  const mesh=new T.Mesh(g,m);mesh.name=far?'活动人物 · 中景':'活动人物 · 近景';mesh.frustumCulled=false;site.group.add(mesh);return mesh;
 }
 function luminance(site){if(!site.glow)site.glow={value:1};}
 const locations=[youth,civic,book];
 function siteGroup(parent,anchor,i){
  const group=new T.Group();group.position.set(anchor.x,anchor.y,anchor.z);group.name=['少年宫西广场 · 街舞圈与滑板','市民中心南台基 · 广场舞与滑板','中心书城北馆 · 街舞接力与滑板练习'][i];parent.add(group);
  return {group,anchor,people:[],last:-100,glow:{value:1},skates:[],i};
 }
 function enroll(site,kind,x,z,i,style={}){
  const person={id:site.people.length,kind,x,z,i,child:!!style.child,scale:style.scale||(.96+.08*((i*7+3)%13)/12),shirt:style.shirt||outfits[(i+3)%outfits.length],pants:style.pants||jeansPalette[i%5],hat:style.hat||0,hair:style.hair??(i%3===0?1:0),yaw:0};
  site.people.push(person);if(kind==='skate')site.skates.push(person);return person;
 }
 function populate(ys,cs,bs){
  for(let i=0;i<3;i++)enroll(ys,'street',[0,-1.55,1.55][i],[.20,-.40,-.55][i],i,{shirt:outfits[i],pants:['#434b58','#454646','#34444d'][i],hat:i===0?1:0});
  // The audience leaves a 75° mouth facing the approached camera, with three
  // empty pockets allowing late arrivals to approach from the outside.
  for(let i=0;i<14;i++){
   const a=(88+i*20.3+(i%3-1)*3)*Math.PI/180,r=3.87+.47*((i*3+1)%7)/6;
   const child=[2,6,11].includes(i),p=enroll(ys,'audience',r*Math.sin(a),r*.92*Math.cos(a),i,{child,scale:child?.745+.04*(i%2):.94+.10*((i*3)%8)/7,hair:i%4===1?1:0});p.arc=a;
  }
  for(let i=0;i<2;i++)enroll(ys,'skate',0,0,i,{hat:2,shirt:i?'#c8a262':'#657d9a',pants:i?'#475660':'#45424b'});
  const colors=['#b74151','#ce5d66','#c04e57','#d37779','#ac4658'];
  enroll(cs,'square',0,-3.05,0,{shirt:'#db6874',pants:'#3e4e56',hair:1});
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
   const i=row*5+col+1;enroll(cs,'square',(col-2)*1.92+(row%2)*.27,(row-.7)*1.68,i,{shirt:colors[(row+col)%5],pants:i%3===0?'#414452':'#47535c',hair:i%6===0?0:1});
  }
  for(let i=0;i<2;i++)enroll(cs,'skate',0,0,i,{hat:2,shirt:i?'#93a28c':'#5c8196',pants:'#404955'});
  // Leave a wide opening on the north side of the cypher. Teams wait on
  // opposite wings, with the skate ribbon entirely east of the audience.
  const looks=['#cf5647','#e0ad65','#467b89','#74a89d','#c7beb3','#937eab'];
  for(let i=0;i<6;i++){
   const pair=i>>1,s=i%2?1:-1;
   enroll(bs,'street',s*(2.65+.23*Math.cos(pair*1.5)),(pair-1)*1.61,i,
    {scale:.88+.025*((i*3)%5),hat:i===1||i===4?1:0,hair:i===2||i===5?1:0,shirt:looks[i],pants:jeansPalette[(i+2)%5]});
  }
  for(let i=0;i<14;i++){
   const arc=(58+18.7*i)*Math.PI/180,r=4.8+.35*((3*i)%5)/4,child=i===3||i===11;
   const p=enroll(bs,'audience',r*Math.sin(arc),r*.83*Math.cos(arc),i,
    {child,scale:child?.73+.04*(i%3):.93+.017*((i*7)%9),shirt:outfits[(i*5+4)%outfits.length]});
   p.arc=arc;
  }
  for(let i=0;i<5;i++)enroll(bs,'skate',0,0,i,{hat:2,scale:.895+i*.012,shirt:['#497a87','#dbb778','#819680','#d37a69','#837ca3'][i],pants:jeansPalette[(i+2)%5]});
 }
 function makeTrack(cx,cz,rx,rz) {
  const radius=Math.min(rx,rz),half=Math.max(rx,rz)-radius,arc=Math.PI*radius,straight=half*2,lap=2*(arc+straight),quarter=arc+straight;
  // A stadium path gives each end a real wheelbase-safe turning radius.
  // Short speed ramps approach the two semicircles without snapping heading.
  function path(s,out){
   const back=s>=quarter,d=back?s-quarter:s,sign=back?-1:1;
   let u,v,du,dv;
   if(d<arc){const a=-Math.PI/2+d/radius;u=sign*(half+radius*Math.cos(a));v=sign*radius*Math.sin(a);du=-sign*Math.sin(a);dv=sign*Math.cos(a);}
   else{u=sign*(half-(d-arc));v=sign*radius;du=-sign;dv=0;}
   const nearTurn=d<arc?1:1-ease(Math.min(d-arc,quarter-d)/1.35);
   out.x=cx+(rx>rz?u:-v);out.z=cz+(rx>rz?v:u);out.h=Math.atan2(rx>rz?du:-dv,rx>rz?dv:du);
   out.bank=-.143*nearTurn;
   out.straight=d>=arc?(d-arc)/straight:-1;out.returning=back;
   return nearTurn;
  }
  const n=192,times=[0],tmp={};
  for(let i=0;i<n;i++){const bend=path(lap*(i+.5)/n,tmp);times.push(times[i]+lap/n/(1-.28*bend));}
  return {length:times[n],sample(distance,out){
   const laps=Math.floor(distance/times[n]),t=distance-laps*times[n];let lo=0,hi=n;
   while(hi-lo>1){const m=(lo+hi)>>1;if(times[m]<t)lo=m;else hi=m;}
   const s=(lo+clamp((t-times[lo])/(times[hi]-times[lo])))*lap/n;
   path(s,out);out.travel=laps*lap+s;return out;
  }};
 }

 const squareArms=[
  [-.28,1.01,.24,.27,1.04,.19],[-.51,1.22,.27,.33,1.17,.21],[-.66,1.49,.07,.26,1.38,.31],[-.49,1.73,.13,.19,1.37,.31],
  [-.03,1.45,.38,.30,1.13,.23],[-.27,1.17,.23,.53,1.25,.24],[-.24,1.35,.32,.67,1.54,.09],[-.16,1.39,.26,.45,1.73,.13],
  [-.29,1.48,.27,.30,1.49,.28],[-.42,1.68,.19,.44,1.68,.21],[-.24,1.82,.13,.26,1.83,.14],[-.48,1.66,.12,.47,1.63,.13],
  [-.64,1.42,.10,.65,1.42,.08],[-.48,1.20,.19,.48,1.17,.16],[-.18,1.14,.34,.18,1.13,.31],[-.25,1.07,.23,.25,1.06,.22]];
 const streetArms=[
  [-.52,1.38,.19,.18,1.20,.36],[-.25,1.60,.25,.43,1.04,.15],[-.17,1.28,.41,.62,1.42,.03],[-.52,1.04,.18,.24,1.51,.26],
  [-.62,1.53,.04,-.07,1.41,.38],[-.24,1.28,.37,.29,1.15,.28],[.02,1.47,.37,.63,1.57,.04],[-.39,1.16,.19,.23,1.43,.38]];
 function interpolate(keys,t,out){
  const i=Math.floor(t)%keys.length,j=(i+1)%keys.length,u=ease(t%1);for(let k=0;k<6;k++)out[k]=mix(keys[i][k],keys[j][k],u);
 }
 const pose=()=>({hands:[V(),V()],feet:[V(),V()],tips:[V(),V()],footTurn:[0,0],handKey:new Float32Array(6),track:{},
  x:0,z:0,y:0,yaw:0,hip:.87,lean:0,tilt:0,twist:0,headTurn:0,step:0,slide:0,clap:0,drop:0});
 function resetPose(q,p){
  q.x=p.x;q.z=p.z;q.y=0;q.yaw=0;q.hip=.87;q.lean=q.tilt=q.twist=q.headTurn=q.step=q.clap=q.drop=0;
  q.feet[0].set(-.12,0,.014);q.feet[1].set(.12,0,-.014);
  for(let j=0;j<2;j++){const s=j?1:-1;q.hands[j].set(s*.278,.965,.106);q.tips[j].set(s*.01,-.108,.024);q.footTurn[j]=s*.095;}
 }
 function streetPose(p,t,q){
  const b=t*hipHopBPM/60+p.i*1.713,loop=b%16,phase=b*Math.PI,beat=Math.sin(phase),bounce=Math.sin(b*Math.PI*2-.7);
  const down=p.i===1?ease((loop-6.6)/1.05)*(1-ease((loop-11.2)/1.25)):p.i===0?.55*ease((loop-10.7)/.90)*(1-ease((loop-13.05)/1.05)):0;
  q.yaw=.61+.33*Math.sin(b*.77+p.i)+down*.39;q.hip=.835+.044*bounce-down*.392;
  q.x+=.19*beat;q.z+=.105*Math.sin(phase*.5+p.i);q.tilt=.075*Math.sin(phase+.4)-down*.14;q.lean=.085+down*.53+.055*bounce;
  q.twist=.23*Math.sin(phase+.55);q.headTurn=.21*Math.sin(phase*.48);q.drop=down;
  interpolate(streetArms,b+.26*p.i,q.handKey);
  for(let j=0;j<2;j++){
   const s=j?1:-1,a=phase+j*Math.PI,swing=Math.sin(a),lift=Math.max(0,Math.sin(a+.48)),offset=j*3;
   q.feet[j].set(s*(.165+.13*Math.cos(a))+.14*swing,.017+.15*lift**2*(1-down),.25*swing*(1-down)+down*(j?.40:-.27));
   q.feet[j].x+=s*down*(j?.22:.31);q.footTurn[j]=s*.20+.33*Math.sin(a+.22);
   q.hands[j].set(q.handKey[offset]+s*.03*bounce,q.handKey[offset+1]-.32*down,q.handKey[offset+2]+down*.16);
   if(p.i===1&&j===0){q.hands[j].y-=down*.45;q.hands[j].x-=down*.10;}
   q.tips[j].set(s*.07,.045*Math.sin(a+.18)-.032,.072);
  }
 }
 // Each duo takes sixteen counts. A gets the first phrase, B answers the
 // second. The other four remain on the perimeter and watch the current pair.
 function bookDancePose(p,t,q){
  const beat=t*hipHopBPM/60,pair=p.i>>1,side=p.i%2?1:-1;
  const count=(beat+48-16*pair)%48,entry=ease(count/2)*(1-ease((count-13.8)/2.2));
  const answer=ease((count-6.2)/1.0)*(1-ease((count-13.5)/1.1));
  const lead=entry*(.26+.74*(side>0?answer:1-answer)),step=beat*Math.PI+.18*p.i;
  const beatSin=Math.sin(step),pulse=.5+.5*Math.cos(2*step);
  const locked=ease((count-4.50)/.48)*(1-ease((count-6.10)/.60));
  const level=pair===1?.30*lead*ease((count-3.1)/.9)*(1-ease((count-9.6)/1.6)):0;
  const crossing=4*entry*(1-entry);
  q.x=mix(p.x,side*(.98+.17*lead*beatSin),entry);q.z=mix(p.z,side*.29+.13*lead*Math.sin(step*.5),entry);
  q.yaw=-side*mix(1.26,.41,entry)+.21*lead*Math.sin(step*.47);q.headTurn=-side*(.15+.24*(1-lead));
  q.hip=.895-(.023+.071*lead)*pulse-level;
  q.lean=.041+.085*lead+.82*level;q.tilt=side*(.013+.063*lead*beatSin);
  q.twist=side*(.16+.28*lead*Math.sin(step+.5));q.drop=level;
  interpolate(streetArms,beat*(pair===2?.5:1)+pair*2+.21*p.i,q.handKey);
  for(let j=0;j<2;j++){
   const s=j?1:-1,a=step+j*Math.PI,off=j*3,foot=Math.sin(a),rise=Math.max(0,foot);
   q.feet[j].set(s*(.126+.09*lead)+.145*lead*Math.cos(a),.008+rise*rise*(.104*lead+.086*crossing),
    .018+s*.047*beatSin+.235*lead*foot+.17*crossing*foot);
   q.footTurn[j]=s*(.10+.21*lead)*(.7+.31*Math.cos(a));
   q.hands[j].set(mix(s*.27,q.handKey[off],lead),mix(.99+.04*pulse,q.handKey[off+1]-.83*level,lead),mix(.11,q.handKey[off+2],lead));
   // A sharp elbow lock, a low toprock, and a softer wrist-led wave read
   // differently even when seen from the far side of the apron.
   if(pair===0){const hold=locked*lead;q.hands[j].lerp(toward.set(s*.51,1.40+s*.13,.22),hold);}
   if(pair===2){q.hands[j].y+=.145*lead*Math.sin(step*.5+j*1.31);q.hands[j].z+=.073*lead*Math.cos(a*.5);}
   q.tips[j].set(s*(.032+.060*lead),-.059+.13*lead*Math.sin(a+.41),.052+.035*lead);
  }
 }
 function squarePose(p,t,q){
  const b=t*squareBPM/60+.023*(p.i%4),phase=b*Math.PI,a=Math.sin(phase),turn=Math.sin(b*Math.PI/8);
  q.yaw=Math.PI+.070*turn;q.x+=.25*Math.sin(phase*.5);q.hip=.908-.039*(.5+.5*Math.cos(phase*2));
  q.twist=.11*turn;q.headTurn=.07*Math.sin(phase*.5);q.tilt=.036*a;
  interpolate(squareArms,b,q.handKey);
  for(let j=0;j<2;j++){
   const s=j?1:-1,phase2=phase+j*Math.PI,k=j*3,sw=Math.sin(phase2),lift=Math.max(0,sw);
   q.feet[j].set(s*(.139+.14*lift),.007+.087*lift*lift,.12*Math.sin(phase2+.21));q.footTurn[j]=s*(.12+.12*lift);
   q.hands[j].set(q.handKey[k],q.handKey[k+1],q.handKey[k+2]);q.tips[j].set(s*.055,.087*clamp((q.handKey[k+1]-1.12)/.57)-.027,.070);
  }
 }
 function audiencePose(p,t,q){
  const i=p.i,b=t*hipHopBPM/60,cycle=(t+i*5.9)%48;
  const visitor=[2,7,12].includes(i),u=visitor?1-ease((cycle-4-i*.17)/3.9)+ease((cycle-39-i*.09)/3.6):0;
  q.x+=Math.sin(p.arc)*u*2.23;q.z+=Math.cos(p.arc)*u*2.14;q.yaw=Math.atan2(-q.x,-q.z);
  const moving=visitor?Math.sin(Math.PI*clamp(u)):0,sway=Math.sin(t*.68+i);
  q.tilt=.020*sway;q.headTurn=.091*Math.sin(t*.73+i*.63);q.hip=.933-.024*moving;
  const phrase=(b+(i%5)*2)%16,active=ease((phrase-1.1)/.8)*(1-ease((phrase-7.7)/.8))*(1-moving);
  const contact=(.5+.5*Math.cos(TAU*b))**1.35; q.clap=active*contact;
  for(let j=0;j<2;j++){
   const s=j?1:-1,step=Math.sin(t*5.61+j*Math.PI+i);
   q.feet[j].set(s*(.115+.018*(i%4)),moving*Math.max(0,step)*.065,.025*s*sway+.168*step*moving);
   const hx=mix(.267,.092+.228*(1-contact),active),hy=mix(.966,1.265+.045*(i%3),active);
   q.hands[j].set(s*hx,hy+.043*moving*step,mix(.073+.020*sway,.325,active));
   q.tips[j].set(-s*(.009+.085*active),mix(-.106,.034,active),.029+.034*active);
  }
 }
 function skaterPose(site,p,t,q){
  const track=site.track,phase=(t+p.i*1.04)%3.15/3.15;
  const bookSkater=site.i===2;
  const stagger=bookSkater?(p.i+.21)/site.skates.length:p.i*.51;
  const dist=t*(bookSkater?2.87:site.i?2.95:2.63)+stagger*track.length-.065*Math.sin(phase*TAU);
  track.sample(dist,q.track);
  const regular=p.i%2?1:-1,stance=regular*(1.13+.09*Math.sin(t*.57)),cs=Math.cos(stance),ss=Math.sin(stance);
  const roll=q.track.straight,practice=bookSkater&&p.i%2===0&&q.track.returning===(p.i===2)&&roll>=0;
  const air=practice?clamp((roll-.51)/.154):0;
  const lift=.155*4*air*(1-air),pitch=-.17*Math.sin(TAU*air);
  const gather=practice?ease((roll-.37)/.13)*(1-ease((roll-.56)/.12)):0;
  const recover=practice?ease((roll-.62)/.08)*(1-ease((roll-.71)/.13)):0;
  q.track.lift=lift;q.track.pitch=pitch;
  q.x=q.track.x;q.z=q.track.z;q.y=.106+Math.abs(Math.sin(q.track.bank))*.106+lift;q.yaw=q.track.h+stance;
  const onDeck=practice?ease((roll-.30)/.07)*(1-ease((roll-.74)/.12)):0;
  const push=ease((phase-.12)/.12)*(1-ease((phase-.50)/.13))*(1-onDeck),stroke=ease((phase-.24)/.22);
  q.hip=.74-.055*push+.026*Math.sin(phase*TAU);q.tilt=q.track.bank*.65+regular*.05*push;q.lean=.17+.08*push;
  q.hip-=.124*gather+.106*recover;q.lean+=.15*gather+.095*recover;
  q.twist=.19*regular;q.headTurn=-regular*.59;
  for(let j=0;j<2;j++){
   const s=j?1:-1,lead=(p.i%2?j===0:j===1);
   let bx=s*.012,bz=lead?.24:-.23,y=.002;
   if(!lead){bx+=regular*.255*push;bz+=push*(.28-.65*stroke);y-=push*q.y;y+=.093*Math.sin(Math.PI*clamp((phase-.49)/.15));}
   q.feet[j].set(bx*cs-bz*ss,y-Math.sin(pitch)*bz,bx*ss+bz*cs);q.footTurn[j]=(lead?-.23:.06)-stance+(lead?.80:.94)*regular*(lead?1:1-push);
   q.hands[j].set(s*(.399+.094*Math.cos(phase*TAU+j)),1.11+s*.13*Math.sin(phase*TAU)+.09*Math.abs(q.track.bank),.105+j*.035);
   q.hands[j].y+=lift*1.2-gather*.20-recover*.12;
   q.tips[j].set(s*.068,-.054,.040);
  }
  // Transfer weight onto the planted leg so the shin and the pushing shoe
  // meet throughout the stroke; the other shoe stays on the deck.
  for(let j=0;j<2;j++){const f=q.feet[j],d2=(f.x-(j?1:-1)*.108)**2+f.z**2;
   q.hip=Math.min(q.hip,f.y+.105+Math.sqrt(Math.max(.002,.832**2-d2)));}
  q.slide=q.track.travel;
 }
 function act(site,p,t,q){
  resetPose(q,p);
  if(p.kind==='street'){if(site.i===2)bookDancePose(p,t,q);else streetPose(p,t,q);}
  if(p.kind==='audience')audiencePose(p,t,q);
  if(p.kind==='square')squarePose(p,t,q);
  if(p.kind==='skate')skaterPose(site,p,t,q);
  return q;
 }
 const up=V(),axis=V(),side=V(),front=V(),delta=V(),pole=V(),chest=V(),shoulder=V(),pelvis=V(),neck=V(),head=V(),hip=V(),ankle=V(),knee=V(),upper=V(),elbow=V(),wrist=V(),finger=V(),bottom=V(),peak=V();
 function twoBone(start,end,l1,l2,guide,out){
  delta.subVectors(end,start);let d=delta.length();
  if(d<.0001){delta.set(0,-1,0);d=.0001;}else delta.multiplyScalar(1/d);
  d=clamp(d,Math.abs(l1-l2)+.0001,l1+l2-.0001);end.copy(start).addScaledVector(delta,d);
  const a=(d*d+l1*l1-l2*l2)/(2*d),h=Math.sqrt(Math.max(.00001,l1*l1-a*a));
  pole.copy(guide).addScaledVector(delta,-guide.dot(delta));
  if(pole.lengthSq()<.0001)pole.set(0,0,1).addScaledVector(delta,-delta.z);
  out.copy(start).addScaledVector(delta,a).addScaledVector(pole.normalize(),h);
 }
 const toward=V(),guide=V(),temp=V();
 function rig(site,p,q){
  const data=site.texture.image.data,sc=p.scale,cy=Math.cos(q.yaw),sy=Math.sin(q.yaw),fingerSize=p.child?1.09:1;
  function bone(id,bottom,top,az=0){
   if(site.audit)return;
   axis.subVectors(top,bottom);up.copy(axis).normalize();toward.set(Math.sin(az),0,Math.cos(az));side.crossVectors(up,toward);
   if(side.lengthSq()<.004){side.set(Math.cos(az),0,-Math.sin(az));side.addScaledVector(up,-side.dot(up));}
   side.normalize();front.crossVectors(side,up).normalize();
   const k=(p.id*bones+id)*16;
   function write(c,v,offset=false){const j=k+c*4;data[j]=sc*(cy*v.x+sy*v.z)+(offset?q.x:0);data[j+1]=sc*v.y+(offset?q.y:0);data[j+2]=sc*(-sy*v.x+cy*v.z)+(offset?q.z:0);data[j+3]=offset?1:0;}
   write(0,side);write(1,axis);write(2,front);write(3,bottom,true);
  }
  pelvis.set(0,q.hip-.035,0);chest.set(.034*Math.sin(q.twist),q.hip+.096,.01);
  const reach=.484;
  shoulder.copy(chest).add(temp.set(q.tilt*reach,Math.cos(q.lean)*reach,Math.sin(q.lean)*reach));
  bone(0,pelvis,chest,q.twist*.38);bone(1,chest,shoulder,q.twist);
  neck.copy(shoulder).add(temp.set(q.tilt*.028,.030,.017));head.copy(neck).add(temp.set(q.tilt*.045,(p.child?.270:.240),.030+q.lean*.052));bone(2,neck,head,q.twist+q.headTurn);
  for(let j=0;j<2;j++){
   const s=j?1:-1,f=q.feet[j],th=j?6:3,ar=j?12:9;
   hip.set(s*.108,q.hip,0);ankle.copy(f);ankle.y+=.105;
   guide.set(s*.05,.01,1);twoBone(hip,ankle,.418,.419,guide,knee);
   bone(th,knee,hip);bone(th+1,ankle,knee);bottom.copy(f);peak.copy(f);peak.y+=.108;
   bone(th+2,bottom,peak,q.footTurn[j]);
   upper.copy(shoulder);upper.x+=s*.208*Math.cos(q.twist);upper.z-=s*.208*Math.sin(q.twist);upper.y-=.037;
   wrist.copy(q.hands[j]);guide.set(s*.92,-.62,-.40);twoBone(upper,wrist,.277,.261,guide,elbow);
   bone(ar,elbow,upper,q.twist);bone(ar+1,wrist,elbow,q.twist);
   finger.copy(wrist).addScaledVector(q.tips[j],fingerSize);bone(ar+2,finger,wrist,q.twist);
   if(site.audit){p.auditHands[j].copy(wrist).addScaledVector(q.tips[j],.68);}
  }
 }
 function propGeo(){
  const p=[],c=[],n=[],ix=[],wheel=[];const mat=new T.Matrix4(),v=V(),norm=V();let color=new T.Color();
  function add(g,tint,x=0,y=0,z=0,rz=0,wheelCode=0){
   mat.makeRotationZ(rz);const k=p.length/3,a=g.attributes.position,normals=g.attributes.normal;color.set(tint);
   for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mat);p.push(v.x+x,v.y+y,v.z+z);norm.fromBufferAttribute(normals,i).transformDirection(mat);n.push(norm.x,norm.y,norm.z);c.push(color.r,color.g,color.b);wheel.push(wheelCode);}
   if(g.index)for(const i of g.index.array)ix.push(k+i);else for(let i=0;i<a.count;i++)ix.push(k+i);g.dispose();
  }
  function quad(points,tint){
   const k=p.length/3;color.set(tint);const a=V(...points[0]),b=V(...points[1]),d=V(...points[2]);norm.crossVectors(b.sub(a),d.sub(a)).normalize();
   for(const q of points){p.push(...q);n.push(norm.x,norm.y,norm.z);c.push(color.r,color.g,color.b);wheel.push(0);}
   ix.push(k,k+1,k+2,k,k+2,k+3);
  }
  function done(){
   const g=new T.BufferGeometry();for(const [nm,a,k] of [['position',p,3],['normal',n,3],['color',c,3],['wheelCode',wheel,1]])g.setAttribute(nm,new T.Float32BufferAttribute(a,k));g.setIndex(ix);return g;
  }
  return {add,quad,done};
 }
 function boards(site){
  const b=propGeo(),profile=[[-.435,.022,.139],[-.416,.067,.132],[-.369,.095,.116],[-.272,.103,.104],[0,.108,.099],[.268,.103,.104],[.372,.093,.117],[.418,.069,.132],[.439,.026,.141]];
  for(let i=1;i<profile.length;i++){
   const [za,wa,ya]=profile[i-1],[z,w,y]=profile[i];
   b.quad([[-wa,ya,za],[-w,y,z],[w,y,z],[wa,ya,za]],'#4c5356');
   b.quad([[wa,ya-.013,za],[w,y-.013,z],[-w,y-.013,z],[-wa,ya-.013,za]],i%2?'#c56e50':'#599397');
   for(const s of [-1,1])b.quad([[s*wa,ya,za],[s*w,y,z],[s*w,y-.013,z],[s*wa,ya-.013,za]],'#c7a379');
  }
  for(const z of [-.248,.248]){
   b.add(new T.BoxGeometry(.124,.031,.045),'#7b8a8b',0,.071,z);
   b.add(new T.CylinderGeometry(.008,.008,.23,6),'#a8b2b0',0,.035,z,Math.PI/2);
   for(const s of [-1,1]){
    const wheelCode=z>0?1:2;
    b.add(new T.CylinderGeometry(.034,.034,.038,12),'#c3c6a2',s*.103,.034,z,Math.PI/2,wheelCode );
    b.add(new T.BoxGeometry(.002,.009,.043),'#65757c',s*.123,.034,z,0,wheelCode);
   }
  }
  const count=site.skates.length,g=b.done(),a=new T.InstancedBufferAttribute(new Float32Array(count),1);g.setAttribute('wheelRoll',a);
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{shader.vertexShader='attribute float wheelRoll,wheelCode;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   if(wheelCode>.5){vec2 centre=vec2(.034,wheelCode<1.5?.248:-.248);vec2 v=transformed.yz-centre;float cs=cos(wheelRoll),sn=sin(wheelRoll);transformed.yz=centre+vec2(cs*v.x-sn*v.y,sn*v.x+cs*v.y);}`);};
  const model=new T.InstancedMesh(g,m,count);model.name='滑板 · 板面、桥架和滚轮';model.frustumCulled=false;site.group.add(model);return {model,a};
 }
 function speaker(site,x,z){
  const b=propGeo();
  b.add(new T.BoxGeometry(.39,.52,.26),'#333a40',0,.264,0);
  b.add(new T.BoxGeometry(.31,.40,.018),'#485358',0,.25,.139);
  for(const y of [.19,.36]){
   const geo=new T.CylinderGeometry(y>.3?.052:.095,y>.3?.048:.093,.014,22);geo.rotateX(Math.PI/2);b.add(geo,'#252c2f',0,y,.151);
   const ring=new T.TorusGeometry(y>.3?.051:.089,.005,4,20);b.add(ring,'#68767a',0,y,.161);
  }
  b.add(new T.BoxGeometry(.039,.014,.009),'#e7be81',.116,.47,.143);
  if(site.i===2){
   // The kit is kept together beside the speaker, clear of the passing boards.
   const bag=(x,z,color)=>{
    const body=new T.SphereGeometry(1,10,7);body.scale(.153,.224,.105);b.add(body,color,x,.209,z);
    const pouch=new T.SphereGeometry(1,9,6);pouch.scale(.116,.110,.045);b.add(pouch,'#45575d',x,.157,z+.087);
    const handle=new T.TorusGeometry(.040,.006,4,11,Math.PI);b.add(handle,'#555452',x,.419,z);
    b.add(new T.BoxGeometry(.071,.023,.010),'#bea67a',x,.19,z+.129);
   };
   bag(-.46,.085,'#486370');bag(-.76,.16,'#967448');
   for(const zz of [-.24,.24])for(const sx of [-1,1])b.add(new T.CylinderGeometry(.032,.032,.031,8),'#baaa85',.54+sx*.095,.033,zz,Math.PI/2);
   b.add(new T.BoxGeometry(.177,.013,.69),'#57656b',.54,.086,0);
   for(const sz of [-1,1]){const nose=new T.BoxGeometry(.163,.014,.118);nose.rotateX(-sz*.22);b.add(nose,'#847b67',.54,.1,sz*.385);}
  }
  const g=b.done(),mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));mesh.position.set(x,0,z);mesh.rotation.y=site.i?0:Math.PI*.15;mesh.name='排练便携音箱';site.group.add(mesh);
 }
 const obj=new T.Object3D();
 function shadows(site){
  const g=new T.PlaneGeometry(2,2),mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{shade:{value:.24}},
   vertexShader:'varying vec2 softPt;void main(){softPt=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 softPt;uniform float shade;void main(){float a=max(0.,1.-dot(softPt,softPt));gl_FragColor=vec4(.025,.026,.028,shade*a*a);}'});
  const mesh=new T.InstancedMesh(g,mat,site.people.length*3);mesh.frustumCulled=false;mesh.name='接地阴影 · 鞋底与板轮';mesh.renderOrder=1;site.group.add(mesh);return mesh;
 }
 function setShadow(site,index,x,z,rx,rz,yaw){
  obj.position.set(x,.014,z);obj.rotation.set(-Math.PI/2,yaw,0,'YXZ');obj.scale.set(rx,rz,1);obj.updateMatrix();site.shadows.setMatrixAt(index,obj.matrix);
 }
 function initialize(site){
  const n=site.people.length,arr=new Float32Array(n*bones*16);
  const tex=new T.DataTexture(arr,bones*4,n,T.RGBAFormat,T.FloatType);tex.magFilter=tex.minFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;site.texture=tex;
  site.q=pose();for(const p of site.people)p.auditHands=[V(),V()];
  site.close=bodyBatch(site,site.people,false);site.medium=bodyBatch(site,site.people,true);
  site.boards=boards(site);site.shadows=shadows(site);
  site.track=site.i===2?makeTrack(21,.50,9.4,2.42):site.i?makeTrack(14.1,-1.1,2.65,8.30):makeTrack(1.30,-8.72,7.53,1.30);
  speaker(site,...(site.i===2?[.80,-3.15]:site.i?[-5.0,-2.9]:[-3.0,.04]));
 }
 function animate(site,t){
  site.clapPower=0;
  for(const p of site.people){
   const q=act(site,p,t,site.q);rig(site,p,q);
   const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
   setShadow(site,p.id*3,q.x-.08,q.z+.07,p.scale*.44,p.scale*.32,q.yaw);
   for(let j=0;j<2;j++){const f=q.feet[j];setShadow(site,p.id*3+1+j,q.x+p.scale*(c*f.x+s*f.z),q.z+p.scale*(-s*f.x+c*f.z),p.scale*(.105+.09*f.y),p.scale*(.175+.09*f.y),q.yaw+q.footTurn[j]);}
   if(p.kind==='audience')site.clapPower+=q.clap;
   if(p.kind==='skate'){
    obj.position.set(q.x,Math.abs(Math.sin(q.track.bank))*.106+q.track.lift,q.z);obj.rotation.set(q.track.pitch,q.track.h,q.track.bank,'YXZ');obj.scale.setScalar(1);obj.updateMatrix();
    site.boards.model.setMatrixAt(p.i,obj.matrix);site.boards.a.setX(p.i,(q.slide/.034)%TAU);
   }
  }
  site.texture.needsUpdate=true;site.boards.model.instanceMatrix.needsUpdate=true;site.boards.a.needsUpdate=true;site.shadows.instanceMatrix.needsUpdate=true;
 }
 window.makePlazaLife=scene=>{
  const sites=locations.map((a,i)=>siteGroup(scene,a,i));populate(...sites);sites.forEach(initialize);
  const all=sites.flatMap(site=>site.people),count=kind=>all.filter(p=>p.kind===kind).length,children=all.filter(p=>p.child).length;
  const stats={people:all.length,adults:all.length-children,children,skateboarders:count('skate'),streetDancers:count('street'),onlookers:count('audience'),squareDancers:count('square'),
   book:{dancers:6,skaters:5,audience:14},beatsPerMinute:{street:hipHopBPM,square:squareBPM},stages:locations.map(s=>({...s})),visiblePeople:0,applause:0,applauseAnchor:youth};
  const frustum=new T.Frustum(),vp=new T.Matrix4(),bookBounds=new T.Sphere(V(book.x+12,book.y+1.5,book.z),23);
  function update(t,mapCamera,quality=1){
   let visible=0,nearestCrowd=Infinity;stats.applause=0;
   if(mapCamera.projectionMatrix)frustum.setFromProjectionMatrix(vp.multiplyMatrices(mapCamera.projectionMatrix,mapCamera.matrixWorldInverse));
   for(const site of sites){
    const d=Math.hypot(mapCamera.position.x-site.anchor.x,mapCamera.position.z-site.anchor.z,mapCamera.position.y-site.anchor.y);
    site.group.visible=d<(quality<.64?145:210);if(!site.group.visible)continue;
    if(site.i===2&&mapCamera.projectionMatrix&&!frustum.intersectsSphere(bookBounds)){site.group.visible=false;continue;}
    visible+=site.people.length;const near=d<(quality<.65?46:64);site.close.visible=near;site.medium.visible=!near;site.shadows.visible=near;
    const interval=near?0:(quality<.7?1/20:1/30);
    if(t!==site.last&&(t<site.last||t-site.last>=interval)){animate(site,t);site.last=t;}
    if(site.i!==1&&d<nearestCrowd){nearestCrowd=d;stats.applauseAnchor=site.anchor;stats.applause=site.clapPower;}
   }stats.visiblePeople=visible;
  }
  function inspect(t=0){
   return sites.flatMap(site=>{site.audit=true;const rows=site.people.map(p=>{const q=act(site,p,t,site.q);rig(site,p,q);return {area:['youth','civic','book'][site.i],kind:p.kind,id:p.i,child:p.child,x:site.anchor.x+q.x,z:site.anchor.z+q.z,y:site.anchor.y+q.y,yaw:q.yaw,
    handGap:p.auditHands[0].distanceTo(p.auditHands[1]),clap:q.clap,drop:q.drop,board:p.kind==='skate'?{heading:q.track.h,bank:q.track.bank,pitch:q.track.pitch,lift:q.track.lift,travel:q.slide,pushFootY:Math.min(...q.feet.map(f=>f.y))+q.y}:null};});site.audit=false;return rows;});
  }
  for(const s of sites){animate(s,0);s.group.visible=false;}
  const targetPose=pose();
  function readActor(site,p,t){return act(site,p,t,targetPose);}
  const follow={p:V(),at:V(),fov:49,x:0,z:0,heading:0};
  function boardView(area,t=0,aspect=1.5,number=0){
   const site=sites[area==='book'||area===2?2:area==='civic'||area===1?1:0],actor=site.skates[number]||site.skates[0],q=act(site,actor,t,site.q);
   const x=site.anchor.x+q.x,z=site.anchor.z+q.z,y=site.anchor.y,h=q.track.h;
   follow.x=x;follow.z=z;follow.heading=h;
   // A parallel tracking lens on the unoccupied side stays level through the
   // tight bends. A small look-ahead keeps the front wheels in clear view.
   follow.p.set(x+(site.i===2?.45:site.i?3.9:-.30),y+1.60,z+(site.i===2?3.94:site.i?-.64:-3.59));
   follow.at.set(x+.09*Math.sin(h),y+.89,z+.09*Math.cos(h));follow.fov=aspect<.78?55:45;return follow;
  }
  return {setNight(on){sites.forEach(s=>{s.glow.value=on?1:0;s.shadows.material.uniforms.shade.value=on?.29:.26;});},update,stats,inspect,boardView,sites,readActor};
 };
})();
