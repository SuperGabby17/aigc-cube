// Vehicle designs interpreted for the Futian scene. The segregated F1 line is fictional.
// Shenzhen Metro: https://www.szmc.net/szmc_m/shentieyunying/youguidianche/gongsigaikuang1/
// Shenzhen Bus Group: https://www.szbus.com.cn/Busdynamicsdetails/173.html
(() => {
  'use strict';
  const T=window.THREE;
  const modes={
    taxi:{name:'深圳蓝白的士',width:1.92,length:4.62,height:1.89,camera:{side:4.7,back:6.7,lift:2.7,aimY:1.00}},
    shuttle:{name:'无人小巴',width:2.18,length:5.46,height:2.95,camera:{side:5.5,back:4.8,lift:2.35,aimY:1.28}},
    tram:{name:'深圳电车 · 福田概念线',width:2.65,length:36.6,height:3.52,camera:{side:24,back:20,lift:8.3,aimY:1.6}}
  };
  // Shared baked lettering. The markings remain attached to their vehicle in every direction.
  const panels={taxi:[0,0,255,74,'TAXI','#172a36','#a8ff77'],door:[0,76,345,52,'深圳出租','#eeeeeb','#114c9b'],
    plate:[350,76,225,52,'粤B·D2638','#78d288','#122e32'],busSide:[0,134,475,68,'无人驾驶  ·  ROBOBUS','#19434e','#d4f5e7'],
    shuttle:[0,207,483,74,'无人小巴  /  自 动 驾 驶','#0d1a1e','#ffd569'],tramSide:[0,286,523,57,'深圳电车  /  SHENZHEN TRAM','#edede4','#4b4537'],
    tram:[0,347,515,74,'F1  福田概念线','#0c1b25','#ffc157'],station:[0,427,675,75,'F1   福田概念线  /  体验专用','#183542','#e8f2e9'],
    cityBus:[613,130,400,63,'福田  ·  城市公交','#172621','#efb752']};
  let shared;
  function materials(){
    if(shared)return shared;
    const can=document.createElement('canvas');can.width=1024;can.height=512;
    const c=can.getContext('2d');c.textAlign='center';c.textBaseline='middle';
    for(const [key,p] of Object.entries(panels)){
      const [x,y,w,h,tx,bg,col]=p;c.fillStyle=bg;c.fillRect(x,y,w,h);c.fillStyle=col;
      c.font='750 '+Math.round(h*(key==='taxi'?.87:.68))+'px "PingFang SC","Microsoft YaHei",sans-serif';c.fillText(tx,x+w/2,y+h*.53,w*.945);
    }
    const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
    shared={
      decal:new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.51,metalness:.035,envMapIntensity:.46}),
      glass:new T.MeshStandardMaterial({color:0x9cb3b7,metalness:.19,roughness:.11,envMapIntensity:1.42,transparent:true,opacity:.41,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
    };
    // Printed door markings are opaque ink. Only destination displays and the
    // taxi roof lantern emit light when seen in the rain.
    shared.decal.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float legendGlow; varying float vLegendGlow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLegendGlow=legendGlow;');
      shader.fragmentShader='varying float vLegendGlow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vLegendGlow*diffuseColor.rgb;');
    };
    return shared;
  }
  class Markings {
    constructor(){this.pos=[];this.uv=[];this.light=[];}
    quad(key,a,b,c,d){
      const [x,y,w,h]=panels[key],u=(x+1)/1024,v=1-(y+h-1)/512,U=(x+w-1)/1024,V=1-(y+1)/512;
      const glow=['taxi','shuttle','tram','cityBus'].includes(key)?.92:0;
      this.light.push(glow,glow,glow,glow,glow,glow);
      this.pos.push(...a,...b,...c,...a,...c,...d);this.uv.push(u,v,U,v,U,V,u,v,U,V,u,V);
    }
    end(key,z,y,w,h,sign){this.quad(key,[-sign*w/2,y-h/2,z],[sign*w/2,y-h/2,z],[sign*w/2,y+h/2,z],[-sign*w/2,y+h/2,z]);}
    side(key,x,y,z,w,h,sign){this.quad(key,[x,y-h/2,z+sign*w/2],[x,y-h/2,z-sign*w/2],[x,y+h/2,z-sign*w/2],[x,y+h/2,z+sign*w/2]);}
    geom(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setAttribute('legendGlow',new T.Float32BufferAttribute(this.light,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}
  }
  // Rounded rectangular vehicle sections, local nose +Z. Body ends retain a real silhouette.
  function outline(y,w,l,cut=.19){return [[-w+cut,y,-l],[w-cut,y,-l],[w,y,-l+cut],[w,y,l-cut],[w-cut,y,l],[-w+cut,y,l],[-w,y,l-cut],[-w,y,-l+cut]];}
  function loft(g,rows,tints,top=true){
    for(let j=1;j<rows.length;j++)for(let i=0;i<8;i++){const n=(i+1)%8;g.quad(rows[j-1][i],rows[j][i],rows[j][n],rows[j-1][n],tints[j-1]);}
    for(const r of (top?[rows[0],rows.at(-1)]:[rows[0]]))for(let i=1;i<7;i++)g.tri(r[0],r[i],r[i+1],tints.at(-1));
  }
  function makeTaxiDetail(h,parts,config){
    const {cuboid,profile}=h,{w,l,hh}=config,{trim,lamp}=parts;const decal=new Markings();
    // Deep blue belt and white doors, scaled to the actual curvature of the E6-like MPV.
    const {sidePoint,belt}=config;
    for(const side of [-1,1]){
      const z=.48,y=belt(z)-.215;
      decal.side('door',sidePoint(z,y,side,.011)[0],y,z,.62,.117,side);
    }
    // A roof-following black plinth and rounded illuminated taxi lantern.
    const peak=hh+.057;
    cuboid(trim,0,peak+.015,-.14,.60,.03,.18,'#29343c');
    profile(trim,[[peak+.024,.330,.111,-.14],[peak+.071,.369,.119,-.14],
      [peak+.188,.337,.084,-.14],[peak+.202,.292,.058,-.14]],16,'#e6eae2');
    for(const side of [-1,1]){
      decal.end('taxi',-.14+side*.117,peak+.113,.55,.104,side);
      decal.end('plate',side*(l+.082),.434,.419,.117,side);
    }
    return decal.geom();
  }
  function makeBusMarks(w,l){
    const marks=new Markings();
    for(const e of [-1,1])marks.end('cityBus',e*(l-.077),2.57,1.46,.175,e);
    marks.side('cityBus',w-.011,2.61,l*.35,1.0,.119,1);
    return marks.geom();
  }
  function newShuttle(h){
    const {MeshData,cuboid:box,profile,tube}=h;
    const shell=new MeshData(),trim=new MeshData(),lamp=new MeshData(),glass=new MeshData(),decal=new Markings();
    const w=1.09,l=2.73,p=(y,a,b,c)=>outline(y,a,b,c);
    const rows=[p(.34,.91,2.39,.32),p(.47,1.04,2.60,.28),p(.84,w,l,.29),p(1.03,w,2.70,.27)];
    // Door skirt and lower wrap have real wheel openings, including when
    // the nearer steer axle turns towards the viewer.
    for(let j=1;j<rows.length;j++)for(let i=0;i<8;i++){
      if(j<3&&(i===2||i===6))continue;
      const n=(i+1)%8;
      shell.quad(rows[j-1][i],rows[j][i],rows[j][n],rows[j-1][n],['#204352','#16879a','#edf0e9'][j-1]);
    }
    box(trim,0,.36,0,1.64,.045,4.29,'#2c3e43');
    const columns=[-1,0,1];
    for(const az of [-1.65,1.65])for(let j=0;j<=12;j++)columns.push((az+.432*Math.cos(j*Math.PI/12))/(l-.29));
    columns.sort((a,b)=>a-b);
    const lower=u=>{
      const dz=Math.abs(Math.abs(u*(l-.29))-1.65);
      return dz>.432?.34:.381+Math.sqrt(Math.max(0,.432*.432-dz*dz));
    };
    const at=(u,y,side)=>{
      const j=y<=.47?0:1,frac=(y-rows[j][2][1])/(rows[j+1][2][1]-rows[j][2][1]);
      const x=rows[j][2][0]+frac*(rows[j+1][2][0]-rows[j][2][0]);
      const end=rows[j][3][2]+frac*(rows[j+1][3][2]-rows[j][3][2]);
      return [side*x,y,u*end];
    };
    for(let j=1;j<columns.length;j++)for(const side of [-1,1]){
      const a=columns[j-1],b=columns[j],ya=lower(a),yb=lower(b),ma=Math.max(ya,.47),mb=Math.max(yb,.47);
      shell.quad(at(a,ya,side),at(b,yb,side),at(b,mb,side),at(a,ma,side),'#204352');
      shell.quad(at(a,ma,side),at(b,mb,side),at(b,.84,side),at(a,.84,side),'#16879a');
    }
    // Separate open cabin and floor. No opaque slab behind its six real occupants.
    box(trim,0,.70,0,1.99,.075,5.03,'#385157');
    for(const s of [-1,1]){
      box(trim,s*.997,.87,0,.064,.34,4.78,'#88aaa8');
      box(trim,s*.971,1.01,0,.055,.042,4.81,'#d9d9bf');
      box(trim,0,.90,s*2.48,1.74,.38,.10,'#61908f');
    }
    for(const z of [-1.11,1.23]){tube(trim,[-.82,2.39,z],[.82,2.39,z],.027,.027,7,'#cbc1a2');}
    for(const side of [-1,1]){
      const x=side*.49;tube(trim,[x,2.28,-2.14],[x,2.28,2.14],.027,.027,7,'#b5a786');
      for(const z of [-1.17,-.20,1.07]){tube(trim,[x,2.30,z],[x,2.18,z],.009,.009,6,'#4b5651');
        tube(trim,[x,2.18,z],[x-.051,2.10,z],.013,.013,5,'#dbbf76');tube(trim,[x,2.18,z],[x+.051,2.10,z],.013,.013,5,'#dbbf76');
        tube(trim,[x-.051,2.10,z],[x+.051,2.10,z],.013,.013,5,'#dbbf76');}
    }
    tube(trim,[.89,.75,-.92],[.89,2.39,-.92],.023,.023,7,'#c9b27b');
    tube(trim,[.89,.75,.85],[.89,2.39,.85],.023,.023,7,'#c9b27b');
    loft(shell,[p(2.41,1.065,2.61,.29),p(2.55,w,2.58,.32),p(2.67,1.012,2.50,.35),p(2.71,.92,2.43,.34)],['#204753','#a8cecf','#e6f1ec']);
    for(const sign of [-1,1]){
      for(const longitudinal of [-1,1]){
        tube(trim,[sign*.86,1.01,longitudinal*2.68],[sign*.82,2.43,longitudinal*2.59],.064,.085,5,'#203940');
        tube(trim,[sign*1.078,1.01,longitudinal*2.39],[sign*1.057,2.43,longitudinal*2.33],.056,.062,5,'#203940');
        // Wheel arch trim, opaque black tyres, low-slung electric axle.
        for(let k=0;k<9;k++){
          const a=k*Math.PI/9,b=(k+1)*Math.PI/9,x=sign*1.096,z=longitudinal*1.65;
          trim.quad([x,.38+Math.sin(a)*.44,z+Math.cos(a)*.44],[x,.38+Math.sin(b)*.44,z+Math.cos(b)*.44],[x,.38+Math.sin(b)*.502,z+Math.cos(b)*.502],[x,.38+Math.sin(a)*.502,z+Math.cos(a)*.502],'#20343b');
        }
      }
      for(const zz of [-1.48,-.51,.39,1.43])box(trim,sign*1.06,1.716,zz,.045,1.46,.041,'#253b41');
      for(const z of [-1.65,1.65]){box(trim,sign*.73,1.005,z,.50,.34,.94,'#63888b');}
      for(const z of [-.49,.37])box(trim,sign*1.073,1.70,z,.040,1.37,.033,'#2d3b3a');
      for(const z of [-.20,.13])box(trim,sign*1.093,1.60,z,.026,.078,.049,'#7b9e9d');
      box(trim,sign*1.072,1.145,0,.030,.040,4.70,'#5c858b');
      box(trim,sign*1.067,2.34,0,.040,.09,4.66,'#274449');
      // Subtle transparent pane, backed by the actual open interior. Correct outward winding.
      const x=sign*1.071;glass.quad([x,1.055,sign*2.37],[x,1.055,-sign*2.37],[x,2.40,-sign*2.30],[x,2.40,sign*2.30],'#ffffff');
      box(lamp,sign*.79,2.355,0,.036,.023,4.32,'#fff2cc');
      for(const z of [-.49,.37])box(trim,sign*1.098,.73,z,.028,.53,.035,'#374c52');
      decal.side('busSide',sign*1.095,.924,0,1.72,.176,sign);
    }
    const shirts=['#ac694f','#498792','#7a658b','#b18444','#657b68','#ad7776'],skins=['#c99572','#dfb59a','#c69779','#a67860'];
    for(const [n,[side,z]] of [[-1,-1.66],[1,-1.45],[-1,-.44],[1,.55],[-1,1.27],[1,1.67]].entries()){
      const x=side*.57,coat=shirts[n],skin=skins[n%4],hair=['#262322','#4b3730','#292a2e','#453930','#695144','#352c2c'][n];
      box(trim,x,.882,z,.13,.28,.15,'#4c5b5d');box(trim,x,1.015,z,.47,.106,.50,'#316370');
      box(trim,x,1.232,z-.210,.44,.43,.071,'#558797');
      const pants=n%3===0?'#354454':n%3===1?'#4c4845':'#535e61';
      // Thigh, knee and shin form an actual seated pose seen through the low windows.
      for(const s of [-1,1]){
        const legX=x+s*.106;
        tube(trim,[legX,1.095,z-.03],[legX,1.035,z+.295],.100,.084,8,pants);
        tube(trim,[legX,1.035,z+.295],[legX,.783,z+.255],.079,.054,8,pants);
        profile(trim,[[.739,.064,.108,z+.315,legX],[.782,.065,.110,z+.317,legX],[.808,.048,.067,z+.28,legX]],8,n%2?'#2b2e33':'#b3b1a2');
      }
      profile(trim,[[1.063,.148,.125,z,x],[1.14,.163,.126,z+.002,x],[1.32,.159,.121,z-.018,x],
        [1.486,.195,.135,z-.038,x],[1.536,.161,.114,z-.041,x],[1.557,.095,.085,z-.032,x]],12,coat);
      const hx=x+(n%2?.030:-.021),hz=z-.016;
      profile(trim,[[1.532,.058,.061,hz,hx],[1.606,.061,.066,hz,hx]],10,skin);
      profile(trim,[[1.585,.040,.072,hz+.025,hx],[1.622,.077,.092,hz+.018,hx],[1.683,.101,.106,hz+.003,hx],
        [1.734,.110,.113,hz,hx],[1.784,.104,.114,hz-.003,hx],[1.835,.081,.099,hz-.008,hx],[1.852,.041,.060,hz-.008,hx]],12,skin);
      profile(trim,[[1.754,.107,.115,hz-.006,hx],[1.788,.112,.122,hz-.012,hx],[1.829,.094,.108,hz-.016,hx],[1.858,.069,.079,hz-.012,hx],[1.869,.027,.038,hz-.014,hx]],12,hair);
      if(n===1||n===3||n===5)profile(trim,[[1.59,.068,.074,hz-.073,hx],[1.70,.095,.078,hz-.085,hx],[1.80,.084,.073,hz-.071,hx]],10,hair);
      for(const side of [-1,1]){
        const ex=hx+side*.043;
        box(trim,ex,1.722,hz+.100,.023,.009,.009,'#3d3434');
        box(trim,ex,1.747,hz+.101,.036,.008,.009,hair);
        const elbow=[x+side*.187,1.265,z+.063],hand=[x+side*(n%2?.096:.137),1.206+(n===1?.101:0),z+.23];
        tube(trim,[x+side*.148,1.48,z-.028],elbow,.071,.054,8,coat);
        tube(trim,elbow,hand,.047,.036,8,n%2?coat:skin);
        profile(trim,[[hand[1]-.035,.035,.045,hand[2]+.02,hand[0]],[hand[1]+.025,.040,.054,hand[2],hand[0]]],8,skin);
      }
      const faceTip=[hx,1.672,hz+.128];
      trim.tri([hx-.021,1.668,hz+.098],faceTip,[hx,1.708,hz+.108],skin);
      trim.tri([hx+.020,1.668,hz+.098],[hx,1.708,hz+.108],faceTip,skin);
      box(trim,hx,1.643,hz+.098,.034,.006,.009,'#936e64');
      if(n===1||n===4){box(trim,x,1.274,z+.235,.104,.137,.016,'#23353a');box(lamp,x,1.277,z+.246,.082,.103,.004,'#92aca8');}
    }
    for(const e of [-1,1]){
      const z=e*2.68;
      glass.quad([-e*.79,1.03,z],[e*.79,1.03,z],[e*.80,2.42,e*2.59],[-e*.80,2.42,e*2.59],'#ffffff');
      box(trim,0,2.224,e*2.61,1.38,.25,.09,'#1e3034');decal.end('shuttle',e*2.67,2.223,1.29,.193,e);
      for(const s of [-1,1]){
        box(trim,s*.668,.813,e*2.711,.45,.122,.042,'#17404a');
        box(lamp,s*.674,.846,e*2.74,.360,.023,.012,e>0?'#e2ffff':'#fd6656');
        for(const shift of [-.067,.067])tube(lamp,[s*.668+shift,.804,e*2.734],[s*.668+shift,.804,e*2.742],.020,.021,8,e>0?'#edf8ed':'#f85343');
        box(trim,s*.855,2.61,e*2.38,.22,.13,.26,'#29434a');box(lamp,s*.855,2.66,e*2.4,.115,.038,.13,'#80d4d1');
      }
    }
    box(trim,0,2.72,-.08,1.0,.097,1.59,'#70898c');
    profile(trim,[[2.73,.16,.16,.78,0],[2.76,.19,.19,.78,0],[2.83,.16,.16,.78,0],[2.93,.134,.134,.78,0]],10,'#294147',(i,j)=>j===2?'#668e98':null);
    return {shell:shell.geom(),trim:trim.geom(),lamp:lamp.geom(),glass:glass.geom(),decal:decal.geom()};
  }
  function makeTram(scene,h){
    const {MeshData,cuboid:box,tube}=h,root=new T.Group(),train=new T.Group();scene.add(root);root.add(train);
    root.name='福田概念电车 · 南广场架空专用线';train.name='深圳电车 · 香槟金四节低地板列车';
    const shell=new MeshData(),body=new MeshData(),lit=new MeshData(),track=new MeshData(),stationLed=new MeshData(),marks=new Markings(),stationMarks=new Markings();
    const lineX=334,lo=-1262,hi=-1057,y=6.55,width=1.325;
    const solids=[];
    const solid=(x,z,w,d,lo,hi)=>solids.push({outer:[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],lo,hi});
    const real=(g,x,cy,z,w,hh,d,tint)=>box(g,x,cy,z,w,hh,d,tint);
    function makeMesh(parent,g,mat,name){const m=new T.Mesh(g,mat);m.name=name;parent.add(m);return m;}
    const ceramic=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.37,roughness:.30,envMapIntensity:1.35});
    const trimMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.31,roughness:.32,envMapIntensity:1.22});
    trimMat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float glaze; varying float vTramPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTramPane=glaze;');
      shader.fragmentShader='varying float vTramPane;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.51,.12,vTramPane);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(.17,.48,vTramPane);');
    };
    const wayMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.18,roughness:.65});
    const emissive=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
    // The two outer modules share opposite raked windscreens and matching streamlined noses.
    const axleCentres=[];
    const spans=[[-18.3,-9.35],[-8.85,-.25],[.25,8.85],[9.35,18.3]];
    for(let i=0;i<4;i++){
      const [a,b]=spans[i],nose=i===0?-1:i===3?1:0,center=(b+a)/2,L=b-a;
      const zs=[a,a+.45,a+1.15,a+2.15,b-2.15,b-1.15,b-.45,b];
      function section(z,s){
        const edge=nose?Math.max(0,1-(nose<0?z-a:b-z)/2.38):0;
        const x=(width-.47*edge**1.55)*s,roof=3.32-1.15*edge**1.7;
        return [[x*.92,.39+.15*edge,z],[x,.65+.12*edge,z],[x,.92+.055*edge,z],[x,1.33,z],[x*.985,roof-.29,z],[x*.96,roof-.12,z],[x*.78,roof,z],[0,roof+.038,z]];
      }
      for(let j=1;j<zs.length;j++)for(const s of [-1,1]){
        const A=section(zs[j-1],s),B=section(zs[j],s);
        ['#64665c','#c5b288','#f2f0e5','#213940','#665f4d','#d7bf84','#dfd7c5'].forEach((c,k)=>shell.quad(A[k],B[k],B[k+1],A[k+1],c));
        const p=A[3],q=B[3],pp=A[4],qq=B[4];
        const u=(x,y,t)=>[x[0]+(y[0]-x[0])*t+s*.004,x[1]+(y[1]-x[1])*t,x[2]];
        body.glaze=1;body.quad(u(p,pp,.21),u(q,qq,.21),u(q,qq,.89),u(p,pp,.89),'#435b64');body.glaze=0;
      }
      for(let zz=a+.58;zz<b-.18;zz+=1.02){
        if(nose&&Math.abs(zz-nose*18.3)<1.9)continue;
        for(const s of [-1,1])box(body,s*(width-.008),2.17,zz,.037,1.66,.075,'#697778');
      }
      for(const s of [-1,1]){
        const doors=nose?center-nose*.20:center+.48;
        for(const shift of [-.84,.84]){
          box(body,s*(width+.008),1.57,doors+shift,.034,2.22,.06,'#725f46');
        }
        box(body,s*(width+.020),1.60,doors,.026,2.26,.058,'#394b4d');
        box(body,s*(width+.019),.62,doors,.033,.048,1.64,'#564d3a');
        marks.side('tramSide',s*(width+.015),1.114,center+(nose?-nose:1)*2.30,2.23,.203,s);
        box(lit,s*(width-.078),3.032,center,.026,.028,L-3.06,'#ffe6aa');
      }
      box(body,0,3.335,center-.23,1.45,.22,L*.44,'#928e7c');
      for(let j=0;j<8;j++)box(body,0,3.464,center-1.22+j*.288,1.28,.039,.055,'#505a59');
      box(body,0,.40,center,2.35,.31,L-.8,'#373d3e');
      axleCentres.push(center-2.35,center+2.35);
      if(nose){
        const e=nose,zz=e*18.312;
        // A real inclined front glazing plane spans the inset shoulders of the cab.
        const corners=[[-.790,1.38,zz],[.790,1.38,zz],[.94,2.72,e*17.10],[-.94,2.72,e*17.10]];
        body.quad(...corners,'#172b36');
        body.glaze=1;body.quad([-.66,1.51,e*18.209],[.66,1.51,e*18.209],[.83,2.57,e*17.254],[-.83,2.57,e*17.254],'#526774');body.glaze=0;
        tube(body,[-.32,1.53,e*18.209],[.60,1.70,e*18.053],.018,.010,6,'#212e32');
        marks.end('tram',e*17.47,2.535,1.28,.188,e);
        const rr=section(zz,1),ll=section(zz,-1);
        for(let j=0;j<3;j++)shell.quad(ll[j],rr[j],rr[j+1],ll[j+1],['#6a6253','#d2b77b','#f2eedc'][j]);
        for(const s of [-1,1]){
          box(body,s*.59,1.037,e*18.304,.37,.128,.051,'#364141');
          for(let lens=0;lens<2;lens++){
            const x=s*(.52+.133*lens);tube(lit,[x,1.040,e*18.335],[x,1.040,e*18.346],.034,.032,8,'#fbf1da');
          }
          box(lit,s*.59,1.083,e*18.335,.325,.015,.019,'#dcece9');
        }
      }
    }
    // Three black flexible bellows joints with alternating rubber ribs.
    for(const c of [-9.10,0,9.10]){
      box(body,0,1.82,c,2.41,2.67,.56,'#272d2c');
      for(let i=-2;i<=2;i++){for(const s of [-1,1])box(body,s*1.215,1.83,c+i*.093,.037,2.63,.037,'#4d5049');
        box(body,0,3.18,c+i*.093,2.39,.03,.037,'#55574e');}
    }
    makeMesh(train,shell.geom(),ceramic,'四节低地板车身');makeMesh(train,body.geom(),trimMat,'车窗、门扇、铰接与转向架');
    makeMesh(train,lit.geom(),emissive,'车端灯和车厢灯');makeMesh(train,marks.geom(),materials().decal,'电车目的地与车身字样');
    const mid=(lo+hi)/2,span=hi-lo;
    // A single isolated physical track, no at-grade road crossings. Piers stand clear
    // of all mapped public paths; no construction underneath its 5.54m clear deck.
    solid(lineX,mid,4.22,span,5.59,6.55);
    real(track,lineX,5.95,mid,4.22,.72,span,'#777e7b');real(track,lineX,6.349,mid,3.46,.14,span,'#666c6b');
    for(const s of [-1,1]){
      real(track,lineX+s*.7175,6.501,mid,.069,.098,span,'#a8afa9');
      real(track,lineX+s*2.01,6.409,mid,.16,.30,span,'#858c87');
      const pieces=s>0?[[lo,hi]]:[[lo,lo+5.1],[lo+42.9,hi-42.9],[hi-5.1,hi]];
      for(const [a,b] of pieces){
        for(let z=a+.14;z<b;z+=3.5)real(track,lineX+s*2.02,6.91,z,.046,.95,.047,'#778684');
        real(track,lineX+s*2.02,7.35,(a+b)/2,.051,.053,b-a,'#acb5aa');
      }
    }
    for(let z=lo+.47;z<hi;z+=.78)real(track,lineX,6.438,z,2.19,.061,.207,'#727974');
    for(const z of [-1250,-1228,-1201,-1170,-1138,-1106,-1071]){
      solid(lineX,z,1.04,1.42,0,5.70);solid(lineX,z,3.24,1.12,5.30,5.62);
      real(track,lineX,2.85,z,1.04,5.7,1.42,'#909792');real(track,lineX,5.46,z,3.24,.32,1.12,'#767e76');
    }
    // The platform and lift tower connect each terminus with the square.
    for(const [station,sgn] of [[lo+24,1],[hi-24,-1]]){
      const x=lineX-3.17,len=37.8;
      solid(x,station,2.70,len,5.979,6.849);solid(x-.65,station,2.76,len-.42,9.317,9.50);
      real(track,x,6.414,station,2.70,.87,len,'#8a938d');
      real(track,x+.88,6.857,station,.235,.027,len-.40,'#dfc16f');
      real(track,x-1.10,7.49,station,.07,1.24,len,'#637775');
      real(track,x-.65,9.407,station,2.76,.18,len-.42,'#707e78');
      real(stationLed,x-.31,9.295,station,.072,.039,len-1.46,'#f5dfb0');
      for(const off of [-15,-5,5,15]){real(track,x-.97,8.12,station+off,.105,2.53,.15,'#536c69');}
      const ez=station+sgn*(len/2-1.65),ex=x-2.24;
      solid(ex,ez,2.8,3.16,0,8.58);
      real(track,ex,4.20,ez,2.60,8.40,2.95,'#527078');
      for(const s of [-1,1]){
        for(const t of [-1,1])real(track,ex+s*1.33,4.22,ez+t*1.50,.095,8.45,.095,'#92a290');
        real(track,ex,7.80,ez+s*1.50,2.60,.085,.085,'#9dad9e');
      }
      real(track,ex,8.49,ez,2.84,.17,3.17,'#93a298');
      real(track,ex+1.61,6.54,ez,.83,.53,2.86,'#889185');
      real(track,x,8.55,station+sgn*8,1.92,.45,.083,'#314840');
      stationMarks.end('station',station+sgn*8+.053,8.55,1.85,.32,1);stationMarks.end('station',station+sgn*8-.053,8.55,1.85,.32,-1);
    }
    makeMesh(root,track.geom(),wayMat,'独立专用路权 · 单线和站台');makeMesh(root,stationLed.geom(),emissive,'车站檐灯');
    makeMesh(root,stationMarks.geom(),materials().decal,'福田概念线路标识');
    const start=lo+24,end=hi-24,travel=end-start,dwell=5,run=30,period=2*(dwell+run),ramp=.24;
    const wheelsets=FutianRoadWheels.rail(train,axleCentres);
    let pose=null;
    function advance(t){
      const phase=((t+15.5)%period+period)%period,returning=phase>=run+dwell,leg=phase%(run+dwell);
      const u=Math.min(1,leg/run),q=u<ramp?u*u/(2*ramp):u>1-ramp?(1-ramp)-(1-u)**2/(2*ramp):u-ramp/2;
      const f=q/(1-ramp),z=returning?end-travel*f:start+travel*f;
      train.position.set(lineX,y,z);wheelsets.update(z,FutianLayout.scale);pose={...modes.tram,key:'tram',x:lineX,y,z,dx:0,dz:1,motionDx:0,motionDz:returning?-1:1,dwell:leg>=run};
    }
    advance(0);
    return {update:advance,follow:()=>pose,root,train,solids,stats:{name:'福田概念线',fictional:true,gauge:1.435,modules:4,trackLength:span,roadCrossings:0,trainLength:36.6,deckClearance:5.59,cycleSeconds:period,stops:2,centreX:lineX,stationCentres:[start,end]}};
  }
  window.FutianTransitDesign={modes,materials,newShuttle,makeTaxiDetail,makeBusMarks,makeTram};
})();
