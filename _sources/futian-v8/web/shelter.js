// A shared, editable Blender model placed at a subset of the mapped Futian bus stops.
(() => {
'use strict';
const T=THREE;
const bins=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
function decodeDeltas(encoded){
  const b=bins(encoded),out=[];let prev=0,number=0,shift=0;
  for(const byte of b){
    number|=(byte&127)<<shift;
    if(byte&128){shift+=7;continue;}
    prev+=(number>>>1)^-(number&1);out.push(prev);number=0;shift=0;
  }
  return out;
}
function geometry(raw){
  const g=new T.BufferGeometry(),pos=new Float32Array(raw.n*3),normal=new Int8Array(raw.n*3),paint=new Uint8Array(raw.n*3),palette=bins(raw.c);
  for(let i=0;i<raw.n;i++)paint.set(raw.pal[palette[i]],3*i);
  for(let j=0;j<3;j++){
    const palette=decodeDeltas(raw.p[j][0]),points=decodeDeltas(raw.p[j][1]),norm=bins(raw.v[j]);
    for(let i=0;i<raw.n;i++){pos[i*3+j]=palette[points[i]]*.001;normal[i*3+j]=norm[i]-127;}
  }
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(normal,3,true));g.setAttribute('color',new T.BufferAttribute(paint,3,true));
  if(raw.uv){const uv=new Uint8Array(raw.n*2),u=bins(raw.uv[0]),v=bins(raw.uv[1]);for(let i=0;i<raw.n;i++){uv[i*2]=u[i];uv[i*2+1]=v[i];}g.setAttribute('uv',new T.BufferAttribute(uv,2,true));}
  g.setIndex(new T.BufferAttribute(Uint16Array.from(decodeDeltas(raw.i)),1));g.computeBoundingSphere();return g;
}
function stationAtlas(names){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
 const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,512,512);
 names.forEach((name,i)=>{
   c.save();c.translate((i%4)*128,Math.floor(i/4)*256);c.fillStyle='#c5ccbe';c.fillRect(0,0,128,256);
   c.fillStyle='#164e57';c.fillRect(0,0,128,54);c.fillStyle='#dcf5e8';c.font='bold 16px sans-serif';c.fillText('深圳公交',7,24);
   c.font='8px sans-serif';c.fillText('SHENZHEN BUS',8,41);c.fillStyle='#233b3f';c.font='bold 17px sans-serif';c.fillText(name,7,77,115);
   c.fillStyle='#147f86';c.fillRect(9,88,107,3);c.fillStyle='#345053';c.font='9px sans-serif';c.fillText('乘车指引  /  INFORMATION',8,106,113);
   c.strokeStyle='#a2aea9';c.lineWidth=1;
   for(let j=0;j<6;j++){c.beginPath();c.moveTo(8,123+j*15);c.lineTo(119,126+j*15);c.stroke();}
   for(let j=0;j<5;j++){c.beginPath();c.moveTo(20+j*21,115);c.lineTo(12+j*20,205);c.stroke();}
   c.strokeStyle='#197e88';c.lineWidth=3;c.beginPath();c.moveTo(22,122);c.lineTo(49,147);c.lineTo(49,176);c.lineTo(95,184);c.stroke();
   for(const [x,y] of [[22,122],[49,147],[49,164],[49,176],[70,180],[95,184]]){c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fillStyle='#edf0df';c.fill();c.lineWidth=1;c.stroke();}
   c.fillStyle='#24464a';c.font='9px sans-serif';c.fillText('福田中心区',8,222);c.fillStyle='#1b555d';c.fillRect(0,235,128,21);
   c.fillStyle='#d7e6dc';c.font='7px monospace';c.fillText('FUTIAN  /  BUS STOP',9,249);c.restore();
 });
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function anchors(geo,roads,inside,closestPoint,poles,stopSites){
 const wanted={'少年宫':'红荔路','少年宫东':'金田路','市民中心东':'金田路','关山月美术馆 ②':'红荔路','市民中心':'福中路'};
 const out=[];
 for(const stop of geo.furniture){
   if(stop.kind!=='bus_stop'||!wanted[stop.name])continue;
   const same=roads.filter(r=>r.name===wanted[stop.name]),p=stopSites.get(stop.id)||closestPoint(same,stop.x,stop.z,35);if(!p)continue;
   const side=p.side||Math.sign((stop.x-p.x)*(-p.dz)+(stop.z-p.z)*p.dx)||Math.sign(p.road.oneway)||1;
   const outward=[-p.dz*side,p.dx*side],forward=[p.dx,p.dz],margin=p.road.width/2;
   let best=null;
   // Shift along the mapped stop frontage to leave the freestanding route sign clear.
   for(const shift of [5.15,-5.15,7.25,-7.25])for(const setback of [1.95,2.5,3.15]){
     if(best)break;
     const x=p.x+forward[0]*shift+outward[0]*(margin+setback),z=p.z+forward[1]*shift+outward[1]*(margin+setback);
     let clear=!poles.some(([px,pz])=>{
       const dx=px-x,dz=pz-z;
       return Math.abs(dx*forward[0]+dz*forward[1])<4.65&&Math.abs(dx*outward[0]+dz*outward[1])<1.47;
     });
     if(!clear)continue;
     for(const along of [-4.42,-2.2,0,2.2,4.42])for(const depth of [-1.26,0,1.26]){
       const cx=x+forward[0]*along+outward[0]*depth,cz=z+forward[1]*along+outward[1]*depth;
       if(inside(cx,cz)){clear=false;break;}
       for(const rr of roads){
         const q=closestPoint([rr],cx,cz,rr.width*.5+.17);if(q){clear=false;break;}
       }
       if(!clear)break;
     }
     if(clear)best={id:stop.id,name:stop.name,x,z,dx:-outward[0],dz:-outward[1],shift,setback,sourceX:stop.x,sourceZ:stop.z};
   }
   if(best&&!out.some(o=>Math.hypot(o.x-best.x,o.z-best.z)<9.75))out.push(best);
 }
 return out;
}
window.makeFutianShelters=(scene,geo,roads,inside,closestPoint,poles,stopSites)=>{
 const asset=window.FutianShelterAsset,stations=anchors(geo,roads,inside,closestPoint,poles,stopSites),group=new T.Group(),names=[...new Set(stations.map(s=>s.name))];
 group.name='福田 · Blender 公交候车亭';group.userData.locations=stations;scene.add(group);
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.48});
 const glass=new T.MeshStandardMaterial({vertexColors:true,color:0xe7fffc,roughness:.16,metalness:.22,transparent:true,opacity:.29,depthWrite:false,side:T.FrontSide,envMapIntensity:1.2});
 const light=new T.MeshBasicMaterial({vertexColors:true,map:stationAtlas(names),toneMapped:false});
 light.onBeforeCompile=s=>{
   s.vertexShader='attribute float stationTile;\n'+s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   if(uv.x<.001&&uv.y<.001)vMapUv=vec2(.994,.007);
   else vMapUv=vec2((mod(stationTile,4.)+.010+.98*uv.x)*.25,(1.-floor(stationTile/4.)+.018+.964*uv.y)*.5);`);
 };light.customProgramCacheKey=()=>'futian-stop-atlas-2';
 const sets={};
 for(const [key,material] of Object.entries({metal,glass,light})){
   const g=geometry(asset[key]);const m=new T.InstancedMesh(g,material,Math.max(1,stations.length));
   if(key==='light')g.setAttribute('stationTile',new T.InstancedBufferAttribute(new Float32Array(Math.max(1,stations.length)),1));
   m.frustumCulled=false;m.count=0;m.name='候车亭 · '+key;sets[key]=m;group.add(m);
 }
 const tmp=new T.Object3D(),frustum=new T.Frustum(),combine=new T.Matrix4(),ball=new T.Sphere(new T.Vector3(),5.15);
 let modelScale=1,count=0;
 const perStop=Object.values(asset).reduce((s,a)=>s+a.count/3,0);
 function setNight(on,compression=.88){modelScale=on?1/compression:1;light.color.setScalar(on?1.24:.76);glass.opacity=on?.30:.20;}
 function update(camera,quality=1){
   if(!group.visible||!camera)return;count=0;frustum.setFromProjectionMatrix(combine.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   const far=(quality<.68?92:144)*modelScale;
   for(const s of stations){
     const dx=s.x-camera.position.x,dz=s.z-camera.position.z;
     ball.center.set(s.x,1.5,s.z);if(dx*dx+dz*dz+(camera.position.y-1.5)**2>far*far||!frustum.intersectsSphere(ball))continue;
     tmp.position.set(s.x,.034,s.z);tmp.rotation.y=Math.atan2(s.dx,s.dz);tmp.scale.set(modelScale,1,modelScale);tmp.updateMatrix();
     sets.metal.setMatrixAt(count,tmp.matrix);sets.glass.setMatrixAt(count,tmp.matrix);sets.light.setMatrixAt(count,tmp.matrix);
     sets.light.geometry.attributes.stationTile.setX(count,names.indexOf(s.name));count++;
   }
   for(const obj of Object.values(sets)){obj.count=count;obj.instanceMatrix.needsUpdate=true;}sets.light.geometry.attributes.stationTile.needsUpdate=true;
 }
 const control={group,setNight,update,stations,stats(){return {enabled:group.visible,detected:stations.length,visible:group.visible?count:0,draws:group.visible&&count?3:0,nearTriangles:perStop,farTriangles:0};},setVisible(on){group.visible=!!on;return this.stats();}};
 window.futianShelters=control;return control;
};
})();
