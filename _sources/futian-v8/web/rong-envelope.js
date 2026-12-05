// Rebuilt from the entrance and tower photographs of the Jintian Road property.
// The lower curtain is a hollow, four-sided assembly. All dimensions are survey metres.
(() => {
'use strict';
window.FutianRongEnvelopeSolids=[[-3.64,-2.84,-1.57,-.75,.15,2.38],[2.88,3.70,-1.62,-.78,.15,2.23]];
window.makeRongEnvelope=function(parent,host){
 const T=THREE,center=FutianLayout.center(host),pivot=new T.Group(),entry=new T.Group();
 pivot.position.set(center[0],0,center[1]);pivot.name='荣超大厦 · 双层幕墙入口';
 const plan=FutianRongPlan;
 entry.position.copy(plan.point(0,0,0,false)).sub(pivot.position);entry.rotation.y=plan.rotation;
 parent.add(pivot);pivot.add(entry);
 const dark={value:0},main=new T.Group(),close=new T.Group(),remote=new T.Group(),gear=new T.LOD();
 entry.add(main,gear);gear.addLevel(close,0);gear.addLevel(remote,110,.04);
 const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,envMapIntensity:1.05});
 mat.onBeforeCompile=s=>{
  s.uniforms.rongNight=dark;
  s.vertexShader='attribute vec3 coat;varying vec3 rcCoat,rcP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrcCoat=coat;rcP=position;');
  s.fragmentShader='varying vec3 rcCoat,rcP;uniform float rongNight;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float brush=dot(rcP,vec3(19.5,351.,6.2));
     float resolved=1.-smoothstep(.45,2.4,fwidth(brush));
     roughnessFactor=rcCoat.x+(rcCoat.y>.45?.037*sin(brush)*resolved:0.);`)
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=rcCoat.y;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 p=rcP;
    // Granite veins and pits are resolved in object space, with a derivative fade at distance.
    if(rcCoat.z>.85&&rcCoat.z<1.5){
      float phase=p.y*4.4+p.x*.83+p.z*.95+sin(p.y*1.6+p.x*2.7)*.7+sin(p.y*8.+p.x*5.1)*.125;
      float stripe=1.-smoothstep(.015,.22,abs(sin(phase+.45*sin(dot(p,vec3(3.4,1.72,4.8))))));
      float grit=fract(sin(dot(floor(p*163.),vec3(12.9898,41.346,25.73)))*12567.);
      float aa=1.-smoothstep(.65,1.65,length(fwidth(p)*163.));
      diffuseColor.rgb*=.87+.31*stripe+aa*(grit-.5)*.20;
    }else if(rcCoat.z>1.6&&rcCoat.z<2.5){
      // Honed stone has tiny mineral specks that do not shimmer in the distance.
      vec2 g=p.xz*128.;
      float grain=fract(sin(dot(floor(g),vec2(31.17,7.71)))*12561.);
      diffuseColor.rgb*=1.+(grain-.5)*.22*(1.-smoothstep(.4,1.3,length(fwidth(g))));
    }`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float mouth=exp(-.037*rcP.x*rcP.x-.10*abs(rcP.z));
    float canopy=exp(-.13*abs(rcP.z+1.0))*(1.-smoothstep(4.,6.,rcP.y));
    float practical=1.-smoothstep(2.0,5.5,min(abs(rcP.x-2.85),abs(rcP.x+2.85)));
    float glow=rcCoat.z>2.9&&rcCoat.z<3.5?1.:0.;
    totalEmissiveRadiance+=diffuseColor.rgb*(.83*glow+rongNight*(
       .055+.16*canopy+.28*mouth+.17*practical*mouth+1.4*glow))*mix(vec3(.83,.94,1.),vec3(1.,.84,.63),mouth);
    // Silver skin catches warm currents from the room, with a cooler strip at its wet curb edge.
    if(rcCoat.y>.45){
      vec3 rn=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float practicalBand=pow(max(0.,1.-abs(rn.y-.32)*2.9),5.);
      float whiteHeader=exp(-11.*abs(rn.y-.28-.10*rn.z));
      totalEmissiveRadiance+=rongNight*(vec3(.038,.053,.066)+vec3(.29,.22,.145)*mouth*practicalBand+vec3(.19,.22,.235)*whiteHeader)*(1.-rcCoat.x);
    }`)
   .replace('#include <opaque_fragment>',`
    if(rcCoat.z>3.75){
      // The outer pane still reflects the low opposite street line. The
      // milky printed substrate scatters the rest into a broad, soft wash.
      vec3 eye=normalize(vViewPosition),rr=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float along=dot(rcP.xz,vec2(.73,.61)),angle=atan(rr.z,rr.x);
      float silhouette=.08+.055*sin(angle*5.)+.036*sin(angle*10.7);
      float sky=smoothstep(silhouette-.075,silhouette+.11,rr.y);
      float sheen=.04+.22*pow(1.-abs(dot(eye,normal)),2.6);
      vec3 outdoor=mix(vec3(.040,.063,.079),vec3(.25,.32,.34),sky);
      float softRibbon=exp(-8.*abs(rr.y-.30+.035*sin(angle*6.)));
      outdoor+=softRibbon*vec3(.075,.080,.074);
      outdoor*=mix(vec3(1.7,1.63,1.48),vec3(.7,.87,1.),rongNight);
      outgoingLight=mix(outgoingLight*(.89+.08*smoothstep(.15,7.6,rcP.y)+.012*sin(along*.74)),outdoor,sheen);
    }
    if(rcCoat.y>.45){
      vec3 rr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      // Broad sky, darker pavement and the slim windows of the opposite block
      // occupy different zones in a brushed surface, especially around the pots.
      float az=atan(rr.z,rr.x),soft=rcCoat.x;
      float horizon=.09+.10*sin(az*6.)+.04*cos(az*12.);
      float sky=smoothstep(horizon-soft*.36,horizon+soft*.65,rr.y);
      float wetGround=1.-smoothstep(-.38,-.02,rr.y);
      float axis=pow(.5+.5*cos(az*5.7-rcP.z*.08),3.);
      vec3 env=mix(vec3(.023,.037,.049),vec3(.12,.175,.218),sky);
      env+=vec3(.085,.072,.052)*wetGround+vec3(.13,.125,.105)*axis*(1.-sky)*(1.-wetGround);
      outgoingLight=mix(outgoingLight,outgoingLight*.52+env,.80*rongNight*rcCoat.y);
    }
    #include <opaque_fragment>`);
 };
 const panes=new T.MeshStandardMaterial({color:'#b7d4cf',roughness:.145,metalness:.18,transparent:true,
   opacity:.092,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,envMapIntensity:.9,vertexColors:true});
 panes.onBeforeCompile=s=>{
  s.uniforms.rongNight=dark;
  s.vertexShader='varying vec3 glassPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglassPoint=position;');
  s.fragmentShader='uniform float rongNight;varying vec3 glassPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 v=normalize(vViewPosition);float f=pow(1.-abs(dot(v,normal)),2.65);
   vec3 r=inverseTransformDirection(reflect(-v,normal),viewMatrix);float ribbon=pow(max(0.,1.-abs(r.y-.23)*3.),5.);
   float skyline=1.-smoothstep(-.035,.18,r.y-.11*sin(5.*r.z)-.045*cos(14.*r.x));
   float bay=smoothstep(.15,.3,fract(r.z*11.4+glassPoint.x*.012))*smoothstep(.3,.39,fract(r.y*19.));
   float windows=skyline*bay*(1.-smoothstep(.08,.39,max(fwidth(r.z*11.4),fwidth(r.y*19.))));
   outgoingLight+=rongNight*(vec3(.061,.135,.165)*(.38+f)+vec3(.26,.23,.18)*ribbon*.55+vec3(.09,.13,.17)*windows);
   diffuseColor.a=clamp(opacity+.31*f+windows*.042,.065,.49);
   #include <opaque_fragment>`);
 };
 const buffers=new Map(),primitives={},white=new T.Color(),pos=new T.Vector3(),norm=new T.Vector3();
 const xyz=new T.Object3D(),normalMat=new T.Matrix3();
 function geometry(key,init){if(!primitives[key])primitives[key]=init();return primitives[key];}
 const cube=geometry('box',()=>new T.BoxGeometry(1,1,1));
 const palette={
  steel:['#818b8d',.31,.72,0],satin:['#bac3c0',.32,.68,0],polish:['#c5d0cd',.19,.84,0],
  recess:['#1c272c',.51,.23,0],gasket:['#141d20',.76,.04,0],
  stone:['#393d3f',.24,.16,1],green:['#687c71',.45,.09,1],whiteStone:['#aaa9a2',.40,.09,2],
  igu:['#c9e3da',.18,.22,0],edge:['#71a5a0',.29,.22,0],lamp:['#ffdc9f',.36,.04,3]
 };
 function bucket(target,material){
  if(!buffers.has(target))buffers.set(target,new Map());
  const rows=buffers.get(target);
  if(!rows.has(material))rows.set(material,{p:[],n:[],c:[],coat:[],ix:[],uv:[]});
  return rows.get(material);
 }
 function stamp(shape,position,scale,finish,target=main,surface=mat,rotation){
  const b=bucket(target,surface),base=b.p.length/3,pp=shape.attributes.position,nn=shape.attributes.normal,uv=shape.attributes.uv;
  xyz.position.fromArray(position);xyz.scale.fromArray(scale);
  if(rotation?.isQuaternion)xyz.quaternion.copy(rotation);else xyz.rotation.set(...(rotation||[0,0,0]));
  xyz.updateMatrix();normalMat.getNormalMatrix(xyz.matrix);white.set(finish[0]);
  for(let i=0;i<pp.count;i++){
   pos.fromBufferAttribute(pp,i).applyMatrix4(xyz.matrix);norm.fromBufferAttribute(nn,i).applyMatrix3(normalMat).normalize();
   b.p.push(pos.x,pos.y,pos.z);b.n.push(norm.x,norm.y,norm.z);b.c.push(white.r,white.g,white.b);
   if(surface===mat)b.coat.push(finish[1],finish[2],finish[3]);
   if(surface.map)b.uv.push(uv.getX(i),uv.getY(i));
  }
  if(shape.index){for(let j=0;j<shape.index.count;j++)b.ix.push(base+shape.index.getX(j));}
  else for(let j=0;j<pp.count;j++)b.ix.push(base+j);
 }
 function block(u,y,v,w,h,d,finish,target=main){stamp(cube,[u,y,v],[w,h,d],finish,target);}
 const front=geometry('front',()=>new T.PlaneGeometry(1,1).rotateY(Math.PI));
 function sheet(u,y,v,w,h,rotation=0,target=main){
   stamp(front,[u,y,v],[w,h,1],palette.igu,target,panes,[0,rotation,0]);
 }
 const worldUp=new T.Vector3(0,1,0),from=new T.Vector3(),to=new T.Vector3(),q=new T.Quaternion();
 function roundBetween(a,b,r,finish,target=close,sides=8){
  const cyl=geometry('rod'+sides,()=>new T.CylinderGeometry(1,1,1,sides));
  from.fromArray(a);to.fromArray(b).sub(from);const length=to.length();if(length<.0001)return;
  q.setFromUnitVectors(worldUp,to.divideScalar(length));from.addScaledVector(to,length*.5);
  stamp(cyl,from.toArray(),[r,length,r],finish,target,mat,q);
 }
 const {left,right,back}=plan,floor=.15;
 // Bank windows have an opaque vinyl liner, laminated to the room side of
 // the glass. The backing is continuous behind the mullions at every LOD.
 // Separate face colours keep the pale interior lining and the external glass
 // legible without compositing transparency against a distant shopfront.
 function bankFilm(u0,v0,u1,v1,bottom,top){
   const du=u1-u0,dv=v1-v0,length=Math.hypot(du,dv);
   if(length<.01)return;
   const ax=du/length,az=dv/length,turn=Math.atan2(-az,ax);
   const u=(u1+u0)*.5-az*.031,v=(v0+v1)*.5+ax*.031,y=(bottom+top)*.5;
   const facing=['#839497',.49,.09,4],lining=['#aeb9b4',.69,.04,0];
   stamp(front,[u,y,v],[length+.002,top-bottom,1],facing,main,mat,[0,turn,0]);
   stamp(front,[u-az*.004,y,v+ax*.004],[length+.002,top-bottom,1],lining,main,mat,[0,turn+Math.PI,0]);
 }
 function filmWing(u0,v0,u1,v1){
   bankFilm(u0,v0,u1,v1,.144,9.945);
 }
 // The outer glass, surface gaskets and pressure caps remain forward of
 // the liner and catch real glancing reflections as the visitor passes.
 function wallStrip(u0,v0,u1,v1){
   const du=u1-u0,dv=v1-v0,length=Math.hypot(du,dv),ax=du/length,az=dv/length;
   const n=Math.ceil(length/2.12),turn=Math.atan2(-az,ax);
   const timber=(u,y,v,w,h,d,p,target=main)=>stamp(cube,[u,y,v],[w,h,d],p,target,mat,[0,turn,0]);
   for(let i=0;i<n;i++){
      const t=(i+.5)/n,u=u0+du*t,v=v0+dv*t,w=length/n-.070;
      sheet(u,2.18,v,w,3.87,turn);sheet(u,6.98,v,w,5.31,turn);
      if(i%3===0)timber(u,4.18,v,w,.29,.105,palette.steel);
   }
   for(let i=0;i<=n;i++){
      const t=i/n,u=u0+du*t,v=v0+dv*t;
      timber(u,4.93,v,.078,9.48,.13,palette.steel);
      if(i%4===0)timber(u,4.90,v,.19,9.44,.20,palette.satin);
   }
   for(const [y,h,d,p] of [[.19,.09,.15,palette.recess],[4.19,.155,.23,palette.steel],[7.0,.075,.135,palette.recess],[9.76,.36,.25,palette.satin]])
      timber((u0+u1)/2,y,(v0+v1)/2,length,h,d,p);
 }
 wallStrip(left,back,left,0);filmWing(left,back,left,0);
 wallStrip(right,0,right,back);filmWing(right,0,right,back);
 const backPortal=2.12;
 wallStrip(right,back,backPortal,back);filmWing(right,back,backPortal,back);
 wallStrip(-backPortal,back,left,back);filmWing(-backPortal,back,left,back);
 bankFilm(backPortal,back,-backPortal,back,4.23,9.945);
 // The central two-storey frontage under the billboard is clear all the way
 // to the bank signs. The film stops against the two curtain-wall mullions.
 const {signCenter,signWidth}=plan.bankFront;
 const lobbyEdge=signCenter-signWidth/2;
 filmWing(left,0,-lobbyEdge,0);filmWing(lobbyEdge,0,right,0);
 // The rear door is centred on the public aisle. Sliding glass stacks in
 // front of the signed bay wings, leaving the central threshold passable.
 for(const side of [-1,1]){
   const jamb=side*backPortal;
   block(jamb,1.89,back,.12,3.47,.17,palette.satin);
   sheet(side*(backPortal+.71),1.83,back+.10,1.39,3.30,Math.PI);
   for(const y of [.22,1.04,1.10,3.43]){
     block(side*(backPortal+.71),y,back+.095,1.40,y<.25||y>3?.058:.018,.066,y>1&&y<2?palette.edge:palette.satin);
   }
   roundBetween([side*(backPortal+.18),.95,back+.16],[side*(backPortal+.18),2.10,back+.16],.019,palette.polish);
 }
 block(0,3.54,back,4.36,.22,.23,palette.satin);
 sheet(0,3.94,back,4.12,.56,Math.PI);
 block(0,4.245,back,4.32,.083,.20,palette.steel);
 sheet(0,7.04,back,4.13,5.46,Math.PI);
 block(0,7.05,back,.061,5.51,.105,palette.steel);
 block(0,7.04,back,4.23,.075,.13,palette.steel);
 block(0,9.80,back,4.27,.36,.25,palette.satin);
 block(0,.144,back,4.28,.018,.32,palette.steel);
 const apron=geometry('rear-ramp',()=>new T.PlaneGeometry(1,1).rotateX(-Math.PI/2));
 const rampRun=1.30,rise=.15;
 stamp(apron,[0,rise*.5,back+rampRun*.5],[4.48,1,Math.hypot(rampRun,rise)],palette.whiteStone,main,mat,[Math.atan2(rise,rampRun),0,0]);
 // A simple open lift core and floor keep the distant hall transparent.
 block(0,.116,back*.5,right-left,.055,back,['#817e70',.44,.10,2],remote);
 block(0,9.79,back*.5,right-left,.25,back,['#bbb7a8',.59,.05,0],remote);
 for(const side of [-1,1])block(side*(6.30+plan.liftEdge)/2,4.72,16.98,6.30-plan.liftEdge,9.13,12.2,['#8e857a',.55,.12,1],remote);
 // Metal head and stone columns at the ceremonial west entrance. No transom,
 // sliding leaf or decal crosses the central four metres below door-head height.
 for(const [lo,hi] of [[left,-lobbyEdge],[-lobbyEdge,-2.36],[2.36,lobbyEdge],[lobbyEdge,right]]){
   const n=Math.ceil((hi-lo)/1.8);
   for(let j=0;j<n;j++){
     const a=lo+(hi-lo)*j/n,b=lo+(hi-lo)*(j+1)/n,u=(a+b)/2;
     sheet(u,1.89,-.009,b-a-.042,3.43);
     sheet(u,3.95,-.009,b-a-.044,.50);
     block(u,3.695,.02,b-a-.025,.08,.13,palette.satin);
     block(a,1.89,.03,.035,3.57,.115,palette.recess);
     for(const y of [.215,1.06,1.10])block(u,y,.004,b-a-.027,y<.5?.086:.015,.027,y<.5?palette.steel:palette.edge,close);
   }
 }
 for(const [u,w] of [[-5.93,.94],[5.64,1.02],[14.44,.83]]){
    block(u,4.86,.07,w,9.43,.53,palette.stone);
    for(let k=1;k<7;k++)block(u,.18+k*1.34,-.204,w-.008,.017,.026,palette.recess,close);
    for(const side of [-1,1])block(u+side*w*.5,4.85,-.155,.027,9.33,.09,palette.steel);
 }
 for(const [lo,hi] of [[left,-lobbyEdge],[-lobbyEdge,lobbyEdge],[lobbyEdge,right]]){
   const n=Math.ceil((hi-lo)/1.83),w=(hi-lo)/n;
   for(let i=0;i<n;i++){
     const u=lo+w*(i+.5);
     sheet(u,6.96,-.009,w-.047,5.37);
     block(u-w*.5,6.98,.035,.050,5.5,.106,palette.steel);
     block(u,7.36,-.026,w-.016,.045,.13,palette.steel);
   }
 }
 block((right+left)/2,4.245,.02,right-left,.14,.24,palette.recess);
 block((right+left)/2,9.80,.01,right-left,.29,.34,palette.satin);
 // Stainless-steel portal with open sliding wings, patch fittings, long pulls,
 // discreet safety bands, a floor guide and the overhead motion sensor.
 for(const side of [-1,1]){
   block(side*2.355,1.89,.005,.174,3.48,.35,palette.polish);
   block(side*2.229,1.89,.08,.050,3.45,.15,palette.gasket);
   sheet(side*3.22,1.83,.23,1.88,3.31);
   for(const y of [.225,3.44])block(side*3.22,y,.23,1.90,.066,.063,palette.satin);
   for(const u of [side*2.30,side*4.14])block(u,1.83,.23,.034,3.30,.061,palette.satin,close);
   roundBetween([side*2.62,.94,.09],[side*2.62,2.14,.09],.019,palette.polish);
   for(const y of [1.02,2.06])roundBetween([side*2.62,y,.09],[side*2.62,y,.225],.014,palette.steel);
   for(const y of [1.06,1.10])block(side*3.23,y,.197,1.74,.014,.025,palette.edge,close);
 }
 block(0,3.58,-.005,4.88,.25,.38,palette.polish);
 block(0,3.995,.06,4.90,.54,.25,palette.satin);
 block(0,3.54,-.201,.24,.059,.06,palette.recess,close);
 block(0,.145,.04,4.59,.013,.32,palette.steel);
 // The vent strip and four cast-red inlet heads are visible in the public
 // entrance photograph, just beyond the principal black granite post.
 block(10.70,2.03,.01,.99,3.59,.21,palette.green);
 block(10.70,2.01,-.108,.81,3.32,.043,palette.recess);
 for(let j=0;j<38;j++)stamp(cube,[10.70,.41+j*.083,-.147],[.79,.035,.063],palette.satin,close,mat,[-.16,0,0]);
 for(let j=0;j<4;j++){
   const u=8.25+j*.33,head=['#833736',.38,.26,0];
   roundBetween([u,.153,-.40],[u,.78,-.40],.044,palette.satin);
   roundBetween([u,.70,-.40],[u,.90,-.40],.068,head);
   roundBetween([u,.79,-.39],[u,.79,-.50],.065,head);
   roundBetween([u,.86,-.40],[u,.94,-.40],.047,head);
 }
 // Two separate canopies seen in the entrance photograph, staggered in height;
 // fritted green glass, spider connectors and round stainless nose tubes.
 function canopy(lo,hi,y,depth){
   const n=Math.ceil((hi-lo)/1.60),bay=(hi-lo)/n;
   for(let j=0;j<n;j++){
     const u=lo+(j+.5)*bay;
     stamp(front,[u,y,-depth*.5],[bay-.036,depth-.035,1],['#afdbcf',.2,.2,0],main,panes,[Math.PI/2,0,0]);
     block(u,y-.030,-depth,bay-.023,.050,.045,palette.edge);
     for(const side of [-1,1]){
       const e=u+bay*side*.36;
       for(const v of [-.49,-depth+.33]){
        roundBetween([e,y-.075,v],[e,y+.030,v],.042,palette.satin,close,7);
        roundBetween([u+side*(bay*.45),y-.16,v+.13],[e,y-.075,v],.022,palette.steel,close,6);
       }
     }
     block(u-bay*.5,y-.09,-depth*.5,.064,.17,depth,palette.satin);
     // White etched bands break up the laminate in the canopy's perspective.
     for(let k=0;k<8;k++)block(u,y+.006,-.22-k*(depth-.43)/7,bay-.11,.007,.017,['#a7bfb8',.54,.19,0],close);
   }
   roundBetween([lo,y-.008,-depth],[hi,y-.008,-depth],.093,palette.satin,main,12);
   block((lo+hi)/2,y+.021,-.01,hi-lo,.17,.28,palette.steel);
   for(let j=0;j<=n;j+=2){
    const u=lo+j*bay;
    roundBetween([u,y+.83,-.025],[u,y+.04,-depth+.31],.029,palette.polish);
    block(u,y+.82,-.053,.15,.16,.11,palette.satin,close);
   }
 }
 canopy(-7.3,8.9,4.95,2.85);
 // Slab field and drainage outside the building. A single continuous base,
 // divided into real bevel-separated granite tiles, meets the indoor carpet.
 const pavingColors=['#726e65','#7c7a72','#88877c','#87857c','#a3a398','#55595a','#595d60','#8a8272'];
 let seed=97143;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 block((left+right)/2,.119,-1.94,right-left,.050,3.9,palette.recess);
 const rows=7,cols=Math.ceil((right-left)/1.35),d=3.9/rows,w=(right-left)/cols;
 for(let j=0;j<rows;j++){
   for(let i=-1;i<cols;i++){
    const a=Math.max(left,left+(i+(j%2)*.5)*w),b=Math.min(right,left+(i+1+(j%2)*.5)*w);
    if(b-a<.02)continue;
    const id=(i+1+j*3)%9===3?5:Math.floor(rnd()*pavingColors.length);
    block((a+b)/2,.146,-(j+.5)*d,b-a-.012,.009,d-.014,[pavingColors[id],.26+(id%4)*.033,.14,2],close);
   }
 }
 const dr=-3.55;block((left+right)/2,.151,dr,right-left,.009,.115,palette.recess);
 for(let u=left+.1;u<right;u+=.15)block(u,.157,dr,.035,.008,.09,palette.satin,close);
 // Tapered brushed metal pots and cloud-pruned trees flank the real entrance.
 function planter(u,v,h,flip){
   const y=floor,hPot=h*.27,r=h*.12;
   const pot=geometry('pot',()=>new T.CylinderGeometry(1,.80,1,24,1,true));
   stamp(pot,[u,y+hPot*.5,v],[r,hPot,r],palette.satin);
   const disk=geometry('soil',()=>new T.CylinderGeometry(1,1,1,20));
   stamp(disk,[u,y+hPot*.96,v],[r*.95,.035,r*.95],['#342e25',.95,.01,0]);
   const hoop=geometry('rim',()=>new T.TorusGeometry(1,.038,5,24).rotateX(Math.PI/2));
   stamp(hoop,[u,y+hPot,v],[r,r,r],palette.polish);
   const wood=['#514134',.84,.02,0],trunk0=[u,y+hPot,v],trunk1=[u+.055*flip,y+h*.55,v-.04],trunk2=[u-.1*flip,y+h*.78,v+.04],end=[u+flip*.13,y+h*.97,v];
   roundBetween(trunk0,trunk1,h*.037,wood,main);roundBetween(trunk1,trunk2,h*.028,wood,main);roundBetween(trunk2,end,h*.022,wood,main);
   const leaf=geometry('pine',()=>new T.IcosahedronGeometry(1,1));
   for(let k=0;k<6;k++){
     const side=k%2?-1:1,pct=k/6,ww=(1.02-.40*pct)*h*.237,depth=ww*.67,lx=u+side*flip*ww*(1.12-pct*.76),lz=v+Math.cos(k*2.3)*depth*.35,ly=y+h*(.50+pct*.52);
     roundBetween([u+(.055-pct*.11)*flip,ly-h*.09,v],[lx,ly,lz],.026,wood);
     stamp(leaf,[lx,ly+.01,lz],[ww,h*.070,depth],['#304f39',.83,.01,0],main,mat,[0,k*.63,side*.046]);
     for(let n=0;n<16;n++){
       const a=rnd()*Math.PI*2,l=Math.sqrt(rnd()),x=lx+ww*l*Math.cos(a),z=lz+depth*l*Math.sin(a);
       stamp(geometry('buds',()=>new T.IcosahedronGeometry(1,0)),[x,ly+h*(.030+.04*(1-l)),z],[ww*.28,h*.043,depth*.27],[['#466244','#516a42','#324c36','#40593a'][n%4],.83,.015,0],close);
     }
   }
 }
 planter(-3.24,-1.15,2.23,-1);planter(3.29,-1.19,2.08,1);
 // Recessed perimeter of the canopy and individually modelled fixture mounts.
 for(const u of [-6.25,-3.18,0,3.18,6.25]){
   block(u,4.89,-.48,.60,.085,.115,palette.recess);
   block(u,4.844,-.48,.55,.018,.085,palette.lamp);
 }
 // Upper corners have rounded glazing and stacked spandrel covers. The short
 // return includes the deep horizontal sunshade visible on the tower portrait.
 for(const [u,v] of [[left,0],[right,0],[left,back],[right,back]]){
  const alongU=u<0?1:-1,alongV=v===0?1:-1;
  for(const [y,h] of [[24.03,28.18],[56.25,38.33]]){
   block(u+alongU*.12,y,v-alongV*.055,.356,h,.18,palette.satin);
   block(u-alongU*.065,y,v+alongV*.17,.17,h,.43,palette.steel);
  }
  for(let i=0;i<18;i++)block(u,10.12+i*3.72,v,.55,.074,.61,palette.satin,close);
 }
 block(left-.46,39.05,15.56,1.02,.23,15.65,palette.steel);
 block(left-.96,39.13,15.56,.095,.12,15.76,palette.satin);
 for(let v=8.5;v<23;v+=1.72)
    roundBetween([left-.04,38.54,v],[left-.79,38.99,v],.045,palette.steel,main);
 function paintedSign(w,h,paint){
   const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');paint(ctx,w,h);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
   return new T.MeshBasicMaterial({map:t,vertexColors:true});
 }
 const plaque=paintedSign(1024,512,(ctx,w,h)=>{
   ctx.fillStyle='#273838';ctx.fillRect(0,0,640,176);ctx.strokeStyle='#a5a9a1';ctx.lineWidth=4;ctx.strokeRect(7,7,626,162);
   ctx.textAlign='left';ctx.fillStyle='#ecebe0';ctx.font='600 75px "PingFang SC",sans-serif';ctx.fillText('荣超大厦',22,97);
   ctx.font='24px Arial,sans-serif';ctx.fillStyle='#c3c9c4';ctx.fillText('RONGCHAO BUILDING',28,142);
   ctx.textAlign='right';ctx.font='54px Arial,sans-serif';ctx.fillText('4036',617,110);
   ctx.fillStyle='#85332e';ctx.fillRect(0,192,1024,124);ctx.fillStyle='#e5c276';ctx.textAlign='center';
   ctx.font='600 74px "Songti SC","PingFang SC",serif';ctx.fillText('无烟环境，从我做起',512,281);
 });
 function lettering(rect,position,scale,angle,target=close){
   const g=front.clone(),uv=g.attributes.uv,[x,y,w,h]=rect;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(x+uv.getX(i)*w)/1024,1-(y+(1-uv.getY(i))*h)/512);
   stamp(g,position,scale,['#e0dfd6'],target,plaque,[0,angle,0]);g.dispose();
 }
 block(-4.73,1.65,-.09,1.08,.303,.096,palette.satin);
 lettering([0,0,640,176],[-4.73,1.65,-.143],[1.055,.284,1],0);
 lettering([0,192,1024,124],[0,4.0,-.075],[4.55,.48,1],0);
 for(const [target,list] of buffers)for(const [material,b] of list){
   const g=new T.BufferGeometry();
   for(const [attr,data,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['coat',b.coat,3],['uv',b.uv,2]])if(data.length)g.setAttribute(attr,new T.Float32BufferAttribute(data,size));
   g.setIndex(b.ix);g.computeBoundingSphere();const mesh=new T.Mesh(g,material);
   mesh.name=material===panes?'夹胶玻璃、门扇与通高窗':material===mat?'荣超 · 抛光石材、雨棚及铝板':'金田路4036号 · 入口门牌';
   if(material===panes)mesh.renderOrder=2;target.add(mesh);
 }
 for(const g of Object.values(primitives))g.dispose();
 return {setNight(enabled){
    dark.value=enabled?1:0;
    const k=enabled?FutianLayout.buildingFactor(host):1;pivot.scale.set(k,1,k);
 }};
};
})();
