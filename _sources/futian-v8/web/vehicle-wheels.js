// A wheel's origin is its axle. Positive X points out of its right-hand face,
// positive Z is the car's forward direction. Road rigs use metres throughout.
window.FutianRoadWheels=(()=>{
  'use strict';
  const T=THREE,TAU=2*Math.PI;
  function wheelGeometry(style){
    const rail=style==='rail',far=style==='far',heavy=style==='heavy';
    const n=far?10:rail?18:28;
    const position=[],rgb=[],finish=[],index=[],paint=new T.Color();
    function vertex(x,y,z){
      const i=position.length/3;position.push(x,y,z);rgb.push(paint.r,paint.g,paint.b);
      finish.push(hardness);return i;
    }
    let hardness=0;
    function circle(x,r){
      const start=position.length/3;
      for(let j=0;j<n;j++){const a=TAU*j/n;vertex(x,r*Math.cos(a),r*Math.sin(a));}
      return start;
    }
    function band(x1,r1,x2,r2,tint,metal){
      paint.set(tint);hardness=metal;
      const a=circle(x1,r1),b=circle(x2,r2);
      for(let k=0;k<n;k++){const j=(k+1)%n;index.push(a+k,a+j,b+k,a+j,b+j,b+k);}
    }
    if(far){
      band(-.26,.94,.20,1,'#252a2d',0);band(.20,1,.30,.67,'#252a2d',0);
    }else if(rail){
      band(-.22,.94,-.18,1.025,'#879198',.78);band(-.18,1.025,-.13,1,'#8f989e',.8);
      band(-.13,1,.14,1,'#bec3c5',.8);band(.14,1,.16,.78,'#737c7f',.7);
    }else{
      band(-.29,.66,-.33,.93,'#1c2227',0);
      band(-.33,.93,-.24,.995,'#262a2c',0);band(-.24,.995,-.14,1,'#272b2d',0);
      band(-.14,1,-.111,.983,'#171d20',0);band(-.111,.983,.10,1,'#262a2c',0);
      band(.10,1,.132,.983,'#171d20',0);band(.132,.983,.24,.995,'#282d30',0);
      band(.24,.995,.29,.925,'#2b3032',0);band(.29,.925,.30,.73,'#22282c',0);
      band(.30,.838,.302,.819,'#33383a',0);band(.302,.741,.303,.723,'#33383c',0);
      band(.30,.73,.302,.696,'#899398',.85);band(.302,.696,.224,.65,'#4e5a60',.8);
    }
    // Dark brake rotor behind open spoke windows, with a turned metal rim.
    const rim=rail?.79:.685, hub=heavy?.28:rail?.29:.20;
    band(.125,rim,.128,.016,rail?'#55575b':'#444b4e',.65);
    if(!far)band(.136,.55,.137,.525,'#748084',.72);
    const arms=far?5:heavy?8:rail?6:5;
    for(let k=0;k<arms;k++){
      const angle=TAU*k/arms;
      const branches=(!far&&!heavy&&!rail)?2:1;
      for(let branch=0;branch<branches;branch++){
        const shift=(branch-(branches-1)/2)*.17;
        const polar=(r,t,x)=>vertex(x,r*Math.cos(t),r*Math.sin(t));
        paint.set(heavy?'#a0a9ab':rail?'#697275':'#bcc4c7');hardness=.87;
        const a=polar(hub*.76,angle-.27,.317),b=polar(hub*.76,angle+.21,.321);
        const c=polar(rim,angle+.16+shift,.278),d=polar(rim,angle+.035+shift,.293);
        index.push(a,b,c,a,c,d);
        if(!far){
          paint.set('#535e63');
          const e=polar(hub*.76,angle-.27,.24),f=polar(rim,angle+.035+shift,.213);
          index.push(a,d,e,d,f,e);
        }
      }
    }
    if(far)band(.318,hub,.322,.004,'#858f94',.7);
    else{
      band(.245,hub*1.06,.33,hub,'#7f898f',.7);
      band(.33,hub,.352,hub*.74,'#a3adb2',.81);band(.352,hub*.74,.356,.004,'#49555a',.50);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(position,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geometry.setAttribute('wheelMetal',new T.Float32BufferAttribute(finish,1));
    geometry.setIndex(index);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
  }
  function material(){
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:1,roughness:1});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float wheelMetal;varying float wheelFinish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwheelFinish=wheelMetal;');
      shader.fragmentShader='varying float wheelFinish;\n'+shader.fragmentShader
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.78,.27,wheelFinish);')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=.025+.93*wheelFinish;');
    };return mat;
  }
  function rig(spec){
    return {halfTrack:spec.name==='无人小巴'?1.004:spec.w-.07,front:spec.axle,rear:-spec.axle,radius:spec.rr};
  }
  function steering(curvature,halfTrack,wheelbase,side){
    return Math.atan2(wheelbase*curvature,1-side*halfTrack*curvature);
  }
  function advance(car,meters,k,rig){
    // Mileage and yaw are committed by the collision/signal controller. Keep
    // unwrapped wheel travel across LOD, a red-light stop, and a circuit seam.
    const wheelbase=rig.front-rig.rear;
    const curvature=Math.max(-.71/(wheelbase+.71*rig.halfTrack),Math.min(.71/(wheelbase+.71*rig.halfTrack),k));
    car.wheelCurvature=curvature;
    for(let i=0;i<4;i++){
      const side=(i%2)*2-1,lateral=1-side*rig.halfTrack*curvature;
      car.wheelTravel[i]+=meters*(i<2?lateral:Math.hypot(lateral,wheelbase*curvature));
    }
  }
  function write(array,slot,x,y,z,yaw,roll,radius,stretch){
    // Map compression is in the world's horizontal axes, after rotation.
    // A banked spoke must not acquire an elliptical orbit in the night layout.
    const i=slot*16,sy=Math.sin(yaw),cy=Math.cos(yaw),sx=Math.sin(roll),cx=Math.cos(roll),r=radius*stretch;
    array[i]=cy*r;array[i+1]=0;array[i+2]=-sy*r;array[i+3]=0;
    array[i+4]=sy*sx*r;array[i+5]=cx*radius;array[i+6]=cy*sx*r;array[i+7]=0;
    array[i+8]=sy*cx*r;array[i+9]=-sx*radius;array[i+10]=cy*cx*r;array[i+11]=0;
    array[i+12]=x;array[i+13]=y;array[i+14]=z;array[i+15]=1;
  }
  function create(scene,capacity){
    const mat=material(),meshes=['passenger','heavy','far'].map((style,i)=>{
      const m=new T.InstancedMesh(wheelGeometry(style),mat,capacity*4);
      m.name=['乘用车 · 独立车轮','公交与小巴 · 独立车轮','远景交通 · 独立车轮'][i];
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=0;scene.add(m);return m;
    });
    function put(car,fit,steeringRig,far,stretch){
      const mesh=meshes[far?2:car.kind===4||car.kind===5?1:0],p=car.pose,yaw=Math.atan2(p.dx,p.dz);
      // Changing the physical radius for a near model changes angular speed
      // from here onward. Keep the spokes at their previous phase on this frame.
      if(car.wheelRadius!==fit.radius){
        const difference=1/car.wheelRadius-1/fit.radius;
        for(let i=0;i<4;i++)car.wheelPhaseOffset[i]=(car.wheelPhaseOffset[i]+car.wheelTravel[i]*difference)%TAU;
        car.wheelRadius=fit.radius;
      }
      car.wheelMesh=mesh;car.wheelSlot=mesh.count;
      for(let i=0;i<4;i++){
        const side=(i%2)*2-1,front=i>=2,ax=fit.halfTrack*side,az=front?fit.front:fit.rear;
        const x=p.x+(ax*p.dz+az*p.dx)*stretch,z=p.z+(az*p.dz-ax*p.dx)*stretch;
        const steer=front?steering(car.wheelCurvature,steeringRig.halfTrack,steeringRig.front-steeringRig.rear,side):0;
        const roll=side*(car.wheelTravel[i]/fit.radius+car.wheelPhaseOffset[i]+car.id*.91+i*1.70);
        write(mesh.instanceMatrix.array,mesh.count++,x,.015+fit.radius,z,yaw+steer+(side<0?Math.PI:0),roll,fit.radius,stretch);
      }
    }
    return {meshes,put,begin(){for(const m of meshes)m.count=0;}};
  }
  function rail(parent,centres){
    const mesh=new T.InstancedMesh(wheelGeometry('rail'),material(),centres.length*2);
    mesh.name='钢轨电车 · 独立钢轮';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;parent.add(mesh);
    let previous=NaN,lastStretch=NaN,roll=0;
    function update(z,scale){
      if(z===previous&&scale===lastStretch)return;
      if(Number.isFinite(previous))roll+=(z-previous)*scale/.32;
      previous=z;lastStretch=scale;
      let i=0;
      for(const az of centres)for(const side of [-1,1]){
        write(mesh.instanceMatrix.array,i++,side*.7175,.32,az,side<0?Math.PI:0,side*roll,.32,1/scale);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    return {update,mesh};
  }
  return {create,rig,advance,rail};
})();
