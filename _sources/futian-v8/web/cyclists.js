// Segregated cycle tracks in the roadside reserve. Local XZ coordinates are cadastral metres.
(() => {
'use strict';
const T=THREE,TAU=Math.PI*2;
// Survey control points for individual city blocks. Follow the inner side of
// turning lanes to stay on the block throughout each lap. The Youth Palace
// return follows the mapped outer plaza path way/776182784.
const routes=[
  {name:"荣超门前环线",sector:"金田路",riders:5,points:[
    [-110.07,-200.25],[-100.0,-199.0],[-53.0,-199.5],[-40.0,-200.0],[-17.76,-201.78],[-15.29,-200.12],
    [-17.0,-187.0],[-16.5,-148.5],[-14.41,-147.17],[-16.77,-136.34],[-17.5,-118.5],[-15.5,-99.0],
    [-13.5,-96.82],[-15.5,-88.0],[-15.0,-64.0],[-12.66,-50.88],[-14.5,-44.0],[-22.0,-33.0],
    [-34.0,-21.0],[-43.5,-14.5],[-45.62,-11.11],[-59.57,-14.17],[-75.0,-15.0],[-83.81,-13.23],
    [-87.16,-10.77],[-91.0,-12.5],[-103.0,-12.5],[-109.68,-10.12],[-112.05,-197.9],
  ]},
  {name:"福中路街坊",sector:"金田路",riders:5,points:[
    [-112.99,-420.38],[-101.0,-419.0],[-63.5,-419.0],[-39.5,-407.0],[-24.5,-392.5],[-24.5,-383.0],
    [-19.1,-377.69],[-21.0,-372.0],[-21.0,-359.5],[-19.5,-358.0],[-20.5,-346.5],[-20.0,-321.0],
    [-18.5,-258.0],[-17.5,-241.5],[-16.5,-240.5],[-15.64,-220.49],[-17.98,-218.47],[-31.0,-219.5],
    [-42.0,-220.0],[-104.0,-219.0],[-110.0,-217.5],[-112.35,-219.28],[-114.89,-417.93],
  ]},
  {name:"少年宫外缘环线",sector:"少年宫",riders:5,points:[
    [8.38,-202.04],[39.0,-201.0],[102.5,-202.0],[107.52,-203.64],[113.0,-202.0],[114.9,-203.75],
    [125.5,-202.5],[211.0,-203.5],[216.0,-205.34],[218.0,-15.51],[207.5,-17.5],[182.5,-17.0],
    [181.0,-16.0],[180.8,-14.86],[173.38,-17.29],[133.5,-16.0],[121.5,-16.0],[109.5,-15.5],
    [63.5,-15.0],[51.59,-12.61],[26.5,-29.0],[19.5,-37.0],[10.51,-58.46],[12.0,-67.5],
    [11.5,-92.0],[9.83,-97.06],[12.22,-104.3],[10.5,-141.5],[10.0,-143.0],[10.5,-155.0],
    [10.0,-179.0],
  ]},
  {name:"鹏程街坊北环",sector:"鹏程五路",riders:4,points:[
    [-238.36,-198.26],[-236.5,-197.5],[-212.0,-197.0],[-135.5,-198.5],[-122.82,-200.05],[-119.36,-10.03],
    [-127.5,-12.0],[-162.0,-11.5],[-165.42,-9.48],[-172.73,-12.21],[-205.44,-11.85],[-210.0,-10.5],
    [-212.66,-8.82],[-222.41,-9.16],[-225.2,-12.58],[-228.5,-14.0],[-231.55,-14.71],[-236.18,-20.35],
    [-238.36,-21.82],[-240.69,-196.03],
  ]},
  {name:"海田街坊南环",sector:"海田路",riders:3,points:[
    [-242.94,-418.34],[-215.0,-417.0],[-151.5,-418.0],[-140.0,-418.5],[-125.93,-420.15],[-124.58,-417.81],
    [-123.03,-216.74],[-137.5,-218.5],[-150.0,-218.5],[-162.5,-218.0],[-198.5,-217.5],[-210.5,-217.5],
    [-222.5,-217.0],[-238.59,-214.95],[-241.04,-216.89],[-242.82,-329.42],[-240.01,-336.77],[-240.72,-369.66],
    [-243.58,-376.92],[-244.16,-416.45],
  ]},
  {name:"中心区西环",sector:"福中三路",riders:4,points:[
    [-266.44,-637.75],[-264.28,-627.28],[-262.6,-437.73],[-290.5,-439.5],[-303.0,-439.0],[-304.53,-437.11],
    [-311.93,-439.93],[-345.03,-439.18],[-348.68,-437.06],[-353.0,-438.5],[-449.5,-437.0],[-469.0,-445.5],
    [-481.0,-457.0],[-496.95,-482.39],[-497.68,-532.39],[-494.92,-539.57],[-495.32,-571.73],[-497.38,-572.4],
    [-487.97,-591.14],[-483.05,-621.03],[-477.06,-628.75],[-469.35,-634.66],
  ]},
  {name:"红荔街坊环线",sector:"红荔路",riders:4,points:[
    [-452.5,-193.5],[-429.0,-193.5],[-283.0,-196.0],[-258.66,-197.92],[-254.53,-21.27],[-256.34,-19.22],
    [-260.67,-13.81],[-263.5,-13.0],[-266.09,-11.47],[-269.84,-8.03],[-282.0,-10.0],[-291.74,-7.79],
    [-293.0,-9.5],[-294.5,-10.0],[-335.58,-9.59],[-339.21,-7.51],[-344.0,-9.0],[-382.0,-9.0],
    [-391.5,-8.0],[-393.5,-6.0],[-406.0,-8.5],[-432.5,-8.0],[-438.5,-11.5],[-456.5,-17.0],
    [-469.5,-26.0],[-475.5,-33.0],[-488.5,-54.5],[-490.04,-85.91],[-487.42,-93.14],[-488.24,-125.21],
    [-490.31,-128.73],[-491.63,-171.88],[-487.3,-174.59],[-482.88,-184.08],[-479.5,-186.0],[-479.28,-188.26],
    [-477.0,-189.5],[-469.71,-194.64],
  ]},
];
const tones=['#ad704c','#f0a95b','#79a99b','#d97978','#a3b3cc','#88a9bb','#c0af8e','#6578a1','#77afb5','#9b7694','#65756b','#d9b989'];
function circuit(course,index){
  const {points,riders,sector,name}=course,samples=[],cruise=FutianPace.cycle;
  const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const bends=points.map((p,i)=>{
    const before=points[(i+points.length-1)%points.length],after=points[(i+1)%points.length];
    const previous=length(before,p),next=length(p,after);
    const trim=Math.min(2.5,.38*previous,.38*next);
    return {p,a:lerp(p,before,trim/previous),b:lerp(p,after,trim/next),trim};
  });
  function add(point,hx,hz){
    const mag=Math.hypot(hx,hz);
    samples.push({x:point[0],z:point[1],dx:hx/mag,dz:hz/mag,speed:cruise});
  }
  // Tangent-continuous quadratic corners, parameterised by metres. Insert two
  // approach stations on each long straight so a rider regains cruise speed.
  for(let i=0;i<bends.length;i++){
    const {a,b,p,trim}=bends[i],next=bends[(i+1)%bends.length].a;
    const count=Math.max(4,Math.ceil(2*trim/.40));
    for(let k=0;k<=count;k++){
      const t=k/count,e=lerp(a,p,t),f=lerp(p,b,t);
      add(lerp(e,f,t),f[0]-e[0],f[1]-e[1]);
    }
    const between=length(b,next);
    if(between>10)for(const s of [4,between-4])add(lerp(b,next,s/between),next[0]-b[0],next[1]-b[1]);
  }
  const n=samples.length;
  let perimeter=0,duration=0;
  for(let i=0;i<n;i++){
    const a=samples[i],b=samples[(i+1)%n];
    a.length=Math.hypot(b.x-a.x,b.z-a.z);a.s=perimeter;perimeter+=a.length;
    const turn=Math.atan2(a.dz*b.dx-a.dx*b.dz,a.dx*b.dx+a.dz*b.dz);
    a.curvature=turn/Math.max(a.length,.001);
    a.speed=Math.min(cruise,Math.max(.95,Math.sqrt(2.15/Math.max(.001,Math.abs(a.curvature)))));
  }
  for(let i=2*n-1;i>=0;i--){
    const a=samples[i%n],b=samples[(i+1)%n];a.speed=Math.min(a.speed,Math.sqrt(b.speed*b.speed+2.8*a.length));
  }
  for(let i=0;i<2*n;i++){
    const a=samples[i%n],b=samples[(i+1)%n];b.speed=Math.min(b.speed,Math.sqrt(a.speed*a.speed+2.4*a.length));
  }
  for(let i=0;i<n;i++){
    const a=samples[i],b=samples[(i+1)%n];
    a.time=duration;a.dt=2*a.length/(a.speed+b.speed);duration+=a.dt;
  }
  const wrap=(s,total)=>((s%total)+total)%total;
  function locate(value,key){
    let lo=0,hi=n;
    while(lo+1<hi){const m=(lo+hi)>>1;if(samples[m][key]<=value)lo=m;else hi=m;}
    return lo;
  }
  function between(i,u){
    const a=samples[i],b=samples[(i+1)%n];
    const dx=a.dx+u*(b.dx-a.dx),dz=a.dz+u*(b.dz-a.dz),mag=Math.hypot(dx,dz);
    return {x:a.x+u*(b.x-a.x),z:a.z+u*(b.z-a.z),dx:dx/mag,dz:dz/mag};
  }
  function frame(s){
    s=wrap(s,perimeter);const i=locate(s,'s'),a=samples[i];return between(i,(s-a.s)/a.length);
  }
  function pose(t){
    t=wrap(t,duration);const i=locate(t,'time'),a=samples[i],b=samples[(i+1)%n],dt=t-a.time;
    const ds=dt*(a.speed+.5*(b.speed-a.speed)*dt/a.dt),u=ds/a.length;
    const p=between(i,u);p.roll=a.s+ds;
    const k=a.curvature+(b.curvature-a.curvature)*u;p.steer=Math.abs(k)<.002?0:T.MathUtils.clamp(Math.atan(k*1.1),-.54,.54);
    return p;
  }
  const bounds=new T.Box3().setFromPoints(points.map(([x,z])=>new T.Vector3(x,1,z))).expandByScalar(1.8);
  return {name,index,riders,sector,duration,perimeter,pose,frame,bounds,stations:samples,curbAligned:true};
}
function pavedSurface(scene){
  // These are the actual flattened meshes laid down by the street builder. Heights are shared
  // by the two tyre contact patches and the stencils, including the original granite plaza.
  const bins=new Map(),bin=x=>Math.floor(x/16),key=(x,z)=>x*65536+z;
  function include(g,inclined=false){
    if(!g)return;
    const p=g.getAttribute('position'),ix=g.index;
    for(let i=0;i<ix.count;i+=3){
      const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2),y=p.getY(a);
      const by=p.getY(b)-y,cy=p.getY(c)-y;
      if(y>.55||(!inclined&&(Math.abs(by)>.003||Math.abs(cy)>.003)))continue;
      const x=p.getX(a),z=p.getZ(a),u=p.getX(b)-x,v=p.getZ(b)-z,w=p.getX(c)-x,h=p.getZ(c)-z,cross=u*h-w*v;
      if(Math.abs(cross)<.0001)continue;
      const triangle={x,z,u,v,w,h,y,by,cy,top:y+Math.max(0,by,cy),inv:1/cross};
      for(let j=bin(Math.min(x,x+u,x+w));j<=bin(Math.max(x,x+u,x+w));j++)for(let k=bin(Math.min(z,z+v,z+h));k<=bin(Math.max(z,z+v,z+h));k++){
        const id=key(j,k);if(!bins.has(id))bins.set(id,[]);bins.get(id).push(triangle);
      }
    }
  }
  for(const name of ['OSM 道路 · 米制路面','地图步行线与金田路补绘步道','金田路推算路缘','路缘骑行带','路缘设施带与公交候车港','OSM 城市广场','OSM 公园用地','金田街廊 · 店前连续铺装','公共楼前铺地与入口通廊'])include(scene.getObjectByName(name)?.geometry);
  function surface(x,z){
    let top=-.12;const tris=bins.get(key(bin(x),bin(z)));if(!tris)return top;
    for(const a of tris){if(a.top<=top)continue;const px=x-a.x,pz=z-a.z,s=(px*a.h-a.w*pz)*a.inv,t=(a.u*pz-px*a.v)*a.inv;
      if(s>=-.0001&&t>=-.0001&&s+t<=1.0001)top=Math.max(top,a.y+s*a.by+t*a.cy);}
    return top;
  }
  surface.include=include;return surface;
}
function paveGaps(scene,group,tracks,surface){
  const positions=[],indices=[];
  for(const route of tracks){
    const count=Math.ceil(route.perimeter/.8),step=route.perimeter/count;
    const nodes=Array.from({length:count},(_,i)=>{
      const f=route.frame(i*step);f.ground=surface(f.x,f.z);return f;
    });
    const at=i=>nodes[(i+count)%count];
    // Infill only the missing piece between two mapped paved strips. Each end
    // blends into the surveyed height and finishes below the existing slab.
    for(let i=0;i<count;i++){
      const f=at(i);f.height=f.ground-.009;
      if(f.ground>-.10)continue;
      let target=0,weight=0,blend=0;
      for(const dir of [-1,1]){
        for(let j=1;j<=4;j++){
          const edge=at(i+dir*j);if(edge.ground<=-.10)continue;
          const w=1-j/5;target+=(edge.ground-.009)*w;weight+=w;blend=Math.max(blend,w);break;
        }
      }
      f.height=weight ? .025+(target/weight-.025)*blend : .025;
    }
    for(let i=0;i<count;i++){
      const a=at(i),b=at(i+1);
      if(a.ground>-.10&&b.ground>-.10&&surface((a.x+b.x)/2,(a.z+b.z)/2)>-.10)continue;
      const k=positions.length/3;
      for(const p of [a,b])for(const side of [-.82,.82]){
        const x=p.x-p.dz*side,z=p.z+p.dx*side;positions.push(x,p.height,z,x,-.124,z);
      }
      indices.push(k,k+2,k+4,k+2,k+6,k+4,k,k+4,k+1,k+4,k+5,k+1,k+2,k+3,k+6,k+3,k+7,k+6);
    }
  }
  if(!indices.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const material=scene.getObjectByName('路缘骑行带')?.material||new T.MeshStandardMaterial({color:0x50615d,roughness:.64,side:T.DoubleSide});
  const mesh=new T.Mesh(g,material);
  mesh.name='街坊骑行接坡';group.add(mesh);surface.include(g,true);
}
function markDirections(group,tracks,surface){
  const pos=[],tints=[],idx=[],c=new T.Color();
  function vertex(x,y,z,color){const i=pos.length/3;pos.push(x,y,z);c.set(color);tints.push(c.r,c.g,c.b);return i;}
  for(const route of tracks){
    for(let s=22;s<route.perimeter-10;s+=90){
      const f=route.frame(s),y=surface(f.x,f.z);if(y<.12)continue;
      const p=(along,side)=>vertex(f.x+f.dx*along-f.dz*side,y+.006,f.z+f.dz*along+f.dx*side,'#c6c4b8');
      const tip=p(.52,0),a=p(.05,-.16),b=p(.05,-.052),b2=p(-.42,-.052),e=p(-.42,.052),q=p(.05,.052),g=p(.05,.16);
      idx.push(tip,a,g,b,b2,e,b,e,q);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(tints,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const lane=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide}));lane.name='街沿骑行方向 · 间断地面箭头';group.add(lane);
}
const tracks=routes.map(circuit);
window.FutianCycleTracks=tracks;
window.makeFutianCyclists=(scene)=>{
  const surface=pavedSurface(scene),group=new T.Group();group.name='福田 · 成年骑行者';scene.add(group);
  paveGaps(scene,group,tracks,surface);markDirections(group,tracks,surface);
  const riders=[];
  for(const r of tracks){
    r.start=riders.length;
    for(let i=0;i<r.riders;i++){
      const id=riders.length,slot=i+.31+((id*13+r.index*7)%11)/26;
      const offset=(slot+r.index*.39)*r.duration/r.riders;
      const courier=id%2===1,spec=courier?FutianRiderModels.delivery:FutianRiderModels.commuter;
      riders.push({route:r,offset,id,courier,spec,color:new T.Color(tones[(id*7+Math.floor(id/9))%tones.length]),size:.966+.050*((id*17)%11)/10});
    }
  }
  const night={value:1},count=riders.length,couriers=riders.filter(r=>r.courier).length;
  function batch(far,courier){
    const capacity=courier?couriers:count-couriers,geometry=FutianRiderModels.geometry(far,courier);
    const motion=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4);motion.setUsage(T.DynamicDrawUsage);geometry.setAttribute('cycleMotion',motion);
    const m=new T.InstancedMesh(geometry,FutianRiderModels.material(far,courier,night),capacity);
    window.FutianStreetActorLight?.bind(m);
    m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,new T.Color());m.instanceColor.setUsage(T.DynamicDrawUsage);
    m.name=(far?'远景 · ':'近景 · ')+(courier?'美团外卖配送骑手':'通勤自行车');group.add(m);return m;
  }
  const levels=[[batch(false,false),batch(true,false)],[batch(false,true),batch(true,true)]];
  const batches=levels.flat(),frustum=new T.Frustum(),vp=new T.Matrix4(),v=new T.Vector3();
  const stats={total:count,commuters:count-couriers,couriers,routes:tracks.length,loopMetres:tracks.map(r=>Math.round(r.perimeter)),curbAligned:tracks.filter(t=>t.curbAligned).length,near:0,far:0,rendered:0,draws:0,poseEvaluations:0,
    nearTriangles:batches[0].geometry.index.count/3,farTriangles:batches[1].geometry.index.count/3,
    courierNearTriangles:batches[2].geometry.index.count/3,courierFarTriangles:batches[3].geometry.index.count/3,byDistrict:{}};
  for(const r of tracks)stats.byDistrict[r.sector]=(stats.byDistrict[r.sector]||0)+r.riders;
  let stretch=1,drawFrame=0;
  function setNight(on){night.value=Number(on);stretch=on?1/FutianLayout.horizontal:1;}
  function update(t,camera,q=1){
    drawFrame++;for(const m of batches){m.count=0;m.visible=false;}stats.poseEvaluations=0;if(!camera)return;
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
    const px=camera.position.x,pz=camera.position.z,py=camera.position.y,range=(q<.75?132:195)**2,detail=(q<.75?28:45)**2;
    for(const track of tracks){
      const {min,max}=track.bounds,dx=Math.max(0,min.x-px,px-max.x),dy=Math.max(0,min.y-py,py-max.y),dz=Math.max(0,min.z-pz,pz-max.z);
      if(dx*dx+dy*dy+dz*dz>range||!frustum.intersectsBox(track.bounds))continue;
      stats.poseEvaluations+=track.riders;
      for(let riderIndex=track.start;riderIndex<track.start+track.riders;riderIndex++){
      const r=riders[riderIndex],p=track.pose(t+r.offset),d2=(px-p.x)**2+(pz-p.z)**2+(py-.9)**2;if(d2>range)continue;
      v.set(p.x,.98,p.z);if(frustum.planes.some(plane=>plane.distanceToPoint(v)<-1.2))continue;
      const m=levels[Number(r.courier)][Number(d2>=detail)],i=m.count++,j=i*16,buf=m.instanceMatrix.array,s=r.size,hs=s*stretch;
      r.pickFrame=drawFrame;r.pickParts=m;r.pickSlot=i;
      const axle=r.spec.axle,a=axle*hs,front=surface(p.x+p.dx*a,p.z+p.dz*a),rear=surface(p.x-p.dx*a,p.z-p.dz*a);
      const slope=(front-rear)/(2*axle*s),cs=1/Math.sqrt(1+slope*slope),sn=slope*cs;
      buf[j]=p.dz*hs;buf[j+2]=-p.dx*hs;
      buf[j+4]=-p.dx*sn*hs;buf[j+5]=cs*s;buf[j+6]=-p.dz*sn*hs;
      buf[j+8]=p.dx*cs*hs;buf[j+9]=sn*s;buf[j+10]=p.dz*cs*hs;
      buf[j+12]=p.x;buf[j+13]=(front+rear)*.5+.001;buf[j+14]=p.z;m.setColorAt(i,r.color);
      const dist=t+r.offset,turns=Math.floor(dist/r.route.duration),travel=turns*r.route.perimeter+p.roll;
      m.geometry.attributes.cycleMotion.setXYZW(i,(travel/(r.spec.wheel*hs))%TAU,(travel*1.25+r.id*2.399)%TAU,p.steer,r.firstPerson?(r.reaching?2:1):0);
      }
    }
    for(const m of batches){
      m.visible=m.count>0;if(!m.visible)continue;
      window.FutianStreetActorLight?.update(m,m.count);
      for(const attr of [m.instanceMatrix,m.instanceColor,m.geometry.attributes.cycleMotion]){attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;}
    }
    stats.near=batches[0].count+batches[2].count;stats.far=batches[1].count+batches[3].count;
    stats.rendered=stats.near+stats.far;stats.draws=batches.filter(m=>m.visible).length;
  }
  const inspect=t=>riders.map(r=>({id:r.id,courier:r.courier,route:r.route.index,sector:r.route.sector,...r.route.pose(t+r.offset)}));
  return {count,group,tracks,riders,get drawFrame(){return drawFrame;},inspect,update,setNight,stats,surface};
};
})();
