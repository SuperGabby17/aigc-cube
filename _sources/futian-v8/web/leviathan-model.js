// The ship is built in metres, +X toward the bow, with the screens mounted on ±Z.
(() => {
 'use strict';
 const T=THREE, TAU=Math.PI*2;
 const steel=['#506671','#596e78','#546a77','#60757d','#4b626e','#5a6c78'];
 const ribs='#364953',deck='#5e6e73',dark='#192b36',glass='#192f3d',bright='#82979c';
 const ice='#7fd9ed',white='#cce9e4',pink='#ff589e',red='#f53e75',amber='#ffb668';
 const frac=x=>x-Math.floor(x), hash=i=>frac(Math.sin(i*23.173+3.9)*5473.252);
 const mix=(a,b,u)=>a+(b-a)*u;
 const blend=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
 const signedPower=(a,p)=>Math.sign(a)*Math.abs(a)**p;
 function build(){
  const group=new T.Group();group.name='飞空艇 · 装甲船壳与航行灯';
  const solid={v:[],n:[],c:[],ix:[]},lamps={v:[],n:[],c:[],ix:[],signals:[]};
  const colors=new Map();
  function face(pts,tint,out,lit=0,signal=0){
   const batch=lit?lamps:solid;
   const a=new T.Vector3(...pts[0]),b=new T.Vector3(...pts[1]).sub(a),c=new T.Vector3(...pts[2]).sub(a),norm=b.cross(c);
   if(norm.lengthSq()<.00000001)return;
   norm.normalize();
   const flip=out&&norm.x*out[0]+norm.y*out[1]+norm.z*out[2]<0;if(flip)norm.negate();
   let color=colors.get(tint);if(!color){color=new T.Color(tint);colors.set(tint,color);}
   const first=batch.v.length/3;
   for(const p of pts){
    batch.v.push(...p);batch.n.push(norm.x,norm.y,norm.z);batch.c.push(color.r,color.g,color.b);
    if(lit)batch.signals.push(lit,signal);
   }
   for(let k=1;k<pts.length-1;k++)batch.ix.push(first,first+(flip?k+1:k),first+(flip?k:k+1));
  }
  function box(x,y,z,w,h,d,tone,lit=0,signal=0){
   const X=w*.5,Y=h*.5,Z=d*.5;
   const p=[[x-X,y-Y,z-Z],[x+X,y-Y,z-Z],[x+X,y+Y,z-Z],[x-X,y+Y,z-Z],[x-X,y-Y,z+Z],[x+X,y-Y,z+Z],[x+X,y+Y,z+Z],[x-X,y+Y,z+Z]];
   for(const corners of [[0,3,2,1],[4,5,6,7],[3,7,6,2],[0,1,5,4],[1,2,6,5],[0,4,7,3]])face(corners.map(i=>p[i]),tone,null,lit,signal);
  }
  function beam(pa,pb,r,tint,segments=5,lit=0,tip=r){
   const a=new T.Vector3(...pa),b=new T.Vector3(...pb),v=b.clone().sub(a);
   if(v.lengthSq()<.001)return;v.normalize();
   const u=v.clone().cross(Math.abs(v.y)<.85?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize(),w=v.clone().cross(u);
   const point=(p,k,rad)=>p.clone().addScaledVector(u,Math.cos(k*TAU/segments)*rad).addScaledVector(w,Math.sin(k*TAU/segments)*rad).toArray();
   const end=[];
   for(let k=0;k<segments;k++){
    const p=point(a,k,r),q=point(a,k+1,r),outer=[(p[0]+q[0])*.5-a.x,(p[1]+q[1])*.5-a.y,(p[2]+q[2])*.5-a.z];
    face([p,q,point(b,k+1,tip),point(b,k,tip)],tint,outer,lit);end.push(point(b,k,tip));
   }
   face(end,tint,v.toArray(),lit);
  }
  // A deep flattened body with a shouldered stern and a blunt, layered prow.
  // Stations share faces along their edges; strakes stand physically proud of the shell.
  const stations=[
   [-316,6,19,16],[-304,4,45,27],[-275,3,61,32],[-242,2,69,36],[-208,1,74,38],
   [-160,0,80,40],[-105,0,82,42],[-50,0,84,44],[10,0,85,45],[65,0,86,46],
   [115,0,87,47],[158,1,87,46],[196,3,85,45],[228,6,82,42],[257,9,75,38],
   [281,12,65,33],[301,14,51,27],[315,15,35,20],[324,16,17,11],[327,16,3,3]
  ];
  const around=24;
  function hullPoint(row,a,pad=0){
   return [row[0],row[1]+(row[3]+pad)*signedPower(Math.sin(a),.75),(row[2]+pad)*signedPower(Math.cos(a),.82)];
  }
  for(let i=1;i<stations.length;i++){
   const l=stations[i-1],r=stations[i];
   for(let k=0;k<around;k++){
    const a=k*TAU/around,b=(k+1)*TAU/around,am=(a+b)*.5;
    const tone=steel[Math.floor(hash(i*8+k*.31)*steel.length)];
    face([hullPoint(l,a),hullPoint(r,a),hullPoint(r,b),hullPoint(l,b)],tone,[0,Math.sin(am),Math.cos(am)]);
    // Broad shingled shoulders and detachable armour below the LED fascia.
    if(i>1&&i<stations.length-1&&(Math.sin(am)>.5||Math.sin(am)<-.34)){
     const A=blend(l,r,.034),B=blend(l,r,.965),s=mix(a,b,.037),t=mix(a,b,.957);
     face([hullPoint(A,s,.6),hullPoint(B,s,1.7),hullPoint(B,t,1.7),hullPoint(A,t,.6)],steel[(i+Math.floor(k/2))%steel.length],[0,Math.sin(am),Math.cos(am)]);
    }
   }
  }
  for(const [row,sign] of [[stations[0],-1],[stations.at(-1),1]])face(Array.from({length:around},(_,k)=>hullPoint(row,k*TAU/around)),ribs,[sign,0,0]);
  function ringXZ(cx,cz,rx,rz,y,k,curve=.92){
   return [cx+signedPower(Math.cos(k),curve)*rx,y,cz+signedPower(Math.sin(k),curve)*rz];
  }
  function tier(cx,cz,rx,rz,y0,y1,scale,tone,n=44,curve=.92){
   const lid=[];
   for(let k=0;k<n;k++){
    const a=k*TAU/n,b=(k+1)*TAU/n;
    const hi=ringXZ(cx,cz,rx*scale,rz*scale,y1,a,curve);
    face([ringXZ(cx,cz,rx,rz,y0,a,curve),ringXZ(cx,cz,rx,rz,y0,b,curve),ringXZ(cx,cz,rx*scale,rz*scale,y1,b,curve),hi],tone,[Math.cos((a+b)/2),0,Math.sin((a+b)/2)]);
    lid.push(hi);
   }
   face(lid,tone,[0,1,0]);
  }
  function ringLights(cx,cz,rx,rz,y,h,tint,gap,phase=0,segments=58){
   for(let k=0;k<segments;k++){
    const a=(k+gap+.015)*TAU/segments,b=(k+1-gap)*TAU/segments;
    face([ringXZ(cx,cz,rx,rz,y,a),ringXZ(cx,cz,rx,rz,y,b),ringXZ(cx,cz,rx,rz,y+h,b),ringXZ(cx,cz,rx,rz,y+h,a)],tint,[Math.cos((a+b)/2),0,Math.sin((a+b)/2)],1,phase);
   }
  }
  // The forward observation bridge recalls stacked ferries: a dark panoramic
  // gallery, two illuminated drums and a substantial roof lip over its glazing.
  tier(215,0,86,63,28,39,.92,deck);
  tier(216,0,78,57,39,48,.96,glass);
  ringLights(216,0,78.1,57.4,39.5,4.9,ice,.115,0);
  tier(219,0,76,56,46,50,.94,bright);
  tier(220,0,68,49,49,65,.97,dark);
  for(const [y,h,c] of [[50,2.1,red],[53.4,3.7,pink],[58.6,2.5,pink],[62.4,1.75,white]])ringLights(220,0,68.45,49.45,y,h,c,.027);
  tier(220,0,70,51,65.3,67,.95,deck);
  box(222,68,0,64,2.6,24,ribs);
  // A second signal island, gantries and ducting break up the long dorsal silhouette.
  tier(-166,0,65,50,32,46,.91,deck);
  tier(-166,0,60,45.8,45.9,66,.94,glass);
  for(const [y,h,c] of [[47,2.6,pink],[53,3.4,pink],[59.2,2.3,ice]])ringLights(-166,0,60.4,46.2,y,h,c,.052);
  tier(-166,0,60,46,65.8,68.2,.91,bright);
  for(let i=0;i<10;i++){
   const x=-102+i*27;
   for(const sign of [-1,1]){
    const z=sign*(24+i%3*3);
    box(x,39,z,20,6,12,ribs);
    box(x-1.2,42.4,z,17,1.4,10,bright);
    for(let j=0;j<4;j++)box(x-7+j*4.1,43.5,z,1.4,.9,9,dark);
   }
  }
  function mast(x,z,y,height,foot,top){
   const offs=[[-1,-1],[-1,1],[1,1],[1,-1]];
   function corner(u,i){const r=mix(foot,top,u);return [x+offs[i][0]*r,y+height*u,z+offs[i][1]*r];}
   for(let j=0;j<3;j++)for(let i=0;i<4;i++){
    const s=j/3,t=(j+1)/3,k=(i+1)%4;
    beam(corner(s,i),corner(t,i),1.65,bright,5);
    beam(corner(s,i),corner(t,k),.90,deck,4);
    beam(corner(t,i),corner(t,k),1.13,bright,4);
   }
   const summit=y+height;
   box(x,summit+.8,z,2*top+4.2,1.5,2*top+4,bright);
   box(x,summit-3,z,2*top+6,1.7,2*top+3,steel[2]);
   beam([x,summit,z],[x,summit+7.6,z],1.36,bright,6,0,.74);
   box(x,summit+8,z,2.6,1.6,2.6,red,2,1);
  }
  mast(-154,3,67,18,7.3,2.5);
  mast(-92,-23,42,25.8,5.1,1.6);
  mast(112,15,43,28.2,6.4,1.8);
  beam([-155,80,3],[-237,35,0],.58,bright,4);
  beam([-155,80,3],[-86,44,4],.55,ribs,4);
  for(const s of [-1,1]){
   // Flush rigid screens have independent, antialiased advertising artwork.
   const z=s*89.25;
   box(-12,0,z,409,67.4,3.4,dark);
   box(-12,32.87,s*90.15,410,2.2,1.5,bright);
   box(-12,-32.95,s*90.15,410,2,1.5,ribs);
   for(let i=0;i<10;i++){
    const x=-210+i*44.1;
    beam([x,-32,s*89],[x+7,-40,s*63],1.5,ribs,4);
    beam([x,32,s*89],[x+4,39,s*52],1.5,bright,4);
    box(x+12,34.55,s*88.1,17,1.1,1.2,i%4===0?amber:ice,.86);
   }
   // A segmented skirt follows the tapered bow and stern past the screen.
   for(const [start,end] of [[0,4],[12,18]])for(let i=start;i<end;i++){
    const A=stations[i],B=stations[i+1],at=(row,y,pad)=>[row[0],row[1]+y,s*(row[2]+pad)];
    for(const [y,dy,col] of [[.5,2.4,ice],[-8.5,1.9,red],[8.5,3.15,glass]]){
     const a=blend(A,B,.03),b=blend(A,B,.968),p0=at(a,y,.65),p1=at(b,y,.65);
     face([p0,p1,at(b,y+dy,.65),at(a,y+dy,.65)],col,[0,0,s],col===glass?0:1);
    }
   }
   // Curved upper shoulders carry narrow continuous rows of cabin windows.
   for(let i=0;i<65;i++){
    const x=-273+i*8.65;
    const k=stations.findIndex(r=>r[0]>=x);
    if(k<1)continue;
    const l=stations[k-1],r=stations[k],a=Math.PI*.214,wx=2+hash(i*5)*2.5;
    const make=(xx,aa)=>{const row=blend(l,r,(xx-l[0])/(r[0]-l[0])),p=hullPoint(row,aa,2.5);p[2]*=s;return p;};
    if(i%13===9)continue;
    face([make(x,a),make(x+wx,a),make(x+wx,a+.052),make(x,a+.052)],i%6===0?amber:ice,[0,.6,s],.90);
   }
   // Underbelly catwalks, pipes and spars leave visible open air between decks.
   for(let j=0;j<3;j++){
    const z0=s*(21+j*9);
    const ns=[[-226,-21,z0*.63],[-187,-31,z0],[-110,-42+j*.9,z0],[105,-46+j*.8,z0],[177,-37,z0*.96],[221,-25,z0*.8]];
    for(let i=1;i<ns.length;i++)beam(ns[i-1],ns[i],2.1-j*.35,j===0?bright:ribs,7);
   }
   beam([-213,-32,s*32],[142,-53,s*28],1.9,bright,5);
   for(let i=0;i<14;i++){
    const x=-210+i*24.7,y=-32-(x+213)*.059;
    beam([x,y,s*31],[x+10,y-5,s*29],.83,bright,4);
    beam([x+10,y-5,s*29],[x+21,y-.8,s*31],.83,bright,4);
    if(i%4===1)box(x+5,y-2.1,s*32,11,1.24,1.2,amber,.9);
   }
  }
  // Ducted lift rotors read as recessed, downward-facing engines from street level.
  function liftDuct(x,z,y,rx,rz){
   const segments=36,outer=(k,f,h)=>ringXZ(x,z,rx*f,rz*f,y+h,k,1);
   for(let k=0;k<segments;k++){
    const a=k*TAU/segments,b=(k+1)*TAU/segments;
    face([outer(a,.87,9),outer(b,.87,9),outer(b,1,1.7),outer(a,1,1.7)],steel[k%6],[Math.cos(a),.4,Math.sin(a)]);
    face([outer(a,1,1.7),outer(b,1,1.7),outer(b,.96,0),outer(a,.96,0)],ribs,[0,-1,0]);
    face([outer(a,.96,0),outer(b,.96,0),outer(b,.79,.5),outer(a,.79,.5)],bright,[0,-1,0]);
    face([outer(a,.79,.5),outer(b,.79,.5),outer(b,.75,4.3),outer(a,.75,4.3)],dark,[0,-1,0]);
    if(k%9!==7)face([outer(a,.88,-.08),outer(b-.017,.88,-.08),outer(b-.017,.83,-.08),outer(a,.83,-.08)],ice,[0,-1,0],.93);
   }
   for(let k=0;k<14;k++){
    const a=k*TAU/14;
    face([outer(a,.16,1.5),outer(a+.24,.74,3),outer(a+.50,.73,3.35),outer(a+.32,.17,1.6)],k%2?ribs:deck,[0,-1,0]);
   }
   face(Array.from({length:20},(_,k)=>outer(k*TAU/20,.17,.6)),amber,[0,-1,0],.8);
  }
  for(const s of [-1,1]){
   liftDuct(-151,s*46,-41,27,19);liftDuct(128,s*51,-44,31,23);
   box(-181,-26,s*46,64,10,18,ribs);box(147,-28,s*48,62,8,20,ribs);
   beam([-310,1,s*17],[-285,-7,s*51],2,ribs,6);
   // Recessed bays and castellated seals make the stern's depth legible
   // from below, where the advertising screens disappear nearly edge-on.
   const sternZ=s*42;
   box(-230,-28,sternZ,69,15,22,dark);
   box(-230,-36.6,sternZ,73,2.4,24,deck);
   for(let i=0;i<10;i++){
    const x=-261+i*6.7,zz=s*53.3;
    box(x,-28,zz,4.4,8,1.3,i%4===0?amber:ice,.91);
    beam([x+2.4,-34,zz],[x+4.4,-22.6,zz],.65,bright,4);
   }
   // Small hatches, illuminated galleries and parallel utility paint
   // along the convex leading cheek follow the hull instead of hovering.
   for(let i=0;i<15;i++){
    const x=199+i*6.4,k=stations.findIndex(row=>row[0]>=x),a=stations[k-1],b=stations[k];
    function cheek(xx,t,pad){const p=hullPoint(blend(a,b,(xx-a[0])/(b[0]-a[0])),t,pad);p[2]*=s;return p;}
    const theta=-.43-.025*Math.cos(i*.36);
    for(const [dy,w,h,col] of [[0,4.45,.070,glass],[.013,2.85,.032,i%5===3?amber:white],[-.18,5.6,.020,bright]]){
     const v=theta+dy,lit=col===white||col===amber,pad=lit?2.55:2.1;
     face([cheek(x,v,pad),cheek(x+w,v,pad),cheek(x+w,v+h,pad),cheek(x,v+h,pad)],col,[0,-.45,s],lit?.84:0);
    }
   }
   for(let i=0;i<7;i++){
    const cx=-112+i*33,cy=-44.4+Math.abs(i-3)*1.26;
    box(cx,cy,s*35,15,3,4.6,dark);
    face([[cx-6,cy-1.6,s*34],[cx+5,cy-1.6,s*34],[cx+5,cy-1.6,s*37],[cx-6,cy-1.6,s*37]],i%3===0?amber:ice,[0,-1,0],.72);
   }
  }
  // The lower bow is a separate quay with projecting anchor sockets and paired lamps.
  for(const s of [-1,1]){
   beam([222,-20,s*46],[273,-9,s*38],4.5,ribs,8);
   beam([248,-22,s*39],[281,-12,s*30],2,bright,7);
   box(244,-22,s*42,13,2.1,4,amber,1.2);
   box(-300,13,s*39,8.5,2.2,5.1,red,1.25,1);
  }
  // Hanging engine nacelles with an open exhaust and a narrow cooling-slot
  // seam. The gaps between their paired suspension forks stay open to the sky.
  function housing(rows,z,cycle,cols=20){
   const vertex=(r,a,lift=0)=>[r[0],r[1]+(r[3]+lift)*Math.sin(a),z+(r[2]+lift)*Math.cos(a)];
   for(let i=1;i<rows.length;i++)for(let k=0;k<cols;k++){
    const a=k*TAU/cols,b=(k+1)*TAU/cols,m=(a+b)*.5,l=rows[i-1],r=rows[i];
    face([vertex(l,a),vertex(r,a),vertex(r,b),vertex(l,b)],cycle[(Math.floor(k/4)+i)%cycle.length],[0,Math.sin(m),Math.cos(m)]);
   }
   return vertex;
  }
  function thruster(x,z,size){
   const sections=[[-52,-55,15,14],[-48,-55,18,17],[-42,-55,18.6,18.6],[-34,-55,18,17],[-24,-56,16,15.5],[-14,-56,20,18],[3,-56,20.5,18.5],[17,-55,18.5,17],[35,-52,13,12],[50,-48,5.8,6],[55,-46.5,2,2]];
   const rows=sections.map(r=>[x+r[0]*size,r[1],r[2],r[3]]),v=housing(rows,z,[steel[2],ribs,deck,steel[0]]);
   const rear=rows[0],mouth=[rear[0]-.2,rear[1],12.6,11.7],throat=[rear[0]+6,rear[1],7.7,7.1];
   for(let k=0;k<24;k++){
    const a=k*TAU/24,b=(k+1)*TAU/24;
    face([v(rear,a),v(rear,b),v(mouth,b),v(mouth,a)],bright,[-1,0,0]);
    face([v(mouth,a),v(mouth,b),v(throat,b),v(throat,a)],k%3===0?'#c0865e':dark,[-1,0,0]);
    if(k%4!==3)face([v(throat,a),v(throat,b-.022),v(throat,b-.022,-1.9),v(throat,a,-1.9)],amber,[-1,0,0],1.14);
   }
   face(Array.from({length:24},(_,k)=>v(throat,k*TAU/24,-1.93)),dark,[-1,0,0]);
   for(const index of [2,5,7]){
    const r=rows[index],rr=[r[0]+2.25,r[1],r[2],r[3]];
    for(let k=0;k<24;k++){
     const a=k*TAU/24,b=(k+1)*TAU/24,m=(a+b)*.5;
     face([v(r,a,.45),v(rr,a,.45),v(rr,b,.45),v(r,b,.45)],index===2?'#99a3a1':bright,[0,Math.sin(m),Math.cos(m)]);
    }
   }
   const outward=Math.sign(z);
   for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const xx=x+(-13+i*3.62)*size,y=-56+j*3.65;
    box(xx,y,z+outward*20,2.5,1.7,2,j?'#ffe4b6':'#ee904d',j?.96:.88);
   }
   for(const dx of [-23,21]){
    beam([x+dx-8,-28,z*.73],[x+dx,-50,z],4.3,ribs,7);
    beam([x+dx+10,-30,z*.83],[x+dx+2,-45,z],2.5,bright,6);
   }
  }
  for(const side of [-1,1]){
   thruster(-177,side*54,1.08);thruster(106,side*59,.97);
  }
  // A separate armoured chin rises up into the rounded prow; horizontal
  // gills trace its contour instead of reading as another flush display.
  const chin=[[133,-31,12,5],[151,-39,29,9],[182,-47,39,15],[214,-48,42,17],[238,-45,38,17],
    [258,-39,32,13],[277,-29,23,11],[292,-20,13,6],[302,-13,3.4,2]];
  const jaw=housing(chin,0,[deck,steel[1],steel[4],steel[5]],24);
  for(const side of [-1,1]){
   const a=side>0?-.05:Math.PI+.05;
   for(let i=1;i<chin.length-1;i++)for(let j=0;j<2;j++){
    const l=blend(chin[i-1],chin[i],.10),r=blend(chin[i-1],chin[i],.93),ang=a-side*j*.30;
    face([jaw(l,ang,1.05),jaw(r,ang,1.05),jaw(r,ang+side*.105,1.05),jaw(l,ang+side*.105,1.05)],j?'#e9a877':'#f7e6c9',[0,0,side],j?.75:.96);
   }
   const pts=[[159,-35,48],[172,-52,46],[203,-68,25],[232,-63,22],[260,-41,34],[284,-23,29]].map(p=>[p[0],p[1],side*p[2]]);
   for(let i=1;i<pts.length;i++)beam(pts[i-1],pts[i],2.5,bright,6);
  }
  // A recessed service hangar spans the space between the two propulsor pairs.
  // The inset rear wall is illuminated only around its gantries and doorways.
  const flightDeck=[[-121,-68,-32],[-107,-68,-53],[53,-68,-53],[73,-68,-35],[73,-68,35],[53,-68,53],[-107,-68,53],[-121,-68,32]];
  const lower=flightDeck.map(([x,y,z])=>[x*.97,y-3,z*.97]);
  face(flightDeck,steel[3],[0,1,0]);face(lower,ribs,[0,-1,0]);
  for(let i=0;i<flightDeck.length;i++){
   const k=(i+1)%flightDeck.length,p=flightDeck[i];
   face([p,flightDeck[k],lower[k],lower[i]],deck,[p[0]+25,0,p[2]]);
  }
  for(const side of [-1,1]){
   const z=side*26,front=side*49.5;
   face([[-102,-67,z],[55,-67,z],[55,-43,z],[-102,-43,z]],'#675650',[0,0,side]);
   for(let i=0;i<9;i++){
    const x=-98+i*16.9;
    box(x+5,-57.8,z+side*.7,12,12,1.3,dark);
    box(x+5,-51.45,z+side*1.3,11.5,1.6,1.2,i%4===2?ice:'#ffc78b',.9);
    box(x+5,-63.5,z+side*1.5,9.8,1,1,'#f4a476',.70);
    box(x+1,-54.1,z+side*1.3,1.9,2.1,.8,'#f4bc87',.60);
   }
   const columns=[-102,-61,-20,21,55];
   for(const x of columns){
    const cross=[[x-8,-42,front],[x-5,-53.5,front],[x-.7,-59,front],[x+2,-67,front]];
    for(let j=1;j<cross.length;j++)beam(cross[j-1],cross[j],2.35,steel[1],5);
    beam([x+4,-66,front],[x+8,-44,z],2.4,bright,5);
    box(x+10,-65,side*49,12,1.4,1.7,'#ffe4bd',.85);
   }
   beam([-103,-45,front],[56,-45,front],2.3,deck,6);
   for(const [i,x] of [-79,-33,14].entries()){
    box(x,-45.2,front+side*1.55,27,2.1,1.85,i===2?'#ffcd92':'#ffdfa8',.98);
    box(x+5,-70,side*46,8.6,1.65,1.2,ice,.72);
   }
   const keel=[[-139,-59,side*12],[-97,-75,side*14],[-41,-80,side*14],[21,-78,side*14],[66,-64,side*17]];
   for(let i=1;i<keel.length;i++)beam(keel[i-1],keel[i],2.1,bright,6);
   for(const x of [-87,-56,-23,11])beam([x,-71,side*18],[x+11,-77.5,side*14],1.4,deck,5);
  }
  function mesh(batch,mat,name){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(batch.v,3));
   g.setAttribute('normal',new T.Float32BufferAttribute(batch.n,3));
   g.setAttribute('color',new T.Float32BufferAttribute(batch.c,3));
   if(batch.signals)g.setAttribute('signal',new T.Float32BufferAttribute(batch.signals,2));
   g.setIndex(batch.ix);g.computeBoundingSphere();
   const mesh=new T.Mesh(g,mat);mesh.name=name;group.add(mesh);return mesh;
  }
  const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.54});
  metal.name='船壳 · 氟碳漆与枪灰合金';
  metal.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 plateP;varying vec3 plateN;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nplateP=position;plateN=normal;');
   shader.fragmentShader='varying vec3 plateP;varying vec3 plateN;\n'+shader.fragmentShader
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     vec3 n=normalize(plateN);
     float sky=.10+.19*max(0.,n.y)+.14*max(0.,dot(n,normalize(vec3(.12,.12,1.))));
     float deckWash=exp(-abs(plateP.y-52.)*.09)*smoothstep(90.,205.,plateP.x);
     float sideWash=exp(-abs(plateP.y-24.)*.060)*smoothstep(48.,85.,abs(plateP.z));
     float bayWash=exp(-abs(plateP.y+55.)*.061)*exp(-abs(abs(plateP.z)-30.)*.06)*exp(-max(0.,abs(plateP.x+25.)-75.)*.058);
     totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.76,.89,1.)*sky+vec3(.60,.09,.24)*deckWash+vec3(.12,.46,.69)*sideWash+vec3(1.28,.655,.23)*bayWash);
    `);
  };
  const clock={value:0};
  const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  light.name='飞空艇 · 舷窗、信号带与导航灯';
  light.onBeforeCompile=shader=>{
   shader.uniforms.shipTime=clock;
   shader.vertexShader='attribute vec2 signal;varying vec2 vSignal;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvSignal=signal;');
   shader.fragmentShader='uniform float shipTime;varying vec2 vSignal;\n'+shader.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     float sweep=.84+.16*smoothstep(.73,.96,cos(shipTime*2.25));
     diffuseColor.rgb*=vSignal.x*mix(1.,sweep+smoothstep(.973,.997,cos(shipTime*2.25))*.65,vSignal.y);`);
  };
  mesh(solid,metal,'飞空艇 · 铠甲、指挥桥与机库');mesh(lamps,light,'飞空艇 · 双信号冠与舷灯');
  return {group,update(seconds){clock.value=seconds;},triangles:(solid.ix.length+lamps.ix.length)/3};
 }
 window.makeLeviathanModel=build;
})();
