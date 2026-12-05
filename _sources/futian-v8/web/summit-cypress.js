/* Compact, cut-out sprays of scale foliage for the row at the summit screen. */
(() => {
'use strict';
window.makeSummitCypresses=(group,rand,register)=>{
 const T=THREE,c=document.createElement('canvas');c.width=512;c.height=256;
 const g=c.getContext('2d'),cols=['#25413c','#2c4942','#345c4e','#3e6954','#47745a','#548365','#638e6c'];
 let seed=815799;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function twig(x,y,endX,endY,color,width){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo((x+endX)*.5+(endX-x)*.17,y+(endY-y)*.29,endX,endY);g.stroke();
 }
 for(let type=0;type<4;type++){
  g.save();g.translate(type*128,0);g.beginPath();g.rect(1,1,126,254);g.clip();g.lineCap='round';
  const center=64+(type-1.5)*1.4;
  twig(center,249,center+1,39,'#5a5948',4.1);
  const leaders=[[-.32,52],[.32,42],[0,9],[-.12,23],[.13,33]];
  leaders.forEach(([side,tip],j)=>{
   const apex=center+side*55+random()*3,bottom=229+random()*7;
   const axis=u=>center+(apex-center)*u+Math.sin(u*5.1+j)*2;
   twig(center,bottom,apex,tip,'#374c40',2.6);
   for(let branch=0;branch<79;branch++){
    const u=(branch+random()*.74)/79,side=branch%2?1:-1,y=bottom+(tip-bottom)*u;
    const breadth=Math.pow(Math.sin(Math.PI*(.13+u*.87)),.68)*(23+random()*13)*(1-.25*u);
    const x=axis(u),ox=x+side*breadth,oy=y-9-18*random()-7*u;
    twig(x,y,ox,oy,cols[Math.min(4,j)],2.1);
    for(let sprig=0;sprig<10;sprig++){
     const v=(sprig+random())/11,sx=x+(ox-x)*v,sy=y+(oy-y)*v*v;
     const length=5+random()*13*(1-v*.40),lean=side*(2+random()*7);
     const idx=Math.min(6,Math.floor(random()*3)+Math.round((1-side*.23)*(.4+j*.45)));
     twig(sx,sy,sx+lean,sy-length,cols[idx],1.7+random()*1.4);
     for(let k=0;k<3;k++){
      const t=(k+1)/4,l=3.2+random()*4.6,dx=(k%2?side:-side)*l*.60;
      twig(sx+lean*t,sy-length*t,sx+lean*t+dx,sy-length*t-l,cols[Math.min(6,idx+(random()>.54?1:0))],1.18);
     }
    }
   }
  });g.restore();
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
 const material=new T.MeshLambertMaterial({map:tex,alphaTest:.40,side:T.DoubleSide,vertexColors:true,emissive:0x07120d});
 const positions=[],colors=[],normals=[],uv=[],indices=[];
 for(const side of [-1,1]){
  const count=side<0?10:9;
  for(let i=0;i<count;i++){
   const t=i/(count-1),x=side*(4.4+12.6*t)+(rand()-.5)*.25,z=(i%2?12.35:10.12)+(rand()-.5)*.58;
   const height=3.0+1.13*t+rand()*1.23,width=1.35+rand()*.39+.25*t,rotation=rand()*Math.PI,type=(i+(side<0?0:2))%4;
   register(x,z,height);const tint=.90+rand()*.10;
   for(let j=0;j<3;j++){
    const a=rotation+j*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a),start=positions.length/3;
    for(const u of [0,.5,1])for(const v of [0,1]){
     const offset=(u-.5)*width*2,bulge=width*.09*(1-Math.abs(u*2-1));
     positions.push(x+dx*offset-dz*bulge,v*height+.035,z+dz*offset+dx*bulge);
     const normal=new T.Vector3(dx*(u-.5),.74+v*.14,dz*(u-.5)+.16).normalize();normals.push(normal.x,normal.y,normal.z);
     const shade=tint*(v?.99:.70);colors.push(shade,shade,shade*.98);
     uv.push((type*128+2+124*u)/512,.004+v*.992);
    }
    for(let k=0;k<2;k++){const b=start+k*2;indices.push(b,b+2,b+3,b,b+3,b+1);}
   }
  }
 }
 const geom=new T.BufferGeometry();for(const [name,arr,n] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])geom.setAttribute(name,new T.Float32BufferAttribute(arr,n));
 geom.setIndex(indices);geom.computeBoundingSphere();const mesh=new T.Mesh(geom,material);mesh.name='山顶题词墙 · 十九株柏树';mesh.userData.count=19;
 group.add(mesh);return mesh;
};
})();
