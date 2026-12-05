// The public entrance faces the westbound Hongli Road carriageway. Building
// furniture follows the surveyed facade; the pickup bays follow the road.
(() => {
  'use strict';
  const T=THREE,roadId='way/1051517025',bayDepth=3.25;
  const vehicles=[
    {station:-77.2,kind:0,paint:'#658492',label:'雾蓝轿跑'},
    {station:-63.5,kind:3,paint:'#c6c5b8',label:'珍珠银商务车'}
  ];
  function bayWidth(id,x){
    if(id!==roadId)return 0;
    const t=T.MathUtils.clamp(Math.min((x+88)/6,(-53-x)/6),0,1);
    return bayDepth*t*t*(3-2*t);
  }
  window.FutianRongPickup={bayWidth};

  function parkingPose(station){
    const road=FutianRoadSections.roadById.get(roadId);
    for(let i=1;i<road.points.length;i++){
      const [ax,az]=road.points[i-1],[bx,bz]=road.points[i];
      if(station<Math.min(ax,bx)||station>Math.max(ax,bx)||bx===ax)continue;
      const length=Math.hypot(bx-ax,bz-az);
      const dx=(bx-ax)/length*road.oneway,dz=(bz-az)/length*road.oneway;
      const cross=road.width/2+bayDepth*.5;
      return {x:station-dz*cross,z:az+(bz-az)*(station-ax)/(bx-ax)+dx*cross,dx,dz};
    }
  }
  const spots=vehicles.map(v=>({...v,...parkingPose(v.station)}));
  function scaleFor(night){return night?1/FutianLayout.horizontal:1;}
  window.FutianRongFrontageSolids=night=>spots.map(s=>{
    const stretch=scaleFor(night),halfL=(s.kind===3?2.65:2.42)*stretch,halfW=(s.kind===3?1.07:1.00)*stretch;
    const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([w,l])=>FutianRongPlan.local({
      x:s.x+s.dx*l*halfL+s.dz*w*halfW,z:s.z+s.dz*l*halfL-s.dx*w*halfW
    },night));
    const us=corners.map(p=>p.u),vs=corners.map(p=>p.v);
    return [Math.min(...us),Math.max(...us),Math.min(...vs),Math.max(...vs),0,s.kind===3?1.93:1.45];
  });

  function bankSignAtlas(){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
    const ctx=canvas.getContext('2d');
    for(const [i,title,en,ink] of [
      [0,'中国建设银行','China Construction Bank','#154c85'],
      [1,'银行营业厅','BANKING HALL','#284c53']
    ]){
      ctx.save();ctx.translate(0,i*128);
      const enamel=ctx.createLinearGradient(0,0,0,128);
      enamel.addColorStop(0,'#cbd3d4');enamel.addColorStop(.19,'#ecf0eb');enamel.addColorStop(.78,'#dce3df');enamel.addColorStop(1,'#afb9bd');
      ctx.fillStyle=enamel;ctx.fillRect(0,0,1024,128);ctx.fillStyle=ink;ctx.strokeStyle=ink;
      if(i===0){
        // Interlocked geometric strokes with an open mouth at the right.
        ctx.save();ctx.translate(134,63);ctx.rotate(-Math.PI/4);
        ctx.lineWidth=9;ctx.lineJoin='miter';ctx.beginPath();ctx.moveTo(26,-9);ctx.lineTo(26,-27);
        ctx.lineTo(-26,-27);ctx.lineTo(-26,27);ctx.lineTo(26,27);ctx.lineTo(26,5);ctx.lineTo(-4,5);ctx.stroke();
        ctx.restore();
      }else{
        ctx.fillRect(117,30,7,62);ctx.fillRect(129,30,4,62);
      }
      ctx.textAlign='left';ctx.textBaseline='alphabetic';
      ctx.font='650 64px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillText(title,215,76,688);
      ctx.font='500 22px Arial,sans-serif';ctx.fillText(en,220,108);
      ctx.restore();
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }

  window.makeRongFrontage=function(scene,street){
    const facade=new T.Group();facade.name='荣超大厦 · 正门外侧银行门牌';scene.add(facade);
    const signs=new T.MeshStandardMaterial({map:bankSignAtlas(),roughness:.38,metalness:.12});
    signs.emissiveMap=signs.map;signs.emissive.set(0xffffff);
    const frameMat=new T.MeshStandardMaterial({color:'#59656b',roughness:.34,metalness:.75});
    const box=new T.BoxGeometry(1,1,1);
    const {signCenter,signWidth}=FutianRongPlan.bankFront;
    for(const [i,u] of [[0,-signCenter],[1,signCenter]]){
      const bank=new T.Group();bank.position.set(u,3.90,-.31);bank.rotation.y=Math.PI;
      const frame=new T.Mesh(box,frameMat);frame.scale.set(signWidth,.99,.15);bank.add(frame);
      const g=new T.PlaneGeometry(7.29,.89),uv=g.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setY(j,uv.getY(j)*.4985+(i===0?.5007:.0007));
      const panel=new T.Mesh(g,signs);panel.position.z=.079;bank.add(panel);
      for(const side of [-1,1]){
        const bracket=new T.Mesh(box,frameMat);bracket.scale.set(.13,.34,.24);
        bracket.position.set(side*2.85,0,-.16);bank.add(bracket);
      }
      facade.add(bank);
    }

    const mobility=street.mobility,named=new Map(mobility.bodyMeshes.map(mesh=>[mesh.name,mesh]));
    const wheels=named.get('乘用车 · 独立车轮');
    const wheelMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.47,metalness:.31,envMapIntensity:1.0,side:T.DoubleSide});
    const shellMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.48,envMapIntensity:1.6,side:T.DoubleSide});
    const trimMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.40,metalness:.30,envMapIntensity:1.15,side:T.DoubleSide});
    const glass=FutianTransitDesign.materials().glass;
    const lampMat=new T.MeshBasicMaterial({color:0xd7e4e3,vertexColors:true,side:T.DoubleSide,toneMapped:false});
    const shade=scene.getObjectByName('vehicle contact shadows'),transforms=[],color=new T.Color();
    for(const s of spots){
      const spec=mobility.vehicleSizes[s.kind],car=new T.LOD(),detail=new T.Group(),far=new T.Group();
      car.name='荣超大厦 · 路边等候下班客人 · '+s.label;
      car.position.set(s.x,.016,s.z);car.rotation.y=Math.atan2(s.dx,s.dz);
      const paint=shellMat.clone();paint.color.set(s.paint);
      for(const [part,material] of [['shell',paint],['trim',trimMat],['glass',glass],['lamp',lampMat]]){
        detail.add(new T.Mesh(named.get(spec.name+' '+part).geometry,material));
      }
      // Four independent stationary wheels. The shared tire is authored with
      // exterior sidewall towards +X; the left pair is mirrored by rotation.
      const rig=FutianRoadWheels.rig(spec),wheel=new T.InstancedMesh(wheels.geometry,wheelMat,4),part=new T.Object3D();
      let index=0;
      for(const side of [-1,1])for(const axle of [rig.front,rig.rear]){
        part.position.set(side*rig.halfTrack,rig.radius,axle);
        part.rotation.set(0,side<0?Math.PI:0,0);part.rotateX(.34+index*.91);part.scale.setScalar(rig.radius);part.updateMatrix();
        wheel.setMatrixAt(index++,part.matrix);
      }
      wheel.instanceMatrix.needsUpdate=true;detail.add(wheel);
      if(shade){
        const shadow=new T.Mesh(shade.geometry,shade.material);shadow.scale.set(spec.w*2.75,1,spec.l*2.12);
        shadow.position.y=.008;shadow.renderOrder=1;detail.add(shadow);
      }
      const distantSource=named.get('distant cars');
      // The distant mesh's body mask uses the per-instance paint color.
      const imp=new T.InstancedMesh(distantSource.geometry,distantSource.material,1);
      part.position.set(0,0,0);part.rotation.set(0,0,0);part.scale.set(spec.w,spec.hh,spec.l);part.updateMatrix();
      imp.setMatrixAt(0,part.matrix);imp.setColorAt(0,color.set(s.paint));far.add(imp);
      car.addLevel(detail,0);car.addLevel(far,78,.12);car.addLevel(new T.Group(),350,.10);scene.add(car);transforms.push(car);
    }
    function setNight(night){
      FutianRongPlan.align(facade,night);const stretch=scaleFor(night);
      for(const car of transforms)car.scale.set(stretch,1,stretch);
      signs.emissiveIntensity=night?.43:.025;
    }
    setNight(true);
    function update(camera){facade.visible=camera.position.distanceToSquared(facade.position)<420*420;}
    return {setNight,update,stats:{parkedCars:spots.length,street:'红荔路',bayDepth,
      cars:spots.map(({label,x,z,dx,dz})=>({label,x,z,dx,dz})),
      banks:['银行营业厅','中国建设银行']}};
  };
})();
