// A camera-mounted right hand. Rings along each digit follow its knuckles, with the
// thumb and middle fingertip meeting before the middle pad releases into the palm.
window.makeCitySnapHand=function(scene){
 const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),clamp=T.MathUtils.clamp;
 const impactTime=.48,duration=1.06;
 const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
 const meshRoot=new T.Group(),wrist=new T.Group();meshRoot.name='第一人称右手';meshRoot.visible=false;meshRoot.add(wrist);scene.add(meshRoot);
 let mesh,positions,normals,colors,began=-Infinity,active=false,appearance=null;
 const loc=[],tints=[],ix=[],digits=[],cuffIndices=[];
 const tint=new T.Color(),center=V(),tangent=V(),side=V(),back=V(),point=V(),left=V(1,0,0);
 function vert(p,color,cuff=false){
  const i=loc.length/3;loc.push(p.x,p.y,p.z);tint.set(color);tints.push(tint.r,tint.g,tint.b);if(cuff)cuffIndices.push(i);return i;
 }
 function connect(rows,steps){
  for(let j=1;j<rows.length;j++)for(let i=0;i<steps;i++){const k=(i+1)%steps,a=rows[j-1],b=rows[j];ix.push(a[i],b[i],a[k],a[k],b[i],b[k]);}
 }
 function loft(sections,n,swatch,cuff=false){
  const rows=sections.map(([x,y,z,w,d])=>Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a);
   return vert(V(x+w*Math.sign(c)*Math.abs(c)**.82,y,z+d*Math.sign(s)*Math.abs(s)**.92),swatch,cuff);
  }));
  connect(rows,n);
  for(const row of [rows[0],rows.at(-1)])for(let j=1;j+1<n;j++)ix.push(row[0],row[j+1],row[j]);
 }
 const handShade='#c38f78',cuticle='#c99285',nailColor='#d8ac9c';
 function build(){
  loft([[0,-1.1,0,2.39,1.56],[.05,.3,0,2.63,1.52],[.15,2,0,3.14,1.72],[.05,4.5,-.10,3.88,1.60],[0,6.55,.07,4.03,1.34],[-.10,7.72,.04,3.80,1.04],[-.26,8.20,-.13,3.32,.66]],24,handShade);
  // The thenar and outer palm pads taper into the palm and soften the thumb root.
  loft([[-.9,.7,-.9,.28,.35],[-1.33,1.6,-.95,1.13,.62],[-1.64,3.0,-1.01,1.62,1.03],[-2.05,4.35,-1.0,1.51,.95],[-2.36,5.65,-.75,1.20,.79],[-2.43,6.5,-.67,.27,.31]],16,'#c58f78');
  loft([[1.04,1.2,-.95,.22,.24],[1.60,2.65,-1.01,.85,.59],[2.13,4.63,-.85,1.03,.66],[2.47,5.84,-.63,.81,.53],[2.64,6.7,-.55,.22,.18]],14,'#bf8b75');
  loft([[1,-18,-.75,4.75,4.0],[.9,-14,-.45,4.62,3.8],[.50,-10,-.2,4.05,3.44],[.30,-6.95,.1,3.47,2.84],[.1,-4,.1,3.28,2.39],[0,-3.5,0,3.17,2.30]],16,'#293d48',true);
  loft([[.08,-5.0,.06,3.34,2.57],[0,-4.3,.04,3.34,2.56],[0,-3.83,.05,3.21,2.39],[0,-1.0,0,2.90,1.93],[0,-.79,0,2.87,1.94]],20,'#31434a',true);
  loft([[0,-1.12,0,2.93,1.97],[0,-.90,0,2.89,1.97]],20,'#6a7976');
  const fingers=[
   {start:[-2.7,7.63,.04],width:.89,len:[3.55,2.42,1.93],bend:[.22,.80,1.40],spread:-.11},
   {start:[-.73,7.97,.14],width:.98,middle:true},
   {start:[1.25,7.73,0],width:.88,len:[3.34,2.3,1.82],bend:[1.04,2.28,2.96],spread:.047},
   {start:[2.96,7.03,-.27],width:.72,len:[2.65,1.82,1.54],bend:[1.24,2.43,3.03],spread:.13},
   {start:[-2.65,3.04,-.28],width:1.16,thumb:true}
  ];
  for(const f of fingers){
   f.joints=Array.from({length:4},()=>V());f.rows=[];
   for(const [bone,u,r] of [[0,0,1.0],[0,.24,.95],[0,.77,.77],[0,1,.85],[1,.22,.78],[1,.79,.68],[1,1,.71],[2,.30,.65],[2,.64,.64],[2,.87,.49],[2,1,.12]]){
    const vertices=Array.from({length:12},(_,i)=>vert(V(),i>=7&&i<=10?'#bd8675':handShade));
    f.rows.push({bone,u,r,vertices});
   }
   connect(f.rows.map(r=>r.vertices),12);
   f.nail=Array.from({length:10},(_,i)=>vert(V(),i<3?cuticle:nailColor));
   for(let i=1;i+1<f.nail.length;i++)ix.push(f.nail[0],f.nail[i],f.nail[i+1]);
   digits.push(f);
  }
  const g=new T.BufferGeometry();positions=new T.Float32BufferAttribute(loc,3);positions.setUsage(T.DynamicDrawUsage);
  colors=new T.Float32BufferAttribute(tints,3);g.setAttribute('position',positions);g.setAttribute('color',colors);g.setIndex(ix);
  g.computeVertexNormals();normals=g.attributes.normal;normals.setUsage(T.DynamicDrawUsage);
  // Camera-relative soft key and cool edge keep the knuckle shapes legible in dark scenes.
  const mat=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{day:{value:0}},
   vertexShader:'varying vec3 n;varying vec3 c;void main(){n=normalize(normalMatrix*normal);c=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform float day;varying vec3 n;varying vec3 c;void main(){vec3 N=normalize(n);float key=max(0.,dot(N,normalize(vec3(-.45,.64,.64))));float rim=pow(1.-abs(N.z),3.);float sheen=pow(max(0.,dot(N,normalize(vec3(-.28,.52,.81)))),18.);
   vec3 rgb=c*(vec3(.18,.23,.30)+key*vec3(.68,.72,.71)+day*.28)+rim*vec3(.024,.050,.071)+sheen*.035;gl_FragColor=vec4(rgb,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  mesh=new T.Mesh(g,mat);mesh.name='袖口、手掌与活动指节';mesh.frustumCulled=false;wrist.add(mesh);
 }
 const curledMid=[[-.73,7.97,.14],[-.72,9.48,-3.57],[-1.10,7.47,-4.88],[-1.25,5.83,-3.52]];
 const readyMid=[[-.73,7.97,.14],[-.74,11.01,-2.13],[-.99,11.20,-4.58],[-1.27,9.91,-6.02]];
 const readyThumb=[[-2.65,3.04,-.28],[-4.45,6.20,-1.90],[-3.48,8.37,-4.14],[-1.42,9.50,-5.78]];
 const releasedThumb=[[-2.65,3.04,-.28],[-4.73,5.65,-1.36],[-5.65,8.02,-1.70],[-6.20,10.17,-1.38]];
 function frame(A,B,t){
  center.copy(A).lerp(B,t);tangent.subVectors(B,A).normalize();side.copy(left).addScaledVector(tangent,-tangent.x).normalize();
  back.crossVectors(side,tangent).normalize();
 }
 function at(i,p){positions.setXYZ(i,p.x,p.y,p.z);}
 function updateDigits(t){
  const release=smooth(.426,impactTime,t),relax=smooth(.76,1.05,t);
  for(const f of digits){
   const J=f.joints;
   if(f.thumb||f.middle){
    const A=f.thumb?readyThumb:readyMid,B=f.thumb?releasedThumb:curledMid,k=release*(1-.29*relax);
    for(let i=0;i<4;i++)J[i].set(A[i][0]+(B[i][0]-A[i][0])*k,A[i][1]+(B[i][1]-A[i][1])*k,A[i][2]+(B[i][2]-A[i][2])*k);
   }else{
    J[0].fromArray(f.start);
    for(let i=0;i<3;i++){const b=f.bend[i]+.18*release-.12*relax,l=f.len[i];J[i+1].set(J[i].x+f.spread*l,J[i].y+Math.cos(b)*l,J[i].z-Math.sin(b)*l);}
   }
   for(const row of f.rows){
    const {bone,u,r,vertices}=row;frame(J[bone],J[bone+1],u);
    for(let i=0;i<12;i++){const a=i*Math.PI/6;point.copy(center).addScaledVector(side,Math.cos(a)*f.width*r).addScaledVector(back,Math.sin(a)*f.width*r*.82);at(vertices[i],point);}
   }
   frame(J[2],J[3],.55);
   for(let i=0;i<f.nail.length;i++){const a=i*Math.PI/5;point.copy(center).addScaledVector(side,Math.cos(a)*f.width*.42).addScaledVector(tangent,Math.sin(a)*f.width*.53).addScaledVector(back,f.width*.53);at(f.nail[i],point);}
  }
  positions.needsUpdate=true;mesh.geometry.computeVertexNormals();
 }
 function start(now,target){
  if(active)return false;if(!mesh)build();
  appearance=target;const coat=target?.sleeveColor??'#344851';tint.set(coat);
  for(const i of cuffIndices)colors.setXYZ(i,tint.r,tint.g,tint.b);colors.needsUpdate=true;
  active=true;began=now;return true;
 }
 function cancel(){active=false;meshRoot.visible=false;appearance=null;}
 function show(camera,now,night){
  if(!active)return;
  const age=Math.max(0,now-began);if(age>=duration){cancel();return;}
  const reach=smooth(0,.32,age)*(1-smooth(.69,duration,age)),flip=smooth(.426,.51,age),settle=smooth(.51,.72,age);
  const depth=.54,halfH=Math.tan(camera.fov*Math.PI/360)*depth,halfW=halfH*camera.aspect;
  const scale=Math.min(halfH*.029,halfW*.063)*(appearance?.child ? .88 : 1);
  meshRoot.visible=true;meshRoot.position.copy(camera.position);meshRoot.quaternion.copy(camera.quaternion);
  wrist.position.set(halfW*(.91-.43*reach),halfH*(-1.92+1.30*reach),-depth);
  wrist.rotation.set(-.17+.17*reach-.06*(flip-settle),1.17+.73*reach+.20*flip,.15+.24*reach-.12*(flip-settle),'ZYX');
  wrist.scale.setScalar(scale);updateDigits(age);mesh.material.uniforms.day.value=night?0:1;meshRoot.updateMatrixWorld(true);
 }
 return {start,show,hide(){meshRoot.visible=false;},cancel,impactTime,get active(){return active;},inspect(){return {active,duration,impactTime};}};
};
