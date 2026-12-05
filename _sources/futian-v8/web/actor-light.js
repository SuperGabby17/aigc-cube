/* Irradiance for moving street users, sampled once per visible instance from
   actual fixtures. The same buffers serve the camera and wet-road reflections. */
window.makeStreetActorLight=function(scene){
  const T=THREE,cellSize=32,cells=new Map(),materials=new WeakSet(),night={value:0};
  let built=false;
  const scale=FutianLayout.horizontal;
  const key=(x,z)=>x+8192*z;
  function add(fixture,panel){
    const color=new T.Color(fixture.color);
    const radius=panel?Math.min(fixture.mainScreen?86:36,12+Math.sqrt(fixture.width*fixture.height)*.96):20;
    const halfWidth=panel?fixture.width*.5:0;
    const source={...fixture,panel,radius,halfWidth,r:color.r,g:color.g,b:color.b};
    const span=radius/scale+halfWidth;
    for(let iz=Math.floor((fixture.z-span)/cellSize);iz<=Math.floor((fixture.z+span)/cellSize);iz++){
      for(let ix=Math.floor((fixture.x-span)/cellSize);ix<=Math.floor((fixture.x+span)/cellSize);ix++){
        const cell=key(ix,iz);
        if(!cells.has(cell))cells.set(cell,[]);
        cells.get(cell).push(source);
      }
    }
  }
  function setNight(on){
    night.value=Number(on);
    if(!on||built)return;
    scene.traverse(object=>{
      for(const lamp of object.userData.streetLamps||[])add(lamp,false);
      if(object.userData.groundEmitter)add(object.userData.groundEmitter,true);
    });
    built=true;
  }
  function bind(mesh){
    const m=mesh.material;
    if(!m.isMeshStandardMaterial&&!m.isMeshLambertMaterial)return;
    const g=mesh.geometry;
    for(const attr of ['localLampColor','localLampDirection']){
      g.setAttribute(attr,new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage));
    }
    if(materials.has(m))return;
    materials.add(m);
    const previous=m.onBeforeCompile.bind(m),cache=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>cache+'-night-fixtures21';
    m.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);
      shader.uniforms.streetFixtureNight=night;
      shader.vertexShader=`#ifdef USE_INSTANCING
        attribute vec3 localLampColor,localLampDirection;
        uniform float streetFixtureNight;
        varying vec4 localDirect;
        #endif\n`+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        #ifdef USE_INSTANCING
        localDirect=vec4(0.);
        if(streetFixtureNight>.5){
          vec3 L=mat3(viewMatrix)*localLampDirection,N=normalize(transformedNormal);
          float cosine=max(0.,dot(N,L));
          vec3 halfVector=L-normalize(mvPosition.xyz);
          float glint=max(0.,dot(N,halfVector)*inversesqrt(max(.0001,dot(halfVector,halfVector))));
          glint*=glint;glint*=glint;glint*=glint;
          localDirect=vec4(localLampColor*(.055+.945*cosine),glint*glint);
        }
        #endif`);
      shader.fragmentShader='#ifdef USE_INSTANCING\nvarying vec4 localDirect;\n#endif\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        #ifdef USE_INSTANCING
        reflectedLight.directDiffuse+=material.diffuseColor*localDirect.rgb;
        #ifdef STANDARD
        reflectedLight.directSpecular+=material.specularColor*localDirect.rgb*localDirect.a*(1.-material.roughness)*1.7;
        #endif
        #endif`);
    };
  }
  function update(mesh,count){
    const tint=mesh.geometry.attributes.localLampColor,dir=mesh.geometry.attributes.localLampDirection;
    if(!night.value||!tint||!count)return;
    const matrix=mesh.instanceMatrix.array;
    for(let i=0;i<count;i++){
      const p=i*16,x=matrix[p+12],y=matrix[p+13]+1.15,z=matrix[p+14];
      const cell=cells.get(key(Math.floor(x/cellSize),Math.floor(z/cellSize)));
      let r=0,g=0,b=0,lx=0,ly=0,lz=0;
      if(cell)for(const s of cell){
        let dx=(s.x-x)*scale,dz=(s.z-z)*scale,dy=s.y-y,front=0;
        if(s.panel){
          front=-(s.dx*dx+s.dz*dz);
          if(front<=0)continue;
          // Project onto the luminous rectangle. Side spill dies at its real edge.
          const lateral=Math.min(s.halfWidth*scale,Math.max(-s.halfWidth*scale,dz*s.dx-dx*s.dz));
          dx+=s.dz*lateral;dz-=s.dx*lateral;
          dy-=Math.min(s.height*.28,Math.max(-s.height*.28,dy));
        }else if(dy<.3)continue;
        const d2=dx*dx+dz*dz+dy*dy;
        if(d2>=s.radius*s.radius)continue;
        const inverse=1/Math.sqrt(Math.max(d2,.25)),fade=1-d2/(s.radius*s.radius);
        const area=s.panel?s.width*s.height*scale:0;
        const power=fade*fade*(s.panel?(s.mainScreen?2.8:1.5)*front*inverse*area/(area+2*d2):1.15*dy*inverse);
        r+=s.r*power;g+=s.g*power;b+=s.b*power;
        lx+=dx*inverse*power;ly+=dy*inverse*power;lz+=dz*inverse*power;
      }
      const len=Math.sqrt(lx*lx+ly*ly+lz*lz);
      if(len>.0001){lx/=len;ly/=len;lz/=len;}else{lx=0;ly=1;lz=0;}
      tint.setXYZ(i,r,g,b);dir.setXYZ(i,lx,ly,lz);
    }
    for(const attr of [tint,dir]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*3);attr.needsUpdate=true;
    }
  }
  return {bind,update,setNight};
};
