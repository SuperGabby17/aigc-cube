// Low-altitude, fictional traffic, in the same map metres as the plazas.
// The scheduled air taxi and the high-altitude airliner have separate routes.
(() => {
 'use strict';
 const T=THREE,tau=Math.PI*2;
 const timing={period:112,leg:24,closest:9};
 // The route radii describe horizontal footprints in map metres. Each circuit
 // has its own altitude, pace and turn direction; positive Z is map north.
 function circuit(name,cx,cy,cz,rx,rz,seconds,phase,lift,linger,scale,bearing=0){
  return {name,cx,cy,cz,rx,rz,omega:tau/seconds,phase,lift,linger,scale,
   cs:Math.cos(bearing),sn:Math.sin(bearing)};
 }
 const droneRoutes=[
  circuit('市民广场南侧',337,39,-753,16,8.1,49,1.52,1.4,.52,1.12),
  circuit('市民中心南轴',348,27.5,-706,39,9.4,-85,2.73,1.65,.36,.91),
  circuit('少年宫东侧',188,21.4,-114,4.9,23.7,70,.70,1.05,.63,1.01),
  circuit('荣超楼前·红荔巡航',-22,14.8,.6,48,3.5,77,1.62,1.5,.86,1.16),
  circuit('金田街廊',-8,20,-123,3.3,63,-72,2.36,2.0,.41,.95),
  circuit('金田路南行',-6,29,-286,4.7,61,63,1.0,1.6,.28,1.03),
  circuit('福中一路东西线',93,26,-209,82,4.5,90,3.38,2.1,.33,1.08),
  circuit('少年宫北翼',113,34,-31,47,5.5,-84,3.80,2.7,.77,1.02),
  circuit('中心书城北广场',318,24,-28,41,7.6,79,.65,1.5,.73,1.04),
  circuit('艺术馆上空',113,64,-325,58,30,-97,4.81,2.8,.32,1.16,.19),
  circuit('书城南侧',349,33,-324,36,56,101,2.29,2.1,.65,.96),
  circuit('市民中心屋脊',319,109,-548,93,29,-104,4.31,3.3,.32,1.13),
  circuit('福中三路',201,24,-652,86,5.1,95,.19,1.4,.51,.98),
  circuit('中轴水广场',356,52,-851,68,18,-92,3.80,2.4,.36,1.10),
  circuit('福田中轴南段',349,68,-1143,42,61,110,1.12,3.1,.50,1.09),
  circuit('平安塔东侧',608,108,-1625,28,66,-105,3.22,4.0,.30,1.13),
  circuit('海田街区',-249,48,-111,4.5,70,99,.94,2.1,.58,.92),
  circuit('福中路西段',530,44,-428,60,4.9,-85,5.31,1.8,.50,1.03),
  circuit('儿童医院南门',876,36,-226,52,4.8,90,1.9,1.8,.72,.98),
  circuit('莲花山南麓',436,140,574,73,29,122,.80,4.3,.42,1.17,-.26),
  circuit('莲花山北肩',322,143,1030,57,24,-109,1.47,3.7,.42,1.12,-.26),
  circuit('莲花山观景航线',396,108,1145,36,19,87,2.55,2.8,.73,1.07,.38),
  circuit('莲花山西侧',210,121,892,66,22,113,4.18,3.6,.45,1.12,-.33)
 ];
 function droneRouteAngle(r,t){
  const phase=t*r.omega+r.phase;
  // The derivative stays positive, easing into a near-hover and back up to
  // flight speed without reversing the aircraft or changing its identity.
  return phase-r.linger*Math.sin(phase);
 }
 function droneState(r,t,out){
  const a=droneRouteAngle(r,t),s=Math.sin(a),c=Math.cos(a),x=r.rx*c,z=r.rz*s;
  out.set(r.cx+r.cs*x-r.sn*z,r.cy+r.lift*(.74*Math.sin(2*a+r.phase*.4)+.26*Math.sin(a+.87)),r.cz+r.sn*x+r.cs*z);
  const vx=-r.rx*s*r.omega,vz=r.rz*c*r.omega;
  return Math.atan2(r.cs*vx-r.sn*vz,r.sn*vx+r.cs*vz);
 }
 const metal='#bbc8cb',silver='#e6e9df',carbon='#303c46',rubber='#1b242a',glass='#2e6574',gasket='#253843';
 const port='#ff4e48',starboard='#50eca7',white='#e8fff5';
 const plain=[0,0,0];
 // Freeze all opaque details of one airframe into a single geometry. The
 // rotor attribute carries hub X/Z and signed speed, giving the propellers
 // independent rotation without separate objects or matrix uploads.
 function model(livery=false){
  const pos=[],norm=[],col=[],part=[],spin=[],uv=[],c=new T.Color(),tone=new Map();
  function fac(v,tint,kind=0,rot=plain,coords=null){
   if(!tone.has(tint))tone.set(tint,c.set(tint).toArray());
   const rgb=tone.get(tint),a=v[0],b=v[1],e=v[2],ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=e[0]-a[0],by=e[1]-a[1],bz=e[2]-a[2];
   let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,mag=Math.hypot(nx,ny,nz)||1;
   nx/=mag;ny/=mag;nz/=mag;
   for(let j=1;j<v.length-1;j++)for(const i of [0,j,j+1]){
    pos.push(...v[i]);norm.push(nx,ny,nz);col.push(...rgb);part.push(kind);spin.push(...rot);if(livery)uv.push(coords?coords[i][0]:0,coords?coords[i][1]:0);
   }
  }
  function box(x,y,z,w,h,l,tint,part){
   const a=x-w*.5,b=x+w*.5,c=y-h*.5,d=y+h*.5,e=z-l*.5,f=z+l*.5;
   const v=[[a,c,e],[b,c,e],[b,d,e],[a,d,e],[a,c,f],[b,c,f],[b,d,f],[a,d,f]];
   for(const idx of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])fac(idx.map(i=>v[i]),tint,part);
  }
  function strut(start,end,r0,r1,color,n=7,kind=0){
   const A=new T.Vector3(...start),B=new T.Vector3(...end),axis=B.clone().sub(A).normalize(),perp=axis.clone().cross(Math.abs(axis.y)<.8?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize(),other=axis.clone().cross(perp),lo=[],hi=[];
   for(let j=0;j<n;j++){
    const a=tau*j/n,d=perp.clone().multiplyScalar(Math.cos(a)).addScaledVector(other,Math.sin(a));
    lo.push(A.clone().addScaledVector(d,r0).toArray());hi.push(B.clone().addScaledVector(d,r1).toArray());
   }
   for(let i=0;i<n;i++){const j=(i+1)%n;fac([lo[i],lo[j],hi[j],hi[i]],color,kind);}
   fac(lo.reverse(),color,kind);fac(hi,color,kind);
  }
  function hull(stations,colors){
   // Clockwise from starboard chine. Stations increase towards the nose (+Z).
   const ring=([z,w,b,l,h,cap])=>[[-w*.65,b,z],[-w,l,z],[-w*.98,h,z],[-w*.67,cap,z],[w*.67,cap,z],[w*.98,h,z],[w,l,z],[w*.65,b,z]];
   const R=stations.map(ring);
   for(let k=0;k<R.length-1;k++)for(let i=0;i<8;i++){
    const j=(i+1)%8;fac([R[k][i],R[k+1][i],R[k+1][j],R[k][j]],colors[i]);
   }
   fac(R[0],colors[1]);fac(R.at(-1).slice().reverse(),colors[1]);
  }
  function duct(x,y,z,r,speed,accent,car){
   const n=car?24:14,h=r*(car?.29:.19);
   const profile=[[r*.80,-h*.45],[r*.82,h*.19],[r*.85,h*.48],[r*.96,h*.50],[r,h*.23],[r*.97,-h*.22],[r*.91,-h*.5],[r*.80,-h*.45]];
   const P=(p,j)=>[x+p[0]*Math.cos(tau*j/n),y+p[1],z+p[0]*Math.sin(tau*j/n)];
   const coat=[rubber,gasket,car?metal:silver,accent,carbon,gasket,rubber];
   for(let ring=0;ring<profile.length-1;ring++)for(let j=0;j<n;j++){
    fac([P(profile[ring],j),P(profile[ring+1],j),P(profile[ring+1],j+1),P(profile[ring],j+1)],coat[ring]);
   }
   strut([x,y-h*.48,z],[x,y+h*.35,z],r*.18,r*.13,carbon,8);
   const pitch=[x,z,speed];
   for(let j=0;j<(car?5:3);j++){
    const a=tau*j/(car?5:3);
    const P=(u,v,h)=>[x+(Math.cos(a)*u-Math.sin(a)*v)*r,y+h*r,z+(Math.sin(a)*u+Math.cos(a)*v)*r];
    fac([P(.1,-.038,0),P(.52,-.09,.012),P(.81,-.025,.012),P(.77,.11,.031),P(.30,.088,.012)],'#9aa9a7',0,pitch);
   }
  }
  function finish(){
   const g=new T.BufferGeometry();for(const [k,a,n] of [['position',pos,3],['normal',norm,3],['color',col,3],['finish',part,1],['rotor',spin,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));
   if(livery)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   g.computeBoundingSphere();return g;
  }
  return {fac,box,strut,hull,duct,finish};
 }
 // The body, batteries, camera and four independent motor axes share one draw.
 // The outer mould line has an upper enamel shell and a removable graphite keel.
 function drone(near){
  const m=model(true),pearl='#c6d2cd',graphite='#303840',mid='#536272',alloy='#8fa8ad',brass='#c29a59',lens='#4985a1';
  function shell(stations,n=16){
   const rings=stations.map(([z,w,y,h])=>Array.from({length:n},(_,i)=>{
    const a=(i+.5)*tau/n,rx=Math.cos(a),ry=Math.sin(a);
    return [w*Math.sign(rx)*Math.abs(rx)**.76,y+h*Math.sign(ry)*Math.abs(ry)**.74,z];
   }));
   for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
    const j=(i+1)%n,p=rings[k][i],top=Math.sin((i+1)*tau/n);
    const shade=top>.24?pearl:top>-.14?mid:top>-.63?graphite:'#212c33';
    m.fac([rings[k-1][i],rings[k-1][j],rings[k][j],p],shade);
   }
   m.fac(rings[0].slice().reverse(),graphite);m.fac(rings.at(-1),mid);
  }
  shell([[-.57,.10,.07,.061],[-.49,.22,.073,.126],[-.31,.31,.075,.172],[.05,.345,.077,.202],[.29,.30,.072,.167],[.45,.233,.070,.113],[.56,.12,.080,.056]],near?20:8);
  // A graphite cap, bevelled motor bells and broad prop tips read at street distance.
  const n=near?20:8;
  for(const side of [-1,1])for(const end of [-1,1]){
   const x=side*.625,z=end*.49;
   m.strut([side*.21,.035,end*.17],[side*.385,.104,end*.285],.115,.086,mid,near?9:4);
   m.strut([side*.385,.104,end*.285],[x,.099,z],.061,.052,graphite,near?8:4);
   const rim=[[.275,.122],[.280,.151],[.294,.170],[.324,.158],[.329,.129],[.320,.106],[.278,.103]];
   for(let j=0;j<n;j++){
    const a=tau*j/n,b=tau*(j+1)/n,v=(a,[r,h])=>[x+r*Math.cos(a),h,z+r*Math.sin(a)];
    // Closed protective lip with a die-cast leading edge around each rotor.
    for(const k of (near?[0,1,2,3,4,5,6]:[1,3])){
     const l=(k+(near?1:2))%rim.length;
     m.fac([v(a,rim[k]),v(a,rim[l]),v(b,rim[l]),v(b,rim[k])],k===2?pearl:k<2?alloy:graphite);
    }
   }
   m.strut([x,.042,z],[x,.147,z],.061,.050,graphite,near?12:5);
   if(near){
    m.strut([x,.089,z],[x,.117,z],.065,.060,brass,16);
    for(let j=0;j<3;j++){
     const a=j*tau/3+.32;
     m.strut([x,.075,z],[x+.278*Math.cos(a),.109,z+.278*Math.sin(a)],.011,.008,mid,5);
    }
    m.strut([side*.395,.152,end*.291],[side*.58,.146,end*.461],.008,.008,brass,5);
   }
   const rotor=[x,z,side*end*(43+(end+1)*2.5)];
   for(let j=0;j<3;j++){
    const a=j*tau/3,pt=([u,v,h])=>[x+Math.cos(a)*u-Math.sin(a)*v,.144+h,z+Math.sin(a)*u+Math.cos(a)*v];
    m.fac([[.025,-.010,0],[.14,-.038,.012],[.24,-.027,.006],[.266,-.002,-.001],[.244,.023,.000],[.13,.018,.004]].map(pt),alloy,0,rotor);
    if(near)m.fac([[.231,-.027,.008],[.244,-.025,.007],[.251,.019,.003],[.235,.022,.003]].map(pt),pearl,0,rotor);
   }
   m.strut([x,.142,z],[x,.178,z],.039,.017,alloy,near?10:5);
   m.box(x+side*.309,.136,z,.038,.037,.112,side>0?port:starboard,2);
   m.strut([side*.21,-.035,end*.208],[side*.322,-.386,end*.309],.023,.016,alloy,near?7:4);
  }
  for(const side of [-1,1]){
   m.strut([side*.322,-.385,-.395],[side*.322,-.385,.366],.024,.022,graphite,near?8:4);
   m.strut([side*.322,-.385,.366],[side*.322,-.35,.422],.023,.013,graphite,5);
  }
  m.box(0,-.157,-.092,.397,.108,.38,'#48575f');
  m.box(0,-.222,-.092,.365,.032,.315,graphite);
  // Flexible dampers and a two-sided gimbal yoke suspend the optical payload.
  m.strut([0,-.073,.298],[0,-.190,.298],.095,.078,graphite,near?12:5);
  m.box(0,-.193,.307,.241,.031,.091,alloy);
  for(const side of [-1,1]){
   m.strut([side*.106,-.190,.307],[side*.108,-.294,.306],.022,.019,alloy,near?8:4);
   if(near)m.strut([side*.093,-.267,.311],[side*.124,-.267,.311],.055,.044,mid,12);
  }
  m.box(0,-.275,.317,.17,.145,.148,'#334751');
  for(const [front,rear,w,w2,col,k] of [[.381,.407,.073,.068,graphite,0],[.407,.418,.068,.061,brass,0],[.418,.430,.061,.055,'#192831',0],[.430,.433,.051,.046,lens,1]]){
   m.strut([0,-.274,front],[0,-.274,rear],w,w2,col,near?18:6,k);
  }
  if(near){
   m.box(-.014,-.258,.434,.022,.009,.003,'#a9dce2',1);
   for(const side of [-1,1]){
    for(let j=0;j<6;j++)m.box(side*.200,-.157,-.224+j*.054,.006,.079,.018,graphite);
    for(let j=0;j<4;j++)m.box(side*.276,.179,-.239+j*.046,.027,.018,.024,graphite);
    for(const end of [-1,1]){
     m.strut([side*.266,.123,end*.19],[side*.339,.137,end*.229],.057,.042,alloy,10);
     m.strut([side*.306,.184,end*.222],[side*.306,.199,end*.222],.019,.017,brass,8);
     m.strut([side*.277,-.379,end*.287],[side*.35,-.379,end*.287],.042,.042,rubber,8);
    }
    const sidePanel=(x,y,z)=>[side*x,y,z];
    m.fac([sidePanel(.326,.105,-.21),sidePanel(.347,.106,.12),sidePanel(.321,.202,.12),sidePanel(.314,.199,-.20)],pearl,4,plain,[[0,0],[1,0],[1,1],[0,1]]);
   }
   m.box(0,.266,-.050,.12,.026,.265,mid);
   for(let i=0;i<8;i++)m.box(0,.281,-.17+i*.032,.101,.010,.010,graphite);
   for(const side of [-1,1])m.box(side*.098,.273,.012,.021,.012,.222,brass);
   m.strut([0,.217,-.38],[0,.239,-.378],.082,.075,mid,14);
   m.strut([0,.239,-.378],[0,.273,-.375],.072,.052,pearl,14);
  }
  m.box(0,.091,.544,.19,.022,.027,white,2);
  m.strut([0,.245,-.204],[0,.263,-.204],.052,.045,graphite,near?12:6);
  m.strut([0,.263,-.204],[0,.290,-.204],.044,.028,white,near?12:6,3);
  m.strut([0,-.235,-.175],[0,-.258,-.175],.039,.031,white,near?10:5,3);
  return m.finish();
 }
 function droneLabel(){
  const c=document.createElement('canvas');c.width=384;c.height=112;
  const g=c.getContext('2d');g.fillStyle='#e2e7df';g.fillRect(0,0,384,112);
  g.fillStyle='#334957';g.fillRect(0,0,11,112);g.font='bold 63px Arial,sans-serif';g.fillText('FUTIAN',25,63);
  g.font='500 18px Arial,sans-serif';g.fillText('CIVIC   /   AERIAL   SURVEY',26,90);
  for(let i=0;i<3;i++){g.fillStyle=i===2?'#dca863':'#435a68';g.fillRect(307+i*18,16,11,75);}
  const t=new T.CanvasTexture(c);t.anisotropy=4;return t;
 }
 function airCab(){
  const m=model();
  m.hull([[-3.01,.81,-.12,-.04,.27,.36],[-2.59,1.17,-.35,-.21,.33,.41],[-1.44,1.25,-.39,-.23,.40,.48],[.98,1.25,-.4,-.24,.425,.50],[2.01,1.22,-.35,-.20,.36,.42],[2.74,1.06,-.22,-.10,.23,.29],[2.96,.68,-.10,-.06,.12,.17]],
   ['#273642','#b5c8c9','#d7e0da','#d0dfdc','#d7e0da','#b5c8c9','#263643','#22323a']);
  m.hull([[-2.29,.77,.42,.44,.48,.51],[-1.54,1.02,.405,.49,.91,1.11],[-1.16,1.03,.41,.49,1.12,1.29],[.45,1.03,.44,.49,1.15,1.31],[1.68,.86,.43,.47,.58,.65],[1.83,.70,.435,.45,.46,.50]],
   [gasket,glass,'#47788a',silver,'#47788a',glass,gasket,carbon]);
  // Windshield stays distinguishable from the opaque roof and champagne pillars.
  m.fac([[-.685,1.314,.45],[.685,1.314,.45],[.580,.654,1.681],[-.580,.654,1.681]],'#39748a',1);
  m.fac([[-.52,.514,-2.29],[.52,.514,-2.29],[.68,1.115,-1.541],[-.68,1.115,-1.541]],glass,1);
  for(const s of [-1,1]){
   m.fac([[s*1.045,.506,.49],[s*.997,1.142,.40],[s*.830,.603,1.61],[s*.86,.491,1.60]],'#45798a',1);
   for(const [a,b] of [[-1.12,-.35],[-.22,.41]]){
    m.fac([[s*1.044,.515,a],[s*1.044,.515,b],[s*1.016,1.111,b],[s*1.016,1.111,a]],b>0?'#487b8b':'#345d72',1);
    m.fac([[s*1.047,.519,a],[s*1.047,.519,b],[s*1.046,.546,b],[s*1.046,.546,a]],'#9caeac');
   }
   m.strut([s*1.04,.49,-.31],[s*1.009,1.131,-.285],.038,.046,gasket,5);
   m.strut([s*.872,.49,1.63],[s*.996,1.138,.42],.035,.031,'#bfcbc6',6);
   m.box(s*1.236,.145,-.10,.035,.055,2.15,'#547e88');
   m.box(s*.65,.114,2.854,.62,.057,.049,white,2);
   m.box(s*.66,.228,-2.96,.61,.058,.052,'#ff625e',2);
   m.strut([s*.96,-.166,2.68],[s*1.195,-.21,1.82],.022,.025,'#a7dfdf',6,2);
   m.strut([s*1.21,-.235,-.66],[s*1.205,-.235,.76],.017,.017,'#91c9c9',5,2);
   for(const e of [-1,1]){
    const x=s*2.01,z=e*1.72,ey=e<0?.26:.12;
    m.strut([s*.88,.035,e*1.31],[x,ey-.04,z],.195,.13,'#8cabae',9);
    m.duct(x,ey,z,.82,e*s*20,'#5a7b86',true);
    m.box(x+s*.77,ey+.038,z,.103,.034,.251,s>0?port:starboard,2);
    // Recessed road wheels fold into the skirt in flight.
    m.strut([s*1.03,-.22,e*1.71],[s*1.222,-.22,e*1.71],.272,.27,rubber,16);
    m.strut([s*1.225,-.22,e*1.71],[s*1.238,-.22,e*1.71],.166,.154,'#778b90',14);
   }
  }
  m.box(0,.130,2.913,.83,.048,.044,carbon);m.box(0,.149,-2.993,.51,.097,.040,'#3d665b');
  m.box(0,1.318,-.93,.19,.034,.16,'#ed645e',3);
  return m.finish();
 }
 function finishMaterial(night,clock,fade,label=null){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.44,metalness:.39,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>label?'quad-livery-beacon-v2':'air-taxi-pbr';
  mat.onBeforeCompile=sh=>{
   sh.uniforms.airTime=clock;sh.uniforms.airNight=night;sh.uniforms.airFade=fade;
   if(label)sh.uniforms.airLivery={value:label};
   const rotate='vec2 q=objectNormal.xz;float a=airTime*rotor.z;objectNormal.xz=vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);';
   sh.vertexShader='attribute float finish;attribute vec3 rotor;varying float fixture;uniform float airTime;\n'+
    (label?'attribute float beaconPower;varying float flasher;varying vec2 liveryUv;\n':'')+
    sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(abs(rotor.z)>.5){'+rotate+'}').replace('#include <begin_vertex>',`#include <begin_vertex>
     fixture=finish;
     ${label?'flasher=beaconPower;liveryUv=uv;':''}
     if(abs(rotor.z)>.5){
      float a=airTime*rotor.z;vec2 q=transformed.xz-rotor.xy;transformed.xz=rotor.xy+vec2(cos(a)*q.x-sin(a)*q.y,sin(a)*q.x+cos(a)*q.y);
     }`);
   sh.fragmentShader='varying float fixture;uniform float airNight,airFade,airTime;\n'+
    (label?'uniform sampler2D airLivery;varying vec2 liveryUv;varying float flasher;\n':'')+
    sh.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
    if(airFade<.999&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>airFade)discard;`);
   if(label){
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(fixture>3.5){vec3 ink=texture2D(airLivery,liveryUv).rgb;diffuseColor.rgb=pow(ink,vec3(2.2));}`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=fixture>.5&&fixture<1.5?.13:mix(.48,.27,smoothstep(.1,.7,vColor.g));`);
   }
   sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    if(fixture>1.5&&fixture<3.5){
     float pulse=fixture>2.5?${label?'flasher':'.3+.7*pow(.5+.5*cos(airTime*4.6),8.)'}:1.;
     totalEmissiveRadiance+=vColor*mix(.44,3.25,airNight)*pulse;
    }else if(fixture>.5&&fixture<1.5){
     totalEmissiveRadiance+=mix(vec3(.007,.018,.022),vec3(.022,.066,.087),airNight);
    }else totalEmissiveRadiance+=airNight*.090*diffuseColor.rgb;`);
  };
  return mat;
 }
 // Asynchronous double-flash envelopes. Halos and their physical lens use
 // exactly the same exposure so the beacon is still readable at reduced DPR.
 function beacon(t,i){
  const duration=1.76+.17*(i%4),phase=(t+i*.683)%duration;
  const flash=d=>Math.max(0,1-Math.abs(d));
  const a=flash((phase-.13)/.115),b=flash((phase-.400)/.105);
  return .045+1.85*a*a+1.55*b*b;
 }
 function lamps(night){
  // Small camera-facing halos complement the actual lens geometry. All
  // vehicles share this one point batch; no point lights or shadow passes.
  const g=new T.BufferGeometry(),capacity=droneRoutes.length*4+6,data=new Float32Array(capacity*3),tints=new Float32Array(capacity*3),radii=new Float32Array(capacity);
  const pos=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage),col=new T.BufferAttribute(tints,3).setUsage(T.DynamicDrawUsage),sz=new T.BufferAttribute(radii,1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setAttribute('color',col);g.setAttribute('lens',sz);g.setDrawRange(0,0);
  const size={value:new T.Vector4(0,0,1,1)},v=new T.Vector3(),c=new T.Color();let i=0;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,uniforms:{airNight:night,viewRect:size},
   vertexShader:`attribute float lens;uniform vec4 viewRect;varying vec3 rgb;varying float atten;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);float z=max(1.,-p.z);
     rgb=color;atten=1.-smoothstep(310.,1650.,z)*.91;gl_PointSize=clamp(lens*viewRect.w*projectionMatrix[1][1]/z,max(2.,2.5*step(.4,lens)),28.);
     gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float airNight;varying vec3 rgb;varying float atten;
    void main(){vec2 p=2.*gl_PointCoord-1.;float d=dot(p,p);float glow=.78*exp(-9.*d)+.22*exp(-3.6*d);
     gl_FragColor=vec4(rgb,atten*mix(.09,.86,airNight)*glow*(1.-smoothstep(.67,1.,d)));
     #include <colorspace_fragment>
    }`});
  const mesh=new T.Points(g,mat);mesh.frustumCulled=false;mesh.renderOrder=2;mesh.name='低空航线 · 位置灯';
  mesh.onBeforeRender=r=>r.getCurrentViewport(size.value);
  return {mesh,reset(){i=0;},at(x,y,z,tint,r,m,gain=1){
   v.set(x,y,z).applyMatrix4(m);c.set(tint).multiplyScalar(gain);pos.setXYZ(i,v.x,v.y,v.z);col.setXYZ(i,c.r,c.g,c.b);sz.setX(i++,r);
  },commit(){g.setDrawRange(0,i);mesh.visible=i>0;pos.needsUpdate=col.needsUpdate=sz.needsUpdate=true;}};
 }
 function smooth(a,b,x){const v=Math.min(1,Math.max(0,(x-a)/(b-a)));return v*v*(3-2*v);}
 window.makeFutianSkyTraffic=(scene,geo,far)=>{
  const g=new T.Group();g.name='福田 · 低空航线';scene.add(g);
  const night={value:1},clock={value:0},taxiFade={value:0},always={value:1};
  const label=droneLabel(),airframeFinish=finishMaterial(night,clock,always,label);
  function fleetMesh(near){
   const geometry=drone(near);
   geometry.setAttribute('beaconPower',new T.InstancedBufferAttribute(new Float32Array(droneRoutes.length),1).setUsage(T.DynamicDrawUsage));
   const mesh=new T.InstancedMesh(geometry,airframeFinish,droneRoutes.length);
   mesh.name=near?'低空无人机 · 云台与独立螺旋桨':'低空无人机 · 远景机体';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.frustumCulled=false;g.add(mesh);return mesh;
  }
  const quad=fleetMesh(true),farQuad=fleetMesh(false);
  const cab=new T.Mesh(airCab(),finishMaterial(night,clock,taxiFade));cab.name='飞行汽车 · 低空接驳';g.add(cab);
  const lights=lamps(night);g.add(lights.mesh);
  const dummy=new T.Object3D(),positions=droneRoutes.map(()=>new T.Vector3());
  const carPose=new T.Vector3(),droneLean=new T.Euler(0,0,0,'YXZ');
  const stats={drones:droneRoutes.length,flyingCars:1,period:timing.period,flightSeconds:timing.leg,clearSeconds:timing.period-timing.leg,
   trianglesDrone:quad.geometry.attributes.position.count/3,trianglesDroneFar:farQuad.geometry.attributes.position.count/3,
   trianglesCar:cab.geometry.attributes.position.count/3,maxBodyDrawCalls:3,maxDrawCalls:4};
  let seconds=0,phase=0,visibleCount=0,inFlight=false;
  const droneSlots=new Int16Array(droneRoutes.length),beaconOnly=new Uint8Array(droneRoutes.length),meshFor=droneRoutes.map(()=>farQuad),headings=new Float32Array(droneRoutes.length);
  function update(t,mapCamera,quality=1){
   if(!Number.isFinite(t))return;
   seconds=t;clock.value=t;phase=((t%timing.period)+timing.period)%timing.period;
   let nearCount=0,farCount=0;droneSlots.fill(-1);beaconOnly.fill(0);lights.reset();
   const nearRange=quality>.85?57:quality>.62?43:30,farRange=quality>.85?1020:quality>.62?870:640,signalRange=quality>.85?1650:quality>.62?1390:1110;
   droneRoutes.forEach((r,i)=>{
    const p=positions[i],yaw=droneState(r,t,p),a=droneRouteAngle(r,t);headings[i]=yaw;
    if(r.firstPerson)return;
    const d2=mapCamera?p.distanceToSquared(mapCamera.position):0;
    if(d2>signalRange*signalRange)return;
    dummy.position.copy(p);droneLean.set(.046*Math.sin(a*.94),yaw,-.062*Math.cos(a*.79),'YXZ');
    dummy.rotation.copy(droneLean);dummy.scale.setScalar(r.scale);dummy.updateMatrix();
    const signal=beacon(t,i);
    if(d2<farRange*farRange){
     const near=d2<nearRange*nearRange,mesh=near?quad:farQuad,slot=near?nearCount++:farCount++;
     meshFor[i]=mesh;droneSlots[i]=slot;mesh.setMatrixAt(slot,dummy.matrix);
     mesh.geometry.attributes.beaconPower.setX(slot,signal);
    }else beaconOnly[i]=signal>.30?1:0;
    if(d2<310*310){
     lights.at(.934,.137,-.49,port,.26,dummy.matrix,.72);
     lights.at(-.934,.137,-.49,starboard,.26,dummy.matrix,.72);
    }
    const above=!mapCamera||mapCamera.position.y>p.y;
    lights.at(0,above?.294:-.264,above?-.204:-.175,white,.55,dummy.matrix,signal*1.6);
   });
   function upload(mesh,count){
    mesh.count=count;mesh.visible=count>0;
    if(count){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.beaconPower.needsUpdate=true;}
   }
   upload(quad,nearCount);upload(farQuad,farCount);visibleCount=nearCount+farCount;
   inFlight=phase<timing.leg;const u=Math.min(1,phase/timing.leg);
   carPose.set(108+612*u,47.6+3.2*Math.sin(Math.PI*u),-756+7.7*Math.sin(tau*u*.80));
   taxiFade.value=smooth(0,1.3,phase)*(1-smooth(timing.leg-1.6,timing.leg,phase));
   cab.visible=!cab.userData.firstPerson&&inFlight&&taxiFade.value>.002&&(!mapCamera||carPose.distanceToSquared(mapCamera.position)<(quality<.65?760:1020)**2);
   cab.position.copy(carPose);
   const vz=7.7*tau*.8/timing.leg*Math.cos(tau*u*.8),vy=3.2*Math.PI/timing.leg*Math.cos(Math.PI*u);
   cab.rotation.set(-Math.atan2(vy,25.5),Math.atan2(25.5,vz),.036*Math.sin(tau*u*.8),'YXZ');
   if(cab.visible){
    cab.updateMatrix();
    for(const s of [-1,1]){
     lights.at(s*2.824,.22,-1.72,s>0?port:starboard,.48,cab.matrix,taxiFade.value);
     lights.at(s*.65,.113,2.88,white,.49,cab.matrix,taxiFade.value);
     lights.at(s*.66,.23,-2.997,'#ff625e',.39,cab.matrix,taxiFade.value);
    }
   }
   lights.commit();
   g.visible=quad.visible||farQuad.visible||cab.visible||lights.mesh.visible;
  }
  update(0,null);
  const actors={quad,farQuad,cab,droneSlots,beaconOnly,meshFor,headings,positions,routes:droneRoutes,get seconds(){return seconds;},get carActive(){return inFlight&&taxiFade.value>.01;}};
  return {group:g,stats,actors,setNight(on){night.value=on?1:0;},update,inspect(){
   return {...stats,phase,seconds,secondsToPass:(timing.closest-phase+timing.period)%timing.period,
    flybyActive:inFlight,carRendered:cab.visible,carPosition:carPose.toArray(),dronePositions:positions.map(p=>p.toArray()),renderedDrones:visibleCount,nearDrones:quad.count,farDrones:farQuad.count,lightPoints:lights.mesh.geometry.drawRange.count};}};
 };
})();
