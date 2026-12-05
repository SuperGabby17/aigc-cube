// Original rooftop fixtures fitted to the model's crown vertices (survey metres).
window.makeCrownBeacons=(scene,geo,far)=>{
 const T=THREE,layout=FutianLayout;
 const roofs=[
  ['535860513','平安金融中心',769.980,599.100,-1628.943,.03],
  ['612997286','大百汇广场',-72.668,375.589,-1374.737,.42],
  ['773719240','平安金融中心南塔',743.35,286.0,-1806.1,.03],
  ['923157986','深圳证券交易所',901.4,245.8,-754.2,.74],
  ['269895573','太平金融大厦',789.19,228.0,-693.62,.21],
  ['617162834','富德生命保险大厦',-94.12,219.10,-236.3,.59]
 ];
 const records=new Map([...geo.buildings,...far.buildings].map(b=>[b.id,b]));
 const sites=roofs.map(([id,name,x,y,z,phase])=>({b:records.get('way/'+id),name,x,y,z,phase}));
 const clock={value:1},pixelScale={value:1},viewportHeight={value:720};
 const positions=new T.Float32BufferAttribute(new Float32Array(sites.length*3),3);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',positions);
 geometry.setAttribute('phase',new T.Float32BufferAttribute(sites.map(s=>s.phase),1));
 const period=2.08;
 const shader=new T.ShaderMaterial({uniforms:{clockTime:clock,pixelScale,viewportHeight},transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`attribute float phase;uniform float clockTime,pixelScale,viewportHeight;varying float brightness;
   void main(){float u=fract(clockTime/${period}+phase);
    brightness=smoothstep(.0,.026,u)*(1.-smoothstep(.09,.22,u));
    vec4 eye=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*eye;
    float diameter=viewportHeight*projectionMatrix[1][1]*.19/max(1.,-eye.z);
    gl_PointSize=pixelScale*clamp(5.9+diameter,5.9,15.);
   }`,
  fragmentShader:`varying float brightness;void main(){
    vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
    if(d>1.||brightness<.004)discard;
    float core=exp(-d*29.),lens=exp(-d*8.5),halo=exp(-d*4.)*(1.-smoothstep(.65,1.,d));
    vec3 rgb=vec3(1.8,.028,.009)*lens+vec3(.87,.29,.13)*core+vec3(.21,.001,.001)*halo;
    gl_FragColor=vec4(rgb*brightness,1.);
   }`});
 const lamps=new T.Points(geometry,shader);lamps.name='楼顶红色航空障碍灯';lamps.renderOrder=3;scene.add(lamps);
 // Cast aluminium mounting shoe, riser and ribbed ruby lens; share one near-field draw.
 const profile=[[.18,.005,0],[.18,.09,0],[.089,.095,0],[.089,.385,0],[.154,.39,0],[.154,.46,0],[.122,.47,1],[.122,.62,1],[.105,.67,1],[.06,.695,1],[0,.696,1]];
 const p=[],c=[],palette=[new T.Color(0x69716f),new T.Color(0xa82d2b)];
 function vertex(k,j,tint){const a=j*Math.PI/5; p.push(profile[k][0]*Math.cos(a),profile[k][1],profile[k][0]*Math.sin(a));c.push(tint.r,tint.g,tint.b);}
 for(let k=0;k<profile.length-1;k++)for(let j=0;j<10;j++){const tint=palette[profile[k][2]];
  for(const [a,b] of [[k,j],[k+1,j],[k,j+1],[k,j+1],[k+1,j],[k+1,j+1]])vertex(a,b,tint);}
 const fixtureGeometry=new T.BufferGeometry();fixtureGeometry.setAttribute('position',new T.Float32BufferAttribute(p,3));fixtureGeometry.setAttribute('color',new T.Float32BufferAttribute(c,3));fixtureGeometry.computeVertexNormals();
 const fixtures=new T.InstancedMesh(fixtureGeometry,new T.MeshStandardMaterial({vertexColors:true,metalness:.47,roughness:.41}),sites.length);
 fixtures.name='楼顶航空灯 · 安装底座与红透镜';scene.add(fixtures);
 const matrix=new T.Matrix4();let active=true;
 function setNight(on){active=on;lamps.visible=on;
  for(const [i,s] of sites.entries()){
   const [x,z]=on?layout.localPoint(s.b,s.x,s.z):[s.x,s.z];
   positions.setXYZ(i,x,s.y+.61,z);fixtures.setMatrixAt(i,matrix.makeTranslation(x,s.y,z));
  }
  positions.needsUpdate=true;fixtures.instanceMatrix.needsUpdate=true;geometry.computeBoundingSphere();fixtures.computeBoundingSphere?.();
 }
 function update(t,camera,ratio,height){
  clock.value=t;pixelScale.value=ratio;viewportHeight.value=height;
  const p=camera.position;fixtures.visible=sites.some(s=>(p.x-s.x)**2+(p.y-s.y)**2+(p.z-s.z)**2<180**2);
 }
 setNight(true);
 return {setNight,update,inspect:()=>({count:sites.length,period,enabled:active,roofs:sites.map(s=>s.name)})};
};
