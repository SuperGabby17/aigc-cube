// Ground-mounted asymmetric projectors. Positions and targets are in the same survey
// space as the exterior meshes. Only the two receiving facades evaluate the optics.
(() => {
  'use strict';
  const T=THREE, enabled={value:1}, sites=new Map();
  // [fixture X,Z, aim X,Y,Z, intensity, cool-white blend].
  const plan={
    youth:[
      [70,-48.9,73,11,-53,3.6,.35],[100,-49.0,106,8.1,-53.3,3.95,.43],
      [123,-49.6,119,5.4,-53.55,3.25,.49],[143,-50.3,140,3.9,-53.8,2.5,.46],
      [161.3,-51.4,158,2.1,-54.1,1.48,.52],
      // At the east end the inclined stone envelope actually meets the paving.
      // These three skim back along the sloping stone, below the theatre dome.
      [175.5,-59.8,157.3,4.7,-62.2,6.1,.64],
      [175.3,-85.7,158.6,4.2,-83.8,6.1,.61],[174.4,-101.7,159.1,3.9,-98.6,5.1,.54],
      [44,-73,51.4,13,-77,8.0,.28],[43,-104,51,20,-102,9.0,.23],
      [43.6,-134,50.5,21,-133,9.0,.32],[42.5,-162,50.1,23,-158,9.2,.37],
      [63,-183.2,64,18,-176,8.6,.31],[92,-183.4,90.5,21,-176.3,8.9,.40],
      [117,-184.2,115,16,-176.6,8.5,.49],
      // Short-throw heads inside the opening between the theatre shell and its podium.
      [151.3,-60.6,151.3,6.1,-65.2,5.7,.74],[166.4,-76,161.3,6.2,-76,5.8,.86],
      [148.4,-90.6,149,6.3,-86.5,5.1,.59],
    ],
    museum:[
      [47,-233.7,52,18,-242,7.8,.70],[89.5,-228.6,92,19,-239.2,11.4,.65],
      [104,-227.6,105.5,25,-237,13.2,.38],[130,-227.5,128,27,-236.8,14.1,.40],
      [150.8,-227.6,147.4,15,-237,10.7,.46],[164.4,-248.8,156,21,-252.5,11.7,.64],
      [175.3,-267.9,168.6,20,-273.1,11.3,.66],[194.9,-293.7,187.5,23,-298.6,10.7,.73],
      [190.8,-324.7,183,20,-325.5,10.2,.69],[181.4,-349.2,174,20,-350,10.4,.74],
      [181.2,-377.4,173.5,19,-372.6,9.7,.63],[146.2,-398.3,143,21,-389.5,10.6,.60],
      [112.7,-398.3,111,22,-390,10.6,.60],[69,-398,70.7,18,-389.2,9.7,.66],
      [34.7,-367.2,42,21,-365,10.6,.70],[35.4,-339.4,42,16,-341,9.5,.64],
      [34.3,-291,41,21,-288,10.8,.75],[35.5,-263.7,44.6,23,-263,11.5,.76]
    ]
  };
  const warm=new T.Color().setRGB(1.0,.745,.55),cool=new T.Color().setRGB(.59,.82,1.0);
  const v3=(x,y,z)=>new T.Vector3(x,y,z);
  function site(key){
    if(sites.has(key))return sites.get(key);
    const host=MetricGeo.buildings.find(b=>b.id===MetricGeo.landmarks[key].id);
    function mapped(x,y,z){
      const a=FutianLayout.localPoint(host,x,z),r=FutianLayout.horizontal;
      return v3(a[0]*r,y,a[1]*r);
    }
    const positions=[],directions=[];
    const lamps=plan[key].map(([x,z,tx,ty,tz,power,tint])=>{
      const eye=v3(x,.87,z),target=v3(tx,ty,tz),direction=target.clone().sub(eye).normalize();
      const pos=mapped(x,.87,z),axis=mapped(tx,ty,tz).sub(pos).normalize();
      positions.push(new T.Vector4(pos.x,pos.y,pos.z,key==='museum'?power*.75:power));
      directions.push(new T.Vector4(axis.x,axis.y,axis.z,tint));
      return {eye,direction,tint};
    });
    // A tiny nearest-neighbour table makes the cost independent of the number of
    // fixtures. Beams beyond these three are already outside their photometric cut-off.
    const xs=positions.map(p=>p.x),zs=positions.map(p=>p.z);
    const x0=Math.min(...xs)-9,z0=Math.min(...zs)-9;
    const width=Math.max(...xs)-x0+9,depth=Math.max(...zs)-z0+9;
    const W=64,H=64,bytes=new Uint8Array(W*H*4);
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const x=x0+(i+.5)*width/W,z=z0+(j+.5)*depth/H;
      let a=-1,b=-1,c=-1,da=Infinity,db=Infinity,dc=Infinity;
      for(let k=0;k<positions.length;k++){
        const p=positions[k],d=(p.x-x)**2+(p.z-z)**2;
        if(d<da){c=b;dc=db;b=a;db=da;a=k;da=d;}
        else if(d<db){c=b;dc=db;b=k;db=d;}
        else if(d<dc){c=k;dc=d;}
      }
      bytes.set([a,b,c,255],4*(j*W+i));
    }
    const lookup=new T.DataTexture(bytes,W,H,T.RGBAFormat);
    lookup.magFilter=lookup.minFilter=T.NearestFilter;lookup.generateMipmaps=false;lookup.needsUpdate=true;
    const result={host,lamps,uniforms:{flEnabled:enabled,flPos:{value:positions},flAxis:{value:directions},
      flGrid:{value:lookup},flBounds:{value:new T.Vector4(x0,z0,1/width,1/depth)}}};
    sites.set(key,result);return result;
  }
  function wrap(m,key,finish){
    const data=site(key),prev=m.onBeforeCompile.bind(m),baseKey=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>baseKey+'-projector-'+key+'-'+finish;
    const coeff=finish==='youth'?'(glazed ? vec2(.36,1.0) : silver ? vec2(.72,1.15) : vec2(1.0,.46))':
      finish==='satin'?'vec2(.47,.32)':finish==='glass'?'vec2(.44,1.08)':finish==='metal'?'vec2(.80,.87)':'vec2(.90,.49)';
    m.onBeforeCompile=s=>{
      prev(s);Object.assign(s.uniforms,data.uniforms);
      s.vertexShader='varying vec3 flPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nflPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader=`varying vec3 flPoint;uniform sampler2D flGrid;uniform vec4 flBounds;
        uniform float flEnabled;uniform vec4 flPos[${data.lamps.length}],flAxis[${data.lamps.length}];
        void projector(int i,vec3 N,vec3 V,float rough,vec3 body,vec2 response,inout vec3 sum){
          vec4 p=flPos[i],a=flAxis[i];vec3 from=flPoint-p.xyz;
          float along=dot(from,a.xyz);
          vec3 side=normalize(vec3(a.z,0.,-a.x)),crossAxis=cross(a.xyz,side);
          // Long elliptical beam, smooth lens edge and a short near-field penumbra.
          vec2 beam=vec2(dot(from,side)/(.84+max(along,0.)*.49),
                         dot(from,crossAxis)/(.61+max(along,0.)*.35));
          float r2=dot(beam,beam);
          // The asymmetric reflector has a concentrated central lobe and a broader
          // shoulder. Their continuous decay leaves the body of the wall visible.
          float flux=(.74*exp2(-2.05*r2)+.26*exp2(-.58*r2))*smoothstep(-.2,1.1,along);
          float d2=max(dot(from,from),.01);
          flux*=p.w/(1.+d2*.0055)*(1.-smoothstep(42.,57.,along));
          vec3 L=-from*inversesqrt(d2);
          float incidence=max(dot(N,L),0.);
          vec3 H=normalize(V+L);
          float exponent=mix(115.,10.,rough),facet=pow(max(dot(N,H),.0),exponent);
          vec3 wash=body*response.x*incidence;
          vec3 sheen=mix(vec3(.13),body,.53)*response.y*facet*min(1.,incidence*4.);
          sum+=flux*(wash+sheen)*mix(vec3(1.,.745,.55),vec3(.59,.82,1.),a.w);
        }
      `+s.fragmentShader;
      const out='#include <lights_fragment_end>';
      s.fragmentShader=s.fragmentShader.replace(out,out+`
        if(flEnabled>.5){
          vec3 keys=floor(texture2D(flGrid,(flPoint.xz-flBounds.xy)*flBounds.zw).rgb*255.+.5);
          vec3 flN=inverseTransformDirection(normal,viewMatrix),flV=normalize(cameraPosition-flPoint),flRadiance=vec3(0.);
          vec2 flResponse=${coeff};vec3 flBody=diffuseColor.rgb;
          ${finish==='youth'?`if(masonry){
            // The mounted panels are 5.8 m bays with large horizontal returns.
            // Grazing light catches their leading lip and leaves the recessed joint dark.
            vec2 bay=facadeUV/vec2(5.8,4.65);
            float grout=max(joint(bay.x,.010),joint(bay.y,.008));
            float lip=joint(bay.x-.020,.008)*(1.-grout);
            float cell=texture2D(yGrain,(floor(bay)+.5)*.041).b;
            float fluting=texture2D(yGrain,facadeUV*vec2(.53,.039)).g;
            flBody*=.73+.26*cell+.14*(fluting-.5)+.13*lip-.36*grout;
          }`:''}
          projector(int(keys.x),flN,flV,roughnessFactor,flBody,flResponse,flRadiance);
          projector(int(keys.y),flN,flV,roughnessFactor,flBody,flResponse,flRadiance);
          projector(int(keys.z),flN,flV,roughnessFactor,flBody,flResponse,flRadiance);
          reflectedLight.directDiffuse+=flRadiance;
        }`);
    };
    return m;
  }
  function create(scene){
    const group=new T.Group();group.name='少年宫与两馆 · 建筑下照上投灯';scene.add(group);
    const fixtures=[],bounces=[];
    const body=new T.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.44});
    const lens=new T.MeshBasicMaterial({vertexColors:true});
    lens.onBeforeCompile=s=>{
      s.vertexShader='varying vec2 flCellUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nflCellUv=uv;');
      s.fragmentShader='varying vec2 flCellUv;uniform float flEnabled;\n'+s.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 cell=flCellUv*vec2(5.,3.);float r=length(fract(cell)-.5),aa=clamp(max(fwidth(cell.x),fwidth(cell.y))*.52,.008,.4);
          float disk=(1.-smoothstep(.27-aa,.27+aa,r)),bezel=1.-smoothstep(.435-aa,.435+aa,r);
          float diffusion=1.-smoothstep(.22,.65,aa);
          diffuseColor.rgb=mix(vec3(.044,.052,.064),vec3(.32,.34,.34),bezel)
                             +diffuseColor.rgb*mix(.09,disk,diffusion)*mix(.045,1.,flEnabled);`);
      s.uniforms.flEnabled=enabled;
    };
    const box=new T.BoxGeometry(1,1,1),bolt=new T.CylinderGeometry(1,1,1,8),face=new T.PlaneGeometry(1,1);
    let hardwareParts=0;
    for(const key of Object.keys(plan)){
      const data=site(key),g=new T.Group();group.add(g);fixtures.push([g,data.host]);
      // One contiguous draw per material per site; light housings, cooling fins, safety
      // visors, trunnions and the indented multi-cell lens all have real depth.
      const pieces=[{p:[],n:[],c:[],idx:[]},{p:[],n:[],c:[],idx:[],uv:[]}];
      const pivot=new T.Matrix4(),mat=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3(),n=new T.Vector3();
      function piece(geom,center,rotation,size,col,out=0){
        mat.compose(center,rotation,size);nm.getNormalMatrix(mat);
        const acc=pieces[out],offset=acc.p.length/3,P=geom.attributes.position,N=geom.attributes.normal;
        for(let i=0;i<P.count;i++){
          v.fromBufferAttribute(P,i).applyMatrix4(mat);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();
          acc.p.push(v.x,v.y,v.z);acc.n.push(n.x,n.y,n.z);acc.c.push(col.r,col.g,col.b);
          if(out)acc.uv.push(geom.attributes.uv.getX(i),geom.attributes.uv.getY(i));
        }
        for(const i of geom.index.array)acc.idx.push(offset+i);
        hardwareParts++;
      }
      const iron=new T.Color(0x48525a),rubber=new T.Color(0x20272b),stone=new T.Color(0x858785),aluminium=new T.Color(0x87929a),glass=new T.Color(0x5b737c);
      for(const l of data.lamps){
        const side=v3(l.direction.z,0,-l.direction.x).normalize(),up=l.direction.clone().cross(side);
        const q=new T.Quaternion().setFromRotationMatrix(pivot.makeBasis(side,up,l.direction));
        const deck=new T.Quaternion().setFromAxisAngle(v3(0,1,0),Math.atan2(l.direction.x,l.direction.z));
        const at=(x,y,z)=>l.eye.clone().addScaledVector(side,x).addScaledVector(up,y).addScaledVector(l.direction,z);
        const baseAt=(x,y,z)=>v3(x,0,z).applyQuaternion(deck).add(v3(l.eye.x,y,l.eye.z));
        const detail=(x,y,z,w,h,d,c,out=0)=>piece(box,at(x,y,z),q,v3(w,h,d),c,out);
        piece(box,baseAt(0,.105,0),deck,v3(1.43,.21,1.05),stone);
        piece(box,baseAt(0,.25,0),deck,v3(1.18,.11,.64),iron);
        const axle=q.clone().multiply(new T.Quaternion().setFromAxisAngle(v3(0,0,1),Math.PI/2));
        for(const a of [-1,1]){
          piece(box,baseAt(a*.525,.54,0),deck,v3(.087,.65,.17),iron);
          piece(bolt,at(a*.54,0,-.07),axle,v3(.114,.14,.114),aluminium);
        }
        detail(0,0,-.082,1.0,.64,.35,iron);
        for(let k=-2;k<=2;k++)detail(k*.173,0,-.289,.038,.48,.115,rubber);
        detail(0,0,.108,.907,.552,.035,glass);
        for(const a of [-1,1]){
          detail(a*.481,0,.18,.033,.65,.22,rubber);
          detail(0,a*.305,.18,.99,.033,a>0?.29:.19,rubber);
        }
        const emit=warm.clone().lerp(cool,l.tint).multiplyScalar(3.2);
        // Behind the visor, one antialiased lens grid resolves into fifteen silver
        // reflectors up close and one soft source at distance.
        piece(face,at(0,0,.135),q,v3(.87,.51,1),emit,1);
        const f=Math.hypot(l.direction.x,l.direction.z);
        bounces.push({x:l.eye.x,z:l.eye.z,dx:-l.direction.x/f,dz:-l.direction.z/f,color:warm.clone().lerp(cool,l.tint).getHex()});
      }
      for(const [i,a] of pieces.entries()){
        const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(a.p,3));
        geom.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));geom.setAttribute('color',new T.Float32BufferAttribute(a.c,3));
        if(a.uv)geom.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));
        geom.setIndex(a.idx);geom.computeBoundingSphere();const mesh=new T.Mesh(geom,i?lens:body);g.add(mesh);
      }
    }
    group.userData.floodBounces=bounces;
    const stats={youth:plan.youth.length,museum:plan.museum.length,opticsPerFragment:3,batches:4,hardwareParts};
    function setNight(on){
      enabled.value=on?1:0;lens.color.setScalar(on?1:.18);
      for(const [g,host] of fixtures){
        const k=on?FutianLayout.buildingFactor(host):1,[cx,cz]=FutianLayout.center(host);
        g.scale.set(k,1,k);g.position.set(cx*(1-k),0,cz*(1-k));
      }
    }
    setNight(true);return {group,stats,setNight};
  }
  window.FutianLandmarkFloods={wrap,create};
})();
