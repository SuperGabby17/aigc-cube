// Only the active vehicle needs a near-field interior. Build one vertex-coloured mesh
// on first use; position it in the vehicle's frame, independently of the viewer's gaze.
window.makeCityCabins=scene=>{
 const T=THREE,cache=new Map(),material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});
 const root=new T.Group();root.name='第一人称乘员舱';root.visible=false;scene.add(root);
 let current=null;
 function build(style){
  const verts=[],colors=[],shade=new T.Color();
  const face=(points,tint)=>{
   shade.set(tint);
   for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){
    verts.push(...p);colors.push(shade.r,shade.g,shade.b);
   }
  };
  function rod(a,b,r,tint,sides=8){
   const A=new T.Vector3(...a),B=new T.Vector3(...b),axis=B.clone().sub(A).normalize();
   const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.85?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
   const v=new T.Vector3().crossVectors(axis,u);
   const loop=point=>Array.from({length:sides},(_,i)=>{const q=i*Math.PI*2/sides;return point.clone().addScaledVector(u,r*Math.cos(q)).addScaledVector(v,r*Math.sin(q)).toArray();});
   const az=loop(A),bz=loop(B);
   for(let i=0;i<sides;i++){const j=(i+1)%sides;face([az[i],az[j],bz[j],bz[i]],tint);}
  }
  // Cross-sections of the instrument binnacle. The front depression and rolled lip
  // keep a darker silhouette against street and runway lights.
  function consoleDeck(left,right,y,z){
   const rows=[[y-.22,z+.22],[y-.035,z+.19],[y,z+.10],[y+.018,z-.26],[y-.02,z-.47]];
   const tones=['#121c26','#31414c','#222d37','#293741'];
   for(let i=1;i<rows.length;i++){
    const [a,b]=rows[i-1],[c,d]=rows[i];
    face([[left,a,b],[right,a,b],[right,c,d],[left,c,d]],tones[i-1]);
   }
   face(rows.map(([h,l])=>[left,h,l]),'#16242c');face(rows.map(([h,l])=>[right,h,l]),'#16242c');
  }
  function dial(x,y,z,r){
   const arc=(a,length)=>[x+Math.sin(a)*length,y+Math.cos(a)*length,z];
   const disk=Array.from({length:40},(_,i)=>arc(i*Math.PI/20,r*1.09));face(disk,'#0c151d');
   for(let i=0;i<=24;i++){const a=-2.22+i*4.44/24,b=i%4===0,outer=arc(a,r),inner=arc(a,r*(b?.74:.87));inner[2]+=.002;outer[2]+=.002;rod(inner,outer,b?.0018:.0012,i>20?'#b26f64':'#93b5bd',4);}
   const n=arc(-.74,r*.78);rod([x,y,z+.004],[n[0],n[1],z+.004],.0028,'#91d6d8',5);
  }
  function wheel(x,y,z,r){
   const point=a=>[x+r*Math.cos(a),y+r*Math.sin(a),z-r*.26*Math.sin(a)];
   for(let i=0;i<40;i++)rod(point(i*Math.PI/20),point((i+1)*Math.PI/20),.016,i<20?'#31404a':'#25313a',7);
   for(const a of [.12,3.0,4.71])rod([x,y,z],point(a),.019,'#293743');
   face([[x-.077,y+.040,z+.008],[x+.077,y+.040,z+.008],[x+.043,y-.059,z+.016],[x-.043,y-.059,z+.016]],'#30414b');
  }
  function flightDisplay(x,y,z,navigation){
   const quad=(x0,y0,x1,y1,d,c)=>face([[x+x0,y+y0,z+d],[x+x1,y+y0,z+d],[x+x1,y+y1,z+d],[x+x0,y+y1,z+d]],c);
   quad(-.115,-.081,.115,.081,0,'#101e27');
   if(navigation){
    const center=[x,y-.047,z+.002];
    for(const radius of [.036,.066,.094]){let last=null;
     for(let i=0;i<=18;i++){const a=(i/18-.5)*2.1,p=[center[0]+Math.sin(a)*radius,center[1]+Math.cos(a)*radius,center[2]];if(last)rod(last,p,.0008,'#648d89',4);last=p;}
    }
    rod(center,[x+.019,y+.022,z+.004],.0015,'#92bfad',4);rod([x+.019,y+.022,z+.004],[x+.052,y+.042,z+.004],.0015,'#92bfad',4);
   }else{
    quad(-.082,.004,.082,.06,.001,'#294c62');quad(-.082,-.05,.082,.004,.001,'#4d443a');quad(-.082,.003,.082,.006,.002,'#aacbd0');
    for(let j=-2;j<=2;j++){const w=j%2===0?.023:.012;quad(-w,j*.015,w,j*.015+.002,.003,'#95b6bb');}
    quad(-.056,-.001,-.006,.003,.004,'#ddb878');quad(.006,-.001,.056,.003,.004,'#ddb878');
   }
   for(let i=0;i<5;i++){const x0=-.079+i*.038;quad(x0,-.074,x0+.022,-.07,.001,'#52616a');}
  }
  function footwell(left,right,lip,zFront,ceiling){
   const floor=lip-.69,back=.86;
   face([[left,floor,zFront],[right,floor,zFront],[right,floor,back],[left,floor,back]],'#1c272e');
   face([[left,floor,zFront],[right,floor,zFront],[right,lip,zFront],[left,lip,zFront]],'#152028');
   for(const x of [left,right]){
    face([[x,floor,zFront],[x,lip+.12,zFront],[x,lip+.12,back],[x,floor,back]],'#222d35');
    rod([x,lip+.12,zFront],[x,lip+.12,back],.011,'#3a464c');
   }
   face([[left,ceiling,zFront],[right,ceiling,zFront],[right,ceiling,back],[left,ceiling,back]],'#202a31');
   rod([left,ceiling,zFront],[right,ceiling,zFront],.021,'#32404a');
  }
  if(style==='bridge'){
   // Long console and panoramic glazing at the forward observation gallery.
   footwell(-2.45,2.45,-1.18,-3.05,1.62);
   consoleDeck(-2.45,2.45,-1.05,-2.56);
   for(const x of [-1.38,-.94,-.5,.5,.94,1.38])flightDisplay(x,-1.085,-2.356,Math.abs(x)>.8);
   for(const sign of [-1,1]){
    rod([sign*1.93,-1.05,-2.89],[sign*2.2,1.55,-2.47],.051,'#303d49');
    rod([sign*.36,-1.02,-2.61],[sign*1.73,-1.02,-2.61],.007,'#88b9bd');
   }
   rod([-2.45,1.54,-2.47],[2.45,1.54,-2.47],.043,'#364653');
  }else if(style==='air'){
   footwell(-.87,1.8,-.59,-1.48,.75);
   consoleDeck(-.87,1.80,-.42,-1.03);
   [-.18,.14,.47,.80].forEach((x,i)=>flightDisplay(x,-.49,-.828,i%2===1));
   for(let i=0;i<12;i++){const x=-.31+i*.08;rod([x,-.397,-.91],[x+.031,-.397,-.91],.0027,i===5||i===9?'#638b85':'#45515b',5);}
   for(const [a,b] of [[[-.75,-.42,-1.32],[-.62,.68,-.86]],[[.74,-.41,-1.34],[.56,.66,-1.01]]]){
    rod(a,b,.034,'#27333f');rod([a[0]+.025,a[1],a[2]],[b[0]+.022,b[1],b[2]],.012,'#46515a');
   }
   rod([.11,-.39,-1.31],[.54,-.357,-1.29],.009,'#172027');
  }else if(style==='passenger'){
   // Open front window of the driverless shuttle, viewed from its front seat.
   footwell(-.64,1.35,-.74,-1.92,.95);consoleDeck(-.64,1.35,-.70,-1.51);
   rod([-.51,-.78,-.77],[-.51,.61,-.77],.024,'#73938d');
   rod([-.61,-.71,-1.75],[-.57,.60,-1.48],.032,'#394a51');
   rod([1.30,-.71,-1.75],[1.24,.60,-1.48],.032,'#394a51');
  }else{
   const high=style==='tram'||style==='bus';
   const edge=high?1.68:1.22,level=high?-.45:-.36,depth=high?-1.02:-.76;
   footwell(-.68,edge,level-.14,depth-.45,high?.83:.62);
   consoleDeck(-.68,edge,level,depth);
   const instrumentY=level-.047,instrumentZ=depth+.203;
   dial(-.065,instrumentY,instrumentZ,.064);dial(.088,instrumentY,instrumentZ,.053);
   const tint=high?'#384a50':'#293940';
   for(const start of [-.48,.38])for(let i=0;i<4;i++){const y=level-.066+i*.01;rod([start,y,instrumentZ],[start+.15,y,instrumentZ],.0028,'#52606b',5);}
   rod([-.62,level-.075,depth-.34],[-.46,.48,-.31],.027,tint);
   rod([edge,level-.075,depth-.34],[edge-.27,.48,-.47],.028,tint);
   rod([.02,level+.038,depth-.38],[.53,level+.07,depth-.38],.006,'#101b23',6);
   if(style==='tram'){
    rod([.28,-.55,-.65],[.27,-.42,-.60],.014,'#2c373b');rod([.22,-.416,-.60],[.32,-.416,-.60],.018,'#647776');
   }else wheel(0,high?-.53:-.42,high?-.57:-.49,high?.199:.172);
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(verts,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mesh=new T.Mesh(geom,material);mesh.name='乘员舱 · '+style;mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);return mesh;
 }
 function show(target,camera,night){
  const style=target?.seat==='passenger'?'passenger':({airship:'bridge',airliner:'air',flyingCar:'car',bus:'bus',car:'car',tram:'tram'})[target?.kind];
  root.visible=Boolean(style);if(!style)return;
  if(!cache.has(style))cache.set(style,build(style));
  const mesh=cache.get(style);if(current!==mesh){if(current)current.visible=false;mesh.visible=true;current=mesh;}
  const p=target.read();if(!p){root.visible=false;return;}
  root.position.copy(camera.position);root.rotation.y=Math.PI+(p.eye?.yaw??Math.atan2(p.dx,p.dz));
  material.color.setScalar(night?.85:1.8);root.updateMatrixWorld(true);
 }
 return {show,hide(){root.visible=false;}};
};
