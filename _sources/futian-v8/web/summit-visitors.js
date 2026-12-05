// Sixteen visitors on the upper terrace. Their paths are in the same local
// metres as the stairs and flower bed. One instanced mesh serves each body type.
(() => {
 'use strict';
 const T=THREE,tau=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),ease=t=>t*t*(3-2*t);
 const between=(t,a,b)=>ease(clamp((t-a)/(b-a)));
 function template(child) {
  const pos=[],cols=[],idx=[],joint=[],fabric=[];
  function skin(rows,n,color,bone,fab=0){
   const start=pos.length/3,c=new T.Color(color);
   for(let j=0;j<rows.length;j++){const [y,x,z,w,d]=rows[j];
    for(let i=0;i<n;i++){const t=i/n*tau;pos.push(x+w*Math.sin(t),y,z+d*Math.cos(t));cols.push(c.r,c.g,c.b);joint.push(bone);fabric.push(fab);}
   }
   for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){const a=start+(j-1)*n+i,b=start+(j-1)*n+(i+1)%n;idx.push(a,b,b+n,a,b+n,a+n);}
   for(let i=1;i<n-1;i++)idx.push(start,start+i+1,start+i,start+(rows.length-1)*n,start+(rows.length-1)*n+i,start+(rows.length-1)*n+i+1);
  }
  // Feet point in +Z. The slimmer child torso and higher head/body ratio
  // remain visible next to an adult, even when the two are moving together.
  const hip=child?.57:.88,shoulder=child?.94:1.45,neck=child?1.00:1.53,headH=child?.225:.242;
  const chest=child?.154:.215,waist=child?.126:.167,limb=child?.054:.078;
  skin([[hip-.035,0,0,waist,.112],[hip+.11,0,0,chest*.87,.120],[shoulder-.15,0,.006,chest*.99,.127],[shoulder-.035,0,-.003,chest,.118],[neck-.01,0,0,chest*.5,.083]],12,'#e0e0df',1,1);
  skin([[shoulder-.018,0,0,.082,.07],[neck+.055,0,.006,.065,.066]],9,'#d5a88c',1,2);
  const skull=(y,x,z,w,d)=>[neck+y*headH,x,z,w,d];
  skin([skull(.04,0,.008,.050,.062),skull(.15,0,.014,.078,.080),skull(.36,0,.014,.095,.089),skull(.58,0,.007,.098,.094),skull(.82,0,-.003,.092,.092),skull(.97,0,-.004,.058,.065)],13,'#d8af90',1,2);
  skin([skull(.56,0,-.006,.096,.094),skull(.73,0,-.006,.101,.099),skull(.91,0,-.005,.086,.087),skull(1,0,-.002,.049,.059)],12,'#292729',1,3);
  skin([skull(.37,0,.084,.021,.018),skull(.47,0,.097,.018,.017),skull(.57,0,.084,.010,.012)],7,'#cc9f82',1,2);
  for(const s of [-1,1]){
   const upper=s<0?2:4,lower=upper+1,arm=s<0?6:8,fore=arm+1,legX=s*waist*.62,knee=hip*.51;
   skin([[knee-.036,legX,.013,limb*.79,.064],[knee+.094,legX,.001,limb*.93,.075],[hip-.085,legX,-.004,limb*1.18,.094],[hip+.033,legX*.91,0,limb*1.06,.087]],9,'#484e57',upper,4);
   skin([[.079,legX,0,limb*.64,.054],[.23,legX,-.005,limb*.74,.062],[knee-.08,legX,-.005,limb*.82,.070],[knee+.035,legX,.007,limb*.79,.064]],9,'#49515a',lower,4);
   skin([[.016,legX,.036,limb*.77,child?.092:.117],[.039,legX,.038,limb*.80,child?.097:.120],[.083,legX,.025,limb*.77,.095],[.105,legX,-.010,limb*.66,.061]],9,'#423e3d',lower);
   const x=s*(chest+.012),elbow=shoulder-(child?.195:.278),wrist=elbow-(child?.155:.232);
   skin([[elbow-.035,x+s*.032,.015,limb*.71,.061],[elbow+.06,x+s*.024,-.002,limb*.79,.069],[shoulder-.065,x,-.003,limb*.98,.085],[shoulder+.008,x-s*.039,0,limb*.80,.073]],9,'#d7d5d0',arm,1);
   skin([[wrist+.005,x+s*.052,.041,limb*.57,.047],[elbow-.09,x+s*.042,.026,limb*.72,.058],[elbow+.023,x+s*.032,.016,limb*.73,.061]],9,'#dbd9d1',fore,1);
   skin([[wrist-(child?.072:.102),x+s*.050,.064,.026,.031],[wrist-.046,x+s*.053,.057,.039,.046],[wrist+.024,x+s*.051,.042,.036,.041]],8,'#d9a890',fore,2);
  }
  if(child){skin([[.64,0,-.104,.10,.051],[.72,0,-.139,.115,.070],[.85,0,-.137,.115,.063],[.89,0,-.102,.091,.049]],9,'#be9164',1,5);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.setAttribute('visitorJoint',new T.Float32BufferAttribute(joint,1));g.setAttribute('visitorFabric',new T.Float32BufferAttribute(fabric,1));g.setIndex(idx);g.computeVertexNormals();
  return g;
 }
 const wardrobes=['#52757d','#66736f','#937a62','#b59a78','#96746a','#b6a56e','#698a91','#9b846a','#566574','#865f60','#738292','#766b61','#8d947f','#626e80','#876d56','#817574'];
 function crowd(group,child,people){
  const g=template(child),count=people.length,poses=new T.InstancedBufferAttribute(new Float32Array(count*4),4),colors=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
  g.setAttribute('visitorPose',poses);g.setAttribute('visitorCoat',colors);
  people.forEach((p,i)=>{const c=new T.Color(wardrobes[p.id]);colors.setXYZ(i,c.r,c.g,c.b);});
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});mat.name=child?'儿童访客 · 书包与便服':'成人访客 · 便服';
  mat.customProgramCacheKey=()=>child?'summit-visitor-child-v1':'summit-visitor-adult-v1';
  const dims=child?'vec4(.57,.94,.745,.155)':'vec4(.88,1.45,1.172,.232)';
  mat.onBeforeCompile=s=>{
   s.vertexShader='attribute float visitorJoint;attribute float visitorFabric;attribute vec4 visitorPose;attribute vec3 visitorCoat;\n'+
    'vec3 bendVisitor(vec3 p,vec3 pivot,float a){float sn=sin(a),cs=cos(a);p-=pivot;return pivot+vec3(p.x,cs*p.y-sn*p.z,sn*p.y+cs*p.z);}\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`#include <color_vertex>
    if(visitorFabric==1.)vColor.xyz*=visitorCoat*1.34;else if(visitorFabric==4.)vColor.xyz*=.77+.29*visitorCoat;else if(visitorFabric==3.)vColor.xyz*=.77+.5*visitorCoat;
   `);
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float phase=visitorPose.x,walk=visitorPose.y,bow=visitorPose.z,reach=visitorPose.w;
    vec4 d=${dims};float b=visitorJoint,a=0.,swing=sin(phase);
    if(b>=2.&&b<6.){
     float side=b<4.?-1.:1.,cycle=swing*side;
     if(b==3.||b==5.){float knee=.54*walk*max(0.,-cos(phase)*side);transformed=bendVisitor(transformed,vec3(0.,d.x*.51,.008),knee);}
     transformed=bendVisitor(transformed,vec3(0.,d.x,0.),-.48*walk*cycle);
    }else{
     if(b>=6.){float signArm=b<8.?-1.:1.;float pick=signArm<0.?reach:0.;
      if(b==7.||b==9.)transformed=bendVisitor(transformed,vec3(0.,d.z,.016),-.11-.27*walk*max(0.,swing*signArm)-.30*pick);
      transformed=bendVisitor(transformed,vec3(0.,d.y,0.),.31*walk*swing*signArm-.44*pick-.19*bow);
     }
     transformed=bendVisitor(transformed,vec3(0.,d.x,0.),bow);
    }
    transformed.y+=walk*.017*(1.-cos(phase*2.));`);
  };
  const mesh=new T.InstancedMesh(g,mat,count);mesh.frustumCulled=false;mesh.name=child?'山顶 · 随家人同行的儿童':'山顶 · 瞻仰与散步的访客';group.add(mesh);
  return {people,mesh,poses};
 }
 function bouquet(group){
  const p=[],col=[],idx=[];function face(a,b,c,tint){const k=p.length/3,t=new T.Color(tint);p.push(...a,...b,...c);for(let i=0;i<3;i++)col.push(t.r,t.g,t.b);idx.push(k,k+1,k+2);}
  for(let i=0;i<7;i++){
   const a=i*2.399,r=.06*Math.sqrt(i/6),x=r*Math.cos(a),z=r*Math.sin(a),y=.20+.045*Math.sin(i*1.64);
   face([-.004,0,0],[.004,0,.002],[x,y,z],'#667953');
   for(let j=0;j<6;j++){
    const h=j*tau/6,b=(j+1)*tau/6;
    face([x,y+.020,z],[x+.034*Math.cos(h),y+.005,z+.034*Math.sin(h)],[x+.034*Math.cos(b),y+.005,z+.034*Math.sin(b)],i%3?'#f3ddac':'#e8c172');
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const flower=new T.InstancedMesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),2);flower.name='访客手持和敬献的花束';flower.frustumCulled=false;group.add(flower);return flower;
 }
 window.makeSummitVisitors=(parent,sx,upper,sz)=>{
  const group=new T.Group();group.name='莲花山顶 · 访客';group.position.set(sx,upper,sz);parent.add(group);
  const xy=[[.66,-10.75],[-3.7,-9.35],[3.65,-9.3],[-5.15,-9.75],[8.1,-11.85],[8.85,-11.6],[15.4,-16.1],[16.18,-15.94],[-17.5,-13.1],[-16.4,-13.6],[-7.6,-30.1],[-5.7,-30.3],[8.65,20.5],[-7.8,21.1],[18.1,4.7],[-13.8,-20.5]];
  const people=xy.map(([x,z],id)=>({id,x,z,child:id===5||id===7,scale:[1,1.045,.96,.98,1.005,1.02,.99,.95,1.045,.965,.98,1.02,1.04,.955,.99,1.025][id]}));
  const batches=[crowd(group,false,people.filter(p=>!p.child)),crowd(group,true,people.filter(p=>p.child))],flower=bouquet(group),dummy=new T.Object3D(),plan=window.FutianSummit;
  const floor=(x,z)=>plan?plan.pavingHeight(plan.x+x,plan.z+z)-plan.upper:.035;
  function pose(p,t){
   const i=p.id;let x=p.x,z=p.z,yaw=Math.atan2(-x,-z),bow=0,walk=0,reach=0,phase=t*(p.child?6.44:5.52)+i*.73,deposit=0,replace=0;
   if(i===0){
    const u=(t+4.5)%46,approach=between(u,0,8)-between(u,23,31);
    z+=3.77*approach;walk=Math.max(0,Math.sin(Math.PI*clamp(u/8)),Math.sin(Math.PI*clamp((u-23)/8)))*.62;
    if(u>20&&u<34)yaw=Math.PI*(between(u,20.5,23)-between(u,31,34));else yaw=0;
    bow=.86*(between(u,8.8,12.8)-between(u,15.0,18.7));reach=.92*(between(u,8.7,12)-between(u,15.1,18.5));
    deposit=between(u,12.9,15.2);replace=between(u,38.7,43.3);
   }else if(i===1||i===2){
    const period=i===1?31:39,u=(t+(i===1?2.7:17.5))%period;
    bow=(i===1?.52:.39)*(between(u,2,4.7)-between(u,6.8,9.9));
   }else if(i===6||i===7||i===14||i===15){
    const k=i===6||i===7?0:i===14?1:2;
    const angle=t*[.09,.079,.108][k]+[.20,1.21,1.77][k],rx=[1.95,1.60,3.1][k],rz=[6.5,4.35,1.63][k];
    x+=rx*Math.cos(angle);z+=rz*Math.sin(angle);yaw=Math.atan2(-rx*Math.sin(angle),rz*Math.cos(angle));
    walk=.34+.46*Math.abs(Math.cos(angle));phase+=.14*Math.sin(angle);
   }else if(i===8||i===9){yaw=i===8?-.99:2.0;bow=.027*(1+Math.sin(t*.53+i));}
   else if(i===10||i===11)yaw=Math.PI+.26*(i===10?1:-1);
   else if(i===12||i===13)yaw=Math.atan2(-x*.8,15.9-z);
   else if(i===5)yaw+=.28*Math.sin(t*.26);
   return {x,z,y:floor(x,z),yaw,walk,bow,reach,phase,deposit,replace};
  }
  function update(t,visible=true){
   group.visible=!!visible;if(!visible)return;
   for(const {mesh,people,poses} of batches){
    people.forEach((p,i)=>{const q=pose(p,t);
     dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(0,q.yaw,0);dummy.scale.setScalar(p.firstPerson?0:p.scale);dummy.updateMatrix();
     mesh.setMatrixAt(i,dummy.matrix);poses.setXYZW(i,q.phase,q.walk,q.bow,q.reach);
     if(p.id===0){
      // The bouquet follows the same elbow, shoulder and hip rotations as
      // the right hand. Its replacement appears back in the waiting area.
      let handY=.885,handZ=.062;
      function bend(py,pz,a){const y=handY-py,z=handZ-pz;handY=py+Math.cos(a)*y-Math.sin(a)*z;handZ=pz+Math.sin(a)*y+Math.cos(a)*z;}
      bend(1.172,.016,-.11-.27*q.walk*Math.max(0,-Math.sin(q.phase))-.30*q.reach);
      bend(1.45,0,-.31*q.walk*Math.sin(q.phase)-.44*q.reach-.19*q.bow);
      bend(.88,0,q.bow);handY+=q.walk*.017*(1-Math.cos(q.phase*2));
      const gx=q.x-.278*Math.cos(q.yaw)+handZ*Math.sin(q.yaw),gz=q.z+.278*Math.sin(q.yaw)+handZ*Math.cos(q.yaw),gy=q.y+handY;
      const placeZ=-6.02,k=q.deposit;
      dummy.position.set(T.MathUtils.lerp(gx,.49,k),T.MathUtils.lerp(gy,floor(.49,placeZ)+.055,k),T.MathUtils.lerp(gz,placeZ,k));
      dummy.rotation.set(-.28-.97*k,q.yaw*(1-k),-.12-.18*k);dummy.scale.setScalar(1-q.replace);dummy.updateMatrix();flower.setMatrixAt(0,dummy.matrix);
      dummy.position.set(gx,gy,gz);dummy.rotation.set(-.28,q.yaw,-.12);dummy.scale.setScalar(q.replace);dummy.updateMatrix();flower.setMatrixAt(1,dummy.matrix);
      flower.instanceMatrix.needsUpdate=true;
     }
    });poses.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true;
   }
  }
  update(0,true);
  return {group,update,people,pose,batches,stats:{visitors:16,adults:14,children:2,drawCalls:3},inspect(t=0){return people.map(p=>({id:p.id,child:p.child,...pose(p,t)}));}};
 };
})();
