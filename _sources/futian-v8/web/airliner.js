// One world-space twinjet over the southern skyline. The scene owns its active-time clock.
(() => {
 'use strict';
 const T=THREE,tau=Math.PI*2;
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
 function airframe(){
  const p=[],n=[],c=[],coat=[],col=new T.Color(),sidewall='#c9d3d8',belly='#8f9fa7',metal='#a6b3b9',navy='#2f596b';
  function vertex(v,normal,tint,part){
   col.set(tint);p.push(...v);n.push(...normal);c.push(col.r,col.g,col.b);coat.push(part);
  }
  function face(points,tint,part=0,custom){
   const [a,b,d]=points,ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=d[0]-a[0],by=d[1]-a[1],bz=d[2]-a[2];
   const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz)||1,normal=[nx/len,ny/len,nz/len];
   for(let i=1;i<points.length-1;i++)for(const j of [0,i,i+1])vertex(points[j],custom?custom[j]:normal,tint,part);
  }
  // Cross-sections retain a pointed radome, constant-diameter pressure cabin
  // and rising aft cone. The curved body normals also read from below.
  const body=[[-32.4,.06,.06,1.6],[-30,1.03,.78,1.30],[-26,2.02,1.63,.89],[-21,2.75,2.46,.33],[-16,3.04,2.92,.03],[18,3.04,2.92,.03],[22.5,2.97,2.80,-.04],[25.3,2.64,2.39,-.19],[28.2,2.03,1.67,-.50],[30.6,1.14,.89,-.72],[31.6,.34,.28,-.71],[31.81,.03,.03,-.69]];
  const at=(v,a)=>[v[1]*Math.cos(a),v[3]+v[2]*Math.sin(a),v[0]];
  const normal=(a,b,k)=>{const z=-(b[1]-a[1])*Math.cos(k)**2/(b[0]-a[0])-(b[2]-a[2]+b[3]-a[3])*Math.sin(k)**2/(b[0]-a[0]),d=Math.hypot(1,z);return [Math.cos(k)/d,Math.sin(k)/d,z/d];};
  for(let i=1;i<body.length;i++)for(let j=0;j<20;j++){
   const a=body[i-1],b=body[i],u=j*tau/20,v=(j+1)*tau/20,s0=normal(a,b,u),s1=normal(a,b,v);
   face([at(a,u),at(a,v),at(b,v),at(b,u)],Math.sin((u+v)/2)<-.53?belly:sidewall,1,[s0,s1,s1,s0]);
  }
  function wing(s,stations,upper,lower){
   const q=(row,u,h)=>[s*row[0],row[1]+h,row[2]+(row[3]-row[2])*u];
   for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    for(const [ua,ub,ya,yb,tone] of [[0,.29,0,.27,upper],[.29,.73,.27,.09,upper],[.73,1,.09,-.02,'#b9c6ca'],[1,.27,-.02,-.20,lower],[.27,0,-.20,0,metal]]){
     const f=[q(a,ua,ya*a[4]),q(b,ua,ya*b[4]),q(b,ub,yb*b[4]),q(a,ub,yb*a[4])];
     face(s===1?f:f.reverse(),tone);
    }
   }
  }
  function nacelle(s){
   const x=s*10.7,y=-2.55,rows=[[-1.9,.72],[-.88,1.20],[2.12,1.48],[4.38,1.54],[4.82,1.41],[4.65,1.19],[3.9,1.05]];
   const v=(r,a)=>[x+r[1]*Math.cos(a),y+r[1]*Math.sin(a),r[0]];
   for(let i=1;i<rows.length;i++)for(let j=0;j<12;j++){
    const a=j*tau/12,b=(j+1)*tau/12;face([v(rows[i-1],a),v(rows[i-1],b),v(rows[i],b),v(rows[i],a)],i>=5?i===5?'#becbd0':'#384953':i===4?'#c8d0cf':'#9aabad');
    if(i===6)face([v(rows[i],a),v(rows[i],b),[x,y,3.74]],'#34434a');
   }
   face([[x-.31,-1.52,2.9],[x+.34,-1.52,2.9],[x+.43,-.11,-.6],[x-.40,-.11,-.6]],metal);
   face([[x,-1.53,3.3],[x,-.49,3.6],[x,-.19,-1.7],[x,-1.52,-1.35]],'#96a2a8');
  }
  for(const s of [-1,1]){
   wing(s,[[2.25,-.78,8.2,-9.16,1],[12.05,-.06,2.8,-10.55,.80],[21.7,.58,-3.21,-12.50,.40],[29.35,1.33,-9.62,-13.19,.18],[30.35,3.02,-11.5,-13.38,.09]],'#c3ced3','#98a8af');
   wing(s,[[.63,1.04,-22.0,-28.3,.62],[7.58,1.88,-24.7,-29.98,.28],[11.43,2.16,-27.27,-30.84,.11]],'#c1cbd0','#8f9fa8');
   nacelle(s);
  }
  // Tapered fin and a light diagonal tail flash; no external texture or font.
  const fin=[[-22.1,1.85,.48],[-23.10,4.19,.35],[-27.41,10.20,.102],[-29.65,10.85,.068],[-31.85,10.85,.061],[-30.50,2.15,.30]];
  for(const s of [-1,1]){
   const skin=fin.map(([z,y,x])=>[s*x,y,z]);
   const badge=[[s*.349,4.05,-24.6],[s*.266,5.48,-25.43],[s*.124,8.61,-31.0],[s*.17,7.4,-30.77]];
   face(s>0?skin.reverse():skin,navy);face(s>0?badge.reverse():badge,'#b4d0d0');
  }
  for(let i=0;i<fin.length;i++){const a=fin[i],b=fin[(i+1)%fin.length];face([[a[2],a[1],a[0]],[-a[2],a[1],a[0]],[-b[2],b[1],b[0]],[b[2],b[1],b[0]]],metal);}
  const g=new T.BufferGeometry();for(const [key,arr,size] of [['position',p,3],['normal',n,3],['color',c,3],['airframePart',coat,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));g.computeBoundingSphere();return g;
 }
 function runningLights(){
  const positions=[],corner=[],colors=[],index=[],types=[];
  // Local +Z is the nose, thus +X is port. Steady wings/tail and a softly
  // modulated belly beacon remain legible without a hard-edged strobe.
  const nodes=[[30.32,2.9,-12.31,'#ff694e',0],[-30.32,2.9,-12.31,'#91e9b5',0],[0,1.36,-32.40,'#e5e5ce',1],[0,-2.96,2.6,'#ef8b64',2],
   [-4.8,-.14,4.1,'#fff0d8',3],[4.8,-.14,4.1,'#fff0d8',3]];
  for(const [x,y,z,tint,type] of nodes){
   const start=positions.length/3,color=new T.Color(tint);
   for(const q of [[-1,-1],[1,-1],[1,1],[-1,1]]){positions.push(x,y,z);corner.push(...q);colors.push(color.r,color.g,color.b);types.push(type);}
   index.push(start,start+1,start+2,start,start+2,start+3);
  }
  const g=new T.BufferGeometry();for(const [key,arr,size] of [['position',positions,3],['corner',corner,2],['color',colors,3],['lightType',types,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size));g.setIndex(index);g.computeBoundingSphere();return g;
 }
 window.makeFutianAirliner=(scene,sky)=>{
  const container=new T.Group();container.name='南部天空 · 双发民航客机';scene.add(container);
  const uniforms={phaseFade:{value:0},nightMix:{value:1},elapsed:{value:0},pixelSize:{value:new T.Vector2(1,1)},
   deck:sky.material.uniforms.cloudDeck,weatherTime:sky.material.uniforms.wind,haze:{value:scene.fog?.color||new T.Color('#434b55')}};
  const cloudCode=window.FutianSkyWeather?.glsl||'float ftCloudTransmittance(vec3 r,sampler2D d,float t){return 1.;}';
  const air=`uniform float phaseFade,nightMix,elapsed,weatherTime;uniform sampler2D deck;varying vec3 airWorld;\n`+cloudCode+`
   float airVisibility(){if(nightMix<.5)return 1.;vec3 ray=normalize(airWorld-cameraPosition);float cloud=ftCloudTransmittance(ray,deck,weatherTime);return clamp(cloud,0.,1.);}`;
  const shell=new T.Mesh(airframe(),new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:true,uniforms,
   vertexShader:`attribute float airframePart;varying vec3 airWorld,local,N,tint;varying float fuselage;
   void main(){vec4 w=modelMatrix*vec4(position,1.);airWorld=w.xyz;local=position;N=mat3(modelMatrix)*normal;tint=color;fuselage=airframePart;gl_Position=projectionMatrix*viewMatrix*w;}`,
   fragmentShader:air+`uniform vec3 haze;varying vec3 local,N,tint;varying float fuselage;
   void main(){
    vec3 albedo=tint,n=normalize(N);float span=1.-smoothstep(16.8,19.2,abs(local.z));
    if(fuselage>.5){
     float band=1.-smoothstep(.17,.34+min(.34,fwidth(local.y)*.38),abs(local.y-.57));
     float freq=local.z/.93,raw=1.-smoothstep(.18,.34,abs(fract(freq)-.5));
     float windows=span*band*mix(raw,.41,smoothstep(.19,.80,fwidth(freq)));albedo=mix(albedo,vec3(.17,.26,.29),windows*.72);
     float deckWindows=smoothstep(22.42,23.24,local.z)*(1.-smoothstep(26.28,27.13,local.z))*
      (1.-smoothstep(.39,.70,abs(local.y-(1.15-.12*(local.z-23.)))))*smoothstep(1.18,2.03,abs(local.x));
     albedo=mix(albedo,vec3(.052,.099,.135),deckWindows*.93);
    }
    vec3 lit=normalize(vec3(-.37,.67,.64));float key=.33+.67*max(0.,dot(n,lit));
    float rim=pow(1.-abs(dot(n,normalize(cameraPosition-airWorld))),2.);
    vec3 day=albedo*(.52+.47*key);
    vec3 wet=albedo*(vec3(.104,.144,.187)+key*vec3(.195,.215,.226))+vec3(.017,.024,.031)*rim;
    float dist=length(airWorld-cameraPosition),depth=1.-exp(-dist*dist*.000000032);
    vec3 outColor=mix(mix(day,wet,nightMix),haze,depth*.61);float transmission=airVisibility();
    gl_FragColor=vec4(outColor,phaseFade*mix(.11,1.,transmission));
    #include <colorspace_fragment>
   }`}));
  shell.name='民航客机 · 座舱、翼面与双发短舱';shell.renderOrder=0;
  const lens=new T.Mesh(runningLights(),new T.ShaderMaterial({uniforms,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec2 corner;attribute float lightType;uniform vec2 pixelSize;varying vec2 spot;varying vec3 airWorld,lampTint;varying float kind,forwardBeam;
   void main(){vec4 w=modelMatrix*vec4(position,1.);airWorld=w.xyz;vec4 v=viewMatrix*w;vec4 p=projectionMatrix*v;
    forwardBeam=smoothstep(-.15,.76,dot(normalize(cameraPosition-w.xyz),normalize(mat3(modelMatrix)*vec3(0.,0.,1.))));
    vec2 px=max(pixelSize,vec2(1.));float radius=clamp(1.06+2450./max(900.,-v.z)*.60,1.32,2.46);
    p.xy+=corner*(radius*2./px)*p.w;gl_Position=p;spot=corner;lampTint=color;kind=lightType;}`,
   fragmentShader:air+`varying vec2 spot;varying vec3 lampTint;varying float kind,forwardBeam;
   void main(){float r2=dot(spot,spot),blur=exp(-4.1*r2)*(1.-smoothstep(.69,1.,r2));
    float gain=kind<.5?.83:kind<1.5?.61:kind<2.5?.29+.12*sin(elapsed*2.2):forwardBeam*1.12;
    float mask=phaseFade*airVisibility()*mix(.22,1.,nightMix)*blur*gain;
    gl_FragColor=vec4(lampTint,mask);
    #include <colorspace_fragment>
   }`}));
  const view=new T.Vector4();lens.onBeforeRender=renderer=>{renderer.getCurrentViewport(view);uniforms.pixelSize.value.set(view.z,view.w);};
  lens.name='民航航灯 · 左红、右绿、尾白';lens.renderOrder=1;container.add(shell,lens);
  const period=60,duration=37.8,speed=window.FutianPace.airliner;
  const turnRadius=1400,midHeading=Math.atan2(1,.31),bank=-Math.atan2(speed*speed/turnRadius,9.81);
  let active=0,pass=0,phase=0,fade=0;
  function update(seconds,night){
   active=Number.isFinite(seconds)?Math.max(0,seconds):active;pass=Math.floor(active/period);phase=active-pass*period;
   fade=smooth(0,3.2,phase)*(1-smooth(duration-4.2,duration,phase));container.visible=fade>.0001;
   uniforms.phaseFade.value=fade;uniforms.nightMix.value=night?1:0;uniforms.elapsed.value=active;
   // Arc length is measured in the same survey metres as street traffic.
   // Only the position follows the night layout's horizontal compression.
   const distance=(Math.min(phase,duration)-duration*.5)*speed,yaw=midHeading+distance/turnRadius;
   const x=154+turnRadius*(Math.cos(midHeading)-Math.cos(yaw));
   const z=-1350+turnRadius*(Math.sin(yaw)-Math.sin(midHeading));
   const scale=window.FutianLayout.scale;
   container.position.set(x*scale,455,z*scale);container.rotation.set(0,yaw,bank,'YXZ');
  }
  update(0,true);
  const inspect=()=>({active:container.visible,visible:container.visible,activeSeconds:active,cycle:pass,flight:pass+1,phase,phaseSeconds:phase,
   position:container.position.toArray(),worldPosition:container.position.toArray(),periodSeconds:period,cruiseMetresPerSecond:speed,
   fade,night:uniforms.nightMix.value===1,headingRadians:container.rotation.y,aircraftCount:1,
   triangles:shell.geometry.attributes.position.count/3+lens.geometry.index.count/3,drawCalls:container.visible?2:0,sharesCloud:!!window.FutianSkyWeather?.glsl});
  return {update,inspect,body:shell,group:container};
 };
})();
