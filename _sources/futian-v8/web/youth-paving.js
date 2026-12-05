// Survey-space material map. The public plaza, reflecting pools and city sidewalks
// retain their surveyed outlines; the layout of the individual stones is an interpretation.
(() => {
'use strict';
const T=THREE, bounds=[-20,-224,256], size=1024;
function zoning(geo,walkingPaths){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const g=canvas.getContext('2d',{alpha:false}),k=size/bounds[2];
 g.fillStyle='black';g.fillRect(0,0,size,size);g.scale(k,k);g.translate(-bounds[0],-bounds[1]);
 function path(points,close=false){g.beginPath();points.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));if(close)g.closePath();}
 function line(points,width,color){path(points);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
 const grey='rgb(255,123,0)',border='rgb(255,30,0)',pale='rgb(255,224,0)',tactile='rgb(255,145,98)',channel='rgb(255,65,255)';
 // Chip-seal utility reinstatements lie wholly under the mapped carriageway, including their joints.
 for(const road of FutianRoadSections.roads){
  if(!['金田路','红荔路','福中一路'].includes(road.name)||road.tunnel||Number(road.layer)>0)continue;
  g.save();path(road.points);g.strokeStyle='rgb(0,115,116)';g.lineWidth=road.width||8;g.stroke();
  const pts=road.points;
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[dx,dz]=[pts[i][0]-x,pts[i][1]-z],length=Math.hypot(dx,dz);if(length<22)continue;
   const a=Math.atan2(dz,dx);
   for(let distance=12;distance<length-5;distance+=39.6){
    const cx=x+dx*distance/length,cz=z+dz*distance/length;if(cx< -20||cx>234||cz< -224||cz>32)continue;
    g.save();g.translate(cx,cz);g.rotate(a);g.fillStyle='rgb(0,33,225)';g.fillRect(-2.2,-road.width*.36,4.35,road.width*.38);
    g.fillStyle='rgb(0,69,200)';g.fillRect(-2.04,-road.width*.36+.12,4.03,road.width*.38-.24);g.restore();
   }
  }g.restore();
 }
 // Paving on the mapped approaches; a tactile strip follows the centre of the clear sidewalk.
 for(const w of walkingPaths){
  if(w.cross||w.y>.4||w.civicDeck)continue;
  const points=w.path.points;
  if(!points.some(([x,z])=>x>=bounds[0]-5&&x<=bounds[0]+bounds[2]+5&&z>=bounds[1]-5&&z<=bounds[1]+bounds[2]+5))continue;
  line(points,w.width,grey);
  if(['way/853620180','way/776182785','way/853620184'].includes(w.id)){
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],lateral=Math.abs(b[0]-a[0])>Math.abs(b[1]-a[1]);
    line([a,b],.43,lateral?'rgb(255,145,111)':tactile);
   }
  }
 }
 const plaza=geo.areas.find(a=>a.id==='way/617152044');
 g.save();path(plaza.outer,true);g.fillStyle=grey;g.fill();g.clip();g.lineJoin='round';
 // Wide stone kerb, a pale seam, and a fan of dark sawn inlays echo the curved cascade.
 path(plaza.outer,true);g.strokeStyle=border;g.lineWidth=2.0;g.stroke();
 path(plaza.outer,true);g.strokeStyle=pale;g.lineWidth=.30;g.stroke();
 for(const r of [37,46.6,56.2,65.8,75.4]){
  for(const [offset,w,col] of [[0,.52,border],[.49,.18,pale]]){
   g.beginPath();g.arc(121.6,-121.2,r+offset,-1.55,1.47);g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
 }
 for(const [x,z] of [[168,-154]]){
  g.fillStyle='rgb(255,169,0)';g.fillRect(x-16.05,z-12.84,32.1,25.68);
  g.strokeStyle=channel;g.lineWidth=.36;g.strokeRect(x-16.57,z-13.35,33.14,26.7);
 }
 // Continuous warning field at the turn and an unobstructed route beside the fountain.
 line([[178.04,-40.25],[182,-44.5],[182,-106.8],[187,-112],[187,-169]],.52,tactile);
 for(const [x,z] of [[182,-44.5],[182,-106.8],[187,-112],[187,-169]]){g.fillStyle='rgb(255,145,151)';g.fillRect(x-.52,z-.52,1.04,1.04);}
 g.restore();
 const tex=new T.CanvasTexture(canvas);tex.anisotropy=2;return tex;
}
function stoneTile(){
 // Staggered flamed stone, with real-scale aggregate, eased edges and packed micro-normal.
 const n=384,data=new Uint8Array(n*n*4),hash=(x,z)=>{
  let v=Math.imul(x+305,73856093)^Math.imul(z+741,19349663);v=Math.imul(v^(v>>>16),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967296;
 };
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){
  const row=Math.floor(z/32),ax=(x+(row%2)*32)%n,col=Math.floor(ax/64),ix=ax%64,iz=z%32;
  const edge=Math.min(ix+.5,63.5-ix,iz+.5,31.5-iz),a=hash(x,z),b=hash(x>>1,z>>1),grain=(a-.5)*.15+(b-.5)*.11;
  const level=.51+(hash(col,row)-.5)*.16+grain+(a>.963?.16:0)-(b<.039?.13:0);
  const bevel=Math.min(1,edge/1.65),idx=(z*n+x)*4;
  data[idx]=Math.round(255*level*(.57+.43*bevel));
  data[idx+1]=Math.round(128+34*(a-.5)+53*(ix<2?1:ix>61?-1:0)*(1-bevel));
  data[idx+2]=Math.round(128+39*(b-.5)+52*(iz<2?1:iz>29?-1:0)*(1-bevel));data[idx+3]=255;
 }
 const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
function accessCover(){
 const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');
 g.fillStyle='#737373';g.fillRect(0,0,192,192);
 function ring(r,color,width){g.beginPath();g.arc(96,96,r,0,2*Math.PI);g.strokeStyle=color;g.lineWidth=width;g.stroke();}
 ring(90,'#383838',7);ring(85,'#a4a4a4',2);ring(82,'#494949',2);
 g.save();g.beginPath();g.arc(96,96,81,0,2*Math.PI);g.clip();
 for(let row=-2;row<18;row++)for(let col=-2;col<18;col++){
  const x=col*14+(row%2)*7,y=row*12;
  g.strokeStyle='#474747';g.lineWidth=3;g.beginPath();g.moveTo(x-3,y+3);g.lineTo(x+3,y-3);g.stroke();
  g.strokeStyle='#acacac';g.lineWidth=1.4;g.beginPath();g.moveTo(x-2,y+4);g.lineTo(x+4,y-2);g.stroke();
 }
 g.restore();g.fillStyle='#646464';g.beginPath();g.arc(96,96,25,0,2*Math.PI);g.fill();ring(25,'#929292',2);
 g.fillStyle='#b0b0b0';g.textAlign='center';g.textBaseline='middle';g.font='bold 28px sans-serif';g.fillText('雨',96,96);
 for(const x of [29,163]){g.fillStyle='#363636';g.fillRect(x-3,90,6,12);}
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex;
}
const chunk=`
 uniform sampler2D youthZoning,youthGranite,youthCover;
 struct YouthFinish{float amount;vec3 diffuse;float wetness;vec2 relief;};
 YouthFinish youthFinish(vec2 p,bool roadway){
  YouthFinish f=YouthFinish(0.,vec3(0.),0.,vec2(0.));
  if(p.x< -20.||p.x>212.||p.y< -215.||p.y>10.)return f;
  vec2 coord=(p-vec2(-20.,-224.))/256.;
  vec3 zone=texture2D(youthZoning,vec2(coord.x,1.-coord.y)).rgb;
  if(roadway){
   if(zone.r>.40||zone.b<.25)return f;
   float repair=smoothstep(.50,.80,zone.b);
   f.amount=repair*.91;f.diffuse=vec3(.114,.124,.128)*(.62+.62*zone.g);f.wetness=.42;return f;
  }
  if(zone.r<.02)return f;
  vec2 tileUV=(vec2(.9998*p.x-.018*p.y,.018*p.x+.9998*p.y))/4.8;
  vec3 stone=texture2D(youthGranite,tileUV).rgb;
  float dark=1.-smoothstep(.17,.43,zone.g),ivory=smoothstep(.56,.81,zone.g);
  vec3 base=mix(vec3(.40,.405,.385),vec3(.16,.18,.192),dark);
  base=mix(base,vec3(.61,.607,.54),ivory);
  float tactile=smoothstep(.20,.32,zone.b)*(1.-smoothstep(.65,.80,zone.b));
  float drain=smoothstep(.73,.92,zone.b),dots=smoothstep(.44,.56,zone.b);
  vec2 grid=p*12.;vec2 fw=fwidth(grid);float aa=1.-smoothstep(.20,.95,max(fw.x,fw.y));
  vec2 raised=.5+.5*cos(6.28318*grid);
  float rib=mix(mix(raised.x,raised.y,smoothstep(.40,.43,zone.b)),raised.x*raised.y,dots);
  base=mix(base,vec3(.51,.40,.235)*(.80+.25*mix(.5,rib,aa)),tactile);
  float grate=1.-smoothstep(.08,.42,abs(fract(grid.x+grid.y)-.5));
  base=mix(base,vec3(.12,.14,.15)*mix(.7,1.-.65*grate,aa),drain);
  f.amount=smoothstep(.02,.92,zone.r);f.diffuse=base*(.39+1.02*stone.r);
  f.wetness=clamp(.20+.37*dark+.13*drain-.09*tactile,0.,1.);
  f.relief=(stone.gb-.5)*(1.1-.68*dark);
  vec2 pit=p-vec2(184.3,-132.4);
  vec2 second=p-vec2(178.25,-62.3);if(dot(second,second)<dot(pit,pit))pit=second;
  float radius=length(pit);
  if(radius<.56){
   float footprint=max(.002,fwidth(radius));
   float surround=1.-smoothstep(.49-footprint,.49+footprint,radius);
   float lid=1.-smoothstep(.42-footprint,.42+footprint,radius);
   float iron=texture2D(youthCover,clamp(vec2(.5)+pit*vec2(1.,-1.)/.87,.002,.998)).r;
   f.diffuse=mix(f.diffuse,vec3(.26,.265,.257),surround);
   f.diffuse=mix(f.diffuse,vec3(.13,.14,.145)*(.27+iron*1.7),lid);
   f.wetness=mix(f.wetness,.70,lid);
  }
  return f;
 }
`;
window.makeYouthPaving=(geo,walkingPaths)=>{
 const uniforms={youthZoning:{value:zoning(geo,walkingPaths)},youthGranite:{value:stoneTile()},youthCover:{value:accessCover()}};
 function applyDay(mat,roadway){
  const old=mat.onBeforeCompile;
  mat.onBeforeCompile=function(s,renderer){old.call(this,s,renderer);Object.assign(s.uniforms,uniforms);
   s.vertexShader='varying vec2 youthPosition;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n youthPosition=position.xz;');
   s.fragmentShader='varying vec2 youthPosition;\n'+chunk+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>\n YouthFinish yf=youthFinish(youthPosition,${roadway?'true':'false'});diffuseColor.rgb=mix(diffuseColor.rgb,yf.diffuse,yf.amount);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.91-.53*yf.wetness,yf.amount);');
  };mat.customProgramCacheKey=()=>roadway?'youth-dry-road':'youth-dry-stone';mat.needsUpdate=true;
 }
 return {uniforms,chunk,applyDay};
};
})();
