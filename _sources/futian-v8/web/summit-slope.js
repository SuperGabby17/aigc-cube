// Taper the raised viewing terrace back into the sampled mountainside.
// Preserve the three approach cuts so the connecting stair flights stay exposed.
window.makeSummitSlope=(group,plan,ground,stone,Batch)=>{
 const T=THREE,mesh=new Batch(),patches=[],sx=plan.x,sz=plan.z,H=plan.upper;
 const profile=[0,.11,.26,.45,.69,1],rim=plan.bounds;
 const approaches=[[-30.9,-12.7],[31.7,-12],[4,27.9]];
 function sample(x,z,t){
  const nx=x+(x*.50)*t,nz=z+((z+7)*.50)*t,y=ground(sx+nx,sz+nz)-H-.27;
  const gateDist=Math.min(...approaches.map(([a,b])=>Math.hypot(a-x,b-z)));
  const blend=T.MathUtils.smoothstep(gateDist,2.9,7.2)*Math.pow(1-t,1.18);
  return [nx,Math.max(y,y+(-.64-y)*blend),nz];
 }
 function triangle(a,b,c,tint){
  mesh.face([a,b,c],tint);
  const [x,,z]=a,ux=b[0]-x,uz=b[2]-z,vx=c[0]-x,vz=c[2]-z;
  const den=ux*vz-uz*vx;if(Math.abs(den)<.00001)return;
  patches.push({x,z,ux,uz,vx,vz,den,y:a[1],dy:b[1]-a[1],ey:c[1]-a[1],left:Math.min(x,b[0],c[0]),right:Math.max(x,b[0],c[0]),low:Math.min(z,b[2],c[2]),high:Math.max(z,b[2],c[2])});
 }
 for(let i=0;i<rim.length;i++){
  const [x,z]=rim[i],[xx,zz]=rim[(i+1)%rim.length],parts=Math.ceil(Math.hypot(x-xx,z-zz)/2.1);
  const vertex=(j,t)=>sample(x+(xx-x)*j/parts,z+(zz-z)*j/parts,t);
  for(let j=0;j<parts;j++){
   const a=vertex(j,0),b=vertex(j+1,0);
   stone.face([a,b,[b[0],.033,b[2]],[a[0],.033,a[2]]],'#888c82');
   for(let k=1;k<profile.length;k++){
    const p=vertex(j,profile[k-1]),q=vertex(j+1,profile[k-1]),r=vertex(j+1,profile[k]),s=vertex(j,profile[k]);
    const value=.94+.08*Math.sin(p[0]*.34+p[2]*.18);
    const c=new T.Color(k<3?'#495d3c':'#3d573b').multiplyScalar(value);
    triangle(p,q,r,c);triangle(p,r,s,c);
   }
  }
 }
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 bankPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbankPos=position;');
  sh.fragmentShader='varying vec3 bankPos;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 s=bankPos.xz;float d=length(fwidth(s));float v=sin(s.x*1.31+sin(s.y*.8))*sin(s.y*1.56+s.x*.4);
   float grit=sin(17.*s.x+5.*s.y)*sin(23.*s.y-7.*s.x)*(1.-smoothstep(.016,.16,d));
   diffuseColor.rgb*=.99+.12*v+.085*grit;`);
 };
 mesh.add(group,mat,'观景台外缘 · 林下护坡');
 plan.slopeHeight=(x,z)=>{
  x-=sx;z-=sz;if(Math.abs(x)>49||z< -65||z>46)return null;
  for(const p of patches){
   if(x<p.left||x>p.right||z<p.low||z>p.high)continue;
   const dx=x-p.x,dz=z-p.z,u=(dx*p.vz-dz*p.vx)/p.den,v=(p.ux*dz-p.uz*dx)/p.den;
   if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return H+p.y+p.dy*u+p.ey*v;
  }return null;
 };
};
