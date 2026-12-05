// Dynamic, instanced road users. All coordinates are metres. Local vehicle nose is +Z.
(() => {
  'use strict';
  const T = window.THREE;
  const TAU = Math.PI * 2;
  const texColors = new Map();
  const color = (c) => {
    if (!texColors.has(c)) texColors.set(c, new T.Color(c));
    return texColors.get(c);
  };
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = (a,lo,hi) => Math.max(lo,Math.min(a,hi));
  const mod = (a,n) => (a%n+n)%n;
  function seeded(seed) { return () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/4294967296); }

  class MeshData {
    constructor(rigged=false) { this.pos=[]; this.rgb=[]; this.rigs=rigged?[]:null; this.finish=[]; this.glaze=0; this.joint=0; this.side=0; }
    tri(a,b,c,tint) {
      const col=color(tint);
      for(const v of [a,b,c]){
        this.pos.push(v[0],v[1],v[2]); this.rgb.push(col.r,col.g,col.b); this.finish.push(this.glaze);
        if(this.rigs)this.rigs.push(this.joint,this.side);
      }
    }
    quad(a,b,c,d,tint){this.tri(a,b,c,tint);this.tri(a,c,d,tint);}
    geom(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3));
      if(this.finish.some(v=>v>0))g.setAttribute('glaze',new T.Float32BufferAttribute(this.finish,1));
      if(this.rigs)g.setAttribute('rig',new T.Float32BufferAttribute(this.rigs,2));
      g.computeVertexNormals();g.computeBoundingSphere();return g;
    }
  }
  // Elliptical horizontal sections, each given as [y,width,depth,centreZ,centreX].
  function profile(g, rings, sides, tint, alternate) {
    const point=(r,i)=>{const a=TAU*i/sides;return [(r[4]||0)+r[1]*Math.cos(a),r[0],(r[3]||0)+r[2]*Math.sin(a)];};
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<sides;i++){
      const i1=(i+1)%sides;
      g.quad(point(rings[j],i),point(rings[j+1],i),point(rings[j+1],i1),point(rings[j],i1),alternate?.(i,j)||tint);
    }
    for(const j of [0,rings.length-1]){
      const r=rings[j],middle=[r[4]||0,r[0],r[3]||0];
      for(let i=0;i<sides;i++)g.tri(middle,point(r,j? i+1:i),point(r,j?i:i+1),tint);
    }
  }
  function cuboid(g,x,y,z,w,h,d,c){
    const a=x-w/2,b=x+w/2,lo=y-h/2,hi=y+h/2,f=z+d/2,r=z-d/2;
    g.quad([a,lo,f],[b,lo,f],[b,hi,f],[a,hi,f],c);
    g.quad([b,lo,r],[a,lo,r],[a,hi,r],[b,hi,r],c);
    g.quad([b,lo,f],[b,lo,r],[b,hi,r],[b,hi,f],c);
    g.quad([a,lo,r],[a,lo,f],[a,hi,f],[a,hi,r],c);
    g.quad([a,hi,f],[b,hi,f],[b,hi,r],[a,hi,r],c);
    g.quad([a,lo,r],[b,lo,r],[b,lo,f],[a,lo,f],c);
  }
  function tube(g,p,q,r1,r2,n,c){
    const a=new T.Vector3(...p), b=new T.Vector3(...q), axis=b.clone().sub(a).normalize();
    const tangent=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const other=new T.Vector3().crossVectors(axis,tangent);
    const point=(base,rad,k)=>base.clone().addScaledVector(tangent,Math.cos(TAU*k/n)*rad).addScaledVector(other,Math.sin(TAU*k/n)*rad).toArray();
    for(let i=0;i<n;i++)g.quad(point(a,r1,i),point(a,r1,i+1),point(b,r2,i+1),point(b,r2,i),c);
  }
  const kinds=[
    {name:'fastback',w:.93,l:2.36,rr:.34,hh:1.43,axle:1.43},
    {name:'深圳蓝白的士',w:.96,l:2.31,rr:.34,hh:1.67,axle:1.39},
    {name:'wagon',w:.97,l:2.48,rr:.36,hh:1.66,axle:1.47},
    {name:'minivan',w:1.01,l:2.59,rr:.35,hh:1.91,axle:1.52},
    {name:'electric bus',w:1.22,l:4.40,rr:.46,hh:2.96,axle:2.82},
    {name:'无人小巴',w:1.09,l:2.73,rr:.381,hh:2.95,axle:1.65},
    {name:'经典出租车',w:.90,l:2.25,rr:.32,hh:1.53,axle:1.34}
  ];
  const wheelRigs=kinds.map(FutianRoadWheels.rig);
  // The licensed fastback has unequal overhangs and larger alloys than the
  // mid-distance sedan. Use the scanned arches for its close representation.
  const heroWheelRig={halfTrack:.763*kinds[0].w*1.09,front:.573*kinds[0].l,rear:-.715*kinds[0].l,radius:.335*1.18};
  const transitKit={MeshData,cuboid,profile,tube};
  function vehicle(type){
    if(type===5)return FutianTransitDesign.newShuttle(transitKit);
    return type===4?FutianCoachwork.cityBus(kinds[type],transitKit):FutianCoachwork.passenger(type,kinds[type],transitKit);
  }
  const coats=[
    ['#33434e','#28303a','#1b2732','#c18d72','#221c1e','#667e87','#324858'],
    ['#a87d61','#443f44','#2d3540','#bf9278','#282322','#ca9568','#a36c58'],
    ['#3b5b59','#243238','#192125','#b98b74','#262527','#5b9998','#356465'],
    ['#6b4352','#362a38','#242335','#c89d83','#2f2423','#ac6276','#684858'],
    ['#888584','#364657','#23333d','#a87963','#30231c','#9da9ac','#758187'],
    ['#45476b','#323748','#222533','#c4947a','#201b18','#687592','#444f72']
  ];
  function distantCar(bus){
    // Local extents are normalized to the model half-width/half-length.
    const g=new MeshData(),w=1,l=1,belt=bus?.42:.54;
    const sections=bus?[[-1,.84],[-.95,1],[.94,1],[1,.86]]:[[-1,.65],[-.92,.91],[-.63,1],[.65,1],[.93,.87],[1,.69]];
    for(let i=0;i<sections.length-1;i++){
      const [za,wa]=sections[i],[zb,wb]=sections[i+1];
      const axle=bus?.615:.60,rz=bus?.165:.181,cy=bus?.154:.216;
      const cuts=[za,zb];
      for(const axis of [-axle,axle])for(const fraction of [-1,-.7,0,.7,1]){
        const z=axis+rz*fraction;if(z>za&&z<zb)cuts.push(z);
      }
      cuts.sort((a,b)=>a-b);
      const sill=z=>{const d=Math.abs(Math.abs(z)-axle)/rz;return d>=1?.16:cy+(cy+.061)*Math.sqrt(1-d*d);};
      for(let k=0;k<cuts.length-1;k++){
        const a=cuts[k],b=cuts[k+1],v=mix(wa,wb,(a-za)/(zb-za)),w=mix(wa,wb,(b-za)/(zb-za));
        for(const side of [-1,1])g.quad([v*side,sill(a),a],[w*side,sill(b),b],[w*side,belt,b],[v*side,belt,a],'#ced4d9');
      }
      g.quad([-wa,belt,za],[wa,belt,za],[wb,belt,zb],[-wb,belt,zb],'#e8edf1');
    }
    for(const [z,w] of [sections[0],sections[sections.length-1]])g.quad([-w,.16,z],[w,.16,z],[w,belt,z],[-w,belt,z],'#b0b9c1');
    const ca=bus?[[-.97,.91,.84],[-.90,.96,.98],[.88,.95,.98],[.96,.90,.84]]:
      [[-.86,.91,.55],[-.44,.80,.94],[.20,.78,.96],[.63,.93,.56]];
    for(let i=0;i<ca.length-1;i++){
      const [za,wa,ha]=ca[i],[zb,wb,hb]=ca[i+1];
      for(const side of [-1,1]){
        g.quad([.97*side,belt,za],[.97*side,belt,zb],[wb*side,hb,zb],[wa*side,ha,za],'#263947');
        if(bus||i===1)g.quad([.976*side,belt,za],[.976*side,belt,za+.026],[(wa+.006)*side,ha,za+.026],[(wa+.006)*side,ha,za],'#858d96');
      }
      g.quad([-wa,ha,za],[wa,ha,za],[wb,hb,zb],[-wb,hb,zb],i===1?'#d2dce0':'#2b4352');
    }
    g.glaze=1;
    for(const end of [-1,1])for(const sign of [-1,1]){
      const z=end*1.004,yy=belt-.057;
      g.quad([sign*.28,yy-.035,z],[sign*.69,yy-.035,z],[sign*.69,yy+.004,z],[sign*.28,yy+.004,z],end>0?'#daeefe':'#ed332d');
    }
    return g.geom();
  }
  function distantPedestrian(){
    const g=new MeshData(true);
    for(const s of [-1,1]){
      g.joint=1;g.side=s;tube(g,[s*.082,.86,0],[s*.090,.08,0],.073,.050,5,'#353b42');
    }
    g.joint=0;g.side=0;
    profile(g,[[.73,.168,.12],[1.10,.148,.101],[1.34,.193,.099],[1.40,.074,.067]],6,'#798894');
    profile(g,[[1.41,.051,.054],[1.51,.084,.086],[1.64,.074,.078]],6,'#9c8275');
    profile(g,[[1.73,.605,.57,.11,.13],[1.90,.32,.32,.11,.13],[1.958,.012,.012,.11,.13]],8,'#818f9d',(i)=>i%3===0?'#9eacb6':null);
    return g.geom();
  }
  function distanceCarMaterial(){
    const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float glaze; varying float vFarLamp;')
        .replace('#include <color_vertex>','#include <color_vertex>\nvFarLamp=glaze; if(glaze>.5)vColor=color;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFarLamp;')
        .replace('#include <opaque_fragment>','outgoingLight+=vColor*vFarLamp*1.2;\n#include <opaque_fragment>');
    };
    return mat;
  }
  function human(type){
    const g=new MeshData(true),p=coats[type], umbrella=type!==4;
    const set=(j,s=0)=>{g.joint=j;g.side=s;};
    // Shoes, trouser calves and knees are independent articulated sections.
    for(const side of [-1,1]){
      const x=side*.091;
      set(2,side);
      profile(g,[[.014,.052,.144,.033,x],[.047,.062,.147,.035,x],[.087,.057,.112,.020,x],[.118,.043,.082,0,x]],8,'#22282d');
      profile(g,[[.105,.052,.058,-.013,x],[.19,.061,.069,-.010,x],[.32,.070,.086,-.020,x],[.479,.067,.078,.003,x]],7,p[1]);
      set(1,side);
      profile(g,[[.446,.067,.077,.004,x],[.57,.080,.097,-.005,x],[.73,.092,.109,-.012,x],[.876,.081,.105,0,x]],8,p[1]);
    }
    set(0);
    const coatLength=type===1||type===3?.67:.82;
    profile(g,[[coatLength,.181,.123,-.012],[.88,.167,.117,-.012],[1.00,.143,.105,0],[1.17,.162,.108,.011],[1.34,.203,.103,.018],[1.39,.173,.080,0],[1.413,.084,.068,0]],10,p[0],(i,j)=>(i===5&&(j===1||j===2))?p[2]:null);
    // Front zipper, lapels or hood seam, belt and two coat pockets.
    tube(g,[.006,.89,.109],[.012,1.37,.107],.007,.006,4,'#7a7b74');
    for(const side of [-1,1]){
      tube(g,[side*.110,1.389,.052],[side*.073,1.246,.107],.024,.008,4,p[6]);
      tube(g,[side*.107,.992,.094],[side*.143,.913,.071],.009,.009,4,p[2]);
    }
    profile(g,[[1.368,.05,.050,0],[1.48,.061,.058,.01]],8,p[3]);
    profile(g,[[1.423,.035,.053,.044],[1.454,.066,.068,.035],[1.51,.084,.083,.027],[1.588,.09,.085,.012],[1.635,.077,.08,-.007],[1.659,.048,.057,-.014]],10,p[3]);
    profile(g,[[1.55,.080,.061,-.027],[1.614,.093,.091,-.006],[1.66,.078,.085,-.012],[1.686,.039,.056,-.018]],10,p[4]);
    // Nose and brows on front of face catch oblique streetlight.
    g.tri([-.021,1.571,.094],[.014,1.569,.094],[.005,1.527,.113],p[3]);
    if(type===4){
      profile(g,[[1.589,.099,.092,-.003],[1.628,.101,.103,-.01],[1.686,.076,.089,-.021],[1.715,.034,.034,-.029]],10,p[2]);
    }
    if(type===0||type===4||type===5){
      profile(g,[[.937,.104,.051,-.119],[.98,.137,.068,-.135],[1.25,.135,.071,-.141],[1.315,.097,.044,-.13]],8,p[2]);
      for(const side of [-1,1])tube(g,[side*.115,1.345,.081],[side*.13,1.07,.089],.015,.013,4,'#49565c');
    }else if(type===1||type===3){
      const x=-.155;profile(g,[[.738,.082,.065,.01,x],[.77,.093,.073,.01,x],[.889,.084,.07,.01,x]],7,'#604938');
      tube(g,[.108,1.35,.11],[-.145,.886,.095],.012,.010,4,'#6b5547');
    }
    for(const side of [-1,1]){
      const raised=umbrella&&side===1, shoulder=[side*.178,1.339,.005],elbow=raised?[.256,1.12,.035]:[side*.209,1.099,-.016],hand=raised?[.217,1.27,.177]:[side*.207,.90,.035];
      set(raised?0:3,side);tube(g,shoulder,elbow,.080,.057,7,p[0]);
      set(raised?0:4,side);tube(g,elbow,hand,.061,.039,7,p[0]);
      const wrist=[hand[0],hand[1]-.046,hand[2]+.013];tube(g,hand,wrist,.037,.032,7,p[3]);
    }
    if(umbrella){
      set(0);const cx=.205,cz=.135,radius=.59+(type%3)*.035, peak=1.986+(type%2)*.03;
      tube(g,[.216,1.204,.18],[cx,peak+.019,cz],.011,.009,6,'#888d91');
      const panels=10;
      const tip=(i,rad,h)=>[cx+Math.cos(TAU*i/panels)*rad,h,cz+Math.sin(TAU*i/panels)*rad];
      for(let i=0;i<panels;i++){
        const peakPt=tip(i,0,peak),mid=tip(i,radius*.54,peak-.059),next=tip(i+1,radius*.54,peak-.059);
        const edge=tip(i,radius,peak-.207),nextEdge=tip(i+1,radius,peak-.207);
        const scallop=tip(i+.5,radius*.942,peak-.184);
        const col=i%3===0?p[5]:p[6];
        g.tri(peakPt,mid,next,col);g.quad(mid,edge,scallop,next,col);g.tri(next,scallop,nextEdge,col);
        tube(g,mid,edge,.0042,.006,3,p[5]);
        if(i%2===0)tube(g,[cx,peak-.091,cz],mid,.004,.0035,3,'#50595f');
      }
    }
    return g.geom();
  }
  const raincoatTints=['#ffbb4d','#83c5ad','#e78e7e','#74aacb','#e9b86d','#a9a3d5'];
  function childPedestrian(distant){
    const g=new MeshData(true),n=distant?5:9;
    const rig=(joint,side=0,fabric=0)=>{g.joint=joint;g.side=side;g.glaze=fabric;};
    if(distant){
      for(const s of [-1,1]){rig(1,s);tube(g,[s*.072,.565,0],[s*.076,.06,.025],.05,.032,4,'#38464b');}
      rig(0,0,1);profile(g,[[.481,.178,.115],[.895,.151,.103],[.962,.072,.06]],6,'#e6e9df');
      profile(g,[[.95,.07,.06,-.02],[1.08,.133,.105,-.023],[1.19,.096,.093,-.028],[1.23,.023,.026,-.035]],6,'#dee4d7');
      rig(0);g.quad([-.067,1.011,.080],[.067,1.011,.080],[.073,1.13,.092],[-.073,1.13,.092],'#c99979');
      cuboid(g,0,.72,-.12,.214,.23,.12,'#536b79');return g.geom();
    }
    // A child's larger hooded head, high waist and short shins are drawn at
    // their own dimensions. The bell-shaped slicker fits over a school uniform.
    for(const s of [-1,1]){
      const x=s*.075;
      rig(2,s);
      profile(g,[[.008,.047,.100,.02,x],[.035,.050,.106,.025,x],[.11,.041,.068,0,x],[.171,.045,.050,0,x]],n,'#bf7951');
      tube(g,[x,.15,0],[x,.325,.008],.039,.049,n,'#343e47');
      rig(1,s);tube(g,[x,.312,.008],[x,.59,-.009],.051,.065,n,'#34464d');
    }
    rig(0,0,1);
    profile(g,[[.479,.177,.116,-.004],[.512,.184,.119,-.003],[.65,.156,.108,-.002],[.818,.149,.094,.005],[.91,.164,.099,.003],[.954,.130,.073,-.004],[.98,.06,.055,-.005]],n,'#e8e9de');
    rig(0);profile(g,[[.522,.181,.118,-.004],[.542,.178,.117,-.004]],n,'#d8e4bf');
    // The hood leaves a face opening; the forehead and cheeks sit ahead of
    // the shell's front rim so both read from ground level and at a distance.
    rig(0,0,1);
    profile(g,[[.923,.071,.068,-.019],[.976,.116,.087,-.029],[1.075,.133,.103,-.029],[1.153,.121,.104,-.036],[1.202,.082,.085,-.031],[1.23,.026,.037,-.04]],n,'#e2e7d9');
    rig(0);
    profile(g,[[.973,.049,.040,.046],[1.006,.079,.060,.045],[1.075,.094,.065,.043],[1.129,.080,.061,.039],[1.157,.043,.037,.034]],n,'#c99979');
    profile(g,[[1.113,.085,.058,.039],[1.154,.077,.060,.03],[1.171,.040,.046,.026]],n,'#382e2b');
    if(!distant){
      g.tri([-.010,1.07,.107],[.014,1.065,.108],[.006,1.04,.119],'#c79174');
      for(const s of [-1,1])cuboid(g,s*.039,1.088,.105,.014,.009,.006,'#463a35');
      tube(g,[0,.54,.112],[0,.911,.103],.005,.004,4,'#79796a');
      for(const s of [-1,1])tube(g,[s*.12,.61,.081],[s*.094,.633,.094],.011,.009,4,'#8e9582');
    }
    // Rounded school satchel, pale reflective bar and a coloured corner tag.
    profile(g,[[.566,.082,.035,-.107],[.594,.119,.057,-.119],[.731,.128,.064,-.125],[.846,.115,.057,-.119],[.893,.067,.036,-.116]],n,'#48687b');
    cuboid(g,0,.685,-.187,.135,.026,.013,'#d3d8a8');
    if(!distant){
      for(const s of [-1,1])tube(g,[s*.098,.915,.056],[s*.106,.714,.086],.012,.01,5,'#4f6b76');
      cuboid(g,-.064,.644,-.184,.039,.025,.016,'#df9578');
    }
    for(const s of [-1,1]){
      const shoulder=[s*.14,.910,.008],elbow=[s*.182,.744,-.011],wrist=[s*.179,.614,.029];
      rig(3,s,1);tube(g,shoulder,elbow,.058,.047,n,'#e0e5d7');
      rig(4,s,1);tube(g,elbow,wrist,.047,.032,n,'#d4ddcf');
      rig(4,s);tube(g,wrist,[s*.177,.581,.042],.03,.023,5,'#c99979');
    }
    return g.geom();
  }
  function walkingMaterial(clock,child=false){
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66,metalness:.085});
    m.onBeforeCompile=shader=>{
      shader.uniforms.lifeTime=clock;
      shader.uniforms.gaitJoints={value:child?new T.Vector4(.319,.581,.744,.91):new T.Vector4(.46,.858,1.1,1.34)};
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        uniform float lifeTime;uniform vec4 gaitJoints;
        attribute vec2 rig;
        attribute vec3 stride;
        mat2 gaitRotation(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
      `).replace('#include <begin_vertex>',`#include <begin_vertex>
        float phase=lifeTime*stride.y+stride.x;
        float wave=sin(phase)*rig.y*stride.z;
        if(rig.x>.5 && rig.x<2.5){
          if(rig.x>1.5)transformed.yz=vec2(gaitJoints.x,.005)+gaitRotation(max(0.,sin(phase+rig.y*.72)*rig.y)*.53*stride.z)*(transformed.yz-vec2(gaitJoints.x,.005));
          transformed.yz=vec2(gaitJoints.y,0.)+gaitRotation(wave*.39)*(transformed.yz-vec2(gaitJoints.y,0.));
        }else if(rig.x>2.5){
          if(rig.x>3.5)transformed.yz=vec2(gaitJoints.z,-.016)+gaitRotation(-.13-max(0.,wave)*.12)*(transformed.yz-vec2(gaitJoints.z,-.016));
          transformed.yz=vec2(gaitJoints.w,.005)+gaitRotation(-wave*.27)*(transformed.yz-vec2(gaitJoints.w,.005));
        }
        transformed.y+=.010*(1.-cos(phase*2.))*stride.z;
      `);
      if(child)shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float glaze;').replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif(glaze<.5)vColor=color;\n#endif');
    };
    m.customProgramCacheKey=()=>child?'child-raincoat-gait':'adult-pedestrian-gait';
    return m;
  }
  function vehicleMaterials(){
    const shared={vertexColors:true,side:T.DoubleSide};
    const mats={
      shell:new T.MeshStandardMaterial({...shared,metalness:.46,roughness:.255,envMapIntensity:1.42}),
      trim:new T.MeshStandardMaterial({...shared,metalness:.22,roughness:.48,envMapIntensity:1.19}),
      lamp:new T.MeshBasicMaterial({...shared,toneMapped:false})
    };
    // A small radiance strip preserves wet clear-coat highlights even when the
    // mobile renderer uses a reduced reflection target for the road.
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext('2d'),rnd=seeded(4305);
    const sky=ctx.createLinearGradient(0,0,0,128);
    sky.addColorStop(0,'#416077');sky.addColorStop(.32,'#283e54');sky.addColorStop(.62,'#142432');sky.addColorStop(1,'#0a121c');
    ctx.fillStyle=sky;ctx.fillRect(0,0,384,128);
    let x=0;while(x<384){
      const w=9+Math.floor(rnd()*26),top=18+Math.floor(rnd()*42);
      ctx.fillStyle=['#152637','#1b2d3a','#19232e'][Math.floor(rnd()*3)];ctx.fillRect(x,top,w-1,82-top);
      for(let xx=x+1;xx<x+w-2;xx+=3)for(let yy=top+2;yy<79;yy+=4){
        if(rnd()<.58)continue;
        ctx.fillStyle=rnd()<.48?'#b99165':'#7795a0';ctx.fillRect(xx,yy,1+rnd()*1.4,1);
      }
      const light=['#ea9b61','#8cc8ce','#c69b73','#af6171'][Math.floor(rnd()*4)];
      ctx.fillStyle=light;ctx.fillRect(x+2,68+rnd()*6,w*.6,1+rnd()*4);
      ctx.globalAlpha=.35;ctx.fillRect(x+3,80,w*.38,4+rnd()*8);ctx.globalAlpha=1;x+=w;
    }
    for(const [x,y,w,h,col] of [[12,58,33,5,'#ff7c55'],[179,65,22,8,'#6de0e4'],[223,66,13,5,'#e997b1'],[331,62,37,4,'#ffbe80']]){
      ctx.fillStyle=col;ctx.fillRect(x,y,w,h);
    }
    const lights=new T.CanvasTexture(canvas);lights.wrapS=T.RepeatWrapping;lights.colorSpace=T.SRGBColorSpace;
    for(const m of [mats.shell,mats.trim])m.onBeforeCompile=shader=>{
      shader.uniforms.trafficRadiance={value:lights};
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float glaze; varying float vGlaze; varying vec3 vCarPosition;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\nvGlaze=glaze; vCarPosition=(instanceMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D trafficRadiance; varying float vGlaze; varying vec3 vCarPosition;')
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.095,smoothstep(.75,.97,vGlaze));')
        .replace('#include <opaque_fragment>',`vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          vec2 cityUV=vec2(atan(ray.z,ray.x)*.159155+.5+vCarPosition.z*.0019+vCarPosition.x*.0016,clamp(.48+ray.y*.44,.04,.97));
          vec3 streetGlint=texture2D(trafficRadiance,cityUV).rgb;
          float fres=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
          outgoingLight+=streetGlint*(.16+.70*fres)*vGlaze;
          #include <opaque_fragment>`);
    };
    return mats;
  }
  function unpackConceptCar(){
    const source=window.FutianCarMesh;if(!source)return null;
    const data=Uint8Array.from(atob(source.data),v=>v.charCodeAt(0)),geom={};
    const palette=['#162026','#12232d','#242a30','#8c9698','#1b3039','#747c86','#d5dbdf','#e9ae48','#ff2724','#fff3d3','#a3bfc4','#764329','#696c70','#171b20','#13171a','#394249','#9ca5aa'];
    const clear=[.04,1,.045,.48,.07,.59,.72,0,0,0,.98,.05,.29,0,0,.36,.69];
    for(const p of source.parts){
      let o=p.off;
      const xyz=new Int16Array(data.buffer,o,p.n*3);o+=p.n*6;
      const ns=new Int8Array(data.buffer,o,p.n*3);o+=p.n*3;
      const shade=new Uint8Array(data.buffer,o,p.n);o+=p.n;
      const indices=new Uint16Array(data.buffer,o,p.f),pos=new Float32Array(p.n*3),norm=new Float32Array(p.n*3),rgb=new Float32Array(p.n*3),glaze=new Float32Array(p.n);
      for(let i=0;i<p.n;i++){
        const idx=3*i;let nx=ns[idx]/127,nz=ns[idx+2]/127;
        for(let k=0;k<3;k++)pos[idx+k]=xyz[idx+k]/32760;
        norm[idx]=nx*1.2724;norm[idx+1]=ns[idx+1]/127*1.1526;norm[idx+2]=nz*2.1782;
        const length=Math.hypot(norm[3*i],norm[3*i+1],norm[3*i+2])||1;
        for(let k=0;k<3;k++)norm[3*i+k]/=length;
        const c=color(palette[shade[i]]);rgb.set([c.r,c.g,c.b],i*3);glaze[i]=clear[shade[i]];
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('glaze',new T.BufferAttribute(glaze,1));// Packed material ids 11–16 are the source wheel, rotor and brake assembly.
      // Every packed triangle belongs to one material. Exclude that entire group
      // from the body index so the rotating wheels never overlap a static copy.
      const bodyIndex=p.part==='trim'?indices.filter(vertex=>shade[vertex]<11):indices;
      g.setIndex(new T.BufferAttribute(bodyIndex,1));g.computeBoundingSphere();geom[p.part]=g;
    }
    return geom;
  }
  function instanced(scene,g,m,n,name){
    const im=new T.InstancedMesh(g,m,n);im.name=name;im.frustumCulled=false;
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);return im;
  }
  // The packing loops write a contiguous prefix, shared by the main and
  // reflection passes. Spare slots retain their GPU allocation between frames.
  function uploadInstances(mesh,count,enabled=true){
    mesh.count=count;
    mesh.visible=enabled&&count>0;
    if(!mesh.visible)return;
    if(mesh.geometry.attributes.localLampColor)window.FutianStreetActorLight.update(mesh,count);
    for(const attribute of [mesh.instanceMatrix,mesh.geometry.attributes.stride,mesh.instanceColor]){
      if(!attribute)continue;
      attribute.clearUpdateRanges();attribute.addUpdateRange(0,count*attribute.itemSize);attribute.needsUpdate=true;
    }
  }
  function lightTexture(){
    const c=document.createElement('canvas');c.width=128;c.height=256;
    const ctx=c.getContext('2d'),im=ctx.createImageData(c.width,c.height);
    const random=seeded(492);
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const vx=(x+.5)/64-1, f=(y+.5)/256;
      const width=.083+.31*f;
      const l=Math.exp(-Math.pow((vx-.32+.08*f)/width,2))+Math.exp(-Math.pow((vx+.32-.08*f)/width,2));
      const shine=l*Math.pow(1-f,2.2)*Math.min(1,8*f)*(.63+.16*Math.sin(y*1.22)+.21*random());
      const i=(y*128+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255;im.data[i+3]=Math.round(255*clamp(shine,0,1));
    }
    ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);return tex;
  }
  function shadowTexture(){
    const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');
    const grad=ctx.createRadialGradient(32,32,7,32,32,31);grad.addColorStop(0,'rgba(0,0,0,.8)');grad.addColorStop(.6,'rgba(0,0,0,.65)');grad.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(c);
  }
  const nodeKey=p=>p[0]+','+p[1];
  const mainNames=['金田路','红荔路','福中一路','福中路'];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function unit(a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    return [dx/length,dz/length];
  }
  function pathFrom(input){
    const points=input.filter((p,i)=>i===0||distance(p,input[i-1])>.015);
    const ends=[0];
    for(let i=1;i<points.length;i++)ends.push(ends[i-1]+distance(points[i-1],points[i]));
    return {points,ends,len:ends[ends.length-1]};
  }
  function sample(path,s){
    const {points,ends}=path;
    let lo=1,hi=points.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(ends[mid]>=s)hi=mid;else lo=mid+1;}
    const a=points[lo-1],b=points[lo],l=ends[lo]-ends[lo-1],f=clamp((s-ends[lo-1])/l,0,1);
    return {x:mix(a[0],b[0],f),z:mix(a[1],b[1],f),dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l};
  }
  function offsetAt(path,i,offset){
    const p=path.points[i],prev=path.points[Math.max(0,i-1)],next=path.points[Math.min(path.points.length-1,i+1)];
    let a=i?unit(prev,p):unit(p,next),b=i===path.points.length-1?a:unit(p,next);
    const scale=offset/Math.max(.5,1+a[0]*b[0]+a[1]*b[1]);
    return [p[0]-(a[1]+b[1])*scale,p[1]+(a[0]+b[0])*scale];
  }
  class GroundBatch {
    constructor(){this.pos=[];this.idx=[];}
    quad(a,b,c,d,y){const n=this.pos.length/3;for(const p of [a,b,c,d])this.pos.push(p[0],y,p[1]);this.idx.push(n,n+1,n+2,n,n+2,n+3);}
    strip(path,lo,hi,y){
      let a=offsetAt(path,0,lo),b=offsetAt(path,0,hi);
      for(let i=1;i<path.points.length;i++){const c=offsetAt(path,i,hi),d=offsetAt(path,i,lo);this.quad(a,b,c,d,y);a=d;b=c;}
    }
    riser(path,offset,low,high){
      let a=offsetAt(path,0,offset);
      for(let i=1;i<path.points.length;i++){
        const b=offsetAt(path,i,offset),n=this.pos.length/3;
        this.pos.push(a[0],low,a[1],b[0],low,b[1],b[0],high,b[1],a[0],high,a[1]);
        this.idx.push(n,n+1,n+2,n,n+2,n+3);a=b;
      }
    }
    bar(p,side,width,len,y){
      const a=[p.x-p.dz*side,p.z+p.dx*side],u=[p.dx*len*.5,p.dz*len*.5],v=[-p.dz*width*.5,p.dx*width*.5];
      this.quad([a[0]-u[0]-v[0],a[1]-u[1]-v[1]],[a[0]-u[0]+v[0],a[1]-u[1]+v[1]],
        [a[0]+u[0]+v[0],a[1]+u[1]+v[1]],[a[0]+u[0]-v[0],a[1]+u[1]-v[1]],y);
    }
    polygon(outer,holes,y){
      const conv=r=>r.slice(0,nodeKey(r[0])===nodeKey(r[r.length-1])?-1:undefined).map(p=>new T.Vector2(p[0],p[1]));
      const outline=conv(outer),inner=(holes||[]).filter(h=>h.length>2).map(conv);
      const tri=T.ShapeUtils.triangulateShape(outline,inner),base=this.pos.length/3;
      for(const p of [outline,...inner].flat())this.pos.push(p.x,y,p.y);
      for(const t of tri)this.idx.push(base+t[0],base+t[2],base+t[1]);
    }
    finish(scene,name,mat){
      if(!this.pos.length)return null;
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      const uv=new Float32Array(this.pos.length/3*2),norm=new Float32Array(this.pos.length);
      for(let i=0;i<this.pos.length/3;i++){uv[i*2]=this.pos[i*3]*.125;uv[i*2+1]=this.pos[i*3+2]*.125;norm[i*3+1]=1;}
      g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('normal',new T.BufferAttribute(norm,3));g.setIndex(this.idx);g.computeBoundingSphere();
      const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.userData.roadPaving=!!mat.userData.roadPaving;scene.add(mesh);return mesh;
    }
  }
  function roadNetwork(geo){
    const roads=[],nodes=new Map();
    function node(p,grade){const k=nodeKey(p)+'@'+grade;if(!nodes.has(k))nodes.set(k,{p,out:[],names:new Set()});return nodes.get(k);}
    for(const way of FutianRoadSections.roads){
      if(Number(way.layer)<0||way.tunnel||!way.points||way.points.length<2)continue;
      const path=pathFrom(way.points);if(path.len<1)continue;
      const r={...way,path,width:Math.max(2,Number(way.width)||6),lanes:Math.max(1,parseInt(way.lanes)||Math.round((Number(way.width)||6)/3.4)),edges:[]};
      roads.push(r);
      for(let i=1;i<path.points.length;i++){
        const grade=Number(way.layer)||0,a=node(path.points[i-1],grade),b=node(path.points[i],grade);
        if(way.name){a.names.add(way.name);b.names.add(way.name);}
        function edge(from,to){
          const [dx,dz]=unit(from.p,to.p),e={from,to,road:r,len:distance(from.p,to.p),dx,dz};
          from.out.push(e);r.edges.push(e);
        }
        if(Number(way.oneway)!==-1)edge(a,b);
        if(Number(way.oneway)!==1)edge(b,a);
      }
    }return {roads,nodes};
  }
  function closestPoint(roads,x,z,limit=Infinity){
    let best=null,bestD=limit*limit;
    for(const road of roads)for(let i=1;i<road.path.points.length;i++){
      const a=road.path.points[i-1],b=road.path.points[i],l=road.path.ends[i]-road.path.ends[i-1],dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;
      const t=clamp((x-a[0])*dx+(z-a[1])*dz,0,l),px=a[0]+t*dx,pz=a[1]+t*dz,d=(px-x)**2+(pz-z)**2;
      if(d>=bestD)continue;bestD=d;best={road,x:px,z:pz,dx,dz,s:road.path.ends[i-1]+t,dist:Math.sqrt(d)};
    }return best;
  }
  function isInside(p,ring){
    let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }return hit;
  }
  function transitSigns(scene,stops,roads,hardware,inside,stopSites){
    const names=[...new Set(stops.map(f=>f.name).filter(Boolean))],rowHeight=96,cols=4,cellWidth=224;
    if(!names.length)return 0;
    const canvas=document.createElement('canvas');canvas.width=cols*cellWidth;canvas.height=Math.ceil(names.length/cols)*rowHeight;
    const ctx=canvas.getContext('2d');
    for(const [i,name] of names.entries()){
      const x=(i%cols)*cellWidth,y=Math.floor(i/cols)*rowHeight;
      ctx.fillStyle='#183c42';ctx.fillRect(x,y,cellWidth,rowHeight);
      ctx.fillStyle='#85d6bb';ctx.fillRect(x,y,cellWidth,10);
      ctx.fillStyle='#d8f0e6';ctx.font='700 13px sans-serif';ctx.fillText('深圳公交  |  SHENZHEN BUS',x+12,y+32);
      ctx.font='700 30px sans-serif';ctx.fillText(name,x+11,y+75,cellWidth-22);
    }
    const pos=[],uv=[],index=[];
    for(const f of stops){
      if(!f.name)continue;
      const p=stopSites.get(f.id)||closestPoint(roads,f.x,f.z,32);if(!p)continue;
      let x=f.x,z=f.z;
      if(stopSites.has(f.id)){
        x=p.x-p.dz*p.side*(p.road.width*.5+.70);z=p.z+p.dx*p.side*(p.road.width*.5+.70);
      }
      if(!stopSites.has(f.id)&&p.dist<p.road.width*.5+.2){
        const side=p.dist<.3?Math.sign(p.road.oneway)||1:Math.sign((x-p.x)*(-p.dz)+(z-p.z)*p.dx)||1;
        x=p.x-p.dz*side*(p.road.width*.5+.8);z=p.z+p.dx*side*(p.road.width*.5+.8);
      }
      if(inside(x,z))continue;
      tube(hardware,[x,.14,z],[x,2.76,z],.075,.055,7,'#657478');
      const hw=.84,hwx=p.dx*hw,hwz=p.dz*hw,idx=names.indexOf(f.name),base=pos.length/3;
      pos.push(x-hwx,2.02,z-hwz,x+hwx,2.02,z+hwz,x+hwx,2.74,z+hwz,x-hwx,2.74,z-hwz);
      const u=(idx%cols)/cols,v=1-Math.floor(idx/cols)*rowHeight/canvas.height,du=1/cols,dv=rowHeight/canvas.height;
      uv.push(u,v-dv,u+du,v-dv,u+du,v,u,v);index.push(base,base+1,base+2,base,base+2,base+3);
      pos.push(...pos.slice(-12));uv.push(u+du,v-dv,u,v-dv,u,v,u+du,v);
      index.push(base+6,base+5,base+4,base+7,base+6,base+4);
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));m.name='OSM 实名公交站牌 · 样式示意';scene.add(m);
    return pos.length/24;
  }
  // A tiny alpha-cutout atlas supplies individual broadleaf silhouettes close to
  // the lens. All leaves, trunks and branches of each variety share one draw.
  function canopyAtlas(){
    const side=384,c=document.createElement('canvas');c.width=side;c.height=side;
    const ctx=c.getContext('2d'),rng=seeded(3861);
    for(let tile=0;tile<3;tile++){
      ctx.save();ctx.translate((tile%2)*192,Math.floor(tile/2)*192);
      ctx.lineCap='round';ctx.strokeStyle='#687752';ctx.lineWidth=1.3;
      const leaves=[];
      for(let i=0;i<12;i++){
        const index=i/11,angle=(index-.5)*2.45+(rng()-.5)*.18;
        const length=(65+65*Math.sin(Math.PI*(.09+.82*index)))*(.82+.18*rng());
        const x=92+Math.sin(angle)*length,y=149-Math.cos(angle)*length;
        ctx.beginPath();ctx.moveTo(91,156);ctx.quadraticCurveTo((92+x)*.5+3,(149+y)*.5+8,x,y);ctx.stroke();
        for(let k=1;k<=16;k++){
          const pos=k/17,splay=3+Math.sin(pos*Math.PI)*8;
          for(const side of [-1,1]){
            const a=angle+side*(.52+rng()*.39),offset=side*splay*rng();
            leaves.push([91+(x-91)*pos+Math.cos(angle)*offset,151+(y-151)*pos+Math.sin(angle)*offset,a,3.8+rng()*5.8,tile]);
          }
        }
      }
      for(const [x,y,angle,len,v] of leaves){
        const l=.70+rng()*.37,high=rng()>.78;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.fillStyle='rgb('+Math.floor((high?111:65)*l)+','+Math.floor((high?138:98)*l)+','+Math.floor((high?94:69)*l+v*2)+')';
        ctx.beginPath();ctx.moveTo(0,1);ctx.quadraticCurveTo(-len*.43,-len*.56,.25,-len);ctx.quadraticCurveTo(len*.26,-len*.29,0,1);ctx.fill();ctx.restore();
      }
      ctx.restore();
    }
    // Opaque white texels tint the vertex-coloured woody geometry.
    ctx.fillStyle='#fff';ctx.fillRect(225,225,100,100);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;return tex;
  }
  function closeTree(variant){
    const woody=new MeshData(),rand=seeded(760+variant),uv=[];
    const lean=(rand()-.5)*.6;
    tube(woody,[0,0,0],[lean,5.25,.16],.26,.095,7,'#655b4d');
    const ends=[];
    for(let j=0;j<10;j++){
      const a=j*2.39996+variant,reach=(j===9?.38:1.35+rand()*.94);
      const x=Math.cos(a)*reach,z=Math.sin(a)*reach,y=5.76+rand()*1.94+(j===9?.95:0);
      const fork=[lean+Math.cos(a)*.58,4.11+j*.083,Math.sin(a)*.52];
      tube(woody,[lean,2.6+j*.14,.12],fork,.13,.085,5,'#625c4b');
      tube(woody,fork,[x,y,z],.092,.033,5,'#6e6c55');ends.push([x,y,z,a]);
    }
    for(let i=0;i<woody.pos.length/3;i++)uv.push(.70,.30);
    for(const [x,y,z,a] of ends)for(let k=0;k<15;k++){
      const theta=a+k*2.39996+.26*rand(),r=1.68*Math.sqrt(rand());
      const cx=x+r*Math.cos(theta),cz=z+r*Math.sin(theta),cy=y+(rand()-.50)*1.8;
      const size=(1.73+rand()*.91)*(1-.12*r),w=size*.64,h=size*.53;
      const axis=theta+Math.PI*.5+(rand()-.5)*1.32,cxw=Math.cos(axis)*w,czw=Math.sin(axis)*w;
      const tilt=(rand()-.36)*h*.94,tx=Math.sin(axis)*tilt,tz=-Math.cos(axis)*tilt;
      const coords=[[cx-cxw-tx,cy-h,cz-czw-tz],[cx+cxw-tx,cy-h,cz+czw-tz],[cx+cxw+tx,cy+h,cz+czw+tz],[cx-cxw+tx,cy+h,cz-czw+tz]];
      const tint=['#d3d4ac','#d4dac2','#c0d2b8'][variant];
      woody.quad(coords[0],coords[1],coords[2],coords[3],tint);
      const idx=Math.floor(rand()*3),u=idx%2*.5+.006,v=.5-Math.floor(idx/2)*.5+.006,s=.488;
      uv.push(u,v,u+s,v,u+s,v+s,u,v,u+s,v+s,u,v+s);
    }
    const g=woody.geom();g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    // Orient leaf normals outward so adjacent cards read as one rounded crown.
    const norms=g.attributes.normal,ps=g.attributes.position,v=new T.Vector3();
    for(let i=0;i<norms.count;i++)if(uv[i*2]!==.70||uv[i*2+1]!==.30){
      v.set(ps.getX(i)*.31,1.05+(ps.getY(i)-6.4)*.28,ps.getZ(i)*.31).normalize();
      norms.setXYZ(i,v.x,v.y,v.z);
    }
    return g;
  }
  function plantedAreas(scene,geo,network,walkingPaths,inside,streetTrees,plantingClear){
    const bounds=geo.bounds||[-700,700,-1500,200],areas=geo.areas||[];
    const applicable=areas.filter(a=>a.kind==='wood'||a.kind==='forest'||a.kind==='garden'||a.name==='莲花山公园');
    const rand=seeded(204729),trees=[],grid=new Set(),laneGrid=new Map(),stride=22;
    function recordSegments(path,width){
      for(let i=1;i<path.points.length;i++){
        const a=path.points[i-1],b=path.points[i],l=path.ends[i]-path.ends[i-1];
        const u=Math.floor((Math.min(a[0],b[0])-width)/stride),v=Math.ceil((Math.max(a[0],b[0])+width)/stride),w=Math.floor((Math.min(a[1],b[1])-width)/stride),h=Math.ceil((Math.max(a[1],b[1])+width)/stride);
        for(let ix=u;ix<=v;ix++)for(let iz=w;iz<=h;iz++){
          const key=ix+','+iz;if(!laneGrid.has(key))laneGrid.set(key,[]);
          laneGrid.get(key).push([a,b,l,width]);
        }
      }
    }
    for(const r of network.roads)recordSegments(r.path,r.width*.5+1.9);
    for(const w of walkingPaths)recordSegments(w.path,w.width*.5+.75);
    function tooClose(x,z){
      const items=laneGrid.get(Math.floor(x/stride)+','+Math.floor(z/stride))||[];
      return items.some(([a,b,l,w])=>{
        const dx=b[0]-a[0],dz=b[1]-a[1],f=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l),0,1);
        return (x-a[0]-dx*f)**2+(z-a[1]-dz*f)**2<w*w;
      });
    }
    for(const a of applicable){
      const r=a.outer;if(!r?.length)continue;
      const spacing=a.kind==='wood'?12.4:19;
      const x0=Math.max(bounds[0],Math.min(...r.map(p=>p[0]))),x1=Math.min(bounds[1],Math.max(...r.map(p=>p[0])));
      const z0=Math.max(bounds[2],Math.min(...r.map(p=>p[1]))),z1=Math.min(bounds[3],Math.max(...r.map(p=>p[1])));
      for(let zz=z0;zz<z1;zz+=spacing)for(let xx=x0;xx<x1;xx+=spacing){
        const x=xx+(rand()-.5)*spacing*.8,z=zz+(rand()-.5)*spacing*.8,p=[x,z];
        if(!isInside(p,r)||(a.holes||[]).some(h=>isInside(p,h))||inside(x,z)||tooClose(x,z)||!plantingClear(p,.70)||FutianRoadSections.inOriginalDivider(x,z,0)||FutianRoadSections.inCarriageway(x,z,1.55))continue;
        const key=Math.floor(x/8)+','+Math.floor(z/8);if(grid.has(key))continue;grid.add(key);
        const sy=.73+rand()*.65,sx=.71+rand()*.71;
        trees.push({x,z,sx,sy,sz:sx*(.82+rand()*.35),rot:rand()*TAU,variant:Math.floor(rand()*3),tint:new T.Color().setRGB(.69+rand()*.25,.78+rand()*.22,.72+rand()*.19)});
      }
    }
    trees.push(...streetTrees);
    if(!trees.length)return {count:0,update(){}};
    function treeMesh(variant,near){
      if(near)return closeTree(variant);
      const g=new MeshData(),rng=seeded(8714+variant),palettes=[['#293f37','#324c3b','#3e5541','#485c42'],['#334237','#435642','#4b6047','#53644a'],['#233d3b','#284b43','#355340','#40594b']];
      const palette=palettes[variant],lean=(rng()-.5)*.58;
      tube(g,[0,0,0],[lean,4.9,.16],.22,.10,4,'#4b4841');
      function crown(cx,cy,cz,r,h,twist){
        const rings=[],n=7;
        for(const [j,level] of [[0,-.80],[1,-.32],[2,.22],[3,.68]]){
          const q=[.56,1,.96,.59][j],ring=[];
          for(let k=0;k<n;k++){
            const angle=k*TAU/n+twist+(j%2)*.21,rr=q*r*(.86+rng()*.24);
            ring.push([cx+Math.cos(angle)*rr,cy+h*(level+(rng()-.5)*.16),cz+Math.sin(angle)*rr]);
          }rings.push(ring);
        }
        for(let j=0;j<3;j++)for(let k=0;k<n;k++){
          const a=rings[j][k],b=rings[j][(k+1)%n],c=rings[j+1][(k+1)%n],d=rings[j+1][k],tint=palette[Math.max(0,Math.min(3,j+(rng()>.6?1:0)))];
          g.tri(a,d,b,tint);g.tri(b,d,c,tint);
        }
        for(let k=0;k<n;k++){g.tri(rings[3][k],[cx,cy+h*.89,cz],rings[3][(k+1)%n],palette[3]);g.tri(rings[0][k],rings[0][(k+1)%n],[cx,cy-h*.91,cz],palette[0]);}
      }
      crown(0,6.2,0,3.56,4.0,.33);
      const geometry=g.geom(),positions=geometry.attributes.position,normals=geometry.attributes.normal,norm=new T.Vector3();
      for(let i=0;i<positions.count;i++)if(positions.getY(i)>3.9){
        norm.set(positions.getX(i),positions.getY(i)-5.5,positions.getZ(i)).normalize();normals.setXYZ(i,norm.x,norm.y,norm.z);
      }
      return geometry;
    }
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:.07}),obj=new T.Object3D();
    const leaves=new T.MeshStandardMaterial({map:canopyAtlas(),alphaTest:.26,vertexColors:true,roughness:.61,metalness:.08,side:T.DoubleSide});
    const nearSets=[],farSets=[];
    for(let v=0;v<3;v++){
      const qty=trees.filter(t=>t.variant===v).length;
      for(const [sets,near] of [[nearSets,true],[farSets,false]]){
        const m=instanced(scene,treeMesh(v,near),near?leaves:material,qty,'莲花山与街区林地 · '+(near?'近':'远')+v);m.count=0;sets.push(m);
      }
    }
    const last=new T.Vector3(Infinity,Infinity,Infinity),direction=new T.Vector3(),lastDir=new T.Vector3(),frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere();
    let lastLow=null;
    function update(camera,quality){
      if(!camera)return;
      camera.getWorldDirection(direction);
      if(lastLow===(quality<.68)&&last.distanceToSquared(camera.position)<9&&lastDir.dot(direction)>.997)return;
      lastLow=quality<.68;frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      last.copy(camera.position);lastDir.copy(direction);
      for(const m of [...nearSets,...farSets])m.count=0;
      const farDist=quality<.68?700:1000;
      for(const t of trees){
        const dx=t.x-camera.position.x,dy=6-camera.position.y,dz=t.z-camera.position.z,d=dx*dx+dy*dy+dz*dz;
        if(d>farDist*farDist||dx*direction.x+dy*direction.y+dz*direction.z< -9)continue;
        sphere.center.set(t.x,5*t.sy,t.z);sphere.radius=9.5*Math.max(t.sx,t.sy);
        if(!frustum.intersectsSphere(sphere))continue;
        const m=(d<(quality<.68?57:92)**2?nearSets:farSets)[t.variant],idx=m.count++;
        obj.position.set(t.x,.015,t.z);obj.rotation.set(0,t.rot,0);obj.scale.set(t.sx,t.sy,t.sz);obj.updateMatrix();m.setMatrixAt(idx,obj.matrix);m.setColorAt(idx,t.tint);
      }
      for(const m of [...nearSets,...farSets])uploadInstances(m,m.count);
    }return {count:trees.length,update};
  }
  const pavingMaps=new Map();
  function pavingMaterial(color,paint=false){
    const mat=new T.MeshStandardMaterial({color,roughness:paint?.46:.69,metalness:.13,side:T.DoubleSide});
    if(!paint)mat.userData.wetStone=true;
    if(pavingMaps.has(paint)){mat.map=pavingMaps.get(paint);return mat;}
    const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
    const c=canvas.getContext('2d'),r=seeded(8004);
    c.fillStyle='#c5c4bc';c.fillRect(0,0,256,256);
    if(!paint){
      for(let row=0;row<6;row++)for(let col=-1;col<4;col++){
        const x=(col+(row%2)*.5)*256/3,y=row*256/6,value=Math.floor(185+r()*45);
        c.fillStyle='rgb('+value+','+(value+2)+','+(value+1)+')';c.fillRect(x,y,86,43);
        c.fillStyle='#82847d';c.fillRect(x,y,1,43);c.fillRect(x,y,86,.9);
      }
    }
    for(let i=0;i<(paint?10500:6200);i++){
      c.fillStyle=paint?(r()>.53?'#48514f9e':'#eef0de92'):(r()>.62?'#fff8df56':'#56605a6c');
      const s=(r()>.92?2.2:.80)*r()+.38;c.fillRect(r()*256,r()*256,s,s);
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.repeat.set(4,4);pavingMaps.set(paint,tex);mat.map=tex;
    return mat;
  }
  function drainageHardware(scene,roads,allowed){
    const tex=document.createElement('canvas');tex.width=256;tex.height=128;const c=tex.getContext('2d'),r=seeded(521);
    c.fillStyle='#293033';c.strokeStyle='#899093';c.lineWidth=3;c.fillRect(1,23,125,82);c.strokeRect(3,24,121,80);
    for(let i=0;i<13;i++){c.fillStyle='#171f22';c.fillRect(6+i*9,29,4.8,70);c.fillStyle='#a6aaa6';c.fillRect(7+i*9,29,1.4,70);}
    c.fillStyle='#485052';c.fillRect(5,60,118,5);
    c.beginPath();c.arc(192,64,58,0,TAU);c.fill();c.strokeStyle='#888d89';c.stroke();
    c.beginPath();c.arc(192,64,50,0,TAU);c.lineWidth=2;c.stroke();
    c.save();c.clip();c.translate(192,64);c.rotate(.7);c.strokeStyle='#6e7573';c.lineWidth=1.6;
    for(let i=-60;i<=60;i+=6){c.beginPath();c.moveTo(i,-60);c.lineTo(i,60);c.stroke();c.beginPath();c.moveTo(-60,i);c.lineTo(60,i);c.stroke();}c.restore();
    const g=new GroundBatch(),uv=[];
    for(const road of roads){
      const path=road.path,w=road.width*.5;
      for(let s=16+r()*12;s<path.len-3;s+=38+r()*7){
        const p=sample(path,s);if(!allowed(p,road))continue;
        const pickup=FutianRongPickup.bayWidth(road.id,p.x);
        g.bar(p,(road.oneway===-1?-1:1)*(w+pickup-.43),.66,1.05,.037);uv.push(0,0,0,1,.5,1,.5,0);
        if(r()>.51){g.bar(p,w*.3,.74,.74,.038);uv.push(.5,0,.5,1,1,1,1,0);}
      }
    }
    const atlas=new T.CanvasTexture(tex);atlas.colorSpace=T.SRGBColorSpace;
    const mesh=g.finish(scene,'街口排水格栅与铸铁井盖',new T.MeshStandardMaterial({map:atlas,side:T.DoubleSide,alphaTest:.5,roughness:.38,metalness:.46}));
    if(mesh)mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  }
  function lampHalos(scene,fixtures){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);
    for(const [s,a] of [[0,1],[.055,.91],[.14,.46],[.34,.13],[.7,.026],[1,0]])g.addColorStop(s,'rgba(255,255,255,'+a+')');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
    const p=[],tints=[];
    for(const f of fixtures){p.push(f.x,f.y-.1,f.z);const col=color(f.color);tints.push(col.r,col.g,col.b);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
    const tex=new T.CanvasTexture(canvas);
    const glow=new T.Points(geometry,new T.PointsMaterial({size:4.8,map:tex,transparent:true,opacity:.66,blending:T.AdditiveBlending,vertexColors:true,depthWrite:false}));
    glow.name='路灯灯罩与薄雾散射';glow.renderOrder=3;
    // Road and pavement shaders already sample these fixtures from the irradiance atlas.
    // A separate horizontal light card would cut through tyres standing on the road.
    scene.add(glow);return glow;
  }
  // Index short strips once at load. At a junction the first surface owns the
  // overlap; cut later triangles at its boundary and interpolate their lane UVs.
  function trimRoadOverlaps(batch,frames){
    const xyz=batch.pos,indices=batch.idx,clipped=[],grid=new Map(),cell=28;
    function vertex(i){return [xyz[3*i],xyz[3*i+2],i];}
    const edge=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    function split(poly,clip,orientation){
      // Reject adjacent and edge-sharing triangles before allocating fragments.
      for(const [a,b,c] of [[clip[0],clip[1],clip[2]],[clip[1],clip[2],clip[0]],[clip[2],clip[0],clip[1]]]){
        const sign=Math.sign(edge(a,b,c));
        if(poly.every(p=>edge(a,b,p)*sign<=1e-8))return [poly];
      }
      for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],sign=orientation;
        if(Math.hypot(b[0]-a[0],b[1]-a[1])<1e-6)continue;
        if(sign&&clip.every(p=>edge(a,b,p)*sign<=1e-8))return [poly];
      }
      let inside=poly;
      const pieces=[],sign=Math.sign(edge(clip[0],clip[1],clip[2]));
      for(let k=0;k<3&&inside.length;k++){
        const a=clip[k],b=clip[(k+1)%3],left=[],right=[];
        let prev=inside[inside.length-1],da=sign*edge(a,b,prev);
        for(const v of inside){
          const db=sign*edge(a,b,v);
          if((da<0&&db>0)||(da>0&&db<0)){
            const f=da/(da-db),x=prev[0]+f*(v[0]-prev[0]),z=prev[1]+f*(v[1]-prev[1]);
            const cut=[x,z,-1];left.push(cut);right.push(cut);
          }
          if(db>=0)left.push(v);
          if(db<=0)right.push(v);
          prev=v;da=db;
        }
        if(right.length>=3)pieces.push(right);
        inside=left;
      }
      return pieces;
    }
    for(let i=0;i<indices.length;i+=3){
      const tri=[vertex(indices[i]),vertex(indices[i+1]),vertex(indices[i+2])],area=edge(...tri);
      if(Math.abs(area)<1e-8)continue;
      const [a,b,c]=tri,z0=xyz[a[2]*3+1];
      const x0=Math.min(a[0],b[0],c[0]),x1=Math.max(a[0],b[0],c[0]),y0=Math.min(a[1],b[1],c[1]),y1=Math.max(a[1],b[1],c[1]);
      const bins=[],hits=new Set();
      for(let x=Math.floor(x0/cell);x<=Math.floor(x1/cell);x++)for(let z=Math.floor(y0/cell);z<=Math.floor(y1/cell);z++){
        const key=x*4096+z;let bin=grid.get(key);if(!bin)grid.set(key,bin=[]);bins.push(bin);
        for(const other of bin)if(other.level===z0&&x0<other.x1&&x1>other.x0&&y0<other.y1&&y1>other.y0)hits.add(other);
      }
      let parts=[tri];
      for(const other of hits){if(!parts.length)break;parts=parts.flatMap(part=>split(part,other.tri,Math.sign(area)));}
      // Keep original footprints in the index: their removed regions were
      // already covered by a prior triangle at the very same elevation.
      const entry={tri,level:z0,x0,x1,y0,y1};for(const bin of bins)bin.push(entry);
      function indexOf(v){
        if(v[2]>=0)return v[2];v[2]=xyz.length/3;xyz.push(v[0],z0,v[1]);
        const u=edge(b,c,v)/area,w=edge(c,a,v)/area;
        for(let j=0;j<4;j++)frames.push(u*frames[a[2]*4+j]+w*frames[b[2]*4+j]+(1-u-w)*frames[c[2]*4+j]);
        return v[2];
      }
      for(const poly of parts)for(let k=1;k+1<poly.length;k++){
        const v=poly[0],w=poly[k],u=poly[k+1];
        if(Math.abs(edge(v,w,u))>1e-7)clipped.push(indexOf(v),indexOf(w),indexOf(u));
      }
    }
    batch.idx=clipped;
  }
  function groundModel(scene,geo,network){
    const {roads,nodes}=network,paving=new GroundBatch(),paint=new GroundBatch(),amber=new GroundBatch(),walk=new GroundBatch(),curb=new GroundBatch(),parks=new GroundBatch(),plaza=new GroundBatch();
    const mat=(c,rough=.65)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:.20,side:T.DoubleSide});
    const main=roads.filter(w=>mainNames.includes(w.name));
    const access=FutianCivicAccess,bridgeLights=access.build(scene,geo,{MeshData,tube,cuboid});
    const crossings=[],signals=[],furniture=geo.furniture||[],walkingPaths=[];
    const buildings=(geo.buildings||[]).map(b=>b.outer||b.ring||b.points).filter(r=>r&&r.length>2).map(r=>({r,minX:Math.min(...r.map(p=>p[0])),maxX:Math.max(...r.map(p=>p[0])),minZ:Math.min(...r.map(p=>p[1])),maxZ:Math.max(...r.map(p=>p[1]))}));
    const inside=(x,z)=>buildings.some(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ&&isInside([x,z],b.r));
    const junctions=Object.values(geo.junctions||{}).filter(j=>Number.isFinite(j.x));
    const crossNodes=[...nodes.values()].filter(n=>n.names.size>1).map(n=>n.p);
    for(const p of FutianRoadSections.crossings){
      const c=closestPoint(roads,p.x,p.z,15);
      if(!c||c.dist>c.road.width*.5+1||crossings.some(q=>q.road===c.road&&Math.abs(q.s-c.s)<4))continue;
      crossings.push(c);
      for(let j=-c.road.width*.5+.46;j<c.road.width*.5-.2;j+=.94)paint.bar(c,j,.43,3.2,.057);
    }
    function markingAllowed(p,way){
      return !crossNodes.some(a=>Math.abs(p.x-a[0])<13&&Math.abs(p.z-a[1])<13&&Math.hypot(p.x-a[0],p.z-a[1])<Math.min(13,way.width*.55+2))&&
              !crossings.some(c=>c.road===way&&Math.abs(c.x-p.x)+Math.abs(c.z-p.z)<3.5);
    }
    // Continue the asphalt across breaks in the planting. A narrow underlap at
    // the curb also closes the small numerical gap at changes in alignment.
    // On asphalt keep metre coordinates relative to the actual lane and kerb.
    // Adjacent lane strips meet on the same vertices; the finish follows turns.
    const laneFrame=[];
    function roadStrip(path,left,right,height,halfRoad){
      paving.strip(path,left,right,height);
      const centre=(left+right)*.5;
      for(let i=1;i<path.points.length;i++){
        for(const [offset,s] of [[left,path.ends[i-1]],[right,path.ends[i-1]],[right,path.ends[i]],[left,path.ends[i]]]){
          laneFrame.push(offset-centre,s,halfRoad+offset,halfRoad-offset);
        }
      }
    }
    for(const way of roads){
      const {path,width}=way,w=width*.5;
      const elevation=way.bridge&&Number(way.layer)>0?Number(way.layer)*5.2:0;way.elevation=elevation;
      if(access.routes.has(way.id))continue;
      const n=clamp(way.lanes,1,8);
      const laneEdge=i=>way.laneEdges?(way.oneway<0?-way.laneEdges[n-i]:way.laneEdges[i]):-w+width*i/n;
      for(let i=0;i<n;i++)roadStrip(path,laneEdge(i),laneEdge(i+1),.015+elevation,w);
      if(width<5.8||(!mainNames.includes(way.name)&&!['primary','secondary','tertiary','trunk','motorway'].includes(way.cls)))continue;
      for(let s=2;s<path.len;s+=7){
        const p=sample(path,s),l=Math.min(6.98,2*s,2*(path.len-s));if(l<.2||!markingAllowed(p,way))continue;
        paint.bar(p,-w+.19,.12,l,.048+elevation);paint.bar(p,w-.19,.12,l,.048+elevation);
        for(let i=1;i<n;i++){
          const d=laneEdge(i);
          if(!Number(way.oneway)&&i*2===n){
            amber.bar(p,d-.12,.13,l,.047+elevation);amber.bar(p,d+.12,.13,l,.047+elevation);
          }else paint.bar(p,d,.135,Math.min(2.9,l),.048+elevation);
        }
      }
    }
    for(const pair of FutianRoadSections.medianBase){
      const path=pathFrom(pair);if(path.len>.12)roadStrip(path,-.39,.39,.015,.39);
    }
    trimRoadOverlaps(paving,laneFrame);
    const streetWalks=FutianStreetWalks.create(scene,geo,roads,walkingPaths,inside,{walk,curb,GroundBatch,pathFrom,sample,closestPoint});
    for(const way of geo.paths||[]){
      if(!way.points||way.points.length<2||Number(way.layer)<0||way.tunnel||way.indoor)continue;
      // The centerline on the Book City roof is represented by its fitted public roof and garden walks.
      if(way.id==='way/557288297')continue;
      const route=access.routes.get(way.id);
      if(route){
        const points=route.spans.map(s=>[s.x,s.z]);const end=route.spans.at(-1);points.push([end.bx,end.bz]);
        const path=pathFrom(points),levels=route.spans.flatMap(s=>[s.y,s.by]);
        walkingPaths.push({id:way.id,path,width:route.width,cross:false,civicDeck:true,y:Math.max(...levels),minY:Math.min(...levels)});
        continue;
      }
      const taggedCross=way.kind==='crossing'||way.footway==='crossing';
      const points=taggedCross?way.points.map(([x,z])=>{const q=FutianRoadSections.mapAnchor(x,z);return [q.x,q.z];}):way.points;
      const raw=pathFrom(points);if(raw.len<1)continue;
      const pathElevation=access.groundWalks.has(way.id)?0:Math.max(0,Number(way.layer)||0)*5.2;
      const width=clamp(Number(way.width)||2.25,.8,way.cls==='pedestrian'?3.6:3.0);
      for(const path of pathElevation||taggedCross?[raw]:streetWalks.mappedWalk(way,raw)){
        const p=sample(path,path.len*.5),cross=taggedCross||!pathElevation&&FutianRoadSections.inCarriageway(p.x,p.z);
        if(!cross)walk.strip(path,-width*.5,width*.5,.14+pathElevation);
        if(way.cls!=='cycleway'&&path.len>=9&&!inside(p.x,p.z))walkingPaths.push({id:way.id,path,width,cross,y:(cross?.056:.145)+pathElevation});
      }
    }
    const inferredWalks=streetWalks.stats.runs;
    for(const a of geo.areas||[]){
      if(!a.outer||a.outer.length<3)continue;
      const green=['park','grass','garden','wood','scrub','forest','green','recreation_ground'].includes(a.kind);
      if(!green&&a.kind!=='plaza')continue;
      if(a.id==='way/183106115'){
        parks.polygon(a.outer,[...(a.holes||[]),FutianCivicCourt.square],.005);
        plaza.polygon(FutianCivicCourt.square,[],.011);
      }else (green?parks:plaza).polygon(a.outer,a.holes,green?.005:.011);
    }
    const asphalt=mat('#263139',.24);asphalt.userData.roadPaving=true;
    const roadMesh=paving.finish(scene,'OSM 道路 · 米制路面',asphalt);
    if(roadMesh)roadMesh.geometry.setAttribute('laneFrame',new T.Float32BufferAttribute(laneFrame,4));
    paint.finish(scene,'道路标线与地表过街点',pavingMaterial('#e6e8dc',true));amber.finish(scene,'双向道路分界',pavingMaterial('#dac281',true));
    walk.finish(scene,'地图步行线与金田路补绘步道',pavingMaterial('#a3a7a4'));curb.finish(scene,'金田路推算路缘',pavingMaterial('#aaa89e'));parks.finish(scene,'OSM 公园用地',mat('#1d3433'));plaza.finish(scene,'OSM 城市广场',pavingMaterial('#a2a7a5'));
    drainageHardware(scene,main,markingAllowed);
    const hardware=new MeshData(),emit=new MeshData(),lenses=Array.from({length:2},()=>({red:new MeshData(),amber:new MeshData(),green:new MeshData()})),signalGroups=[];
    const metal='#525d62',lampPositions=[],luminaires=[];
    const medians=FutianRoadMedians.create(scene,{pathFrom,sample,seeded,MeshData,tube,lampPositions,luminaires});
    function lamp(p,x,z){
      if(inside(x,z)||FutianRoadSections.inCarriageway(x,z,.20)||FutianRoadSections.inOriginalDivider(x,z,.12)||lampPositions.some(a=>Math.hypot(x-a[0],z-a[1])<16))return;
      lampPositions.push([x,z]);
      const dx=p.x-x,dz=p.z-z,L=Math.hypot(dx,dz)||1;
      const nx=dx/L,nz=dz/L;
      const pt=(r,h,side=0)=>[x+nx*r+nz*side,h,z+nz*r-nx*side];
      const tone=lampPositions.length%4===0?'#dcecf8':'#ffe7c6';
      const c=pt(2.73,8.19);luminaires.push({x:c[0],y:c[1],z:c[2],dx:nx,dz:nz,color:tone});
      tube(hardware,pt(0,.05),pt(0,.31),.25,.205,7,'#667373');
      tube(hardware,pt(0,.31),pt(0,1.53),.172,.145,7,'#6f8081');
      // Access cover on the pavement-facing side, with a bevelled steel lip.
      hardware.quad(pt(-.168,.57,.060),pt(-.168,.57,-.060),pt(-.156,1.08,-.060),pt(-.156,1.08,.060),'#48575c');
      hardware.quad(pt(-.171,.59,.047),pt(-.171,.59,-.047),pt(-.159,1.06,-.047),pt(-.159,1.06,.047),'#859394');
      tube(hardware,pt(0,1.53),pt(0,7.37),.145,.078,7,'#91a1a0');
      tube(hardware,pt(0,7.37),pt(.42,7.88),.082,.074,6,'#96a4a3');
      tube(hardware,pt(.42,7.88),pt(1.29,8.20),.077,.065,6,'#95a3a2');
      tube(hardware,pt(1.29,8.20),pt(2.35,8.33),.068,.058,6,'#879798');
      const shell=[[2.04,-.13],[2.26,-.28],[2.96,-.28],[3.28,-.18],[3.35,.0],[3.28,.18],[2.96,.28],[2.26,.28],[2.04,.13]];
      for(let j=0;j<shell.length;j++){
        const [s0,v0]=shell[j],[s1,v1]=shell[(j+1)%shell.length];hardware.quad(pt(s0,8.21,v0),pt(s1,8.21,v1),pt(s1,8.36,v1),pt(s0,8.36,v0),'#8a9695');
        hardware.tri(pt(2.64,8.42),pt(s0,8.36,v0),pt(s1,8.36,v1),'#9aa3a0');
        hardware.tri(pt(2.64,8.203),pt(s1,8.21,v1),pt(s0,8.21,v0),'#737f81');
      }
      for(const side of [-1,1]){
        // Three sealed optical modules per side. The dark housing stays between lenses.
        for(let k=0;k<3;k++){
          const a=2.30+k*.285,b=a+.242;
          const line=[pt(a,8.194,side*.035),pt(b,8.194,side*.035),pt(b+.012,8.194,side*.159),pt(a+.012,8.194,side*.172)];
          emit.quad(...(side>0?line.reverse():line),tone);
        }
      }
    }
    function furnishKind(f){return f.kind||f.type||f.highway||f.amenity;}
    for(const f of furniture.filter(f=>['street_lamp','lamp'].includes(furnishKind(f)))){
      if(FutianRoadSections.inOriginalDivider(f.x,f.z,.15))continue;
      const a=FutianRoadSections.mapAnchor(f.x,f.z),p=closestPoint(roads,a.x,a.z,35);if(p)lamp(p,a.x,a.z);
    }
    for(const w of main){
      const path=w.path,side=Number(w.oneway)===-1?-1:1;
      for(let s=25;s<path.len-11;s+=40){
        const p=sample(path,s);if(!markingAllowed(p,w))continue;
        const sides=Number(w.oneway)?[side]:[-1,1];
        for(const dir of sides){
          const v=(w.width*.5+FutianRongPickup.bayWidth(w.id,p.x)+1.05)*dir,x=p.x-p.dz*v,z=p.z+p.dx*v;
          const other=closestPoint(roads.filter(v=>v!==w),x,z,10);
          if(!other||other.dist>other.road.width*.5+.25)lamp(p,x,z);
        }
      }
    }
    const lampMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    function meshData(d,name,material){
      if(!d.pos.length)return null;
      const m=new T.Mesh(d.geom(),material);m.name=name;scene.add(m);return m;
    }
    const general=new T.MeshStandardMaterial({vertexColors:true,metalness:.47,roughness:.45});
    const taggedSignals=FutianRoadSections.signalHeads;
    for(const f of taggedSignals){
      const p=closestPoint(roads,f.x,f.z,14);if(!p||p.road.width<5)continue;
      if(signals.some(c=>c.road.name===p.road.name&&Math.hypot(c.x-p.x,c.z-p.z)<18))continue;
      const sign=Number(p.road.oneway)===-1?-1:1,dx=p.dx*sign,dz=p.dz*sign;
      const x=p.x-dz*(p.road.width*.5+.64),z=p.z+dx*(p.road.width*.5+.64);
      if(inside(x,z))continue;
      const armX=x+dz*2.85,armZ=z-dx*2.85;
      tube(hardware,[x,.05,z],[x,5.9,z],.125,.08,7,metal);
      tube(hardware,[x,5.8,z],[armX,5.77,armZ],.086,.06,6,metal);
      cuboid(hardware,armX,5.34,armZ,.44,.87,.44,'#263135');
      const group=Math.abs(dz)>Math.abs(dx)?0:1;
      for(const [name,height,tint] of [['red',5.60,'#ff4432'],['amber',5.34,'#ffbd42'],['green',5.08,'#46e8a5']]){
        tube(hardware,[armX-dx*.19,height,armZ-dz*.19],[armX-dx*.265,height,armZ-dz*.265],.136,.136,10,'#182729');
        // A closed lens remains luminous when seen head-on.
        const center=[armX-dx*.284,height,armZ-dz*.284],edge=i=>{
          const a=i*TAU/12,side=Math.cos(a)*.112;
          return [center[0]+dz*side,height+.112*Math.sin(a),center[2]-dx*side];
        };
        for(let i=0;i<12;i++)lenses[group][name].tri(center,edge(i+1),edge(i),tint);
      }
      signals.push({...p,group});
    }
    const busStops=transitSigns(scene,furniture.filter(f=>furnishKind(f)==='bus_stop'),roads,hardware,inside,streetWalks.stopSites);
    meshData(hardware,'地面照明与交通杆',general);
    const fittings=meshData(emit,'街灯灯具',lampMat);if(fittings)fittings.userData.streetLamps=luminaires;
    const aureoles=lampHalos(scene,luminaires);
    for(const [axis,colours] of lenses.entries()){
      signalGroups[axis]={};
      for(const [name,data] of Object.entries(colours))signalGroups[axis][name]=meshData(data,'交通信号 '+axis+' '+name,lampMat);
    }
    const shelters=window.makeFutianShelters(scene,geo,roads,inside,closestPoint,lampPositions,streetWalks.stopSites);
    const walkCircuits=FutianWalkCircuits.create(pathFrom);
    const plantingClear=makePlantingCheck(network,geo,streetWalks.tracks,walkCircuits);
    const realm=planPublicRealm(geo,network,walkingPaths,{poles:lampPositions,stations:shelters.stations,crossings,junctions:crossNodes},{pathFrom,sample,seeded,plantingClear});
    const trees=plantedAreas(scene,geo,network,walkingPaths,inside,realm.streetTrees,plantingClear);
    const furnitureKit=new MeshData();
    for(const {x,z} of realm.planters){
      // The hollow planter gives the tree its own rooting bed. The two timber
      // slat seats face the shelter and the shopfront, respectively.
      cuboid(furnitureKit,x,.24,z,1.32,.30,3.16,'#596769');
      cuboid(furnitureKit,x,.395,z,1.27,.06,3.08,'#3e443a');
      for(const side of [-1,1]){
        cuboid(furnitureKit,x+side*.65,.40,z,.11,.33,3.23,'#8c9490');
        for(let j=0;j<4;j++)cuboid(furnitureKit,x+side*(.61+j*.082),.56,z,.066,.055,2.5,'#9b8066');
        cuboid(furnitureKit,x,.40,z+side*1.58,1.35,.33,.11,'#8c9490');
      }
    }
    meshData(furnitureKit,'金田街廊 · 榕树花池与木格长凳',general);
    const frontPaving=new GroundBatch(),treeGrates=new GroundBatch(),forecourt=new GroundBatch();
    const boundary=[[-36.5,-80],[-43,-89],[-43,-110],[-37.8,-118],[-37.8,-144],[-39,-152],[-39,-182]];
    for(let i=1;i<boundary.length;i++){
      const a=boundary[i-1],b=boundary[i];
      forecourt.quad(a,b,[b[0]+5.1,b[1]],[a[0]+5.1,a[1]],.110);
    }
    forecourt.finish(scene,'金田街廊 · 店前连续铺装',pavingMaterial('#606d75'));
    for(const w of realm.paths)if(w.kind!=='square')frontPaving.strip(w.path,-1.13,1.13,.128);
    for(const {x,z} of realm.streetTrees)treeGrates.quad([x-.87,z-.87],[x-.87,z+.87],[x+.87,z+.87],[x+.87,z-.87],.161);
    frontPaving.finish(scene,'公共楼前铺地与入口通廊',pavingMaterial('#828d90'));
    treeGrates.finish(scene,'行道树池',mat('#363e3a',.76));
    walkingPaths.push(...realm.paths);
    return {bridgeLights,medians,crossings,signals,walkingPaths,walkCircuits,streetWalks,lampPositions,junctions,zones:signalZones(geo),signalGroups,inside,inferredWalks,busStops,trees,aureoles,fittings,shelters,realm};
  }
  // Follow consecutive directed OSM segments. The return leg is found on the same
  // directed graph, so every loop closes at a real road node.
  function returnPath(start,end,forbidden){
    if(start===end)return [];
    const dist=new Map([[start,0]]),before=new Map(),open=[[start,0]];
    while(open.length){
      let min=0;for(let i=1;i<open.length;i++)if(open[i][1]<open[min][1])min=i;
      const [n,at]=open[min];open[min]=open[open.length-1];open.pop();
      if(dist.get(n)!==at)continue;
      if(n===end){const list=[];let cur=end;while(cur!==start){const e=before.get(cur);list.push(e);cur=e.from;}return list.reverse();}
      for(const e of n.out){
        if(e===forbidden||e.road.elevation>0)continue;
        const cost=at+e.len*(mainNames.includes(e.road.name)?1:1.12);
        if(cost>=(dist.get(e.to)??Infinity))continue;
        dist.set(e.to,cost);before.set(e.to,e);open.push([e.to,cost]);
      }
    }
    return null;
  }
  function lanePath(edges,lane){
    const offset=e=>{
      const n=clamp(e.road.lanes,1,8),num=Number(e.road.oneway)?n:Math.max(1,Math.floor(n/2));
      if(e.road.laneEdges){const i=Math.min(lane,num-1);return (e.road.laneEdges[i]+e.road.laneEdges[i+1])*.5;}
      const laneWidth=Number(e.road.oneway)?e.road.width/n:e.road.width/(2*num);
      return Number(e.road.oneway)?(Math.min(lane,num-1)+.5)*laneWidth-e.road.width*.5:(Math.min(lane,num-1)+.5)*laneWidth;
    };
    const pts=[];
    function add(e,s){
      const d=offset(e);
      return [e.from.p[0]+e.dx*s-e.dz*d,e.from.p[1]+e.dz*s+e.dx*d];
    }
    for(let i=0;i<edges.length;i++){
      const prev=edges[(i+edges.length-1)%edges.length],e=edges[i];
      const dot=prev.dx*e.dx+prev.dz*e.dz,corner=dot<.91;
      const r=corner?Math.min(8,prev.len*.46,e.len*.46):Math.min(1.5,prev.len*.22,e.len*.22);
      const a=add(prev,prev.len-r),b=add(e,r),pa=add(prev,prev.len),pb=add(e,0),mid=[(pa[0]+pb[0])/2,(pa[1]+pb[1])/2];
      pts.push(a);
      if(corner)for(const f of [.25,.5,.75]){
        const g=1-f;pts.push([g*g*a[0]+2*f*g*mid[0]+f*f*b[0],g*g*a[1]+2*f*g*mid[1]+f*f*b[1]]);
      }
      pts.push(b);
    }
    pts.push(pts[0]);
    const raw=pathFrom(pts),count=Math.ceil(raw.len/1.05),spacing=raw.len/count,centres=[];
    const sampled=Array.from({length:count},(_,i)=>sample(raw,i*spacing));
    const radius=15,weights=Array.from({length:radius*2+1},(_,i)=>Math.exp(-((i-radius)**2)/(2*6.8**2)));
    const total=weights.reduce((a,b)=>a+b);
    // Fillet the discontinuities between adjacent OSM lane offsets once at load.
    // Shared curves are also used for junction leases, stop lines and swept hulls.
    for(let i=0;i<count;i++){
      let x=0,z=0;
      for(let k=0;k<weights.length;k++){const p=sampled[mod(i+k-radius,count)];x+=p.x*weights[k];z+=p.z*weights[k];}
      centres.push([x/total,z/total]);
    }
    centres.push(centres[0]);const path=pathFrom(centres);
    // Precompute the centripetal constraint and propagate braking upstream to
    // avoid a full-speed steering snap at a bend. The lookup is O(1) per driver.
    const n=Math.ceil(path.len/1.6),step=path.len/n,turnSpeeds=new Float32Array(n),curvature=new Float32Array(n);
    for(let i=0;i<n;i++){
      const s=i*step,a=drivingPose(path,mod(s-1,path.len)),b=drivingPose(path,mod(s+1,path.len));
      curvature[i]=Math.atan2(a.dz*b.dx-a.dx*b.dz,a.dx*b.dx+a.dz*b.dz)*.5;
      const angle=Math.acos(clamp(a.dx*b.dx+a.dz*b.dz,-1,1));
      turnSpeeds[i]=Math.min(11,Math.sqrt(3.2/Math.max(.001,angle)));
    }
    for(let i=n*2-1;i>=0;i--){const a=i%n,b=(a+1)%n;turnSpeeds[a]=Math.min(turnSpeeds[a],Math.sqrt(turnSpeeds[b]**2+4.8*step));}
    path.turnSpeeds=turnSpeeds;path.curvature=curvature;path.speedSpacing=step;path.surveyTurns=raw;return path;
  }
  // Named survey anchors select complete blocks, rather than reversing in a median.
  function blockCircuit(network, north, south, east, west, clockwise){
    const x=(east[0]+west[0])*.5,z=(north[0]+south[0])*.5;
    const waypoints=[[north[1],x,north[0],1,0],[west[1],west[0],z,0,-1],
      [south[1],x,south[0],-1,0],[east[1],east[0],z,0,1]];
    if(!clockwise){waypoints.reverse();for(const v of waypoints){v[3]*=-1;v[4]*=-1;}}
    const anchors=waypoints.map(([name,x,z,dx,dz])=>{
      let best=null,min=Infinity;
      for(const r of network.roads)if(r.name===name)for(const e of r.edges){
        if(e.dx*dx+e.dz*dz<.7)continue;
        const awayX=x-e.from.p[0],awayZ=z-e.from.p[1],s=clamp(awayX*e.dx+awayZ*e.dz,0,e.len);
        const dist=(awayX-s*e.dx)**2+(awayZ-s*e.dz)**2;
        if(dist<min){min=dist;best=e;}
      }return best;
    });
    if(anchors.some(e=>!e))return null;
    const chain=[];
    for(let i=0;i<4;i++){
      const a=anchors[i],b=anchors[(i+1)%4],link=returnPath(a.to,b.from,null);
      if(!link)return null;
      chain.push(a,...link);
    }return chain;
  }
  function signalZones(geo){
    const raw=FutianRoadSections.signalHeads;
    const zones=Object.values(geo.junctions||{}).map(j=>({x:j.x,z:j.z,fixed:true,heads:[]}));
    const ungrouped=[];
    for(const f of raw){
      const near=zones.find(j=>Math.hypot(j.x-f.x,j.z-f.z)<64);
      if(near)near.heads.push(f);else ungrouped.push(f);
    }
    // Many surveys put a signal node on each carriageway of a single junction.
    const remaining=new Set(ungrouped);
    for(const seed of ungrouped){
      if(!remaining.delete(seed))continue;
      const heads=[seed];
      for(let i=0;i<heads.length;i++)for(const f of remaining){
        if(Math.hypot(f.x-heads[i].x,f.z-heads[i].z)<58){heads.push(f);remaining.delete(f);}
      }
      const avg=k=>heads.reduce((a,f)=>a+f[k],0)/heads.length;
      zones.push({x:avg('x'),z:avg('z'),heads});
    }
    return zones.map((j,id)=>{
      const far=Math.max(0,...j.heads.map(f=>Math.hypot(f.x-j.x,f.z-j.z)));
      return {...j,id,radius:clamp(far*.88,18,30),occupants:new Set()};
    });
  }
  function drivingPose(path,s){
    const p=sample(path,s),front=sample(path,mod(s+1.55,path.len)),rear=sample(path,mod(s-1.55,path.len));
    const dx=front.x-rear.x,dz=front.z-rear.z,len=Math.hypot(dx,dz)||1;
    p.dx=dx/len;p.dz=dz/len;return p;
  }
  function protectTurns(routes,zones){
    // Turning geometry on untagged side streets also needs a yield rule. Use
    // the local change in heading to find merges, median breaks and side roads.
    const turns=[];
    for(const r of routes)for(let s=0;s<r.path.len;s+=3.2){
      const a=drivingPose(r.path,mod(s-4,r.path.len)),b=drivingPose(r.path,mod(s+4,r.path.len));
      if(a.dx*b.dx+a.dz*b.dz>.956)continue;
      const p=drivingPose(r.path,s);
      if(!zones.some(j=>Math.hypot(j.x-p.x,j.z-p.z)<j.radius+7))turns.push(p);
    }
    const remaining=new Set(turns);
    for(const seed of turns){
      if(!remaining.delete(seed))continue;
      const points=[seed];
      for(let i=0;i<points.length;i++)for(const p of remaining){
        if(Math.hypot(p.x-points[i].x,p.z-points[i].z)<20){points.push(p);remaining.delete(p);}
      }
      const x=points.reduce((v,p)=>v+p.x,0)/points.length,z=points.reduce((v,p)=>v+p.z,0)/points.length;
      const radius=Math.max(15,...points.map(p=>Math.hypot(p.x-x,p.z-z)+10));
      const near=zones.find(q=>Math.hypot(q.x-x,q.z-z)<q.radius+radius+12);
      if(near)continue;
      zones.push({id:zones.length,x,z,radius,yield:true,occupants:new Set()});
    }
  }
  function stopsFor(path,ground){
    const interval=2,samples=Math.ceil(path.len/interval),spacing=path.len/samples;
    const points=Array.from({length:samples},(_,i)=>sample(path,i*spacing)),stops=[];
    for(const zone of ground.zones){
      const inside=points.map(p=>(p.x-zone.x)**2+(p.z-zone.z)**2<zone.radius**2);
      for(let i=0;i<samples;i++){
        if(!inside[i]||inside[(i+samples-1)%samples])continue;
        let n=1;while(n<samples&&inside[(i+n)%samples])n++;
        if(n*spacing<10)continue;
        const s=mod((i-.5)*spacing,path.len),span=n*spacing,end=mod(s+span,path.len);
        const p=drivingPose(path,s),samplesInside=[];
        for(let q=-2;q<span+5;q+=2.5)samplesInside.push(drivingPose(path,mod(s+q,path.len)));
        stops.push({s,span,end,zone,axis:Math.abs(p.dz)>=Math.abs(p.dx)?0:1,samples:samplesInside,clashes:new Set()});
      }
    }return stops;
  }
  function wireConflicts(routes){
    const moves=routes.flatMap(r=>r.stops);
    for(let i=0;i<moves.length;i++)for(let j=i+1;j<moves.length;j++){
      const a=moves[i],b=moves[j];if(a.zone!==b.zone)continue;
      const firstA=a.samples[0],firstB=b.samples[0],lastA=a.samples.at(-1),lastB=b.samples.at(-1);
      // Traffic that follows exactly the same lane can discharge as a platoon.
      const parallel=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<1&&p.dx*q.dx+p.dz*q.dz>.97;
      if(parallel(firstA,firstB)&&parallel(lastA,lastB))continue;
      if(a.samples.some(p=>b.samples.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<3.5**2))){
        a.clashes.add(b);b.clashes.add(a);
      }
    }
  }
  // Dimensions include mirror pods, bumper edges and the maximum X/Z night scale.
  // They enclose the union of every vehicle LOD, including the wider coupe.
  function footprint(kind){
    const k=kinds[kind];return {hl:(k.l+.11)/.88,hw:(k.w+(kind===4||kind===5?.09:.265))/.88};
  }
  function vehiclesForRoute(path){
    const hulls=kinds.map((_,kind)=>footprint(kind)),allowed=kinds.map(()=>true);
    // Check full body overhang as well as wheel position at turns. Keep long
    // buses on circuits whose inner bends can accommodate the night-scale body.
    for(let s=0;s<path.len;s+=.4){
      const pose=drivingPose(path,s),largest=hulls[4];
      if(FutianRoadSections.vehicleClear(pose,largest.hw+.035,largest.hl+.035))continue;
      for(let i=0;i<hulls.length;i++)if(allowed[i]){
        const h=hulls[i];allowed[i]=FutianRoadSections.vehicleClear(pose,h.hw+.035,h.hl+.035);
      }
    }
    return allowed;
  }
  function overlap(a,p,b,q,margin=.045){
    const x=q.x-p.x,z=q.z-p.z;
    if(Math.abs(x)>a.hl+a.hw+b.hl+b.hw||Math.abs(z)>a.hl+a.hw+b.hl+b.hw)return false;
    const cos=Math.abs(p.dx*q.dx+p.dz*q.dz),sin=Math.abs(p.dx*q.dz-p.dz*q.dx);
    return Math.abs(x*p.dx+z*p.dz)<a.hl+b.hl*cos+b.hw*sin+margin&&
      Math.abs(x*p.dz-z*p.dx)<a.hw+b.hl*sin+b.hw*cos+margin&&
      Math.abs(x*q.dx+z*q.dz)<b.hl+a.hl*cos+a.hw*sin+margin&&
      Math.abs(x*q.dz-z*q.dx)<b.hw+a.hl*sin+a.hw*cos+margin;
  }
  function buildActors(geo,network,ground,rand){
    const cars=[],people=[],routes=[];
    const rows=[[4,'红荔路'],[-210,'福中一路'],[-430,'福中路'],[-650,'福中三路']],
      cols=[[-505,'彩田路'],[-249,'海田路'],[-6,'金田路']];
    const rectangles=[[0,1,1,2],[0,2,0,2],[1,3,1,2],[1,2,0,1]];
    const paints=['#95adb6','#414f5a','#416f79','#c0c8c6','#884b54','#486083','#a89782','#446668'];
    for(const [block,rect] of rectangles.entries())for(const direction of [0,1]){
      const [n,s,e,w]=rect,chain=blockCircuit(network,rows[n],rows[s],cols[e],cols[w],direction);
      if(!chain)continue;
      const path=lanePath(chain,(block+direction)%2),route={name:w===2?'金田路':rows[n][1],path,stops:[],cars:[],allowedTypes:vehiclesForRoute(path)};
      routes.push(route);
    }
    protectTurns(routes.map(route=>({path:route.path.surveyTurns})),ground.zones);
    for(const route of routes){
      const path=route.path;route.stops=stopsFor(path,ground);
      const count=Math.round(path.len/89);
      for(let i=0;i<count;i++){
        const r=rand(),preferred=r<.39?0:r<.55?1:r<.65?6:r<.84?2:r<.91?3:r<.965?5:4;
        const kind=route.allowedTypes[preferred]?preferred:route.allowedTypes.findIndex(Boolean);
        if(kind<0)continue;
        const desired=FutianPace.car,acceleration=2.10+rand()*.50;
        const dims=footprint(kind),progress=(i+rand()*.70)*path.len/count,pose=drivingPose(path,progress);
        // Start on open blocks and admit vehicles into controlled space on green.
        if(route.stops.some(m=>mod(progress-m.s+dims.hl+2,path.len)<m.span+2*dims.hl+4))continue;
        if(cars.some(c=>overlap(dims,pose,c,c.pose,2.5)))continue;
        const car={...dims,id:cars.length,kind,route,speed:desired,desired,acceleration,progress,pose,lease:null,mileage:0,wheelCurvature:0,wheelTravel:new Float64Array(4),wheelRadius:wheelRigs[kind].radius,wheelPhaseOffset:new Float64Array(4),
          paint:kind===1||kind===5?'#f5f7f4':kind===6?['#65a7a5','#88a8b0','#3e8c87'][i%3]:kind===4?'#b9c7bc':paints[cars.length%paints.length]};
        route.cars.push(car);cars.push(car);
      }
    }
    wireConflicts(routes);
    const walks=ground.walkCircuits,peopleGroups=[];
    const budgets={shopDoor:16,shopLink:52,roof:102,book:105,civicAxis:76,civic:92,youthFountain:27,youth:23,frontage:304,street:350};
    function populate(w,count) {
      const points=w.path.points,begin=people.length,range=w.path.len,speed=FutianPace.walk;
      const bounds=new T.Box3();
      for(const [x,z] of points)bounds.expandByPoint(new T.Vector3(x,w.y,z));
      bounds.expandByScalar(1.2);bounds.max.y=w.ceiling+2.2;
      // Offset the two flows into separate lanes. Permute phase *within* each
      // flow so alternate directions never mirror the same queue of visitors.
      const offset=rand(),reverseFirst=rand()<.5;
      for(let i=0;i<count;i++){
        const direction=(i%2===0)!==reverseFirst?1:-1;
        const lane=.13+rand()*.19,wait=w.art&&i%4!==3?4.8+rand()*4.2:0;
        const brake=wait?.85:0,travel=range/speed+brake,period=travel+wait;
        // One ordinary visitor near the start of each portrait lap makes the
        // drawing session discoverable; subsequent arrivals are asynchronous.
        const start=direction===1?offset:.38+offset;
        const phase=w.art&&i===0?.32+w.art[0]*.52:
          ((start+(Math.floor(i/2)+.12+rand()*.45)/Math.ceil(count/2))%1)*period;
        people.push({kind:Math.floor(rand()*coats.length),range,walk:w,lane,phase,speed,
          direction,brake,travel,wait,period,stopOffset:wait?[0,-1.1,1.25,-2.2,2.35][i%5]:0,step:rand()*TAU,height:.91+rand()*.16});
      }
      peopleGroups.push({begin,end:people.length,bounds});
    }
    for(const [sector,budget] of Object.entries(budgets)){
      const district=walks.filter(w=>w.sector===sector);
      const assigned=district.map(w=>w.art?12:1);
      // Populate longer laps more densely. The same number of residents as
      // before share these routes; the viewing visitors belong to that census.
      for(let left=budget-assigned.reduce((sum,n)=>sum+n,0);left>0;left--){
        let best=0;
        for(let i=1;i<district.length;i++)
          if(district[i].path.len/(assigned[i]+1)>district[best].path.len/(assigned[best]+1))best=i;
        assigned[best]++;
      }
      district.forEach((w,i)=>populate(w,assigned[i]));
    }
    // Family assignments use their own seed so the traffic routes and all
    // previously placed groups retain the same simulation start state.
    const familyRandom=seeded(4036132),reserved=new Set(),districts=new Map();
    for(const g of peopleGroups){
      const sector=people[g.begin].walk.sector||'roof';
      if(!districts.has(sector))districts.set(sector,[]);
      for(let i=g.begin;i<g.end;i++)districts.get(sector).push({p:people[i],g,order:familyRandom()});
    }
    let children=0,familyPairs=0;
    const quotas={youthFountain:10,youth:15,roof:25,book:20,shopLink:11,shopDoor:3,civicAxis:10,civic:7,frontage:13,street:12};
    for(const [sector,quota] of Object.entries(quotas)){
      let placed=0;
      const district=districts.get(sector)||[];
      for(const {p,g} of district.sort((a,b)=>a.order-b.order)){
        if(placed>=quota)break;
        if(reserved.has(p))continue;
        p.child=true;p.tint=raincoatTints[Math.floor(familyRandom()*raincoatTints.length)];
        p.height=.90+familyRandom()*.19;
        if(sector!=='shopDoor'&&placed%5!==4){
          let guardian=null,nearest=Infinity;
          for(let j=g.begin;j<g.end;j++){
            const a=people[j];if(a===p||a.child||reserved.has(a))continue;
            const d=Math.abs(a.phase-p.phase),dt=Math.min(d,p.period-d);
            if(dt<nearest){nearest=dt;guardian=a;}
          }
          if(guardian){
            guardian.familyLead=true;reserved.add(guardian);p.guardian=guardian;
            p.familyGap=Math.min(.62,.37+.50*guardian.lane);p.familyStagger=.10+familyRandom()*.13;familyPairs++;
          }
        }
        children++;placed++;
      }
    }
    return {cars,people,routes,peopleGroups,children,familyPairs};
  }
  function paintStopLines(scene,routes){
    const paint=new GroundBatch(),placed=[];
    for(const route of routes)for(const stop of route.stops){
      if(stop.zone.yield)continue;
      const p=drivingPose(route.path,stop.s);
      if(placed.some(q=>Math.abs((q.x-p.x)*p.dx+(q.z-p.z)*p.dz)<3.8&&
          Math.abs((q.x-p.x)*p.dz-(q.z-p.z)*p.dx)<1.7&&p.dx*q.dx+p.dz*q.dz>.92))continue;
      paint.bar(p,0,2.94,.38,.065);placed.push(p);
    }
    paint.finish(scene,'行车道停车线',pavingMaterial('#e6e8dc',true));
  }
  function trafficColour(t,axis){
    const phase=mod(t,48);
    if(axis===0)return phase<19?'green':phase<21.5?'amber':'red';
    return phase<24?'red':phase<43?'green':phase<45.5?'amber':'red';
  }
  function trafficController(cars,routes,signalGroups){
    const cellSize=19,grid=new Map(),key=(x,z)=>x*8192+z;
    function cellAt(p){return key(Math.floor(p.x/cellSize),Math.floor(p.z/cellSize));}
    for(const c of cars){
      c.cell=cellAt(c.pose);
      if(!grid.has(c.cell))grid.set(c.cell,new Set());grid.get(c.cell).add(c);
    }
    const neighbors=[];
    function nearby(p){
      neighbors.length=0;
      const x=Math.floor(p.x/cellSize),z=Math.floor(p.z/cellSize);
      for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
        const group=grid.get(key(i,j));if(group)for(const c of group)neighbors.push(c);
      }return neighbors;
    }
    function obstructedExit(c,m){
      const end=drivingPose(c.route.path,mod(m.end+c.hl+2,c.route.path.len));
      return nearby(end).some(other=>other!==c&&other.speed<1.8&&overlap(c,end,other,other.pose,1));
    }
    function measure(c,t){
      const p=c.pose,route=c.route,len=route.path.len;
      let available=Infinity,admission=null;
      for(const other of nearby(p)){
        if(other===c)continue;
        const q=other.pose,dot=p.dx*q.dx+p.dz*q.dz;
        if(dot<.76)continue;
        const x=q.x-p.x,z=q.z-p.z,along=p.dx*x+p.dz*z;
        if(along<=0||along>24||Math.abs(p.dx*z-p.dz*x)>Math.max(c.hw,other.hw)*1.4)continue;
        available=Math.min(available,along-c.hl-other.hl-1.9);
      }
      for(const m of route.stops){
        if(m===c.lease)continue;
        const distance=mod(m.s-c.progress,len)-c.hl;
        if(distance<-.12||distance>34)continue;
        const blocked=(!m.zone.yield&&trafficColour(t,m.axis)!=='green')||
          [...m.zone.occupants].some(other=>other.lease&&m.clashes.has(other.lease))||
          (distance<9&&obstructedExit(c,m));
        if(blocked)available=Math.min(available,distance-.32);else if(distance<2)admission=m;
      }
      return {available:Math.max(0,available),admission};
    }
    function substep(t,dt){
      // Current positions remain in the grid while each accepted move immediately
      // updates its cell. The next driver observes the accepted footprint.
      for(const c of cars){
        const p=c.pose,len=c.route.path.len,{available,admission}=measure(c,t);
        const path=c.route.path,turnSpeed=path.turnSpeeds[Math.floor(c.progress/path.speedSpacing)%path.turnSpeeds.length];
        const target=Math.min(c.desired,turnSpeed*(c.kind===4||c.kind===5?.92:1),Math.sqrt(6*available),available*1.20);
        c.speed+=clamp(target-c.speed,-6*dt,c.acceleration*dt);
        const travel=Math.min(available,Math.max(0,c.speed*dt));
        if(travel<.00002){c.speed=0;continue;}
        const next=mod(c.progress+travel,len),pose=drivingPose(c.route.path,next);
        const mid=drivingPose(c.route.path,mod(c.progress+travel*.5,len));
        if(nearby(pose).some(o=>o!==c&&(overlap(c,pose,o,o.pose)||overlap(c,mid,o,o.pose)))){
          c.speed=0;continue;
        }
        if(admission&&mod(admission.s-c.progress,len)-c.hl<=travel+.000001){
          c.lease=admission;admission.zone.occupants.add(c);
        }
        c.progress=next;c.pose=pose;c.mileage+=travel;
        const sector=next/path.speedSpacing,i=Math.floor(sector)%path.curvature.length;
        const k=mix(path.curvature[i],path.curvature[(i+1)%path.curvature.length],sector%1);
        const scale=FutianLayout.scale;
        FutianRoadWheels.advance(c,travel*scale,k/scale,wheelRigs[c.kind]);
        if(c.lease&&mod(c.progress+c.hl-c.lease.s,len)>c.lease.span+2*c.hl+1){
          c.lease.zone.occupants.delete(c);c.lease=null;
        }
        const cell=cellAt(pose);
        if(cell!==c.cell){
          const prev=grid.get(c.cell);prev.delete(c);if(!prev.size)grid.delete(c.cell);
          if(!grid.has(cell))grid.set(cell,new Set());grid.get(cell).add(c);c.cell=cell;
        }
      }
    }
    function step(t,dt){
      for(let axis=0;axis<2;axis++)for(const [colour,mesh] of Object.entries(signalGroups[axis]||{}))
        if(mesh)mesh.visible=colour===trafficColour(t,axis);
      const count=Math.ceil(dt/.04);
      for(let i=1;i<=count;i++)substep(t-dt+dt*i/count,dt/count);
    }return step;
  }
  window.makeMetricStreets=function(scene,kit,geo){
    const rand=seeded(71631),stamp={value:0},network=roadNetwork(geo),ground=groundModel(scene,geo,network);
    const {cars,people,routes,peopleGroups,children,familyPairs}=buildActors(geo,network,ground,rand);
    paintStopLines(scene,routes);
    const carMaterials={...vehicleMaterials(),...FutianTransitDesign.materials()},tram=FutianTransitDesign.makeTram(scene,transitKit),personMaterial=walkingMaterial(stamp);
    const carSets=kinds.map((k,i)=>{
      const data=vehicle(i),count=cars.filter(c=>c.kind===i).length;
      const out={};
      for(const [key,geometry] of Object.entries(data))out[key]=instanced(scene,geometry,carMaterials[key],count,k.name+' '+key);
      return out;
    });
    const distanceMat=distanceCarMaterial();
    const heroData=unpackConceptCar(),hero={},heroBudget=6;
    if(heroData)for(const key of ['shell','trim','lamp'])hero[key]=instanced(scene,heroData[key],carMaterials[key],heroBudget,'concept vehicle '+key);
    const carParts=carSets.map(set=>Object.values(set)),heroParts=Object.values(hero);
    const farCars=[false,true].map(bus=>instanced(scene,distantCar(bus),distanceMat,cars.length,bus?'distant buses':'distant cars'));
    function walkers(g,material,count,name){
      const stride=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
      stride.setUsage(T.DynamicDrawUsage);g.setAttribute('stride',stride);
      return instanced(scene,g,material,count,name);
    }
    const personSets=coats.map((_,kind)=>walkers(human(kind),personMaterial,people.filter(p=>!p.child&&p.kind===kind).length,'street pedestrians '+kind));
    const childMaterial=walkingMaterial(stamp,true);
    const childSets=[false,true].map(far=>walkers(childPedestrian(far),childMaterial,children,far?'儿童 · 远景雨衣':'儿童 · 连帽雨衣、短雨靴与小书包'));
    const farPersonGeom=distantPedestrian();
    farPersonGeom.setAttribute('stride',new T.InstancedBufferAttribute(new Float32Array(people.length*3),3).setUsage(T.DynamicDrawUsage));
    const farPeople=instanced(scene,farPersonGeom,personMaterial,people.length,'street pedestrians distant');
    const actorLight=window.FutianStreetActorLight=makeStreetActorLight(scene);
    for(const mesh of [...carParts.flat(),...heroParts,...farCars,...personSets,...childSets,farPeople])actorLight.bind(mesh);
    const roadWheels=FutianRoadWheels.create(scene,cars.length);
    const spray=makeTrafficSpray(scene,cars.length,stamp);
    for(const mesh of roadWheels.meshes)actorLight.bind(mesh);
    const farCounts=[0,0];
    const plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    const spread=instanced(scene,plane,new T.MeshBasicMaterial({map:lightTexture(),transparent:true,opacity:.52,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),cars.length*2,'moving headlight and taillight reflections');
    spread.renderOrder=2;
    const contact=instanced(scene,plane,new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,opacity:.58,depthWrite:false}),cars.length,'vehicle contact shadows');contact.renderOrder=1;
    const obj=new T.Object3D(),position=new T.Vector3(),proj=new T.Vector3(),projMatrix=new T.Matrix4();
    const counts=Array(kinds.length).fill(0),pCounts=Array(coats.length).fill(0);
    let prev=null,drawFrame=0;
    const trafficStep=trafficController(cars,routes,ground.signalGroups);
    function visibility(x,y,z,camera,far){
      if(!camera)return true;
      if((x-camera.position.x)**2+(y-camera.position.y)**2+(z-camera.position.z)**2>far*far)return false;
      const inv=camera.matrixWorldInverse.elements;
      if(inv[2]*x+inv[6]*y+inv[10]*z+inv[14]>2.4)return false;
      proj.set(x,y,z).applyMatrix4(projMatrix);
      return proj.z>-.99&&proj.z<1.01&&Math.abs(proj.x)<1.36&&Math.abs(proj.y)<1.55;
    }
    let actorScale=1,nightLights=true;
    function setNight(on,compression=.88){actorScale=on?1/compression:1;nightLights=on;actorLight.setNight(on);spread.visible=on&&spread.count>0;ground.aureoles.visible=on;ground.bridgeLights.visible=on;if(ground.fittings)ground.fittings.visible=on;ground.medians.setNight(on);ground.shelters.setNight(on,compression);}
    function place(x,y,z,Y,sx=1,sy=1,sz=1){
      obj.position.set(x,y,z);obj.rotation.set(0,Y,0);obj.scale.set(sx*actorScale,sy,sz*actorScale);obj.updateMatrix();return obj.matrix;
    }
    function personPose(p,t){
      if(p.guardian){
        const a=personPose(p.guardian,t),gap=p.familyGap,lag=p.familyStagger;
        // A child stays beside the guardian's feet while the adult turns to
        // the canvas. Rotating their position with the gaze would swing the
        // child around the adult during a stationary pause.
        return {...a,x:a.x+a.pathDZ*gap-a.pathDX*lag,z:a.z-a.pathDX*gap-a.pathDZ*lag};
      }
      if(p.familyLead&&p.poseTime===t)return p.familyPose;
      const pose=FutianWalkCircuits.pose(p,t);
      if(p.familyLead){p.poseTime=t;p.familyPose=pose;}
      return pose;
    }
    const pedestrianFrustum=new T.Frustum(),pedestrianProjection=new T.Matrix4();
    const crowdStats={poseEvaluations:0,rendered:0,near:0,far:0,childrenRendered:0,childNear:0,childFar:0};
    // A stable, distributed subset avoids popping on camera turns. Families
    // share a draw priority so a parent's umbrella never disappears alone.
    people.forEach((p,i)=>{p.drawRank=(Math.imul(i+1,2654435761)>>>0)/4294967296;});
    for(const p of people)if(p.guardian)p.drawRank=p.guardian.drawRank;
    function update(t,camera,quality=1){
      if(!Number.isFinite(t))t=0;
      const dt=prev===null?0:clamp(t-prev,0,.16);prev=t;stamp.value=t;
      if(camera){camera.updateMatrixWorld();projMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);}
      ground.trees.update(camera,quality);
      ground.medians.update(camera,quality);
      ground.shelters.update(camera,quality);
      trafficStep(t,dt);tram.update(t);
      // Pose and speed are committed together by the traffic controller.
      drawFrame++;roadWheels.begin();
      counts.fill(0);farCounts.fill(0);pCounts.fill(0);let glows=0,shadows=0,sprays=0,distantPeopleCount=0,heroCount=0,childNear=0,childFar=0;
      const low=typeof quality==='number'&&quality<.68,ultralow=quality<.5;
      const crowdShare=ultralow?.24:quality<.8?.72:1;
      if(crowdStats.share!==crowdShare){
        crowdStats.share=crowdShare;
        crowdStats.eligible=people.reduce((count,p)=>count+Number(p.drawRank<crowdShare),0);
      }
      const near=[];
      if(heroData&&camera)for(const v of cars){
        if(v.kind!==0)continue;
        const {x,z}=v.pose;
        const dist=position.set(x,1,z).distanceToSquared(camera.position);
        if(dist<(low?25:44)**2&&visibility(x,1,z,camera,44))near.push([v,dist]);
      }
      near.sort((a,b)=>a[1]-b[1]);const selected=new Set(near.slice(0,low?3:heroBudget).map(a=>a[0]));
      for(const v of cars){
        const {x,z,dx,dz}=v.pose;
        if(v.firstPerson)continue;
        if(!visibility(x,1,z,camera,low?365:555))continue;
        const yaw=Math.atan2(dx,dz),set=carSets[v.kind],car=kinds[v.kind];
        const distance=camera?position.set(x,.7,z).distanceToSquared(camera.position):0;
        v.pickFrame=drawFrame;
        const heroSelected=selected.has(v);
        const distant=!heroSelected&&distance>((v.kind===1||v.kind===5)?(low?47:83):(low?35:63))**2;
        roadWheels.put(v,heroSelected?heroWheelRig:wheelRigs[v.kind],wheelRigs[v.kind],distant,actorScale);
        if(heroSelected){
          const index=heroCount++,w=car.w*1.09,h=1.18;
          const matrix=place(x,.012,z,yaw,w,h,car.l);
          v.pickParts=hero;v.pickSlot=index;
          for(const part of heroParts)part.setMatrixAt(index,matrix);
          hero.shell.setColorAt(index,color(v.paint));
        }else if(distant){
          const lod=v.kind===4||v.kind===5?1:0,index=farCounts[lod]++;
          v.pickParts=farCars[lod];v.pickSlot=index;
          farCars[lod].setMatrixAt(index,place(x,.025,z,yaw,car.w,car.hh,car.l));
          farCars[lod].setColorAt(index,color(v.kind===1?'#89bfdf':v.kind===5?'#83c9c9':v.paint));
        }else{
          const index=counts[v.kind]++,matrix=place(x,.025,z,yaw);
          v.pickParts=set;v.pickSlot=index;
          for(const part of carParts[v.kind])part.setMatrixAt(index,matrix);
          set.shell.setColorAt(index,color(v.paint));
        }
        if(nightLights&&!low&&distance<50*50&&v.speed>2.6){
          const wetSpeed=Math.min(1.3,(v.speed-2.5)/7),fit=heroSelected?heroWheelRig:wheelRigs[v.kind];
          spray.setMatrixAt(sprays++,place(x+dx*fit.rear*actorScale,.031,z+dz*fit.rear*actorScale,yaw,fit.halfTrack,wetSpeed,wetSpeed));
        }
        if(distance>110*110)continue;
        contact.setMatrixAt(shadows++,place(x,.017,z,yaw,car.w*2.8,1,car.l*2.12));
        const frontLength=car.name==='electric bus'?8.8:6.3;
        const headD=(car.l+frontLength*.40)*actorScale;
        spread.setMatrixAt(glows,place(x+dx*headD,.018,z+dz*headD,yaw+Math.PI,car.w*2.8,1,frontLength));
        spread.setColorAt(glows++,color('#a8c6d4'));
        const rearD=(car.l+1.03)*actorScale;
        spread.setMatrixAt(glows,place(x-dx*rearD,.018,z-dz*rearD,yaw,car.w*2.35,1,3.4));
        spread.setColorAt(glows++,color(v.speed<1.1?'#ff3d36':'#c14a4a'));
      }
      crowdStats.poseEvaluations=0;
      if(camera){
        const radius=ultralow?65:quality<.8?105:147,detail=(ultralow?15:quality<.8?26:36)**2;
        pedestrianProjection.copy(projMatrix);const e=pedestrianProjection.elements;
        for(let i=0;i<4;i++){e[4*i]/=1.36;e[4*i+1]/=1.55;}
        pedestrianFrustum.setFromProjectionMatrix(pedestrianProjection);
        const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z;
        for(const each of peopleGroups){
          const {min,max}=each.bounds;
          const dx=Math.max(0,min.x-cx,cx-max.x),dy=Math.max(0,min.y-cy,cy-max.y),dz=Math.max(0,min.z-cz,cz-max.z);
          if(dx*dx+dy*dy+dz*dz>radius*radius||!pedestrianFrustum.intersectsBox(each.bounds))continue;
          for(let pi=each.begin;pi<each.end;pi++){
            const p=people[pi];if(p.firstPerson||p.drawRank>=crowdShare)continue;
            crowdStats.poseEvaluations++;
            const pose=personPose(p,t),{x,z}=pose;
            const floor=p.walk.civicDeck?(FutianCivicAccess.surfaceAt(x,z)??p.walk.y):p.walk.y,y=floor+(p.child?.62:.88);
            if(!visibility(x,y,z,camera,radius))continue;
            const isDistant=(x-cx)**2+(y-cy)**2+(z-cz)**2>detail;
            const i=p.child?(isDistant?childFar++:childNear++):isDistant?distantPeopleCount++:pCounts[p.kind]++;
            const mesh=p.child?childSets[Number(isDistant)]:isDistant?farPeople:personSets[p.kind];
            p.pickFrame=drawFrame;p.pickParts=mesh;p.pickSlot=i;
            // All walkers are upright. Write the known unit-heading basis into
            // the instance buffer directly; the other entries stay at identity.
            const matrix=mesh.instanceMatrix.array,n=i*16,scale=p.height*actorScale;
            matrix[n]=pose.dz*scale;matrix[n+2]=-pose.dx*scale;matrix[n+5]=p.height;
            matrix[n+8]=pose.dx*scale;matrix[n+10]=pose.dz*scale;
            matrix[n+12]=x;matrix[n+13]=floor;matrix[n+14]=z;
            mesh.geometry.attributes.stride.setXYZ(i,p.step,(p.child?8.58:6.25)*p.speed,pose.gait);
            if(p.child||isDistant)mesh.setColorAt(i,color(p.child?p.tint:coats[p.kind][5]));
          }
        }
      }
      crowdStats.childNear=childNear;crowdStats.childFar=childFar;crowdStats.childrenRendered=childNear+childFar;
      crowdStats.near=pCounts.reduce((a,b)=>a+b,0)+childNear;crowdStats.far=distantPeopleCount+childFar;crowdStats.rendered=crowdStats.near+crowdStats.far;
      for(let i=0;i<carParts.length;i++)for(const mesh of carParts[i])uploadInstances(mesh,counts[i]);
      for(let i=0;i<personSets.length;i++){
        uploadInstances(personSets[i],pCounts[i]);
      }
      for(let i=0;i<2;i++)uploadInstances(farCars[i],farCounts[i]);
      for(const m of heroParts)uploadInstances(m,heroCount);
      for(const m of roadWheels.meshes)uploadInstances(m,m.count);
      uploadInstances(farPeople,distantPeopleCount);
      uploadInstances(childSets[0],childNear);uploadInstances(childSets[1],childFar);
      uploadInstances(spray,sprays,nightLights);
      uploadInstances(spread,glows,nightLights);
      uploadInstances(contact,shadows);
    }
    update(0,null);
    let subject=null,followKey='taxi';
    function selectFollowVehicle(key){
      if(!Object.prototype.hasOwnProperty.call(FutianTransitDesign.modes,key))return false;
      if(key!==followKey){subject=null;followKey=key;}return true;
    }
    function followCar(reset=false){
      if(followKey==='tram')return tram.follow();
      const j=(geo.junctions||{}).hongli||{x:0,z:0},kind=followKey==='shuttle'?5:1;
      if(!subject||reset){
        const candidates=cars.filter(c=>c.kind===kind),local=candidates.filter(c=>c.route.name==='金田路');
        const score=c=>Math.hypot(c.pose.x-j.x,c.pose.z-(j.z-92))+(c.pose.dz>-.35?55:0)+(c.speed<1?20:0);
        subject=(local.length?local:candidates).reduce((best,c)=>!best||score(c)<score(best)?c:best,null);
      }
      return {...FutianTransitDesign.modes[followKey],key:followKey,y:.025,...(subject?.pose||{x:j.x,z:j.z,dx:0,dz:-1}),vehicleId:subject?.id};
    }
    const liveWalks=[...new Set(people.map(p=>p.walk))];
    const walkCircuits={count:liveWalks.length,shortestM:Math.round(Math.min(...liveWalks.map(w=>w.path.len))),longestM:Math.round(Math.max(...liveWalks.map(w=>w.path.len))),
      portraitRoutes:liveWalks.filter(w=>w.art).length,deckRoutes:liveWalks.filter(w=>w.civicDeck).length};
    const roadStats={walkCircuits,roads:network.roads.length,circuitCount:routes.length,cars:cars.length,people:people.length,children,adults:people.length-children,familyPairs,
      crossings:ground.crossings.length,lamps:ground.lampPositions.length,medians:ground.medians.stats,signals:ground.signals.length,walks:ground.walkingPaths.length,
      streetTrees:ground.realm.streetTrees.length,streetPlanters:ground.realm.planters.length,shopDoors:ground.realm.doors.length,doorVisitors:people.filter(p=>p.walk.kind==='shopDoor').length,walkSections:ground.streetWalks.stats,forecourtHosts:ground.realm.hosts,forecourtWalks:ground.realm.paths.length,forecourtPeople:people.filter(p=>p.walk.kind).length,
      districts:people.reduce((o,p)=>{const key=p.walk.sector||'roof';o[key]=(o[key]||0)+1;return o;},{}),crowd:crowdStats,
      inferredWalks:ground.inferredWalks,busStops:ground.busStops,trees:ground.trees.count,shelters:ground.shelters.stations.length};
    roadStats.transit={vehicleTypes:kinds.length+1,roadVehicleTypes:kinds.length,v13VehicleTypes:5,classicTaxis:cars.filter(c=>c.kind===6).length,taxis:cars.filter(c=>c.kind===1).length,shuttles:cars.filter(c=>c.kind===5).length,shuttlePassengers:6,tram:tram.stats};
    const mobility={geo,network,ground,people,routes,cars,tram,personPose,bodyMeshes:[...roadWheels.meshes,...carSets.flatMap(Object.values),...Object.values(hero),...farCars,...personSets,...childSets,farPeople],vehicleSizes:kinds,get drawFrame(){return drawFrame;},sample,pathFrom,closestPoint,signal:trafficColour};
    return {update,followCar,selectFollowVehicle,followModes:FutianTransitDesign.modes,setNight,carsCount:cars.length,peopleCount:people.length,childrenCount:children,roadStats,mobility};
  };
})();
