/* Original toy-aircraft scene. Coordinates are nose / up / starboard. */
function buildFlight(canvas) {
  const T=Flight3D, pi=Math.PI, tau=2*pi, V=(x,y,z)=>new T.Vector3(x,y,z);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor(0x90c9d4,0);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(37,1,.06,105);
  scene.fog=new T.Fog(0xb8dce0,23,85);
  scene.add(new T.HemisphereLight(0xfffbeb,0xb8c9cc,2.15));
  const sun=new T.DirectionalLight(0xffead0,2.05);sun.position.set(5,9,6);scene.add(sun);
  const rim=new T.DirectionalLight(0xc6f4ff,1.1);rim.position.set(-4,3,-5);scene.add(rim);
  const ink=0x213f48,teal=0x16626b,deep=0x173d47,yellow=0xffb948,red=0xe85c3b,
    cream=0xffead0,white=0xfff4d9,gold=0xe59c41,tan=0xc67c40,brown=0x784122,hound=0xc48248;
  const plastic=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.045,side:T.DoubleSide});
  const sphere=new T.SphereGeometry(1,20,14),puff=new T.SphereGeometry(1,12,8),box=new T.BoxGeometry(1,1,1);
  const unitRod=new T.CylinderGeometry(1,1,1,12),vUp=V(0,1,0);
  const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
  function part(p,geom,x,y,z,a,b,c,tone){
    const m=new T.Mesh(geom,plastic);p.add(m);m.position.set(x,y,z);m.scale.set(a,b,c);m.userData.tone=tone;return m;
  }
  const oval=(p,x,y,z,a,b,c,color)=>part(p,sphere,x,y,z,a,b,c,color);
  const block=(p,x,y,z,a,b,c,color)=>part(p,box,x,y,z,a,b,c,color);
  const rod=(p,a,b,r,color)=>{
    const from=V(...a),to=V(...b),dir=to.clone().sub(from),m=part(p,unitRod,0,0,0,r,dir.length(),r,color);
    m.position.copy(from).lerp(to,.5);m.quaternion.setFromUnitVectors(vUp,dir.normalize());return m;
  };
  function ring(p,x,y,z,r,tube,col,axis='z'){
    const m=part(p,new T.TorusGeometry(r,tube,8,36),x,y,z,1,1,1,col);
    if(axis==='x')m.rotation.y=pi/2;if(axis==='y')m.rotation.x=pi/2;return m;
  }
  // Static pieces sharing a moving parent blend into a single indexed draw.
  function bake(g){
    const geo=new T.BufferGeometry(),pos=[],normal=[],color=[],index=[];
    for(const m of [...g.children]){
      if(m.isGroup){bake(m);continue}
      if(m.userData.tone===undefined)continue;
      m.updateMatrix();const copy=m.geometry.clone().applyMatrix4(m.matrix),offset=pos.length/3;
      const p=copy.attributes.position,n=copy.attributes.normal,t=new T.Color(m.userData.tone),tint=copy.attributes.color;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i));
        if(tint)color.push(tint.getX(i)*t.r,tint.getY(i)*t.g,tint.getZ(i)*t.b);
        else color.push(t.r,t.g,t.b);
      }
      for(let i=0;i<(copy.index?.count??p.count);i++)index.push(offset+(copy.index?copy.index.getX(i):i));
      g.remove(m);copy.dispose();
    }
    if(!index.length)return;
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
    geo.setIndex(index);geo.computeBoundingSphere();g.add(new T.Mesh(geo,plastic));
  }
  function roundel(p,x,y,z,size){
    oval(p,x,y,z,size,.022,size,deep);oval(p,x,y+.012,z,size*.74,.021,size*.74,white);oval(p,x,y+.021,z,size*.43,.02,size*.43,red);
  }
  const craft=group(scene);
  oval(craft,-.12,0,0,2.03,.46,.46,teal);
  oval(craft,.76,.06,0,.87,.49,.48,teal);
  oval(craft,1.49,.055,0,.42,.465,.465,yellow);
  ring(craft,1.56,.055,0,.439,.026,gold,'x');
  oval(craft,1.83,.055,0,.19,.26,.26,deep);
  const prop=group(craft,1.99,.055,0);
  for(const side of [-1,1]){
    const blade=oval(prop,0,side*.48,0,.052,.53,.104,brown);blade.rotation.x=-.18;
    oval(prop,0,side*.88,-side*.065,.055,.107,.078,cream);
  }
  oval(prop,.07,0,0,.13,.125,.125,yellow);
  oval(craft,-1.77,.17,0,.54,.075,.95,yellow);
  oval(craft,-1.72,.48,0,.48,.61,.075,red);
  for(const z of [-.077,.077])oval(craft,-1.73,.62,z,.21,.21,.018,white);
  function wing(baseY,span,x){
    // A cambered airfoil with a narrow cream stripe and vermilion tips.
    const stops=[-1,-.97,-.89,-.84,-.80,-.69,0,.69,.80,.84,.89,.97,1];
    for(let j=1;j<stops.length;j++){
      const points=[],faces=[],n=20;
      for(const v of [stops[j-1],stops[j]]){
        const f=Math.abs(v),w=f>.97?.25:f>.89?.77:f>.80?.93:1;
        for(let k=0;k<n;k++){
          const a=tau*k/n;points.push(x+.60*w*Math.cos(a)-.12*f*f,baseY+.07*w*Math.sin(a)+.045*f*f,span*v);
        }
      }
      for(let k=0;k<n;k++){const l=(k+1)%n;faces.push(k,l,n+k,l,n+l,n+k)}
      if(j===1||j===stops.length-1){const start=j===1?0:n;for(let k=1;k<n-1;k++)faces.push(start,start+k,start+k+1)}
      const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(points,3));geom.setIndex(faces);geom.computeVertexNormals();
      const norm=Math.abs((stops[j]+stops[j-1])/2);part(craft,geom,0,0,0,1,1,1,norm>.89?red:norm>.80&&norm<.84?white:yellow);
    }
  }
  wing(-.18,3.02,.02);wing(1.04,3.37,.18);
  for(const side of [-1,1]){
    roundel(craft,.12,1.132,side*2.30,.30);
    for(const spread of [-1,1]){
      rod(craft,[.05,-.14,side*2.12],[.18+spread*.42,1.04,side*2.28],.038,deep);
      rod(craft,[.04,.20,side*.28],[.20+spread*.37,1.01,side*.69],.027,ink);
    }
    rod(craft,[-.32,-.13,side*.65],[.55,1.04,side*2.28],.012,cream);
    rod(craft,[-.30,-.11,side*.29],[.46,-.73,side*.52],.047,deep);
    rod(craft,[.75,-.17,side*.22],[.46,-.73,side*.52],.035,deep);
    ring(craft,.46,-.73,side*.55,.214,.069,ink);
    oval(craft,.46,-.73,side*.55,.155,.155,.06,gold);
    oval(craft,.46,-.73,side*.608,.065,.065,.028,cream);
  }
  // The pilot has a peach face mask, round ears and a gold circlet.
  const pilot=group(craft,-.75,.33,0);pilot.scale.setScalar(1.08);
  oval(pilot,0,0,0,.37,.16,.29,brown);oval(pilot,.02,.19,0,.215,.29,.22,yellow);
  oval(pilot,.02,.48,0,.255,.265,.244,brown);
  for(const side of [-1,1]){
    oval(pilot,.01,.47,side*.247,.101,.11,.052,tan);
    oval(pilot,.15,.48,side*.08,.148,.139,.117,cream);
    oval(pilot,.264,.505,side*.094,.035,.040,.029,ink);
  }
  oval(pilot,.226,.403,0,.129,.079,.116,tan);
  ring(pilot,.014,.608,0,.222,.026,yellow,'y');
  oval(pilot,.219,.605,0,.052,.048,.062,yellow);
  for(const z of [-.074,.074]){
    const lens=ring(pilot,.193,.595,z,.070,.014,gold,'x');
    oval(pilot,.194,.595,z,.014,.052,.054,deep);
  }
  oval(pilot,.01,.29,0,.190,.056,.170,red);
  rod(pilot,[-.16,.03,-.14],[-.24,.67,-.17],.020,gold);
  // The bicycle runs along the upper starboard wing.
  const bike=group(craft,.13,1.12,1.66),wheels=[];
  for(const x of [-.45,.45]){
    const wheel=group(bike,x,.277,0);wheels.push(wheel);
    ring(wheel,0,0,0,.253,.024,deep);ring(wheel,0,0,0,.229,.012,white);
    for(let k=0;k<6;k++){const a=k*pi/6,dx=.228*Math.cos(a),dy=.228*Math.sin(a);rod(wheel,[-dx,-dy,0],[dx,dy,0],.0065,ink)}
    oval(wheel,0,0,0,.033,.033,.049,gold);
  }
  for(const [a,b] of [[[-.45,.277,0],[-.03,.28,0]],[[-.45,.277,0],[-.16,.60,0]],[[-.16,.60,0],[-.03,.28,0]],[[-.16,.60,0],[.28,.62,0]],[[-.03,.28,0],[.28,.62,0]],[[.45,.277,0],[.28,.62,0]]])rod(bike,a,b,.023,red);
  rod(bike,[.28,.62,0],[.26,.75,0],.017,ink);rod(bike,[.26,.75,-.13],[.26,.75,.13],.019,ink);
  oval(bike,-.16,.653,0,.122,.039,.078,brown);
  // Floppy hound ears, a white blaze, whisker spots and a moving lower jaw.
  const rider=group(bike,-.14,.69,0);
  oval(rider,0,.21,0,.255,.34,.215,cream);
  oval(rider,-.077,.22,0,.191,.22,.212,hound);
  oval(rider,.019,.435,0,.215,.081,.214,teal);
  const scarf=group(rider,-.16,.44,0);scarf.rotation.y=-.56;
  oval(scarf,-.138,.020,0,.186,.040,.062,teal);
  oval(rider,.21,.383,0,.024,.059,.046,gold);
  const tail=group(rider,-.20,.092,-.025);
  oval(tail,-.12,.09,0,.18,.063,.062,hound).rotation.z=-.48;
  oval(tail,-.249,.154,0,.073,.051,.051,cream);
  const head=group(rider,.08,.63,0);
  oval(head,-.005,.072,0,.312,.305,.297,hound);
  oval(head,.214,.118,0,.114,.201,.085,cream);
  const jaw=group(head,.185,-.04,0);
  oval(jaw,.119,0,0,.132,.065,.144,brown);oval(jaw,.177,.015,.018,.087,.029,.087,0xe98a82);
  oval(head,.262,.003,0,.176,.112,.181,cream);
  oval(head,.402,.057,0,.078,.072,.098,deep);
  oval(head,.46,.087,.026,.012,.009,.024,0xc9d9d3);
  const ears=[],eyes=[];
  for(const side of [-1,1]){
    const ear=group(head,-.111,.195,side*.236);ears.push(ear);
    oval(ear,-.052,-.157,side*.064,.149,.268,.086,brown).rotation.z=-.21;
    const eye=group(head,.204,.174,side*.169);eyes.push(eye);
    oval(eye,0,0,0,.076,.081,.066,white);
    oval(eye,.041,.002,side*.020,.045,.061,.046,ink);
    oval(eye,.068,.027,side*.036,.014,.016,.013,0xffffff);
    oval(head,.170,.262,side*.165,.072,.027,.050,brown);
    for(const [xx,yy] of [[.278,-.006],[.318,-.018],[.295,-.042]])oval(head,xx,yy,side*.164,.008,.008,.009,brown);
  }
  const legs=[],cranks=[];
  for(const sign of [-1,1]){
    const pivot=group(bike,-.04,.312,sign*.128);cranks.push(pivot);
    rod(pivot,[0,0,0],[0,-.10,0],.011,ink);rod(pivot,[0,-.10,0],[0,-.10,sign*.072],.015,deep);
  }
  for(const side of [-1,1]){
    const leg=group(bike,-.16,.66,side*.141),shin=group(bike,0,0,side*.151),paw=group(bike,0,0,side*.160);
    legs.push({leg,shin,paw});
    oval(leg,0,-.11,0,.082,.14,.064,hound);oval(shin,0,-.11,0,.065,.14,.057,cream);oval(paw,.021,0,0,.087,.052,.064,cream);
  }
  // Cross-sections run continuously from the shoulder through the bent wrist
  // into the palm. Each section gives its centre, two radii and fur colour.
  function forepaw(sections,acrossPalm,sides=16){
    const points=[],colors=[],faces=[];
    const centers=sections.map(([x,y,z])=>V(x,y,z));
    const across=V(...acrossPalm);
    for(let row=0;row<sections.length;row++){
      const j=sections.length-1-row;
      const center=centers[j],section=sections[j],tint=new T.Color(section[5]);
      const tangent=centers[Math.max(j-1,0)].clone()
        .sub(centers[Math.min(j+1,centers.length-1)]).normalize();
      // Transport the palm-width axis along the bend so the wrist cannot twist.
      across.addScaledVector(tangent,-across.dot(tangent)).normalize();
      const depth=tangent.clone().cross(across);
      for(let k=0;k<sides;k++){
        const a=tau*k/sides,point=center.clone()
          .addScaledVector(across,section[3]*Math.cos(a))
          .addScaledVector(depth,section[4]*Math.sin(a));
        points.push(point.x,point.y,point.z);colors.push(tint.r,tint.g,tint.b);
        if(row){
          const prev=(row-1)*sides+k,next=(row-1)*sides+(k+1)%sides;
          faces.push(prev,next,prev+sides,next,next+sides,prev+sides);
        }
      }
    }
    const end=(centers.length-1)*sides;
    for(let i=1;i<sides-1;i++)faces.push(0,i+1,i,end,end+i,end+i+1);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    part(rider,geometry,0,0,0,1,1,1,0xffffff);
  }
  // Sweep one continuous bend into the forearm. The width peaks at the
  // outside of the elbow and eases back to the narrower wrist.
  const elbow=[];
  const bendStart=V(-.325,.300,-.030),upperTangent=V(-.515,.254,.088);
  const lowerTangent=V(-.673,.321,.250),bendEnd=V(-.626,.587,.180);
  for(let i=0;i<=20;i++){
    const t=i/20,u=1-t;
    const p=bendStart.clone().multiplyScalar(u*u*u)
      .addScaledVector(upperTangent,3*u*u*t).addScaledVector(lowerTangent,3*u*t*t)
      .addScaledVector(bendEnd,t*t*t);
    const fullness=Math.sin(pi*t)**2;
    elbow.push([p.x,p.y,p.z,.090*u+.071*t+.017*fullness,
      .088*u+.073*t+.017*fullness,hound]);
  }
  // The shoulder, bend, wrist and palm share the same rings and normals.
  forepaw([
    [-.035,.315,-.120,.058,.066,hound],[-.125,.336,-.139,.108,.109,hound],
    [-.218,.324,-.094,.105,.100,hound],[-.272,.313,-.062,.097,.094,hound],
    ...elbow,[-.615,.644,.163,.066,.070,hound],[-.606,.688,.145,.062,.066,hound],
    [-.598,.728,.130,.060,.064,0xd79b66],
    [-.595,.761,.120,.061,.061,0xf2d0a5],[-.596,.800,.132,.065,.064,cream],
    [-.600,.837,.152,.077,.070,cream],[-.603,.863,.182,.094,.068,cream],
    [-.597,.880,.214,.107,.060,cream],[-.587,.889,.247,.108,.048,cream],
    [-.578,.893,.271,.086,.037,cream],[-.572,.894,.288,.045,.028,cream]
  ],[Math.cos(.20),0,-Math.sin(.20)],24);
  // Four rounded digits fan out towards the rim, with pads on the contact side.
  const trayPalm=group(rider,-.587,.895,.243);
  trayPalm.rotation.y=.20;
  oval(trayPalm,0,.028,.014,.091,.031,.075,0xdba985);
  for(let i=0;i<4;i++){
    const offset=(i-1.5)*.054,outer=Math.abs(i-1.5),reach=.108-.023*outer;
    const digit=group(trayPalm,offset,-.002,reach);
    digit.rotation.y=offset*2.0;digit.rotation.x=-.28;
    oval(digit,0,0,0,.037,.048,.080,cream);
    oval(digit,0,.032,.031,.024,.016,.040,0xe5b797);
  }
  // The other forepaw folds over the bicycle grip.
  forepaw([
    [.022,.328,.121,.060,.062,hound],[.082,.332,.159,.088,.091,hound],
    [.153,.290,.180,.083,.078,hound],[.204,.236,.190,.072,.071,hound],
    [.239,.203,.190,.069,.069,hound],[.291,.179,.184,.060,.062,hound],
    [.322,.163,.177,.055,.056,0xdfad7e],[.347,.148,.167,.058,.057,cream],
    [.373,.128,.151,.070,.061,cream],[.396,.110,.137,.068,.052,cream],
    [.409,.102,.134,.050,.040,cream]
  ],[0,0,1]);
  for(let i=0;i<4;i++){
    const offset=(i-1.5)*.032;
    oval(rider,.423-Math.abs(offset)*.18,.081,.135+offset,.033,.047,.026,cream).rotation.z=.28;
  }
  // Both toys share the tray's moving frame, but can land independently.
  const rack=group(rider,-.54,.97,.11);
  oval(rack,0,-.003,0,.405,.040,.284,red);
  oval(rack,0,.020,0,.395,.023,.276,gold);
  oval(rack,0,.035,0,.36,.016,.246,cream);
  const bear=group(rack,0,.053,0);bear.scale.setScalar(1.16);
  oval(bear,0,.209,0,.26,.207,.175,white);
  oval(bear,.186,.333,0,.162,.156,.140,white);oval(bear,.322,.306,0,.096,.073,.10,cream);
  oval(bear,.397,.331,0,.038,.032,.057,ink);
  for(const k of [-1,1]){
    oval(bear,.13,.445,k*.090,.052,.053,.033,white);
    oval(bear,.275,.369,k*.092,.024,.026,.022,ink);
    for(const x of [-.15,.13])oval(bear,x,.066,k*.105,.080,.089,.059,white);
  }
  const king=group(rack);
  king.scale.setScalar(1.16);
  oval(king,0,.13,0,.122,.168,.112,deep);oval(king,.016,.334,0,.107,.114,.10,tan);
  for(const z of [-.055,.055])oval(king,.097,.349,z,.015,.016,.012,ink);
  oval(king,.094,.26,0,.050,.063,.054,ink);
  block(king,0,.451,0,.259,.034,.20,ink);block(king,0,.429,0,.185,.041,.143,gold);
  for(let k=0;k<4;k++){const z=-.078+.052*k;rod(king,[.115,.448,z],[.115,.382,z],.006,gold)}
  for(const z of [-.104,.104]){
    oval(king,-.026,.171,z,.050,.091,.048,red);
    oval(king,.05,.055,z,.081,.047,.047,ink);
  }
  oval(king,.056,.14,0,.087,.032,.11,gold);
  // Candy orbit, alternating round sweets and actual five-pointed stars.
  const sweets=group(craft,.06,2.26,1.63);
  const star=new T.Shape();
  for(let k=0;k<10;k++){const a=pi/2+k*pi/5,r=k%2?.051:.108;if(!k)star.moveTo(r*Math.cos(a),r*Math.sin(a));else star.lineTo(r*Math.cos(a),r*Math.sin(a))}
  star.closePath();const starGeom=new T.ExtrudeGeometry(star,{depth:.024,bevelEnabled:false});
  const candyColors=[red,yellow,0x4aadb0,0xe99294];
  for(let k=0;k<21;k++){const a=tau*k/21,r=1.17+.12*Math.sin(k*.8),x=r*Math.cos(a),z=.68*r*Math.sin(a),y=.30+.52*Math.sin(a+.3);
    if(k<12)part(sweets,starGeom,x,y,z,1,1,1,candyColors[k%4]).rotation.y=-a+.4;
    else oval(sweets,x,y,z,.071,.07,.06,candyColors[k%4]);
  }
  // Silk-screened registration on both sides of the fuselage.
  const stamp=document.createElement('canvas');stamp.width=256;stamp.height=96;
  const ctx=stamp.getContext('2d');ctx.fillStyle='#ffedbd';ctx.font='bold 65px Georgia';ctx.textAlign='center';ctx.fillText('K–9',128,67);
  const decal=new T.CanvasTexture(stamp);decal.colorSpace=T.SRGBColorSpace;
  for(const side of [-1,1]){
    const label=new T.Mesh(new T.PlaneGeometry(.73,.274),new T.MeshBasicMaterial({map:decal,transparent:true,depthWrite:false}));
    label.position.set(-.34,.035,side*.458);if(side<0)label.rotation.y=pi;craft.add(label);
  }
  bake(craft);
  // Layers of rounded cumulus, trailing wisps and blue ridgelines below the flight path.
  const sky=group(scene),banks=Array.from({length:8},()=>group(sky));
  let seed=43;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let k=0;k<36;k++){
    const a=tau*k/36,r=13+random()*49,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const g=banks[Math.floor(k*8/36)],base=-3.25-random()*3.9;
    const scale=.58+random()*1.2;
    for(let j=-2;j<=2;j++){const h=(2.7-Math.abs(j))*.40;part(g,puff,x+j*1.15*scale,base+h*.3,z+random()*.44,1.7*scale,h*scale,1.12*scale,0xfff6e6)}
  }
  for(let k=0;k<33;k++){const a=tau*k/33,r=59+random()*9;part(banks[Math.floor(k*8/33)],puff,Math.cos(a)*r,-15-random()*3,Math.sin(a)*r,8+random()*8,7+random()*5,8+random()*7,0x82abba)}
  // The distant cloud banks share one mesh; the whole sky drifts slowly as the aircraft flies.

  bake(sky);
  const targets={formation:V(.02,.98,.55),pilot:V(-.64,.82,0),bike:V(.16,1.73,1.66),stack:V(.06,2.53,1.51),dog:V(-.10,2.95,1.50),candy:V(.12,2.49,1.51)};
  const toys=[bear,king], toyCenters=[.25,.23], toySizes=[.63,.49];
  const hover=[V(-.40,.57,-.04),V(1.11,.65,-.56)];
  const projected=V(0,0,0);
  function poseToys(t,progress,motion){
    toys.forEach((toy,i)=>{
      const p=progress[i],e=p*p*(3-2*p),angle=2.4*t+i*2.2;
      const bob=motion?.043*Math.sin(angle):0;
      const home=hover[i],lift=progress[0]*progress[0]*(3-2*progress[0]);
      const stack=i===1?lift:0;
      toy.position.set(home.x*(1-e)-.058*stack*e,
        (home.y+bob)*(1-e)+(.065+.432*stack)*e+.24*Math.sin(Math.PI*p),
        home.z*(1-e));
      if(i===1&&p===1)toy.position.y+=.32*Math.sin(Math.PI*progress[0]);
      toy.rotation.z=(motion?.055*Math.sin(angle):0)*(1-e);
      toy.rotation.y=(i===0?-.18:-.42)*(1-e);
      toy.scale.setScalar(1.16+(1-e)*(i===0?.04:.40));
    });
  }
  let width=1,height=1,prevW=0,prevH=0;const camPos=V(0,0,0),look=V(0,0,0),dogPoint=V(0,0,0);
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(width===prevW&&height===prevH)return;
    prevW=width;prevH=height;camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.45,Math.sqrt(980000/(width*height))));renderer.setSize(width,height,false);
  }
  function render(t,dt,shot,orbit,answer,motion,snap,progress){
    resize();
    const wobble=motion?1:.2,beat=t*5.5;
    craft.position.y=.077*Math.sin(t*.93)*wobble;craft.rotation.z=.018*Math.sin(t*.71)*wobble;craft.rotation.x=.026*Math.sin(t*.57)*wobble;
    prop.rotation.x=t*24;wheels.forEach(g=>g.rotation.z=-t*3.9);
    legs.forEach(({leg,shin,paw},k)=>{
      const a=beat+k*pi,px=-.04+.10*Math.sin(a),py=.350-.10*Math.cos(a);
      const dx=px-leg.position.x,dy=py-leg.position.y,l=Math.hypot(dx,dy);
      const bend=Math.sqrt(Math.max(0,.245*.245-l*l*.25));
      const kx=(px+leg.position.x)*.5-dy/l*bend,ky=(py+leg.position.y)*.5+dx/l*bend;
      leg.rotation.z=Math.atan2(kx-leg.position.x,leg.position.y-ky);shin.position.x=kx;shin.position.y=ky;
      shin.rotation.z=Math.atan2(px-kx,ky-py);paw.position.x=px;paw.position.y=py;cranks[k].rotation.z=a;
    });
    rider.rotation.z=.032*Math.cos(beat)*wobble;head.rotation.z=.05*Math.sin(beat)*wobble+.09*answer;
    head.rotation.y=-.44+.14*Math.sin(t*1.07);tail.rotation.z=.55+.075*Math.sin(t*7.1);tail.rotation.y=.60*Math.sin(t*8.4);
    ears.forEach((ear,i)=>{ear.rotation.x=(i?1:-1)*(.1+.13*Math.cos(beat));ear.rotation.z=.09*Math.sin(beat+.8)});
    eyes.forEach(g=>g.scale.y=1-.90*Math.max(0,(Math.cos(t*1.48+2)-.985)/.015));
    jaw.rotation.z=-answer*(.23+.22*Math.sin(t*17));scarf.rotation.z=-.11+.10*Math.sin(t*6);
    poseToys(t,progress,motion);
    sweets.visible=shot.key==='candy';sweets.rotation.y=t*.58;
    sky.rotation.y=.018*t*wobble;
    craft.updateMatrixWorld(true);
    const target=craft.localToWorld(targets[shot.key].clone());
    const aspect=camera.aspect,adjust=aspect<1?1+shot.pad*(1/aspect-1):1;
    const az=orbit.az,el=orbit.el,distance=orbit.r*adjust;
    const dest=V(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).multiplyScalar(distance).add(target);
    const blend=snap?1:1-Math.exp(-dt*4.5);
    camPos.lerp(dest,blend);look.lerp(target,blend);camera.position.copy(camPos);camera.lookAt(look);camera.updateMatrixWorld();renderer.render(scene,camera);
    const hits=toys.map((toy,i)=>{
      projected.set(0,toyCenters[i],0);toy.localToWorld(projected);
      const size=height*toySizes[i]*toy.scale.x/(2*Math.tan(camera.fov*pi/360)*camera.position.distanceTo(projected));
      projected.project(camera);
      return {x:(projected.x*.5+.5)*width,y:(.5-projected.y*.5)*height,size,visible:projected.z>0&&projected.z<1&&Math.abs(projected.x)<1&&Math.abs(projected.y)<1};
    });
    head.getWorldPosition(dogPoint);dogPoint.y-=.24;dogPoint.project(camera);
    return {x:(dogPoint.x*.5+.5)*width,y:(.5-dogPoint.y*.5)*height,visible:dogPoint.z<1&&dogPoint.z>0,hits};
  }
  return {render};
}
