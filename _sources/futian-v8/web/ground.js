(() => {
'use strict';
const T=THREE;
// Tyres polish two broad bands. Dirt and runoff collect beyond the wheel
// path. Both follow the carriageway metre frame through every bend.
const laneFinish=`
 vec2 trafficFinish(vec4 lane,float grain,float range){
  float across=lane.x+.09*sin(lane.y*.128)+.07*(grain-.5);
  float footprint=max(.012,fwidth(across));
  float ironed=1.-smoothstep(.07,.36+footprint,abs(abs(across)-.77));
  float channel=1.-smoothstep(.07,.50+footprint,min(lane.z,lane.w)+.06*(grain-.5));
  float resolve=(1.-smoothstep(.16,.75,footprint))*(1.-smoothstep(43.,112.,range));
  return vec2(ironed,channel)*resolve*step(2.,lane.z+lane.w);
 }
`;
// White paint often projects to less than a pixel at a grazing angle. Widen only its
// raster footprint and integrate the true stroke width inside that footprint.
function filterMarking(mesh){
 const g=mesh.geometry,src=g.getAttribute('position'),opposite=new Float32Array(src.count*3),sign=new Float32Array(src.count);
 const a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),viewSize={value:new T.Vector2()};
 for(let i=0;i+3<src.count;i+=4){
  a.fromBufferAttribute(src,i);b.fromBufferAttribute(src,i+1);d.fromBufferAttribute(src,i+3);
  const narrow=a.distanceToSquared(b)<a.distanceToSquared(d);
  const partners=narrow?[1,0,3,2]:[3,2,1,0],sides=narrow?[-1,1,1,-1]:[-1,-1,1,1];
  for(let k=0;k<4;k++){a.fromBufferAttribute(src,i+partners[k]).toArray(opposite,(i+k)*3);sign[i+k]=sides[k];}
 }
 g.setAttribute('stripeAcross',new T.BufferAttribute(opposite,3));g.setAttribute('stripeSide',new T.BufferAttribute(sign,1));
 const m=mesh.material;m.transparent=true;m.forceSinglePass=true;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-3;
 mesh.renderOrder=1;
 m.onBeforeCompile=shader=>{
  shader.uniforms.stripeViewport=viewSize;
  shader.vertexShader='attribute vec3 stripeAcross;attribute float stripeSide;uniform vec2 stripeViewport;varying vec2 stroke;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   vec4 across=projectionMatrix*modelViewMatrix*vec4(stripeAcross,1.);
   stroke=vec2(1.,0.);
   if(gl_Position.w>.03&&across.w>.03){
    vec2 delta=(gl_Position.xy/gl_Position.w-across.xy/across.w)*stripeViewport*.5;
    float widthPx=max(.0001,length(delta));float pad=.62;
    gl_Position.xy+=delta/widthPx*(2.*pad/stripeViewport)*gl_Position.w;
    stroke=vec2(widthPx*.5,stripeSide*(widthPx*.5+pad));
   }`);
  shader.fragmentShader='varying vec2 stroke;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
   diffuseColor.a*=clamp(min(stroke.x,stroke.y+.5)-max(-stroke.x,stroke.y-.5),0.,1.);`);
 };
 m.customProgramCacheKey=()=>'filtered-pavement-paint';
 mesh.onBeforeRender=renderer=>{const rt=renderer.getRenderTarget();if(rt)viewSize.value.set(rt.width,rt.height);else renderer.getDrawingBufferSize(viewSize.value);};
}
function streetIrradiance(scene,bounds){
 const [x0,x1,z0,z1]=bounds,spanX=x1-x0,spanZ=z1-z0;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d',{alpha:false});c.fillStyle='black';c.fillRect(0,0,1024,1024);
 c.globalCompositeOperation='lighter';c.scale(1024/spanX,1024/spanZ);c.translate(-x0,-z0);
 const deposit=(x,z,dx,dz,length,width,color,intensity)=>{
  c.save();c.translate(x,z);c.rotate(Math.atan2(dz,dx));c.scale(length,width);
  const glow=c.createRadialGradient(0,0,0,0,0,1);
  // This canvas stores linear irradiance, not an sRGB picture for display.
  const rgb=new T.Color(color).toArray().map(v=>Math.round(255*v)).join(',');
  for(const [p,a] of [[0,1],[.23,.78],[.6,.24],[1,0]])glow.addColorStop(p,'rgba('+rgb+','+a*intensity+')');
  c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore();
 };
 const screens=[];
 scene.traverse(o=>{
  for(const l of o.userData.streetLamps||[]){
   // Road optic: two long lobes down the lane, a softer centre for the
   // kerbside. Bake once so road, pedestrians and rain share the same light.
   const h=l.y||8.4,forward=h*.29,spread=h*.44;
   const x=l.x+l.dx*forward,z=l.z+l.dz*forward;
   for(const sign of [-1,1]){
    deposit(x-sign*l.dz*spread,z+sign*l.dx*spread,-l.dz,l.dx,1.54*h,.96*h,l.color,.53);
   }
   deposit(l.x-l.dx*.63,l.z-l.dz*.63,-l.dz,l.dx,.94*h,.63*h,l.color,.25);
  }
  // A small amount of floodlight bounces off the facade base onto the
  // wet apron. The same baked field also illuminates the falling rain.
  for(const f of o.userData.floodBounces||[])deposit(f.x,f.z,f.dx,f.dz,5.8,3.1,f.color,.27);
  if(o.userData.groundEmitter)screens.push(o.userData.groundEmitter);
 });
 // Bake rectangular screens into this same texture once. Four finite source
 // patches include both foreshortening terms: a vertical screen at grazing
 // incidence casts almost no light straight down or onto the street behind it.
 const pixels=c.getImageData(0,0,1024,1024),data=pixels.data;
 for(const e of screens){
  const width=e.width,height=e.height,area=width*height;
  const reach=Math.min(150,Math.max(23,Math.sqrt(area)*2.55+height*.52));
  const tint=new T.Color(e.color),energy=area*.25*(e.mainScreen?2.4:1.55);
  const xStart=Math.max(0,Math.floor((e.x-reach-x0)*1024/spanX)),xEnd=Math.min(1024,Math.ceil((e.x+reach-x0)*1024/spanX));
  const zStart=Math.max(0,Math.floor((e.z-reach-z0)*1024/spanZ)),zEnd=Math.min(1024,Math.ceil((e.z+reach-z0)*1024/spanZ));
  const half=width*.25,lower=Math.max(1,e.y-height*.25),upper=e.y+height*.25,reach2=reach*reach;
  for(let iz=zStart;iz<zEnd;iz++){
   const z=(iz+.5)*spanZ/1024+z0-e.z;
   for(let ix=xStart;ix<xEnd;ix++){
    const x=(ix+.5)*spanX/1024+x0-e.x,front=x*e.dx+z*e.dz,r2=x*x+z*z;
    if(front<=0||r2>=reach2)continue;
    const across=x*e.dz-z*e.dx;
    const sideA=front*front+(across-half)*(across-half),sideB=front*front+(across+half)*(across+half);
    const a=sideA+lower*lower,b=sideB+lower*lower,d=sideA+upper*upper,f=sideB+upper*upper;
    const irradiance=energy*front*(lower/(a*a)+lower/(b*b)+upper/(d*d)+upper/(f*f));
    const gain=255*irradiance*Math.min(1,(1-r2/reach2)*3);
    const i=(iz*1024+ix)*4;
    data[i]+=tint.r*gain;data[i+1]+=tint.g*gain;data[i+2]+=tint.b*gain;
   }
  }
 }
 c.putImageData(pixels,0,0);
 const tex=new T.CanvasTexture(canvas);tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
 return {tex,bounds:new T.Vector4(x0,z0,1/spanX,1/spanZ)};
}
window.makeMetricGround=(scene,renderer,geo,walkingPaths,asphalt,onSurfaceReady)=>{
 const dryBase=new T.MeshStandardMaterial({color:0x7b837b,roughness:.89});
 const floor=new T.Mesh(new T.PlaneGeometry(5400,5400).rotateX(-Math.PI/2),dryBase);
 floor.position.y=-.12;scene.add(floor);
 const landscape=new T.Group();scene.add(landscape);
 const seen=new Map();
 for(const cover of geo.areas){
   const poly=cover.outer||cover.points;if(!poly?.length)continue;
   const key=String(cover.kind||cover.type||cover.cls||'');
   const water=/water|pond|reservoir/.test(key),green=/grass|park|forest|wood|garden|green|scrub|meadow/.test(key);
   if(!water)continue;
   const shape=new T.Shape(poly.map(([x,z])=>new T.Vector2(x,-z)));
   for(const h of cover.holes||[])shape.holes.push(new T.Path(h.map(([x,z])=>new T.Vector2(x,-z))));
   if(!seen.has(key))seen.set(key,new T.MeshStandardMaterial({color:water?0x558484:0x6c856c,roughness:water?.28:.89}));
   const g=new T.ShapeGeometry(shape);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,seen.get(key));m.position.y=-.07;landscape.add(m);
 }
 const wetObjects=[];
 scene.traverse(o=>{if(o.isMesh&&(o.userData.roadPaving||o.material?.userData?.roadPaving||o.material?.userData?.wetStone))wetObjects.push({o,dry:o.material});});
 const youthPaving=makeYouthPaving(geo,walkingPaths);
 youthPaving.applyDay(dryBase,false);
 for(const dry of new Set(wetObjects.map(o=>o.dry))){
  youthPaving.applyDay(dry,!dry.userData.wetStone);
  if(!dry.userData.roadPaving)continue;
  const baseCompile=dry.onBeforeCompile;
  dry.onBeforeCompile=function(shader,renderer){
   baseCompile.call(this,shader,renderer);
   shader.uniforms.asphaltFinish=u.surfaceTex;
   shader.vertexShader='attribute vec4 laneFrame;varying vec4 laneMetres;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlaneMetres=laneFrame;');
   shader.fragmentShader='uniform sampler2D asphaltFinish;varying vec4 laneMetres;\n'+laneFinish+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
     float rangeToEye=length(vViewPosition);
     float grey=texture2D(asphaltFinish,youthPosition*.43).r;
     float aggregate=clamp((grey-.57)*5.2,-.56,.60);
     vec2 traffic=trafficFinish(laneMetres,grey,rangeToEye)*(1.-yf.amount);
     diffuseColor.rgb*=1.+(aggregate*.34-.12*traffic.x+.13*traffic.y)*(1.-yf.amount);
     roughnessFactor=clamp(.78+aggregate*.17-traffic.x*.16-traffic.y*.09,.4,.96);`);
  };
  dry.customProgramCacheKey=()=>'day-carriageway-finish';
 }
 const lighting=streetIrradiance(scene,geo.bounds);
 const markNames=new Set(['道路标线与地表过街点','双向道路分界','行车道停车线']);
 const mirrorOmissions=[floor,landscape,...wetObjects.map(i=>i.o)];
 scene.traverse(o=>{
  if(markNames.has(o.name))filterMarking(o);
  if(o.userData.civicWater||markNames.has(o.name)||['路灯配光 · 路缘与车道','OSM 公园用地','街口排水格栅与铸铁井盖'].includes(o.name))mirrorOmissions.push(o);
 });
 // The surrounding base is below every mapped surface. Prevent distant streets
 // fighting it when their depth quantizes to the same value.
 floor.renderOrder=-5;dryBase.depthWrite=false;
 const frames=[0,1].map(()=>{
  const rt=new T.WebGLRenderTarget(320,240,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  if(renderer.capabilities.isWebGL2)rt.texture.colorSpace=T.SRGBColorSpace;
  return {rt,projection:new T.Matrix4()};
 });
 const mirror=new T.PerspectiveCamera(),dir=new T.Vector3(),look=new T.Vector3(),up=new T.Vector3(0,1,0);
 const bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const u={reflection:{value:frames[0].rt.texture},previous:{value:frames[1].rt.texture},mixAge:{value:1},surfaceTex:{value:asphalt},irradiance:{value:lighting.tex},lightBounds:{value:lighting.bounds},projection:{value:new T.Matrix4()},pastProjection:{value:new T.Matrix4()},time:{value:0},pixel:{value:new T.Vector2(1/320,1/240)},surfacePixel:{value:new T.Vector2(1/320,1/240)},fineFinish:{value:0}};
 const maxAniso=renderer.capabilities.getMaxAnisotropy();
 let hdSurface=null,hdPending=false,retryAfter=0;
 function roadFinish(high){
  if(high&&!hdSurface&&!hdPending&&performance.now()>=retryAfter){
   hdPending=true;
   const load=()=>{
    if(!u.fineFinish.value){hdPending=false;return;}
    // Let the core facade queue finish before this optional high-frequency road surface uses the connection.
    if(FutianQuality.texturesIdle===false){setTimeout(load,450);return;}
    new T.TextureLoader().load(window.LOCAL_TEXTURES?.['asphalt-hd.webp']||'asphalt-hd.webp',map=>{
     // Packed linear material data. R is mineral reflectance / roughness, G/B are the two tangent normal components.
     map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=Math.min(8,maxAniso);
     hdSurface=map;hdPending=false;
     if(u.fineFinish.value){u.surfaceTex.value=map;onSurfaceReady?.();}
    },undefined,()=>{hdPending=false;retryAfter=performance.now()+60000;});
   };
   if(window.requestIdleCallback)requestIdleCallback(load,{timeout:1600});else setTimeout(load,450);
  }
  u.surfaceTex.value=high&&hdSurface?hdSurface:asphalt;
 }
 Object.assign(u,youthPaving.uniforms);
 const material=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,extensions:{derivatives:true},vertexShader:`
 varying vec3 positionW;varying vec2 road;varying vec4 clip,pastClip;uniform mat4 projection,pastProjection;
 #if !defined(PAVING_STONE) && !defined(URBAN_BASE)
 attribute vec4 laneFrame;varying vec4 laneMetres;
 #endif
 void main(){vec4 w=modelMatrix*vec4(position,1.);positionW=w.xyz;road=position.xz;clip=projection*w;pastClip=pastProjection*w;gl_Position=projectionMatrix*viewMatrix*w;
 #if !defined(PAVING_STONE) && !defined(URBAN_BASE)
 laneMetres=laneFrame;
 #endif
 }`,
 fragmentShader:`uniform sampler2D reflection,previous,surfaceTex,irradiance;uniform float time,mixAge,fineFinish;uniform vec2 pixel,surfacePixel;uniform vec4 lightBounds;
 varying vec3 positionW;varying vec2 road;varying vec4 clip,pastClip;
 #if !defined(PAVING_STONE) && !defined(URBAN_BASE)
 varying vec4 laneMetres;
 ${laneFinish}
 #endif
 ${youthPaving.chunk}
 vec4 historySample(sampler2D image,vec4 q,vec2 ripple,vec2 blur){
  vec2 pos=q.xy/max(.0001,q.w)+ripple*surfacePixel;
  vec2 edge=min(pos,1.-pos);
  float valid=smoothstep(0.,.037,min(edge.x,edge.y))*step(.01,q.w);
  if(valid==0.)return vec4(0.);
  pos=clamp(pos,pixel*2.,1.-pixel*2.);
  vec3 v=texture2D(image,pos).rgb*.48;
  v+=(texture2D(image,pos+blur).rgb+texture2D(image,pos-blur).rgb)*.26;
  return vec4(v,valid);
 }
 vec3 reflectionAt(vec2 ripple,vec2 blur,vec3 lamp){
  vec3 fallback=vec3(.004,.008,.015)+lamp*.24;
  if(mixAge<0.)return fallback;
  if(mixAge==0.){
   vec4 prior=historySample(previous,pastClip,ripple,blur);
   return mix(fallback,prior.rgb,prior.a);
  }
  vec4 fresh=historySample(reflection,clip,ripple,blur);
  if(mixAge>.997)return mix(fallback,fresh.rgb,fresh.a);
  vec4 prior=historySample(previous,pastClip,ripple,blur);
  float wa=(1.-mixAge)*prior.a,wb=mixAge*fresh.a,sum=wa+wb;
  return fallback*(1.-sum)+prior.rgb*wa+fresh.rgb*wb;
 }
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=road;float d=length(cameraPosition-positionW);vec2 uv=(p-lightBounds.xy)*lightBounds.zw;
 float nearFinish=fineFinish*(1.-smoothstep(25.,86.,d));
 vec3 lamp=texture2D(irradiance,vec2(uv.x,1.-uv.y)).rgb;
 vec3 detail=texture2D(surfaceTex,p*.43).rgb;
 vec3 coarse=texture2D(surfaceTex,p*.12+vec2(.19,.54)).rgb;
 float grit=clamp(.52+(detail.r-.57)*5.5+(coarse.r-.57)*3.,0.,1.);
 #if defined(PAVING_STONE) || defined(URBAN_BASE)
 YouthFinish yf=youthFinish(p,false);
 #else
 YouthFinish yf=youthFinish(p,true);
 #endif
 #ifdef URBAN_BASE
 if(yf.amount<.01){
 vec3 view=normalize(cameraPosition-positionW);
 vec3 soft=reflectionAt((detail.gb-.5)*3.5,surfacePixel*1.35,lamp);
 vec3 fabric=(.033+grit*.02)*(vec3(.20,.245,.27)+lamp*2.25);
 float exposedSheen=.023+.115*(1.-clamp(view.y,0.,1.))+.042*grit;
 // Dressed stone around developed blocks. Keep the outlying base unpatterned.
 if(nearFinish>.001&&all(greaterThan(uv,vec2(.02)))&&all(lessThan(uv,vec2(.98)))){
  vec2 blocks=p*vec2(1.20,.59),fw=max(fwidth(blocks),vec2(.0001));
  blocks.x+=.5*mod(floor(blocks.y),2.);
  vec2 seams=min(fract(blocks),1.-fract(blocks));
  vec2 coverage=1.-smoothstep(vec2(.003)-fw*.5,vec2(.003)+fw*.5,seams);
  float visible=nearFinish*(1.-smoothstep(.20,.65,max(fw.x,fw.y)));
  // Slight roughness differences between sawn faces only reveal themselves in grazing light.
  float slab=hash(floor(blocks)),grout=max(coverage.x,coverage.y)*visible;
  fabric*=1.+visible*((slab-.5)*.14+(grit-.5)*.20)-grout*.46;
  exposedSheen*=1.+visible*(slab-.5)*.47-grout*.51;
 }
 gl_FragColor=vec4(mix(fabric+soft*exposedSheen,vec3(.005,.010,.017),smoothstep(250.,2100.,d)*.78),1.);
 #include <colorspace_fragment>
 return;
 }
 #endif
 float basin=mixAge<0.?noise(p*vec2(.14,.19)):.55*noise(p*vec2(.14,.19))+.28*noise(p*vec2(.41,.32))+.17*noise(p*.86);
 float water=smoothstep(.39,.62,basin+(coarse.r-.57)*.65);
 float glaze=water,albedo=.017+.023*grit;
 // At close range exposed aggregate breaks through the water film. Deep patches suppress its relief.
 float exposedAggregate=nearFinish*(1.-smoothstep(.32,.85,water));
 glaze=clamp(water+nearFinish*(.06-.16*(grit-.45))*(1.-water),0.,1.);
 albedo+=exposedAggregate*(grit-.39)*.023;
 #if !defined(PAVING_STONE) && !defined(URBAN_BASE)
 vec2 traffic=trafficFinish(laneMetres,coarse.r,d);
 float polish=traffic.x*(.60+.40*grit),runoff=traffic.y*(.83+.17*grit);
 glaze+=(1.-glaze)*(.47*polish+.74*runoff);
 albedo*=1.-.17*polish+.11*runoff;
 exposedAggregate*=1.-.64*polish-.76*runoff;
 #endif
 #ifdef PAVING_STONE
 vec2 tiles=p*vec2(1.38,2.45),footprint=max(vec2(.0001),fwidth(tiles));tiles.x+=.5*mod(floor(tiles.y),2.);
 vec2 edge=(.5-abs(fract(tiles)-.5))/footprint;
 float resolved=1.-smoothstep(.28,1.0,max(footprint.x,footprint.y));
 float joint=mix(.94,mix(.51,1.,smoothstep(.28,1.,min(edge.x,edge.y))),resolved);
 float slab=mix(.5,hash(floor(tiles)),resolved);
 albedo=(.038+.033*grit+.018*slab)*joint;
 glaze=(.22+.38*water)*joint;
 albedo*=1.+nearFinish*(grit-.49)*.17;
 glaze*=1.+nearFinish*(slab-.5)*.26;
 #endif
 vec2 wave=vec2(0.);
 if(mixAge>=0. && d<33. && water>.18){
   vec2 cells=p*2.28,id=floor(cells);float seed=hash(id);
   float cycle=fract(time*(.72+seed*.34)+seed*7.);
   vec2 toDrop=fract(cells)-(.32+.36*vec2(seed,hash(id+8.91)));
   float r=length(toDrop),delta=r-cycle*.33;
   float ring=sin(delta*67.)*exp(-abs(delta)*24.)*smoothstep(0.,.14,cycle)*(1.-smoothstep(.48,.92,cycle));
   wave=(toDrop/max(r,.02))*ring*smoothstep(.18,.9,water)*(1.-smoothstep(9.,33.,d));
 }
 glaze=mix(glaze,clamp(yf.wetness+.36*water,0.,1.),yf.amount);
 vec2 normal=(detail.gb-.5)*(2.8-1.4*glaze+exposedAggregate*1.3)+(coarse.gb-.5)*2.+wave*.19+yf.relief*yf.amount;
 vec2 blur=surfacePixel*vec2(1.,1.8)*(.6+2.9*(1.-glaze))*(1.+exposedAggregate*.36-nearFinish*glaze*.46);
 vec3 ref=reflectionAt(normal*(3.9-2.*smoothstep(40.,130.,d)),blur,lamp);
 vec3 eye=normalize(cameraPosition-positionW);float grazing=pow(1.-clamp(eye.y,0.,1.),1.46);
 vec3 floorColor=albedo*(vec3(.185,.235,.285)+lamp*(2.35+1.5*grit))*(1.-glaze*.24);
 vec3 stoneLight=vec3(.128,.151,.173)+lamp*(1.50+.62*grit);
 floorColor=mix(floorColor,yf.diffuse*stoneLight*(.85-.31*glaze),yf.amount);
 float roadReturn=mix(.050+.36*grazing,.12+.81*grazing,glaze);
 vec3 reflected=ref*mix(roadReturn,.022+.24*grazing+(.11+.40*grazing)*glaze,yf.amount);
 gl_FragColor=vec4(floorColor+reflected+lamp*glaze*(.012+.046*grazing)*(1.+wave.y),1.);
 #include <colorspace_fragment>
 }`});
 FutianCivicCourt.applyGround(material);
 const stone=material.clone();stone.uniforms=u;stone.defines={PAVING_STONE:1};
 const urbanBase=material.clone();urbanBase.uniforms=u;urbanBase.defines={URBAN_BASE:1};
 urbanBase.depthWrite=false;
 material.polygonOffset=true;material.polygonOffsetFactor=-.3;material.polygonOffsetUnits=-1;
 let last=-Infinity,nextCapture=0,capturedTime=NaN,valid=false,index=0;
 const visibility=new Uint8Array(mirrorOmissions.length);
 const previousP=new T.Vector3(),previousQ=new T.Quaternion(),previousLens=new T.Matrix4();
 const farToWorld=new T.Matrix4(),crop=new T.Matrix4();
 // Only rays from the reflected eye that reach the wet plane can be sampled.
 // Crop both the render target viewport and the mirror's frustum. The address
 // stored with the texture stays in the original, full projection.
 function wetRows(frame){
  const {rt}=frame,h=rt.height;
  let bottom=0,top=h;
  if(mirror.position.y<-.16){
   const a=farToWorld.multiplyMatrices(mirror.matrixWorld,mirror.projectionMatrixInverse).elements;
   // Maximum world height across a far-plane row, in homogeneous coordinates.
   // -.16 includes the lowest wet surface (the base paving at -.12).
   const centre=a[9]+a[13]+.16*(a[11]+a[15])+Math.abs(a[1]+.16*a[3]);
   const slope=a[5]+.16*a[7],low=centre-slope,high=centre+slope;
   if(low<0&&high<0)return false;
   if(low<0||high<0){
    const horizon=h*low/(low-high);
    // Include the maximum ripple, roughness and bilinear footprint at this resolution.
    const guard=Math.ceil(16*h*u.surfacePixel.value.y)+3;
    if(low<0)bottom=Math.max(0,Math.floor(horizon)-guard);
    else top=Math.min(h,Math.ceil(horizon)+guard);
   }
  }
  const height=top-bottom;
  rt.viewport.set(0,bottom,rt.width,height);
  rt.scissor.copy(rt.viewport);rt.scissorTest=height<h;
  if(height<h){
   crop.makeScale(1,h/height,1);crop.elements[13]=(h-2*bottom-height)/height;
   mirror.projectionMatrix.premultiply(crop);
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  }
  return true;
 }
 function render(camera,t,q,force,overview){
  u.time.value=t;
  if(q<.5){u.mixAge.value=-1;valid=false;return;}
  const moved=previousP.distanceToSquared(camera.position),turned=1-Math.abs(previousQ.dot(camera.quaternion));
  const lens=camera.projectionMatrix.elements,priorLens=previousLens.elements;
  const zoom=Math.max(Math.abs(Math.log(lens[0]/priorLens[0])),Math.abs(Math.log(lens[5]/priorLens[5])));
  const shift=Math.max(Math.abs(lens[8]-priorLens[8]),Math.abs(lens[9]-priorLens[9]));
  const framing=Math.max(zoom,shift),moving=moved>.018||turned>.00001||framing>.002;
  if(valid&&!force&&t===capturedTime&&moved<1e-10&&turned<1e-12&&framing<1e-9){u.mixAge.value=1;return;}
  const live=q>=1,interval=live?0:q>.85?1/30:1/(moving?20:overview?12:15);
  const now=performance.now()/1000;
  if(!live&&valid&&!force&&now+.001<nextCapture&&moved<9&&turned<.002&&framing<.02){
   u.mixAge.value=T.MathUtils.smoothstep(now-last,0,interval*.65);
   return;
  }
  const history=!live&&valid&&moved<2&&turned<.00045&&framing<.008;
  const prior=frames[index],next=live?0:1-index,frame=frames[next];
  camera.updateMatrixWorld();camera.getWorldDirection(dir);mirror.position.copy(camera.position);mirror.position.y=.03-camera.position.y;dir.y*=-1;look.copy(mirror.position).add(dir);
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion).reflect(up);mirror.lookAt(look);mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);mirror.updateMatrixWorld();
  frame.projection.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  if(!wetRows(frame)){u.mixAge.value=-1;valid=false;return;}
  // Do not quantise 30 Hz into 20 Hz when vsync timestamps jitter around 33 ms.
  nextCapture=valid&&!force&&Math.abs(nextCapture-now)<interval*.5?nextCapture+interval:now+interval;
  index=next;last=now;capturedTime=t;valid=true;previousP.copy(camera.position);previousQ.copy(camera.quaternion);previousLens.copy(camera.projectionMatrix);
  u.projection.value=frame.projection;u.reflection.value=frame.rt.texture;
  u.previous.value=history?prior.rt.texture:frame.rt.texture;u.pastProjection.value=history?prior.projection:frame.projection;u.mixAge.value=history?0:1;
  const before=renderer.getRenderTarget();
  mirrorOmissions.forEach((o,i)=>{visibility[i]=Number(o.visible);o.visible=false;});
  try{renderer.setRenderTarget(frame.rt);renderer.render(scene,mirror);}
  finally{renderer.setRenderTarget(before);mirrorOmissions.forEach((o,i)=>o.visible=Boolean(visibility[i]));}
 }
 return {render,lightField:lighting,wetCount:wetObjects.length,get optics(){return {liveMirror:u.mixAge.value>=0,mirror:[frames[0].rt.width,frames[0].rt.height],surface:u.surfaceTex.value.image?.width||0,anisotropy:u.surfaceTex.value.anisotropy};},
  setNight(on){floor.material=on?urbanBase:dryBase;wetObjects.forEach(({o,dry})=>o.material=on?(dry.userData.wetStone?stone:material):dry);valid=false;},
  resize(w,h,q){
   const high=q>.85,longest=Math.max(w,h),dpr=renderer.getPixelRatio();
   const reference=q<.8?300:470;
   const target=high?Math.min(q<1?740:1008,Math.max(470,longest*dpr*.36)):reference;
   const scale=Math.min(high?dpr:1,target/longest),base=Math.min(1,reference/longest);
   const x=q<.5?1:Math.max(80,Math.round(w*scale)),y=q<.5?1:Math.max(80,Math.round(h*scale));
   const aniso=Math.min(maxAniso,high?8:q>.65?2:1);
   if(asphalt.anisotropy!==aniso){asphalt.anisotropy=aniso;asphalt.needsUpdate=true;}
   u.fineFinish.value=high?1:0;roadFinish(high);
   for(let i=0;i<frames.length;i++){
    const rt=frames[i].rt,standby=i===1&&q>=1,mw=standby?1:x,mh=standby?1:y;
    if(rt.width!==mw||rt.height!==mh){rt.setSize(mw,mh);valid=false;}
   }
   u.pixel.value.set(1/x,1/y);u.surfacePixel.value.set(1/Math.max(80,w*base),1/Math.max(80,h*base));
  }};
};
})();
