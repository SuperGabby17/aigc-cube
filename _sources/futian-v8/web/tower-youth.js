// Mobile render meshes are the triangulated Blender assets in tower-youth-mesh.js.
(() => {
  'use strict';
  const T = THREE;
  let samples;
  // Both OSM volumes and Blender cladding sample the same finish in survey metres.
  function panelSamples() {
    if(samples)return samples;
    const W=256,A=new Uint8Array(W*W*4);
    let seed=19713;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const noise=Array.from({length:32*32},rnd);
    function field(x,y,n){
      const i=x*n/W,j=y*n/W,a=Math.floor(i),b=Math.floor(j),f=i-a,g=j-b;
      const q=(dx,dy)=>noise[((b+dy)%n)*32+(a+dx)%n];
      const u=f*f*(3-2*f),v=g*g*(3-2*g);return (q(0,0)*(1-u)+q(1,0)*u)*(1-v)+(q(0,1)*(1-u)+q(1,1)*u)*v;
    }
    for(let y=0;y<W;y++){const brush=rnd();for(let x=0;x<W;x++){
      const i=(y*W+x)*4,a=rnd(),coarse=field(x,y,8),mid=field(x,y,32);
      A[i]=(a*.61+mid*.39)*255;A[i+1]=(brush*.53+mid*.36+a*.11)*255;
      A[i+2]=(coarse*.70+mid*.30)*255;A[i+3]=255*Math.min(1,Math.max(0,(field(x,y,16)-.42)*3.4));
    }}
    const grain=new T.DataTexture(A,W,W,T.RGBAFormat);grain.wrapS=grain.wrapT=T.RepeatWrapping;
    grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
    const pano=document.createElement('canvas');pano.width=512;pano.height=128;
    const c=pano.getContext('2d'),pw=pano.width,ph=pano.height,mid=ph*.5,xy=[132,-98],eye=9;
    const fill=c.createLinearGradient(0,0,0,ph);
    for(const [t,col] of [[0,'#35485b'],[.19,'#758a98'],[.31,'#465a70'],[.40,'#5c7485'],[.48,'#658297'],[.52,'#2f4049'],[.65,'#253542'],[1,'#192a38']])fill.addColorStop(t,col);
    c.fillStyle=fill;c.fillRect(0,0,pw,ph);
    const arc=(x,z)=>Math.atan2(x-xy[0],z-xy[1]),screenY=(h,d)=>mid-Math.atan2(h-eye,d)*ph/Math.PI;
    const towers=[...MetricGeo.buildings,...MetricSkyline.buildings].map(b=>{
      const [x,z]=FutianLayout.center(b),distance=Math.hypot(x-xy[0],z-xy[1]),ang=arc(x,z);
      const arcs=b.outer.map(v=>{let d=arc(...v)-ang;return Math.atan2(Math.sin(d),Math.cos(d));});
      return {b,x,z,distance,ang,l:Math.min(...arcs),r:Math.max(...arcs)};
    }).filter(o=>o.distance>58&&o.b.height>17).sort((a,b)=>b.distance-a.distance);
    const palette=['#9cc2cc','#66bcca','#e5c298','#e4a3a9'];
    for(const {b,x,distance:d,ang,l,r} of towers){
      const u=(.5+(ang+l)/(2*Math.PI))*pw,w=Math.max(.6,(r-l)*pw/(2*Math.PI)),top=screenY(b.height,d),bottom=screenY(0,d);
      const id=Number(b.id.split('/')[1]),screen=FutianShow.host(b)>0,col=screen?(x<341?'#d18399':'#66b6cc'):palette[id%4];
      for(const shift of [-pw,0,pw]){
        const left=u+shift;if(left>pw||left+w<0)continue;
        const tone=.5+.35*Math.min(d/1700,1);c.fillStyle='rgb('+[35,54,68].map(v=>Math.round(v*tone)).join(',')+')';
        c.fillRect(left,top,w,bottom-top);
        if(screen){c.globalAlpha=.45;c.fillStyle=col;c.fillRect(left,top+.4,w,(bottom-top)*.58);c.globalAlpha=1;}
        c.fillStyle=col;const spacing=Math.max(1.7,bottom-top>14?2.6:1.7);
        for(let v=top+1;v<bottom-.5;v+=spacing)for(let h=left+.35;h<left+w-.2;h+=1.7) if(rnd()>.30)c.fillRect(h,v,.9,.60);
      }
    }
    const localLight=(u,y,sx,sy,color)=>{
      c.save();c.translate(u*pw,y*ph);c.scale(sx,sy);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();};
    // Low-level glow from public plaza lighting and shaded shopfronts beneath the skyline.
    localLight(.64,.49,19,4,'rgba(100,198,226,.80)');localLight(.77,.51,15,3,'rgba(215,151,181,.74)');localLight(.27,.50,19,3,'rgba(226,206,166,.73)');
    localLight(.31,.45,13,4,'rgba(78,174,224,.70)');localLight(.82,.475,17,5,'rgba(115,181,215,.68)');
    // Broken strips of overcast sky above the local ridge give grazing metal a broad, directional reflection.
    localLight(.58,.32,58,4,'rgba(121,160,186,.81)');localLight(.15,.39,33,3,'rgba(149,181,198,.70)');
    const probe=new T.CanvasTexture(pano);probe.wrapS=T.RepeatWrapping;probe.wrapT=T.ClampToEdgeWrapping;
    samples={grain,probe};return samples;
  }
  window.FutianYouthFinish=(material,kind,night,blender=false)=>{
    const {grain,probe}=panelSamples(),prev=material.onBeforeCompile.bind(material),key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'-youth-rain-r1-'+kind;material.envMapIntensity=blender?1.10:.86;
    material.onBeforeCompile=s=>{
      prev(s);s.uniforms.yGrain={value:grain};s.uniforms.yProbe={value:probe};s.uniforms.yRain=night;
      const tag='#include <common>',start='#include <begin_vertex>';
      const varying='varying vec4 ySurface;varying vec3 yMetric;varying vec3 yWorld;';
      s.vertexShader=s.vertexShader.replace(tag,tag+'\n'+varying+(blender?'\nattribute vec4 youthFace;':'')).replace(start,start+`
        ySurface=${blender?'vec4(youthFace.x,youthFace.yzw/255.)':'vec4('+kind+'.0,1.,1.,1.)'};
        yMetric=position+${blender?'vec3(110.08,0.,-114.70)':'vec3(0.)'};
        yWorld=(modelMatrix*vec4(position,1.)).xyz;`);
      s.fragmentShader=s.fragmentShader.replace(tag,tag+'\n'+varying+`
        uniform sampler2D yGrain,yProbe;uniform float yRain;
        vec3 youthProbe(vec3 r,float blur){
          vec2 at=vec2(atan(r.x,r.z)*.15915494+.5,asin(clamp(r.y,-.999,.999))*.31830989+.5);
          return pow(max(texture2D(yProbe,at,blur).rgb,.01),vec3(2.15));
        }
        float joint(float q,float width){
          float a=min(.23,max(.003,fwidth(q)*.65)),d=abs(fract(q+.5)-.5);
          return 1.-smoothstep(width-a,width+a,d);
        }`);
      const map='#include <color_fragment>';
      s.fragmentShader=s.fragmentShader.replace(map,map+`
        float finishId=ySurface.x;
        bool silver=finishId>11.5&&finishId<14.5;
        bool glazed=(finishId>8.5&&finishId<9.5)||finishId>15.5;
        bool masonry=finishId>6.5&&finishId<8.5;
        vec3 faceWorld=normalize(cross(dFdx(yWorld),dFdy(yWorld)));
        if(dot(faceWorld,cameraPosition-yWorld)<0.)faceWorld=-faceWorld;
        float skyFace=abs(faceWorld.y),vertical=1.-smoothstep(.22,.68,skyFace);
        vec2 facadeUV=mix(yMetric.xz,vec2(dot(yMetric.xz,normalize(vec2(faceWorld.z+.0001,-faceWorld.x))),yMetric.y),vertical);
        vec4 detail=texture2D(yGrain,facadeUV*vec2(.73,.96));
        vec4 patches=texture2D(yGrain,facadeUV*vec2(.013,.019));
        vec4 streams=texture2D(yGrain,facadeUV*vec2(.14,.009)+vec2(.27,.1));
        float awning=(1.-smoothstep(6.8,11.,abs(yMetric.x-88.)))*(1.-smoothstep(4.,7.8,abs(yMetric.z+53.)))*(1.-smoothstep(20.,24.,yMetric.y));
        float splash=1.-smoothstep(.3,2.0,yMetric.y);
        float water=yRain*clamp(skyFace*.66+.12+vertical*(.40*streams.a+.17*patches.b)+.24*splash-.58*awning,0.,1.);
        float edgeShade=0.;
        if(silver){
          vec3 b=ySurface.yzw;float dist=min(b.x,min(b.y,b.z)),fw=max(.002,fwidth(dist)*.68);
          edgeShade=(1.-smoothstep(.010-fw,.021+fw,dist))*(1.-smoothstep(.10,.27,fw));
          diffuseColor.rgb*=mix(vec3(.94,1.,1.03),vec3(1.04,1.02,.97),patches.b)*(.86+.16*patches.b+.075*(detail.g-.5));
          diffuseColor.rgb*=1.-edgeShade*.39;
        }
        if(masonry){
          vec2 courses=mix(vec2(2.94,1.38),vec2(5.8,1.16),vertical);
          vec2 slab=facadeUV/courses;slab.x+=.5*mod(floor(slab.y),2.)*(1.-vertical);
          float saw=max(joint(slab.x,.009),joint(slab.y,.010));
          vec3 chips=texture2D(yGrain,(floor(slab)+.5)*.038).rgb;
          float mineral=(detail.r-.5)*.17+(patches.b-.5)*.23;
          diffuseColor.rgb*=vec3(1.+mineral*.87,1.+mineral,1.+mineral*1.17)*(.92+.12*patches.b+.105*(chips.b-.5)-.22*water-.24*saw);
        }
        if(glazed)diffuseColor.rgb*=mix(vec3(.79,.92,.96),vec3(.62,.78,.89),water);
      `);
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        vec3 wn=inverseTransformDirection(normal,viewMatrix);
        vec3 tangent=normalize(cross(abs(wn.y)<.96?vec3(0.,1.,0.):vec3(1.,0.,0.),wn));
        vec3 binormal=cross(wn,tangent);
        vec2 ripple=silver?vec2(detail.r-.5,(detail.g-.5)*2.):vec2(detail.r-.5,detail.g-.5);
        float strength=silver?.033:masonry?.061:glazed?.006:0.;
        normal=normalize(normal+mat3(viewMatrix)*(tangent*ripple.x+binormal*ripple.y)*strength);
      `);
      // Apply after the Blender-supplied PBR data, rather than letting its dry defaults replace the finish.
      s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
        if(silver){roughnessFactor=clamp(.33-.135*water+.105*(patches.b-.5)+edgeShade*.13,.17,.50);metalnessFactor=.83;}
        if(masonry){roughnessFactor=clamp(.83-.41*water+.10*(patches.b-.5),.39,.91);metalnessFactor=.035;}
        if(glazed){roughnessFactor=mix(.24,.11,water);metalnessFactor=.17;}
        #include <lights_physical_fragment>`);
      s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        vec3 V=normalize(cameraPosition-yWorld),N=inverseTransformDirection(normal,viewMatrix);
        float fr=pow(1.-max(0.,dot(V,N)),3.2);vec3 reflected=reflect(-V,N);
        if(silver||glazed){
          vec3 image=youthProbe(reflected,silver?1.20:.85);
          if(silver){vec3 gradDir=tangent*.042;image=mix(image,(youthProbe(normalize(reflected+gradDir),1.15)+youthProbe(normalize(reflected-gradDir),1.15))*.5,.47);}
          float sky=smoothstep(.13,.52,reflected.y);
          float power=silver?mix(1.15,.65,sky)*(.83+.32*water):.35+water*.73+1.38*fr;
          reflectedLight.indirectSpecular+=image*power*mix(.25,1.,yRain)*(1.-edgeShade*.58);
          if(glazed){
            vec3 overcast=mix(vec3(.13,.22,.27),vec3(.49,.62,.68),smoothstep(-.03,.52,reflected.y));
            reflectedLight.indirectSpecular+=(1.-yRain)*overcast*(.08+.46*fr);
            float circular=atan(yMetric.x-121.57,yMetric.z+121.10)*21.4;
            float bay=abs(fract(circular+.5)-.5),floorH=fract(yMetric.y/4.1);
            float ceiling=smoothstep(.67,.79,floorH)*(1.-smoothstep(.88,.97,floorH));
            float room=(.52+.48*cos(floor(circular/2.)*1.91+floor(yMetric.y/4.1)*.74));
            float stencil=smoothstep(.08,.19,bay)*(1.-smoothstep(.75,.96,fr));
            totalEmissiveRadiance+=yRain*stencil*room*(vec3(.12,.072,.031)*(.42+.58*floorH)+ceiling*vec3(.35,.235,.12));
          }
        }else if(masonry){
          vec3 bounce=mix(vec3(.025,.054,.078),vec3(.083,.047,.043),patches.b);
          reflectedLight.indirectSpecular+=water*(.07+.66*fr)*bounce;
        }`);
    };
    return FutianLandmarkFloods.wrap(material,'youth','youth');
  };
  function reader(base64) {
    const s = atob(base64);
    let offset = 0;
    function unsigned() {
      let bits = 0, result = 0, v;
      do {
        v = s.charCodeAt(offset++);
        result |= (v & 127) << bits;
        bits += 7;
      } while (v & 128);
      return result;
    }
    function signed() {
      const n = unsigned();
      return (n & 1) ? -(n + 1) / 2 : n / 2;
    }
    return {unsigned, signed};
  }
  function unpack(item, finishes) {
    const positions = reader(item.xyz), faces = reader(item.faces);
    const coords = new Float32Array(item.v * 3), previous = [0,0,0];
    for (let i = 0; i < item.v; i++) {
      for (let axis = 0; axis < 3; axis++) {
        previous[axis] += positions.signed();
        coords[i * 3 + axis] = previous[axis] / 100;
      }
    }
    const points = [], colors = [], properties = [], indices = [], shared = new Map(), youthFaces=[];
    let vertex = 0;
    for (let i = 0; i < item.t; i++) {
      const index = faces.unsigned(), finish = finishes[index];
      for (let j = 0; j < 3; j++) {
        vertex += faces.signed();
        const key = vertex * finishes.length + index;
        let slot = shared.get(key);
        if (slot === undefined) {
          slot = points.length / 3;
          shared.set(key, slot);
          const offset = vertex * 3;
          points.push(coords[offset], coords[offset+1], coords[offset+2]);
          colors.push(finish.color.r, finish.color.g, finish.color.b);
          properties.push(finish.metal, finish.rough, finish.glow, index>=12&&index<=14?1:0);
          if(item.host==='youth')youthFaces.push(index,j===0?255:0,j===1?255:0,j===2?255:0);
        }
        indices.push(slot);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points,3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    g.setAttribute('finish', new T.Float32BufferAttribute(properties,4));
    if(item.host==='youth')g.setAttribute('youthFace',new T.Uint8BufferAttribute(youthFaces,4));
    g.setIndex(indices);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
  window.makeTowerYouth = (scene, geo, far) => {
    const source = window.TowerYouthMesh;
    const finishes = source.palette.map(([rgb,metal,rough,glow]) => ({color:new T.Color(rgb),metal,rough,glow}));
    const hosts = {
      tower: far.buildings.find(b=>b.id===far.landmarks.pingan.id),
      youth: geo.buildings.find(b=>b.id===geo.landmarks.youth.id)
    };
    const glow = {value: .78},wet={value:1};
    const material = new T.MeshStandardMaterial({side:T.DoubleSide,flatShading:true,vertexColors:true});
    material.onBeforeCompile = shader => {
      shader.uniforms.uBuildingGlow = glow;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 finish; varying vec4 vBuildingFinish; varying vec3 vCassetteNormal;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vBuildingFinish=finish;
          // The silver cassettes follow a shallow crown between their folded edges.
          if(finish.w>.5) vCassetteNormal=normalMatrix*((position-vec3(41.005,0.,38.725))/vec3(163.84,184.96,163.84));
          else vCassetteNormal=vec3(0.,1.,0.);`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec4 vBuildingFinish; varying vec3 vCassetteNormal; uniform float uBuildingGlow;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif(vBuildingFinish.w>.5) normal=normalize(mix(normal,normalize(vCassetteNormal),.7));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vBuildingFinish.y;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vBuildingFinish.x;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vBuildingFinish.z*uBuildingGlow;');
    };
    const youthMaterial=material.clone();youthMaterial.onBeforeCompile=material.onBeforeCompile;
    // Existing titanium sheets get only a small diffuse bounce. Their highlight now comes from the reflected environment.
    const beforeYouth=youthMaterial.onBeforeCompile;
    youthMaterial.onBeforeCompile=s=>{beforeYouth(s);s.fragmentShader=s.fragmentShader.replace('vColor.rgb*vBuildingFinish.z*uBuildingGlow','vColor.rgb*vBuildingFinish.z*uBuildingGlow*mix(.66,.16,step(.5,vBuildingFinish.w))');};
    window.FutianYouthFinish(youthMaterial,0,wet,true);
    const layers = source.meshes.map(item => {
      const mesh = new T.Mesh(unpack(item,finishes),item.host==='youth'?youthMaterial:material);
      mesh.name = (item.host==='tower'?'平安塔冠':'少年宫双体球幕')+' · Blender · '+item.lod;
      mesh.position.fromArray(item.origin);
      scene.add(mesh);
      return {mesh, item};
    });
    const stats = {triangles: source.meshes.reduce((sum,m)=>sum+m.t,0), batches:layers.length, activeBatches:0, activeTriangles:0,youthFinishes:{probe:[512,128],grain:[256,256],materialGroups:['brushed titanium','limestone','atrium glass'],wet:1}};
    function setNight(on) {
      glow.value=on?.78:.035;wet.value=on?1:0;stats.youthFinishes.wet=wet.value;
      for (const {mesh,item} of layers) {
        const host = hosts[item.host], origin=item.origin;
        const scale=on?FutianLayout.buildingFactor(host):1;
        const pos=on?FutianLayout.localPoint(host,origin[0],origin[2]):[origin[0],origin[2]];
        mesh.position.set(pos[0],origin[1],pos[1]);mesh.scale.set(scale,1,scale);
      }
    }
    function update(camera, quality) {
      let batches=0,triangles=0;
      for (const {mesh,item} of layers) {
        if (item.lod==='near') {
          const sphere=mesh.geometry.boundingSphere.center;
          const dx=camera.position.x-(mesh.position.x+sphere.x),dy=camera.position.y-sphere.y,dz=camera.position.z-(mesh.position.z+sphere.z);
          const threshold=(item.host==='tower'?790:250)*(quality<.72?.82:1);
          mesh.visible=dx*dx+dy*dy+dz*dz < threshold*threshold;
        }
        if (mesh.visible) {batches++;triangles+=item.t;}
      }
      stats.activeBatches=batches;stats.activeTriangles=triangles;
    }
    return {setNight,update,stats};
  };
})();
