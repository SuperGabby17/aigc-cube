// Centre planting and lighting share the same split polylines as the carriageways.
(() => {
  'use strict';
  function plantingTexture(random){
    // Both long-running coordinates repeat seamlessly. The atlas has separate
    // horizontal bands for cast granite, soil and the planted crown.
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const c=canvas.getContext('2d');
    c.fillStyle='#a3a59c';c.fillRect(0,0,512,256);
    for(let i=0;i<11500;i++){
      const v=random();c.fillStyle=v>.88?'#c9cdc0':v>.42?'#959c93':'#858d86';
      c.fillRect(random()*512,random()*54,random()*1.7+.35,random()*1.4+.3);
    }
    for(const x of [0,256,511]){
      c.fillStyle='#737c74';c.fillRect(x,0,1.3,54);c.fillStyle='#b8bcae';c.fillRect(x+1.6,0,1,54);
    }
    c.fillStyle='#544e3d';c.fillRect(0,54,512,40);
    c.fillStyle='#33472d';c.fillRect(0,94,512,162);
    c.save();c.beginPath();c.rect(0,94,512,162);c.clip();
    function fleck(x,y,w,h,angle,col){
      c.fillStyle=col;
      for(const shift of x<w?[0,512]:x>512-w?[0,-512]:[0]){
        c.beginPath();c.ellipse(x+shift,y,w,h,angle,0,Math.PI*2);c.fill();
      }
    }
    const leaves=['#3b5737','#516d40','#65824a','#819251','#879558','#4e7347','#94834e'];
    for(let i=0;i<3500;i++){
      const x=random()*512,y=94+random()*162,angle=(random()-.52)*2.7;
      fleck(x,y,3+random()*10,1.3+random()*2.8,angle,leaves[Math.floor(random()*leaves.length)]);
    }
    const colors=['#d48b75','#c85966','#e6b287','#bf747f','#dca7aa'];
    for(let patch=0;patch<31;patch++){
      const x=random()*512,y=94+random()*162,col=colors[Math.floor(random()*colors.length)];
      for(let i=0;i<6;i++){
        const fx=(x+(random()-.5)*21+512)%512,fy=y+(random()-.5)*13;
        for(let k=0;k<4;k++){
          const a=k*Math.PI*.5;fleck(fx+Math.cos(a)*1.1,fy+Math.sin(a)*1.1,1.9,1.3,a,col);
        }
        fleck(fx,fy,.89,.8,0,'#e7b765');
      }
    }
    c.restore();
    const map=new THREE.CanvasTexture(canvas);map.wrapS=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    return map;
  }

  function twinLamp(p,{hardware,emit,tube},simple){
    const nx=-p.dz,nz=p.dx;
    const at=(r,y,d=0)=>[p.x+r*nx+d*p.dx,y,p.z+r*nz+d*p.dz];
    // Single, flange-mounted column inside the narrow bed. Both independent
    // optical heads throw towards their own carriageway.
    if(simple){
      tube(hardware,at(0,.16),at(0,8.79),.13,.079,5,'#93a1a2');
      for(const sign of [-1,1]){
        tube(hardware,at(0,8.77),at(sign*1.5,9.66),.072,.060,4,'#96a5a7');
        tube(hardware,at(sign*1.5,9.66),at(sign*3.37,9.79),.070,.10,4,'#91a0a3');
      }
      return;
    }
    tube(hardware,at(0,.18),at(0,.32),.166,.166,8,'#687377');
    tube(hardware,at(0,.32),at(0,1.25),.137,.11,8,'#78848a');
    tube(hardware,at(0,1.25),at(0,8.72),.11,.073,9,'#96a5a6');
    tube(hardware,at(0,8.69),at(0,8.92),.097,.085,8,'#48595d');
    for(const sign of [-1,1]){
      const f=(r,y,d=0)=>at(sign*r,y,d);
      tube(hardware,f(.01,8.75),f(.43,9.03),.079,.074,6,'#78888c');
      tube(hardware,f(.43,9.03),f(1.46,9.61),.075,.065,6,'#94a5a8');
      tube(hardware,f(1.46,9.61),f(2.60,9.78),.067,.050,6,'#a7b7b8');
      const edge=[[2.4,-.104],[2.61,-.216],[3.32,-.216],[3.51,-.135],[3.52,.135],[3.32,.216],[2.61,.216],[2.4,.104]];
      for(let j=0;j<edge.length;j++){
        const [a,d]=edge[j],[b,e]=edge[(j+1)%edge.length],h=r=>9.72+(r-2.4)*.027;
        const side=[f(a,h(a),d),f(b,h(b),e),f(b,h(b)+.105,e),f(a,h(a)+.105,d)];
        hardware.quad(...(sign>0?side:side.reverse()),'#647076');
        const top=[f(3.0,9.91),f(a,h(a)+.105,d),f(b,h(b)+.105,e)];
        hardware.tri(...(sign>0?top:top.reverse()),'#a5b0b0');
      }
      // Recess the two optical arrays under an opaque, cutoff housing.
      const base=[f(2.48,9.703,-.171),f(3.44,9.728,-.171),f(3.44,9.728,.171),f(2.48,9.703,.171)];
      hardware.quad(...(sign>0?base.reverse():base),'#414e54');
      for(const bank of [-1,1])for(let k=0;k<3;k++){
        const a=2.57+.275*k,b=a+.238,low=r=>9.699+(r-2.48)*.025;
        const lens=[f(a,low(a),bank*.020),f(b,low(b),bank*.020),f(b,low(b),bank*.143),f(a,low(a),bank*.143)];
        emit.quad(...(sign*bank>0?lens.reverse():lens),'#ffedd4');
      }
    }
  }

  function create(scene,kit){
    const {pathFrom,sample,seeded}=kit,random=seeded(19023);
    const profile=[[-1,.026,49],[-1,.135,18],[-.90,.176,3],[-.70,.176,19],[-.66,.146,65],[-.64,.208,123],[-.41,.285,161],[0,.327,212],[.44,.281,178],[.65,.205,126],[.67,.146,66],[.71,.176,20],[.90,.176,3],[1,.135,18],[1,.026,49]];
    const verts=[],uvs=[],lux=[],ids=[],runs=[],polesWorld=[],night={value:1};
    const stats={runs:0,metres:0,maximumWidth:0,posts:0,heads:0,triangles:0,activeTriangles:0};
    for(const bed of FutianRoadSections.medians){
      const path=pathFrom(bed.points),len=path.len;if(len<1)continue;
      const half=bed.width*.5,poles=[];
      // The section planner already leaves the junctions and crossings open.
      // Short pieces receive flowers only; no column is installed on their nose.
      if(len>=22){
        const n=Math.max(1,Math.round(len/32.5));
        for(let j=0;j<n;j++){
          const s=len*(j+.5)/n,p=sample(path,s);
          if(kit.lampPositions.some(q=>Math.hypot(p.x-q[0],p.z-q[1])<16))continue;
          const nx=-p.dz,nz=p.dx;
          kit.lampPositions.push([p.x,p.z]);polesWorld.push(p);poles.push(s);stats.posts++;
          for(const k of [-1,1])kit.luminaires.push({x:p.x+k*3*nx,y:9.72,z:p.z+k*3*nz,dx:k*nx,dz:k*nz,color:'#ffedd4'});
        }
      }
      const distances=[0,Math.min(.14,len*.16),...path.ends.slice(1,-1),Math.max(len-.14,len*.84),len];
      for(let s=1.6;s<len-.19;s+=1.6)distances.push(s);
      distances.sort((a,b)=>a-b);
      let prior=-1,endRing=-1,startRing,dist=-2;
      const highStart=ids.length,coarse=[],cornerDistances=new Set(path.ends);
      for(const s of distances){
        if(s-dist<.015)continue;dist=s;
        const p=sample(path,s),a=sample(path,Math.max(0,s-.13)),b=sample(path,Math.min(len,s+.13));
        const u=b.x-a.x,v=b.z-a.z,L=Math.hypot(u,v)||1,nx=-v/L,nz=u/L;
        // Chamfered end kerbs with a low, slightly irregular planted crown.
        const tip=Math.min(s,len-s),nose=.61+.39*Math.min(1,tip/.15);
        const lift=(.85+.15*Math.sin(s*2+bed.points[0][0])+.07*Math.sin(s*3.7))*Math.min(1,.62+tip/.64);
        const nearest=poles.reduce((d,k)=>Math.min(d,Math.abs(s-k)),Infinity);
        const irradiance=1/(1+(nearest/8.4)**2);
        const base=verts.length/3;
        profile.forEach(([f,h,t])=>{
          const y=h>.20?.15+(h-.15)*lift:h;
          verts.push(p.x+nx*f*half*nose,y,p.z+nz*f*half*nose);
          uvs.push((s+bed.points[0][1]*.47)/1.97,1-t/256);lux.push(irradiance);
        });
        if(cornerDistances.has(s)||s===len||s===0||(!coarse.length||s-coarse.at(-1).s>=7.5))coarse.push({s,base});
        if(prior>=0)for(let j=1;j<profile.length;j++)ids.push(prior+j-1,base+j,base+j-1,prior+j-1,prior+j,base+j);
        else startRing=base;
        prior=base;endRing=base;
      }
      // Close both kerb ends; a cut lip doesn't reveal the back side of the mesh.
      const endCap=(k,reverse)=>{
        for(let j=1;j<profile.length-1;j++){
          const tri=[k,k+j,k+j+1];if(reverse)tri.reverse();ids.push(...tri);
        }
      };
      endCap(startRing,true);endCap(endRing,false);
      const low=[],bands=[0,2,6,8,12,14];
      if(coarse.at(-1).base!==endRing)coarse.push({s:len,base:endRing});
      for(let i=1;i<coarse.length;i++){
        const a=coarse[i-1].base,b=coarse[i].base;
        for(let k=1;k<bands.length;k++){const v=bands[k-1],w=bands[k];low.push(a+v,b+w,b+v,a+v,a+w,b+w);}
      }
      const xs=path.points.map(p=>p[0]),zs=path.points.map(p=>p[1]);
      runs.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),high:Uint32Array.from(ids.slice(highStart)),low:Uint32Array.from(low)});
      stats.runs++;stats.metres+=len;stats.maximumWidth=Math.max(stats.maximumWidth,bed.width);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setAttribute('bedLux',new THREE.Float32BufferAttribute(lux,1));geo.setIndex(ids);geo.computeVertexNormals();geo.computeBoundingSphere();
    const mat=new THREE.MeshStandardMaterial({map:plantingTexture(random),roughness:.77,metalness:.04,side:THREE.DoubleSide});
    mat.onBeforeCompile=s=>{
      s.uniforms.medianNight=night;
      s.vertexShader='attribute float bedLux;varying float castLux;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncastLux=bedLux;');
      s.fragmentShader='varying float castLux;uniform float medianNight;\n'+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse+=diffuseColor.rgb * vec3(1.0,.86,.67)*medianNight*(.032+.58*castLux);');
    };
    const bedMesh=new THREE.Mesh(geo,mat);bedMesh.name='中央分隔 · 石缘种植槽与低矮花草';scene.add(bedMesh);
    const index=geo.index;index.setUsage(THREE.DynamicDrawUsage);
    const lampMeshes=[],matrix=new THREE.Object3D();
    function instances(geometry,material,label){
      const mesh=new THREE.InstancedMesh(geometry,material,polesWorld.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled=false;mesh.count=0;mesh.name=label;scene.add(mesh);
      return mesh;
    }
    const steel=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.46});
    const lit=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    for(const simple of [false,true]){
      const hardware=new kit.MeshData(),emit=new kit.MeshData();
      twinLamp({x:0,z:0,dx:0,dz:1},{hardware,emit,tube:kit.tube},simple);
      lampMeshes.push(instances(hardware.geom(),steel,'中央双臂路灯 · '+(simple?'远景':'钢制灯杆')));
      if(!simple)lampMeshes.push(instances(emit.geom(),lit,'中央双臂路灯 · 双向截光镜片'));
    }
    let lastX=Infinity,lastY=Infinity,lastZ=Infinity,lastQuality=0;
    function update(cam,q){
      if(!cam)return;
      const {x,y,z}=cam.position;
      if(q===lastQuality&&Math.abs(x-lastX)+Math.abs(z-lastZ)+Math.abs(y-lastY)<4)return;
      lastX=x;lastY=y;lastZ=z;lastQuality=q;
      let count=0,nearPoles=0,farPoles=0;
      const near=q>.85?128:q>.62?93:66;
      for(const run of runs){
        const d=Math.hypot(Math.max(run.x0-x,x-run.x1,0),Math.max(run.z0-z,z-run.z1,0),y);
        if(d>900)continue;
        const src=d<near?run.high:run.low;
        index.array.set(src,count);count+=src.length;
      }
      // Range-limited indices keep a single paving batch for the street and
      // its reflected pass, even when several kilometres are in the frustum.
      if(count){index.clearUpdateRanges?.();index.addUpdateRange?.(0,count);index.needsUpdate=true;}
      geo.setDrawRange(0,count);bedMesh.visible=Boolean(count);stats.activeTriangles=count/3;
      for(const p of polesWorld){
        const d=Math.hypot(p.x-x,y-5,p.z-z);if(d>930)continue;
        matrix.position.set(p.x,0,p.z);matrix.rotation.y=Math.atan2(p.dx,p.dz);matrix.updateMatrix();
        if(d<near+24){lampMeshes[0].setMatrixAt(nearPoles,matrix.matrix);lampMeshes[1].setMatrixAt(nearPoles++,matrix.matrix);}
        else lampMeshes[2].setMatrixAt(farPoles++,matrix.matrix);
      }
      lampMeshes.forEach((m,j)=>{m.count=j===2?farPoles:nearPoles;m.instanceMatrix.needsUpdate=true;});
    }
    stats.metres=Math.round(stats.metres);stats.heads=stats.posts*2;stats.triangles=ids.length/3;
    return {stats,poles:polesWorld,update,setNight(on){night.value=on?1:0;lampMeshes[1].visible=on;}};
  }
  window.FutianRoadMedians={create};
})();
