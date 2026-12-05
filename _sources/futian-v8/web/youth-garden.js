// The west plaza and the two pools use the mapped boundaries. The 400 spray eyes,
// tiered cascade, marker and planted strips follow the venue description; individual
// jet spacing, stair profile, planting, materials and nocturnal programme are interpreted.
(() => {
  'use strict';
  const T=THREE,geo=MetricGeo,area=id=>geo.areas.find(a=>a.id==='way/'+id).outer;
  const plaza=area(617152044),ponds=[area(776182781),area(776182782)];
  const poolCenter=[168,-154],count=20,dx=1.6,dz=1.28;
  const beds=[
    [36.2,-155,5.4,29],[35.4,-111,6,30],[34.3,-77,5.3,18],
    [69,-36,20,4.1],[102,-37,23,4.6],[137,-35.5,18,4.6],[160,-32.6,10,3.0]
  ];
  const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
  const inside=(x,z,p)=>{
    let hit=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++){
      const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }
    return hit;
  };
  const reserve=[];
  function avoid(p){
    const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]);reserve.push({p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
  }
  for(const polygon of ponds)avoid(polygon);
  avoid(rect(...poolCenter,count*dx+.5,count*dz+.5));
  for(const bed of beds)avoid(rect(...bed));
  avoid(rect(159,-183.1,10.1,2.55));avoid(rect(173.1,-180.8,6.1,1.45));
  const stepCells=[],maxRisers=14,sectorStep=Math.PI/100,center=[121.6,-121.2];
  const polar=(r,a)=>[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)];
  for(let ring=0;ring<maxRisers;ring++){
    const r=26.7+ring*.53;
    for(let i=-5;i<27;i++){
      const a=i*sectorStep,b=(i+1)*sectorStep,p=[polar(r,a),polar(r+.53,a),polar(r+.53,b),polar(r,b)];
      if(!p.every(([x,z])=>inside(x,z,plaza)))continue;
      stepCells.push({p,ring,i});if(ring%2===0)avoid([polar(r-.03,a),polar(r+1.09,a),polar(r+1.09,b),polar(r-.03,b)]);
    }
  }
  function segmentDistance(x,z,a,b){
    const vx=b[0]-a[0],vz=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz||1)));
    return Math.hypot(x-a[0]-k*vx,z-a[1]-k*vz);
  }
  function blocked(x,z,radius=.35){
    if(x<21||x>202||z< -202||z> -28)return false;
    return reserve.some(o=>{
      if(x<o.x0-radius||x>o.x1+radius||z<o.z0-radius||z>o.z1+radius)return false;
      return inside(x,z,o.p)||o.p.some((a,i)=>segmentDistance(x,z,a,o.p[(i+1)%o.p.length])<=radius);
    });
  }
  window.youthGardenBlocked=blocked;
  window.makeYouthGarden=scene=>{
    const group=new T.Group();scene.add(group);group.name='少年宫西广场 · 旱喷、迭水与绿带';
    const stonePos=[],stoneCol=[],stoneIdx=[],plantsPos=[],plantsCol=[],plantsIdx=[];
    const stone=[stonePos,stoneCol,stoneIdx],leaves=[plantsPos,plantsCol,plantsIdx];
    let seed=26835;
    const rng=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const tint=new T.Color();
    function face(batch,points,color,variance=1){
      const [p,c,ix]=batch,i=p.length/3;tint.set(color).multiplyScalar(variance);
      for(const v of points){p.push(...v);c.push(tint.r,tint.g,tint.b);}
      ix.push(i,i+1,i+2);if(points.length===4)ix.push(i,i+2,i+3);
    }
    const xyz=(p,y)=>[p[0],y,p[1]];
    function wall(batch,a,b,y0,y1,color){
      face(batch,[xyz(a,y0),xyz(b,y0),xyz(b,y1),xyz(a,y1)],color);
    }
    function box(x,z,w,d,b,h,color,topColor=color){
      const p=rect(x,z,w,d);face(stone,p.slice().reverse().map(q=>xyz(q,h)),topColor);
      for(let i=0;i<4;i++)wall(stone,p[i],p[(i+1)%4],b,h,color);
    }
    function beam(a,b,width,low,top,c){
      const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.01)return;
      const x=(b[1]-a[1])*width*.5/l,z=(a[0]-b[0])*width*.5/l,p=[[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]];
      face(stone,p.map(q=>xyz(q,top)),c);wall(stone,p[0],p[1],low,top,c);wall(stone,p[2],p[3],low,top,c);
    }
    // Low stone coping follows the two mapped pool edges, including the long north return.
    const ripplePositions=[],rippleUV=[],rippleIndex=[];
    function waterSurface(p){
      const ring=p.slice(0,-1),outline=ring.map(q=>new T.Vector2(...q)),i=ripplePositions.length/3;
      for(const a of ring){ripplePositions.push(...xyz(a,.16));rippleUV.push(...a);}
      for(const indices of T.ShapeUtils.triangulateShape(outline,[]))rippleIndex.push(...indices.map(j=>j+i));
      for(let j=0;j<ring.length;j++)beam(ring[j],ring[(j+1)%ring.length],.28,.02,.24,0x637275);
    }
    ponds.forEach(waterSurface);
    const cascade=[];
    for(const {p,ring,i} of stepCells){
      const y=(maxRisers-ring)*.135+.028,flow=i>=2&&i<=8;
      face(stone,p.map(a=>xyz(a,y)),flow?0x849c9e:(ring%3?0x859094:0xabb3b4));
      wall(stone,p[1],p[2],y-.14,y,flow?0x637e85:0x53636b);
      if(flow)cascade.push(...[p[1],p[2]].map(a=>xyz(a,y+.014)).flat());
    }
    // Raised planted strips and slender benches leave the surveyed pedestrian and service paths clear.
    let plants=0;
    const jade=[0x416d57,0x48745d,0x78904d,0x375e49,0x5b895e,0x839253];
    for(const [x,z,w,d] of beds){
      box(x,z,w,d,.025,.43,0x747c79,0xa4ada6);box(x,z,w-.48,d-.48,.42,.456,0x3f4439);
      const n=Math.round((w-.75)*(d-.75)*.69);
      for(let i=0;i<n;i++){
        const cx=x+(rng()-.5)*(w-.85),cz=z+(rng()-.5)*(d-.85),size=.36+.68*rng(),height=.57+.44*rng();
        const col=jade[Math.floor(rng()*jade.length)],rot=rng()*6.28;
        for(let l=0;l<7;l++){
          const a=rot+l*.897,r=size*(.58+.49*rng()),sx=Math.sin(a),sz=Math.cos(a),u=.13+rng()*.08;
          const base=[cx,.43,cz],mid=[cx+r*.63*sx,height+.23,cz+r*.63*sz],tip=[cx+r*sx,height-.18,cz+r*sz];
          const side=[mid[0]+u*sz,mid[1]-.09,mid[2]-u*sx],side2=[mid[0]-u*sz,mid[1]-.09,mid[2]+u*sx];
          face(leaves,[base,side,mid,side2],col,.77+rng()*.25);face(leaves,[mid,side,tip,side2],col,.82+rng()*.42);
        }
        plants++;
      }
    }
    // The southwest landmark is a granite plinth with brushed metal letters, set away from the jets.
    box(159,-183.1,9.85,2.45,.02,.19,0x646971,0x9c9991);
    box(159,-183.1,9.2,.85,.19,1.66,0x445663,0x9aa9a7);
    box(173.1,-180.8,5.95,1.33,.04,.22,0x829195);
    for(const dx of [-2.1,0,2.1]){
      const h=dx?8.8:10.5;
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
        const base=(t,r,y)=>[173.1+dx+Math.cos(t)*r,y,-180.8+Math.sin(t)*r];
        face(stone,[base(a,.105,.22),base(b,.105,.22),base(b,.048,h),base(a,.048,h)],0xb6c6c8);
      }
    }
    function combined(name,batch,mat){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(batch[0],3));g.setAttribute('color',new T.Float32BufferAttribute(batch[1],3));g.setIndex(batch[2]);g.computeVertexNormals();g.computeBoundingSphere();
      const m=new T.Mesh(g,mat);m.name=name;group.add(m);return m;
    }
    combined('花岗岩跌水踏步、池沿和西南侧碑座',stone,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.42,metalness:.16}));
    combined('东侧与北侧 · 地被和剑叶植物',leaves,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    const label=document.createElement('canvas');label.width=512;label.height=90;const ctx=label.getContext('2d');
    ctx.textAlign='center';ctx.fillStyle='#e9d9ad';ctx.font='600 60px "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillText('深圳市少年宫',256,66);
    const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
    const name=new T.Mesh(new T.PlaneGeometry(7.85,1.37),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}));name.position.set(159,.94,-182.65);name.name='深圳市少年宫 · 广场碑牌';group.add(name);
    const time={value:0},night={value:1};
    function waterMesh(){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ripplePositions,3));g.setAttribute('uv',new T.Float32BufferAttribute(rippleUV,2));g.setIndex(rippleIndex);
      const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{time,night},vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
        varying vec2 st;uniform float time,night;void main(){
        float a=sin(st.x*1.8+sin(st.y*1.93+time*.75)*1.8+time*.61);
        float b=sin(st.y*2.4+cos(st.x*1.12-time*.58)*2.6);
        float fleck=pow(max(0.,a*.49+b*.51),9.);
        vec3 col=mix(vec3(.082,.144,.15)+fleck*vec3(.22,.26,.25),vec3(.008,.036,.053)+fleck*vec3(.035,.24,.28),night);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }` }));m.name='西侧两处地图水池 · 水面';group.add(m);
    }waterMesh();
    const falls=new T.BufferGeometry();falls.setAttribute('position',new T.Float32BufferAttribute(cascade,3));
    const foam=new T.LineSegments(falls,new T.LineBasicMaterial({color:0x96d9d8,transparent:true,opacity:.73}));foam.name='迭水踏步 · 溢流唇';group.add(foam);
    // Every nozzle has its own pressure, turbulence and colour phase. All the jets share one draw.
    const g=new T.InstancedBufferGeometry(),v=[],f=[],placement=[];
    for(let i=0;i<=10;i++){
      const h=i/10;v.push(-1,h,0,1,h,0);if(i<10){const k=i*2;f.push(k,k+1,k+2,k+1,k+3,k+2);}
    }
    for(let j=0;j<count;j++)for(let i=0;i<count;i++)placement.push(poolCenter[0]+(i-9.5)*dx,poolCenter[1]+(j-9.5)*dz,rng());
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('nozzle',new T.InstancedBufferAttribute(new Float32Array(placement),3));g.setIndex(f);g.instanceCount=count*count;
    g.boundingSphere=new T.Sphere(new T.Vector3(...[poolCenter[0],3,poolCenter[1]]),26);
    const jet=new T.Mesh(g,new T.ShaderMaterial({uniforms:{time,night},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform float time;attribute vec3 nozzle;varying vec2 jetUV;varying float natural,height,ringPhase;
      void main(){jetUV=position.xy;natural=nozzle.z;vec2 delta=nozzle.xy-vec2(168.,-154.);float radius=length(delta*vec2(.78,1.));
        ringPhase=radius*.45-time*1.1;
        float ring=.5+.5*cos(ringPhase),arc=.5+.5*sin(delta.x*.24+delta.y*.16-time*.68);
        float sector=smoothstep(-.32,.61,sin(atan(delta.y,delta.x)*3.+time*.31));
        height=.12+pow(ring,3.)*(1.5+sector*3.5)+pow(arc,5.)*1.5+exp(-radius*.30)*2.4;
        height*=.93+.13*natural;float t=jetUV.y,spread=.034+.04*t+.185*t*t;
        vec3 local=vec3(nozzle.x+.032*sin(natural*31.+t*15.-time*7.)*t+.24*t*t,.093+t*height,nozzle.y+.10*t*t);
        vec4 mv=modelViewMatrix*vec4(local,1.);mv.x+=jetUV.x*spread;gl_Position=projectionMatrix*mv;
      }`,
      fragmentShader:`uniform float time,night;varying vec2 jetUV;varying float natural,height,ringPhase;
      void main(){float t=jetUV.y,absx=abs(jetUV.x);
        float bubble=.5+.5*sin(jetUV.x*17.+t*64.-time*12.+natural*38.)*sin(t*94.+time*4.3+natural*12.);
        float line=1.-smoothstep(.26,1.,absx);
        float spray=mix(.97,.27+.52*bubble,smoothstep(.40,.95,t));float tip=1.-smoothstep(.86,1.,t);
        float opacity=line*spray*tip*smoothstep(.13,.52,height)*(.71+.17*night);
        vec3 hue=mix(vec3(.09,.81,.93),vec3(.88,.29,.53),smoothstep(.01,.91,cos(ringPhase*.52+natural*.4)));
        vec3 dayCol=mix(vec3(.47,.66,.70),vec3(.85,.91,.90),line*bubble);
        vec3 col=mix(dayCol,mix(hue,vec3(1.),.19+.31*bubble)*(.85+.45*(1.-t)),night);
        gl_FragColor=vec4(col,opacity);
        #include <colorspace_fragment>
      }` }));jet.name='音乐旱喷 · 400 个独立喷眼';jet.renderOrder=3;group.add(jet);
    const deckW=count*dx,deckD=count*dz;
    const drains=new T.Mesh(new T.PlaneGeometry(deckW,deckD).rotateX(-Math.PI/2),
      new T.ShaderMaterial({uniforms:{time,night},transparent:true,depthWrite:false,
        vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec2 st;uniform float time,night;void main(){
          vec2 cell=st*20.,local=(fract(cell)-.5)*vec2(1.6,1.28);float r=length(local);
          float plate=1.-smoothstep(.145,.165,r);
          float metal=1.-smoothstep(.012,.024,abs(r-.103));float holes=step(.2,cos(atan(local.y,local.x)*8.))*smoothstep(.048,.063,r)*plate;
          vec3 col=mix(vec3(.14,.19,.2),vec3(.34,.39,.40),metal);col*=1.-holes*.65;
          vec2 d=(st-.5)*vec2(32.,25.6);
          float phase=length(d*vec2(.78,1.))*.45-time*1.1;vec3 lamp=mix(vec3(.07,.67,.85),vec3(.85,.18,.45),smoothstep(.01,.91,cos(phase*.52)));
          float pulse=.21+.59*pow(.5+.5*cos(phase),2.);
          float shimmer=exp(-r*4.)*(.48+.27*sin(r*39.-time*6.))*night;
          float core=exp(-r*23.)*night;col+=lamp*(core*2.+shimmer)*pulse;
          gl_FragColor=vec4(col,clamp(plate+shimmer*pulse,0.,1.));
          #include <colorspace_fragment>
        }` }));drains.name='旱喷喷嘴盖、埋地灯与水纹';drains.position.set(poolCenter[0],.041,poolCenter[1]);drains.renderOrder=1;group.add(drains);
    const stats={nozzles:placement.length/3,pools:ponds.length,beds:beds.length,plants,cascadeRisers:maxRisers,triangles:stoneIdx.length/3+plantsIdx.length/3+rippleIndex.length/3+f.length/3*count*count+4};
    const focus=new T.Vector3(155,4,-135);
    return {group,stats,setNight(on){night.value=on?1:0;},update(t,camera){time.value=t;if(camera)group.visible=camera.position.distanceToSquared(focus)<470*470;}};
  };
})();
