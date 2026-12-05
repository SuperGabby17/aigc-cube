/* An original facade performance, in map coordinates, inspired by the Futian light show. */
(() => {
'use strict';
const T=THREE,clock={value:0},power={value:0},hosts=new Map();
// A single piece of line art is projected over the skyline. Empty space between towers stays dark.
const wingPlate={value:null};
const wordPlate={value:null};
// One shared, mipmapped master. Facade coordinates pick out their slice of the moving line.
const art=FutianBrandShow;
const marquee={text:'AIGC 先鋒學會',span:1238,height:117,from:-74,to:1050,duration:art.duration,period:art.period};
const inscriptionX={value:marquee.from},inscriptionPower={value:1};
const typeMotion={value:new T.Vector4()};
const cue={value:new T.Vector4()},fanWidth={value:0},prelude={value:0};
const curtainHue={value:new T.Color()};
let startedAt=0,runId=0,cycle=0,ended=false,act='字形特写';
function paintWings(){
 const surface=document.createElement('canvas');surface.width=1024;surface.height=256;
 const c=surface.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1024,256);
 c.translate(512,0);c.lineCap='round';c.lineJoin='round';
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  for(let n=0;n<7;n++){
   const t=n/6; c.beginPath();c.moveTo(0,184+t*17);
   c.bezierCurveTo(96,143+t*33,141,63+t*30,245-t*18,61+t*42);
   c.bezierCurveTo(342-t*29,59+t*60,432-t*33,26+t*95,503-t*58,8+t*115);
   c.bezierCurveTo(408-t*34,77+t*76,318-t*28,86+t*65,247-t*20,70+t*43);
   c.bezierCurveTo(155,89+t*46,81,173+t*27,0,187+t*18);
   c.closePath();c.fillStyle='rgb('+[Math.round(250-15*n),Math.round(185-18*n),Math.round(95+15*n)].join(',')+')';c.fill();
  }
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(20,208+j*5);c.bezierCurveTo(183,100+j*10,291,153+j*16,472,112+j*24);
   c.strokeStyle=['#647dac','#335690','#223857'][j];c.lineWidth=3-j*.6;c.stroke();
  }
  c.restore();
 }
 c.beginPath();c.moveTo(-10,186);c.quadraticCurveTo(-5,158,6,152);c.lineTo(18,154);c.lineTo(7,160);
 c.quadraticCurveTo(15,181,4,209);c.lineTo(-9,235);c.lineTo(-3,205);c.closePath();c.fillStyle='white';c.fill();
 const texture=new T.CanvasTexture(surface);texture.minFilter=T.LinearMipmapLinearFilter;return texture;
}
function attach(material) {
 if(!material.isMeshStandardMaterial||material.userData.districtLights)return;
 material.userData.districtLights=true;
 const prev=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-futian-type-fold19';
 material.onBeforeCompile=(s,r)=>{
  prev(s,r);s.uniforms.cityBeat=clock;s.uniforms.cityNight=power;s.uniforms.wingPlate=wingPlate;s.uniforms.wordPlate=wordPlate;s.uniforms.inscriptionX=inscriptionX;s.uniforms.inscriptionPower=inscriptionPower;s.uniforms.typeMotion=typeMotion;s.uniforms.cue=cue;s.uniforms.curtainHue=curtainHue;
  s.vertexShader='attribute vec2 facadeShow; varying vec2 ribbonHost; varying vec3 districtCoord;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nribbonHost=facadeShow;districtCoord=position;');
  s.fragmentShader=`uniform float cityBeat,cityNight,inscriptionX,inscriptionPower;uniform vec4 cue,typeMotion;uniform vec3 curtainHue;uniform sampler2D wingPlate,wordPlate;varying vec2 ribbonHost;varying vec3 districtCoord;
   float lineFill(float coord,float width){
     float d=abs(fract(coord+.5)-.5),aa=max(fwidth(coord)*.55,.012);
     return mix(1.-smoothstep(width-aa,width+aa,d),2.*width,smoothstep(.31,1.1,aa));
   }
${art.film}\n`+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nif(cityNight>.5&&ribbonHost.x>0.)totalEmissiveRadiance+=displayFilm(districtCoord,ribbonHost);');
 };
}
window.FutianShow={attach,host:b=>hosts.get(b.id)||0};
window.makeFutianLightShow=(scene,geo,far,weather)=>{
 wingPlate.value=paintWings();wordPlate.value=art.makePlate();
 const prime=new Set(Object.values(geo.landmarks).map(m=>m.id));
 const ordered=[...geo.buildings,...far.buildings].filter(b=>b.height>=60&&!prime.has(b.id)).map(b=>{
  const [x,z]=FutianLayout.center(b);return {b,x,z,weight:b.height*.81-Math.abs(z+780)*.023-Math.abs(x-325)*.014};
 }).sort((a,b)=>b.weight-a.weight);
 const installations=[];
 // Balance the two sides of the axial view before selecting the remaining towers.
 function fill(filter,quota){let taken=0;for(const item of ordered){
   if(!filter(item)||installations.some(q=>Math.hypot(q.x-item.x,q.z-item.z)<27))continue;
   installations.push(item);hosts.set(item.b.id,item.b.id===far.landmarks.pingan.id?.75:1);if(++taken>=quota)break;
 }}
 fill(r=>r.x<341,18);fill(r=>r.x>=341,18);fill(()=>true,43-installations.length);
 // Supporting facades identified by first-visible intersections from the civic axis.
 // Keep the original roof-beam choreography on its primary towers.
 const coreCount=installations.length;
 const extraIds=new Set(["way/269974964","way/270044019","way/270044905","way/270044916","way/889255374","way/1429636194","way/1429636195","way/1429636196","way/1429636722","way/1429639115","way/1429639116","way/1429639117","way/1429639646","way/1429639647","way/237818419","way/269974959","way/773719239","way/776141683","way/776141684","way/780197214","way/269950832","way/529086133","way/923157986","way/1429445441","way/1429445442","way/1429445446","way/1429445447","way/1429445448","way/1429445449","way/1429445451","way/776141678","way/776141679","way/193921213"]);
 const known=new Set(installations.map(i=>i.b.id));
 for(const b of [...geo.buildings,...far.buildings]){
  if(!extraIds.has(b.id)||known.has(b.id))continue;
  const [x,z]=FutianLayout.center(b);
  const gain=b.id===geo.landmarks.rongchao.id?.32:b.height>105?.86:.68;
  installations.push({b,x,z});hosts.set(b.id,gain);known.add(b.id);
 }
 const anchors=installations.slice(0,coreCount).filter(o=>o.b.height>85&&o.b.height<350).sort((a,b)=>a.x-b.x);
 const positions=[],basis=[],keys=[],types=[],indices=[];
 function beam(x,roof,z,seed,angle,kind){
  const idx=positions.length/3;
  for(const [side,u] of [[-1,0],[1,0],[-1,1],[1,1]]){
   positions.push(x,roof,z);basis.push(side,u);keys.push(seed,angle);types.push(kind);}
  indices.push(idx,idx+1,idx+2,idx+2,idx+1,idx+3);
 }
 for(let i=0;i<8&&anchors.length;i++){
  const a=anchors[Math.floor((i+.5)*anchors.length/8)];
  for(let j=-1;j<=1;j++)beam(a.x,a.b.height+1,a.z,i*1.49+j*.23,j,0);
 }
 // Two banks beyond the civic roof and the Ping An crown illuminate the viewing axis.
 for(const side of [-1,1]){
  for(let j=-3;j<=3;j++)beam(341.115+side*115,10,-850,side,j/3,1);
 }
 const pa=far.buildings.find(b=>b.id===far.landmarks.pingan.id),[px,pz]=FutianLayout.center(pa);
 for(let j=-2;j<=2;j++)beam(px,pa.height-8,pz,1,j/2,2);
 const g=new T.BufferGeometry();for(const [key,arr,n] of [['position',positions,3],['beamUv',basis,2],['fixture',keys,2],['kind',types,1]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n));g.setIndex(indices);
 const beams=new T.Mesh(g,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,uniforms:{cityBeat:clock,cue,fanWidth,prelude,curtainHue},
 vertexShader:art.beamsVertex,fragmentShader:art.beamsFragment}));
 beams.name='雨雾中的屋顶扇形光束';beams.frustumCulled=false;beams.renderOrder=2;scene.add(beams);
 // Reuse the fixture geometry and choreography. Only the small projected areas around a
 // beam/cloud contact sample the weather texture. Each contact uses the same layers as the sky.
 const scatter=new T.Mesh(g,new T.ShaderMaterial({defines:{CLOUD_FOOTPRINT:1},transparent:true,blending:T.AdditiveBlending,
   depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{cityBeat:clock,cue,fanWidth,prelude,curtainHue,cloudDeck:weather.cloudDeck,wind:weather.wind},
   vertexShader:art.beamsVertex,fragmentShader:`
   varying vec2 uvBeam,cloudField;varying vec3 col,cloudRay;varying float level;
   uniform sampler2D cloudDeck;uniform float wind;
   ${weather.glsl}
   void main(){
     vec2 offset=vec2(uvBeam.x,uvBeam.y*2.-1.);
     float r2=dot(offset,offset);
     if(r2>=1.)discard;
     vec3 viewRay=normalize(cloudRay);
     if(viewRay.y<=.004)discard;
     vec3 plates=ftCloudLayers(viewRay,cloudDeck,wind);
     vec3 density=ftCloudDensity(plates);
     vec4 curl=texture2D(cloudDeck,cloudField*.0021+vec2(wind*.00026,-wind*.00011));
     float fibers=texture2D(cloudDeck,ftDetailUV(ftSkyUV(viewRay),wind)).a;
     float cover=clamp(.12*density.x+.70*density.y+.36*density.z,0.,1.);
     float grain=(.35+.76*smoothstep(.27,.74,fibers+.15*(plates.z-.5)))*(.25+.93*curl.g+.42*curl.b);
     offset+=(curl.ba-.5)*.41;
     float radius2=dot(offset,offset),feather=1.-smoothstep(.20,1.,r2);
     float core=exp2(-13.*radius2),halo=exp2(-3.4*radius2)*feather;
     float energy=level*cover*grain*(core*.18+halo*.47)*smoothstep(.004,.065,viewRay.y);
     gl_FragColor=vec4(mix(col,vec3(.91,.95,1.),.075),energy);
     #include <colorspace_fragment>
   }`}));
 scatter.name='激光扫过云底的局部散射';scatter.frustumCulled=false;scatter.renderOrder=1.95;scene.add(scatter);
 function update(t){
  const sinceOpening=Math.max(0,t-startedAt),elapsed=sinceOpening%marquee.period;
  cycle=Math.floor(sinceOpening/marquee.period);
  clock.value=sinceOpening;
  const score=art.cueAt(elapsed);
  art.setCurtainHue(elapsed,curtainHue.value);
  inscriptionX.value=score.center;
  typeMotion.value.set(score.macro,score.pleat,score.invert,score.collapse);
  const entrance=cycle===0?1:T.MathUtils.smoothstep(elapsed,0,.8);
  cue.value.set(score.live*entrance,score.fill,score.violet,score.p);fanWidth.value=score.aperture;
  prelude.value=T.MathUtils.smoothstep(elapsed,marquee.period-2,marquee.period);
  ended=elapsed>=marquee.duration;inscriptionPower.value=ended?0:1;act=score.act;
 }
 return {count:installations.length,coreCount,marquee,atmosphereHue:curtainHue.value,
  replay(t){startedAt=t;runId++;update(t);},get startTime(){return startedAt;},get runId(){return runId;},get ended(){return ended;},
  inspect(){return {...marquee,cycle,centerX:inscriptionX.value,ended,act,phase:cue.value.w,fan:fanWidth.value,violet:cue.value.z,dominant:'#'+curtainHue.value.getHexString()};},
  setNight(on){power.value=+on;beams.visible=on;scatter.visible=on;},update};
};
})();
