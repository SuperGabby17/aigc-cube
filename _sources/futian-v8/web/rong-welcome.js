// Bespoke raised-print class sign and uniformed lobby concierge, in metres.
(() => {
 'use strict';
 const T=THREE, TAU=2*Math.PI, V=(x,y,z)=>new T.Vector3(x,y,z);
 const floor=.15, host=[2.55,8.45], stand=[3.18,5.95], sheetWidth=.91,sheetHeight=1.29;
 const skin='#ce9a85', cheek='#d4a18d', lip='#a75d60', hair='#302621', black='#212a33';
 const serge='#343f50',shade='#283140',twill='#445265',silk='#ece9e1',scarf='#296e85';
 function sections(rows,count,adjust,openBottom=false){
  const xyz=[],index=[];
  rows.forEach(([y,x,z,w,d],row)=>{
   for(let i=0;i<count;i++){
    const angle=i*TAU/count,s=Math.sin(angle),c=Math.cos(angle);
    const at=[x+w*s,y,z+d*c];
    if(adjust)adjust(at,angle,row);
    xyz.push(...at);
   }
  });
  for(let j=1;j<rows.length;j++)for(let i=0;i<count;i++){
   const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count;index.push(a,b,b+count,a,b+count,a+count);
  }
  const k=(rows.length-1)*count;for(let i=1;i<count-1;i++){if(!openBottom)index.push(0,i+1,i);index.push(k,k+i,k+i+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(index);g.computeVertexNormals();return g;
 }
 const ball=new T.SphereGeometry(1,14,9),box=new T.BoxGeometry();
 function batch(material,parent){
  const pos=[],nor=[],colors=[],surface=[],ix=[];
  function add(g,hex,rough=.68,metal=0,p=[0,0,0],s=[1,1,1],r=[0,0,0]){
   const c=new T.Color(hex),q=Array.isArray(r)?new T.Quaternion().setFromEuler(new T.Euler(...r)):r;
   const m=new T.Matrix4().compose(V(...p),q,V(...s)),n=new T.Matrix3().getNormalMatrix(m),v=new T.Vector3();
   const start=pos.length/3,pa=g.attributes.position,na=g.attributes.normal;
   for(let i=0;i<pa.count;i++){
    v.fromBufferAttribute(pa,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(na,i).applyMatrix3(n).normalize();nor.push(v.x,v.y,v.z);
    colors.push(c.r,c.g,c.b);surface.push(rough,metal);
   }
   const tri=g.index?.array;if(tri)for(const id of tri)ix.push(start+id);else for(let i=0;i<pa.count;i++)ix.push(start+i);
  }
  function ell(p,s,color,rough=.68,metal=0,r=[0,0,0]){add(ball,color,rough,metal,p,s,r);}
  function slab(p,s,color,rough=.52,metal=.12){add(box,color,rough,metal,p,s);}
  function link(a,b,ra,rb,color,rough=.66,metal=0,n=12){
   const d=V(...b).sub(V(...a)),middle=V(...a).addScaledVector(d,.5);
   add(new T.CylinderGeometry(rb,ra,d.length(),n),color,rough,metal,middle.toArray(),[1,1,1],new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));
  }
  function shape(rows,c,rough=.7,metal=0,n=18){add(sections(rows,n),c,rough,metal);}
  function cloth(points,c,rough=.72){ // front-facing folded panels with a small return at the edge
   const v=points.flat(),g=new T.BufferGeometry(),faces=[];
   for(let i=1;i<points.length-1;i++)faces.push(0,i,i+1,0,i+1,i);
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));
   const norms=[];for(let i=0;i<points.length;i++)norms.push(0,.12,.993);
   g.setAttribute('normal',new T.Float32BufferAttribute(norms,3));g.setIndex(faces);add(g,c,rough);
  }
  return {add,ell,slab,shape,cloth,link,finish(name){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('welcomeFinish',new T.Float32BufferAttribute(surface,2));g.setIndex(ix);g.computeBoundingSphere();
   const m=new T.Mesh(g,material);m.name=name;parent.add(m);return m;
  }};
 }
 function clothLight(power){
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:1,roughness:1,envMapIntensity:.52});
  m.onBeforeCompile=s=>{
   s.uniforms.welcomeFill=power;s.vertexShader='attribute vec2 welcomeFinish;varying vec2 vWelcomeFinish;varying vec3 wLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWelcomeFinish=welcomeFinish;wLocal=position;');
   s.fragmentShader='varying vec2 vWelcomeFinish;varying vec3 wLocal;uniform float welcomeFill;\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    if(diffuseColor.b>diffuseColor.r*1.42&&vWelcomeFinish.x>.69){
      float twill=(wLocal.x+wLocal.y*.61+wLocal.z*.33)*1000.;
      diffuseColor.rgb*=1.+cos(twill)*.075*(1.-smoothstep(.75,3.14,fwidth(twill)));
    }
    if(diffuseColor.r<.07&&diffuseColor.r>diffuseColor.b*1.34&&vWelcomeFinish.x>.48){
      float across=atan(wLocal.x,wLocal.z+.011)*86.+sin(wLocal.y*14.0)*11.;
      diffuseColor.rgb*=1.+.19*sin(across)*(1.-smoothstep(.7,3.,fwidth(across)));
    }`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=vWelcomeFinish.x;')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=vWelcomeFinish.y;')
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec3 warmFixture=normalize(mat3(viewMatrix)*vec3(0.54,0.76,-0.34));
    float directWelcome=max(dot(normal,warmFixture),0.0);
    float skinBounce=step(.37,diffuseColor.r)*step(diffuseColor.b*1.61,diffuseColor.r);
    reflectedLight.indirectDiffuse += material.diffuseColor*welcomeFill*(vec3(.16,.17,.20)+vec3(.86,.68,.51)*directWelcome+skinBounce*vec3(.19,.13,.11)*(1.-directWelcome));
    `);
  };return m;
 }
 function poster(loaded){
  const c=document.createElement('canvas');c.width=768;c.height=1088;
  const p=c.getContext('2d'),paper=p.createLinearGradient(0,0,700,930);
  paper.addColorStop(0,'#131f3d');paper.addColorStop(.40,'#173968');paper.addColorStop(.76,'#18529b');paper.addColorStop(1,'#102549');
  p.fillStyle=paper;p.fillRect(0,0,768,1088);
  // Guilloché lines wind through the right margin like alternating opened pages.
  p.save();p.beginPath();p.rect(0,0,768,821);p.clip();
  for(let i=0;i<53;i++){
   const t=i/52;p.strokeStyle='rgba(122,211,255,'+(.18+.40*Math.pow(Math.sin(Math.PI*t),2))+')';p.lineWidth=i%7===0?2:1.25;
   p.beginPath();p.moveTo(545+205*t,-24);
   p.bezierCurveTo(490+212*t,191+49*t,870-255*t,285+40*t,736-119*t,421+37*t);
   p.bezierCurveTo(682-112*t,509+45*t,446+314*t,478+120*t,523+214*t,645+68*t);
   p.bezierCurveTo(536+202*t,699+87*t,835-28*t,703+90*t,835-88*t,863);p.stroke();
  }
  p.restore();
  FutianBrand.draw(p,'stack',54,31,245,118);
  const cn='"PingFang SC","Microsoft YaHei",sans-serif';
  p.fillStyle='#f4f5f5';p.font='600 84px '+cn;p.fillText('欢迎',508,128);
  p.font='600 55px '+cn;p.fillText('先锋学会 OPC 课程',54,220);
  p.fillStyle='#d6dfe0';p.fillRect(0,821,768,267);p.fillStyle='#152c40';p.font='600 52px '+cn;p.fillText('地点',56,901);
  p.font='bold 119px Georgia,serif';p.fillText('17',50,1031);
  p.font='600 63px '+cn;p.fillText('楼',198,1026);
  p.font='500 50px Georgia,serif';p.fillText('/ 17F',290,1024);
  p.lineWidth=8;p.beginPath();p.moveTo(661,1006);p.lineTo(661,910);p.moveTo(628,943);p.lineTo(661,910);p.lineTo(694,943);p.strokeStyle='#204968';p.stroke();
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  // Copy the supplied print at native resolution, including its white quiet zone.
  function loadQr(){
   const qr=new Image();
   qr.onload=()=>{p.drawImage(qr,106,248);tex.needsUpdate=true;loaded();};
   qr.src=window.LOCAL_TEXTURES?.['opc-wechat41.png']||'opc-wechat41.png';
  }
  return {map:tex,loadQr};
 }
 function arm(g,b,side,rest){
  const limb=new T.Group();g.add(limb);limb.position.set(side*.172,1.337,0);
  const sleeve=batch(b,limb);
  const elbow=rest?[side*.022,-.236,.033]:[side*.047,-.222,.033];
  sleeve.shape([[elbow[1],elbow[0],elbow[2],.047,.046],[-.151,side*.023,.021,.054,.057],[-.080,side*.018,.008,.055,.063],[-.028,side*.013,.002,.062,.066],[.006,side*.006,0,.063,.062],[.025,-side*.007,-.002,.055,.051],[.036,-side*.016,-.002,.035,.039],[.040,-side*.020,-.004,.013,.020]],serge,.77,0,20);
  sleeve.ell(elbow,[.05,.05,.048],shade);
  const wrist=rest?[side*-.128,-.365,.123]:[side*.108,-.369,.135];
  sleeve.link(elbow,wrist,.05,.037,serge);
  const distal=V(...wrist).sub(V(...elbow)).normalize(),w=V(...wrist);sleeve.link(w.toArray(),w.clone().addScaledVector(distal,.015).toArray(),.038,.033,silk);
  const palm=w.clone().addScaledVector(distal,.05);
  sleeve.ell(palm.toArray(),[.032,.046,.017],skin,.5,0,[.26,0,rest?-.53:-.30]);
  const tips=rest?[side*-.057,-.053,.010]:[side*.024,-.072,.022];
  for(let k=0;k<4;k++){
   const a=palm.clone().add(V((k-1.5)*.011,-.018,.002)),l=1-Math.abs(k-1)*.12,e=a.clone().addScaledVector(V(...tips),l);
   sleeve.link(a.toArray(),e.toArray(),.0065,.0045,cheek,.53,0,7);
   sleeve.ell(e.toArray(),[.0048,.0055,.004],cheek,.5);
  }
  sleeve.link(palm.clone().add(V(-side*.018,0,.005)).toArray(),palm.clone().add(V(-side*.037,-.032,.022)).toArray(),.009,.006,skin,.51,0,8);
  sleeve.finish(rest?'迎宾收臂及手套袖口':'引导手势及西装衣袖');return limb;
 }
 function person(g,material){
  const torso=batch(material,g);
  for(const s of [-1,1]){
   const x=s*.089,shift=s<0?.057:-.022;
   torso.shape([[.075,x,shift,.067,.059],[.12,x,shift,.068,.062],[.30,x+s*.002,shift-.008,.066,.068],[.478,x,shift-.015,.077,.077],[.519,x-s*.004,shift+.008,.077,.078],[.70,x-s*.011,shift*.52,.089,.083],[.875,x-s*.012,shift*.2,.090,.094],[.974,x-s*.016,0,.085,.079]],shade,.83,0,18);
   torso.shape([[.017,x,shift+.052,.054,.111],[.035,x,shift+.051,.063,.124],[.059,x,shift+.052,.064,.124],[.076,x,shift+.030,.061,.099],[.099,x,shift-.009,.051,.065],[.114,x,shift-.012,.047,.042]],'#262b32',.26,0,20);
   torso.ell([x,.018,shift-.035],[.046,.017,.038],black,.42);
  }
  torso.shape([[.83,0,-.002,.145,.095],[.904,0,.002,.166,.106],[.96,0,.003,.165,.101],[1.04,0,0,.141,.090]],shade);
  const jacket=[[.903,0,0,.166,.108],[.929,0,.001,.181,.115],[1.015,0,.002,.165,.113],[1.084,0,.001,.139,.097],[1.165,0,.003,.149,.106],[1.23,0,.010,.166,.122],[1.302,0,.007,.188,.107],[1.345,0,-.002,.195,.084],[1.375,0,-.004,.151,.078],[1.413,0,0,.068,.060]];
  torso.shape(jacket,serge,.77,0,28);
  function frontAt(rows,x,y){
   let k=1;while(k<rows.length-1&&rows[k][0]<y)k++;
   const a=rows[k-1],b=rows[k],s=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0]))),mix=i=>a[i]+(b[i]-a[i])*s;
   return mix(2)+mix(4)*Math.sqrt(Math.max(0,1-((x-mix(1))/mix(3))**2));
  }
  function lapel(rows,color,height){
   // Sample the cloth along its folded line so the collar remains on the
   // surface as the tailored jacket changes cross-section across the chest.
   for(let k=1;k<rows.length;k++){
    const [y0,x0,x1]=rows[k-1],[y1,x2,x3]=rows[k],pt=(x,y)=>[x,y,frontAt(jacket,x,y)+height];
    const n=3;for(let j=0;j<n;j++){const a=j/n,b=(j+1)/n;
     torso.cloth([pt(x0+a*(x1-x0),y0),pt(x0+b*(x1-x0),y0),pt(x2+b*(x3-x2),y1),pt(x2+a*(x3-x2),y1)],color);
    }
   }
  }
  torso.shape([[1.375,0,0,.051,.050],[1.430,0,.003,.053,.048],[1.487,0,.006,.052,.051]],skin,.54);
  lapel([[1.165,-.004,.004],[1.23,-.029,.029],[1.302,-.054,.054],[1.345,-.069,.069],[1.375,-.070,.070],[1.4,-.044,.044]],silk,.0032);
  for(const s of [-1,1]){
   lapel([[1.154,.005,.013],[1.23,.030,.074],[1.289,.052,.119],[1.302,.055,.103],[1.316,.058,.100],[1.325,.060,.129],[1.345,.067,.142],[1.375,.065,.104],[1.399,.042,.061]].map(([y,a,b])=>[y,s*a,s*b]),twill,.0037);
   torso.cloth([[s*.077,1.013,.100],[s*.155,1.045,.070],[s*.153,1.030,.076],[s*.082,.999,.106]],twill);
  }
  lapel([[1.366,-.025,.020],[1.375,-.049,.041],[1.391,-.055,.050],[1.401,-.040,.041]],scarf,.007);
  lapel([[1.300,.042,.054],[1.327,.029,.055],[1.345,.013,.043],[1.375,-.010,.015]],'#367684',.0072);
  torso.ell([.095,1.297,.103],[.033,.008,.0035],'#bdb5a1',.29,.52);
  for(let i=0;i<2;i++)torso.ell([.016,1.123-.065*i,.105],[.005,.006,.003],'#b19f78',.30,.58);
  torso.finish('定制制服、工牌及皮鞋');
  const head=new T.Group();head.position.set(0,1.46,.010);g.add(head);
  const f=batch(material,head);
  const faceRows=[[.002,0,.025,.028,.032],[.015,0,.024,.047,.049],[.040,0,.015,.062,.059],[.070,0,.007,.073,.072],[.105,0,.001,.079,.081],[.14,0,-.004,.084,.085],[.174,0,-.006,.078,.083],[.199,0,-.010,.057,.066],[.213,0,-.011,.024,.031]];
  const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
  function relief(x,y){
   return .012*gauss(x,y,0,.100,.012,.040)+.020*gauss(x,y,0,.078,.013,.010)
     +.005*gauss(Math.abs(x),y,.013,.076,.007,.006)
     +.0045*gauss(Math.abs(x),y,.043,.086,.022,.016)
     -.0055*gauss(Math.abs(x),y,.029,.105,.020,.012)
     +.004*gauss(x,y,0,.047,.031,.013)+.003*gauss(x,y,0,.019,.030,.009);
  }
  function faceZ(x,y){return frontAt(faceRows,x,y)+relief(x,y);}
  const skinRows=[];for(let i=1;i<faceRows.length;i++){
   const a=faceRows[i-1],b=faceRows[i],steps=Math.ceil((b[0]-a[0])/.006);
   for(let j=0;j<steps;j++)skinRows.push(a.map((v,k)=>v+(b[k]-v)*j/steps));
  }skinRows.push(faceRows.at(-1));
  f.add(sections(skinRows,56,(p,a)=>{p[2]+=relief(p[0],p[1])*Math.pow(Math.max(0,Math.cos(a)),3);}),skin,.55);
  const accent=(x,y,off=.0011)=>[x,y,faceZ(x,y)+off];
  function stroke(xy,color,radii){
   for(let i=1;i<xy.length;i++)f.link(accent(...xy[i-1]),accent(...xy[i]),radii[i-1],radii[i],color,.55,0,7);
  }
  for(const s of [-1,1]){
   f.ell([s*.076,.089,-.002],[.015,.023,.012],skin,.58);
   f.ell([s*.079,.091,.002],[.009,.013,.011],'#af766a',.58);
   f.ell([s*.079,.069,.002],[.005,.005,.005],'#d6ccad',.25,.55);
   // Eyes sit below the brow along the curve of the face, lids taper into the temples.
   const upper=[[.014,.104],[.020,.107],[.029,.109],[.037,.1085],[.045,.106],[.049,.1055]];
   const lower=[[.014,.104],[.020,.1025],[.029,.102],[.037,.1026],[.045,.104],[.049,.1055]];
   for(let j=1;j<upper.length;j++)f.cloth([upper[j-1],upper[j],lower[j],lower[j-1]].map(([x,y])=>accent(x*s,y,.0018)),'#e3d1c6',.52);
   f.ell(accent(s*.029,.1055,.0022),[.0045,.0037,.0015],'#4c3b31',.30);
   f.ell(accent(s*.028,.1067,.0034),[.0012,.0010,.0007],'#e2dad1',.3);
   stroke(upper.map(([x,y])=>[x*s,y,.002]),'#573d38',[.0006,.001,.0014,.0014,.0009,.0005]);
   stroke([[.013,.121],[.023,.1228],[.034,.124],[.044,.1238],[.053,.121]].map(([x,y])=>[x*s,y,.0014]),'#483930',[.0011,.0020,.0022,.0016,.0005]);
  }
  for(const s of [-1,1])f.ell(accent(s*.007,.073,.0002),[.0028,.0011,.0008],'#986f62',.6);
  const lipTop=[.047,.048,.050,.0478,.050,.048,.047],lipBottom=[.047,.044,.042,.0415,.042,.044,.047];
  for(let i=1;i<7;i++){const a=(i-4)*.006,b=(i-3)*.006;
   f.cloth([accent(a,lipTop[i-1]),accent(b,lipTop[i]),accent(b,lipBottom[i]),accent(a,lipBottom[i-1])],lip,.47);
  }
  stroke([[-.018,.047],[-.010,.0465],[0,.0463],[.010,.0465],[.018,.047]],'#a25959',[.0003,.0006,.0007,.0006,.0003]);
  const hairRows=[[.0,0,-.007,.085,.085],[.138,0,-.007,.087,.090],[.167,0,-.008,.084,.088],[.194,0,-.010,.071,.076],[.211,0,-.012,.045,.051],[.217,0,-.014,.013,.017]];
  const shell=sections(hairRows,38,(p,a,i)=>{
   const front=(Math.cos(a)+1)*.5;
   if(i===0){p[1]=.022+.14*Math.pow(front,2.85)+.008*Math.sin(a*2+.4)*front;p[2]-=.003;}
   if(i===1)p[1]+=.027*Math.pow(front,3);
   if(i===2)p[1]+=.008*Math.pow(front,3);
  },true);
  f.add(shell,hair,.54);
  f.ell([0,.066,-.093],[.057,.052,.063],hair,.52,0,[-.1,0,-.04]);
  for(let i=0;i<9;i++){const a=i*.62;
   f.link([Math.sin(a)*.052,.072+Math.cos(a)*.038,-.105],[Math.sin(a+.5)*.038,.067+Math.cos(a+.5)*.040,-.137],.003,.0018,'#41332d',.57,0,7);
  }
  f.finish('迎宾面部、发髻与耳饰');
  const welcomeArm=arm(g,material,-1,false);arm(g,material,1,true);
  return {head,welcomeArm};
 }
 function contact(g,x,z,w,h,map,opacity){
  const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,color:'#383333',opacity,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const a=new T.Mesh(new T.PlaneGeometry(w,h),m);a.rotation.x=-Math.PI/2;a.position.set(x,.003,z);g.add(a);a.renderOrder=1;
 }
 function build(layout,power,loaded){
  const material=clothLight(power),sign=new T.Group(),figure=new T.Group();
  layout.add(sign,figure);sign.position.set(stand[0],floor,stand[1]);sign.rotation.y=-2.74;
  figure.position.set(host[0],floor,host[1]);figure.rotation.y=-2.68;
  const s=batch(material,sign),back='#4e5557',silver='#cac0a5';
  s.slab([0,.040,0],[.96,.065,.435],back,.35,.65);
  s.slab([0,.075,0],[.91,.014,.396],silver,.27,.70);
  for(const side of [-1,1]){
   const x=side*.353;s.slab([x,.272,0],[.049,.41,.049],back,.29,.68);
   s.slab([x,.253,.027],[.021,.358,.008],silver,.25,.63);
  }
  s.slab([0,1.050,0],[.976,1.383,.069],back,.31,.61);
  for(const side of [-1,1]){
   s.slab([side*.474,1.05,.037],[.021,1.35,.018],silver,.27,.70);
   s.slab([0,1.05+side*.674,.037],[.947,.019,.018],silver,.27,.70);
   for(const y of [.398,1.702])s.ell([side*.472,y,.048],[.005,.005,.003],'#8f918c',.27,.73);
  }
  s.slab([0,1.758,.069],[.939,.026,.115],back,.31,.61);s.slab([0,1.739,.093],[.833,.008,.042],'#f4e2bf',.52,.12);
  s.finish('课程立牌、画灯和拉丝金属底座');
  const {map,loadQr}=poster(loaded),print=new T.MeshStandardMaterial({map,roughness:.79,metalness:0,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.36});
  const board=new T.Mesh(new T.PlaneGeometry(sheetWidth,sheetHeight),print);board.name='先锋学会 OPC 课程欢迎 · 地点 17 楼';board.position.set(0,1.05,.047);sign.add(board);
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=64;const cx=contactCanvas.getContext('2d'),grad=cx.createRadialGradient(32,32,1,32,32,32);
  grad.addColorStop(0,'rgba(0,0,0,.96)');grad.addColorStop(.34,'rgba(0,0,0,.61)');grad.addColorStop(.68,'rgba(0,0,0,.19)');grad.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=grad;cx.fillRect(0,0,64,64);const shadow=new T.CanvasTexture(contactCanvas);
  contact(sign,0,0,1.50,.80,shadow,.72);
  contact(figure,0,.05,.60,.48,shadow,.83);
  const actor=person(figure,material),parts=[];
  figure.traverse(node=>{if(node.isMesh&&node.material===material)parts.push(node);});
  return {...actor,board,print,parts,loadQr};
 }
 window.makeRongWelcome=function(scene,requestDraw,visibleAt){
  const root=new T.Group();root.name='荣超一层 · 课程迎宾';FutianRongPlan.align(root,true);scene.add(root);
  const power={value:1},stats={receptionists:1,signs:1,course:'先锋学会 OPC 课程',floor:17,visible:false,triangles:0,qrReady:false};
  let assets,alignedNight=true;const personParts=[];
  const ray=new T.Raycaster(),ndc=new T.Vector2(),hits=[];
  function pickCoursePoster(camera,x,y){
   if(!assets||!root.visible||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>1||Math.abs(y)>1)return false;
   ndc.set(x,y);ray.setFromCamera(ndc,camera);hits.length=0;
   // The board is front-sided. Only a ray through the printed rectangle needs a depth test.
   ray.intersectObject(assets.board,false,hits);
   return hits.length>0&&!!visibleAt?.(assets.board,x,y);
  }
  function prepare(){
   if(assets)return;
   assets=build(root,power,()=>{stats.qrReady=true;requestDraw?.();});
   personParts.push(...assets.parts);
   root.traverse(m=>{if(m.isMesh)stats.triangles+=m.geometry.index.count/3;});
  }
  return {root,stats,personParts,pickCoursePoster,prepare,update(t,camera,q,night=true){
   if(alignedNight!==night){FutianRongPlan.align(root,night);alignedNight=night;}
   const p=camera.position,dist=Math.hypot(p.x-root.position.x,p.z-root.position.z);
   root.visible=dist<72&&p.y<24;stats.visible=root.visible;if(!root.visible)return;
   if(!assets)prepare();
   if(assets.loadQr){assets.loadQr();assets.loadQr=null;}
   power.value=night?.86:.34;assets.print.emissiveIntensity=night?.36:.12;
   const phase=(t+1.6)%12,gesture=phase<3.1?Math.pow(Math.sin(Math.PI*phase/3.1),2):0;
   assets.head.rotation.set(gesture*.091+.009*Math.sin(t*.93),-.045+.033*Math.sin(t*.37),.018);
   assets.welcomeArm.rotation.set(-.035-.36*gesture,.016,.02-.23*gesture);
  }};
 };
})();
