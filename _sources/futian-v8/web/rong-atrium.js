// All coordinates are metres in the corrected front-door frame. Interior finishes
// follow the coffered ceilings, dark granite and pale lift reveals in the site photographs.
const RONG_CAFE_TABLES=[[-15.1,24.35],[-19.3,24.35]];
const RONG_FICUS=[[-23.80,5.2],[10.8,23.6],[26.6,23.8],[-25.8,23.7]];
const RONG_SEATS=[[14.6,25.6],[19.4,25.6]];
// Clear width estimated from the ground-floor photograph, using door height for scale.
const RONG_LIFT_EDGE=FutianRongPlan.liftEdge;
const RONG_LIFT_CLEAR=RONG_LIFT_EDGE-.21;
window.FutianRongAtriumSolids=[
  [-6.30,-RONG_LIFT_CLEAR,10.90,23.00,.15,9.90],[RONG_LIFT_CLEAR,6.30,10.90,23.00,.15,9.90],
  [-RONG_LIFT_CLEAR,RONG_LIFT_CLEAR,10.90,23.00,3.49,9.90],
  [2.26,2.84,8.20,8.70,.15,1.86],[2.67,3.69,5.62,6.28,.15,1.99],
  [-20.80,-15.53,11.04,19.56,.15,3.54],
  [-24.20,-23.38,10.90,19.72,.15,9.28],[-24.20,-23.77,5.27,5.66,.15,8.95],
  [-24.21,-23.83,5.64,6.86,.15,3.05],[-24.21,-23.83,9.09,10.91,.15,3.05],
  [-24.25,-23.80,5.65,10.91,3.06,9.15],[-28.70,-27.88,7.0,9.60,.15,1.23],
  [-29.15,-24.29,5.57,5.69,.15,4.03],[-29.15,-24.29,10.80,10.92,.15,4.03],
  [-29.31,-29.11,5.59,11.04,.15,4.18],[-29.31,-23.96,5.60,10.96,4.02,4.12],
  [-15.65,-15.25,11.24,12.0,.15,1.57],
  ...RONG_CAFE_TABLES.map(([x,z])=>[x-1.15,x+1.15,z-.53,z+.53,.15,1.12]),
  ...RONG_SEATS.map(([x,z])=>[x-1.53,x+1.53,z-.46,z+.46,.15,1.18]),
  ...FutianVisitorCentre.solids,
  ...RONG_FICUS.map(([x,z])=>[x-.3,x+.3,z-.3,z+.3,.15,1.85])
];
// Paired rough granite piers sit outside the two displays and at the gallery returns.
const RONG_HALL_PIERS=[-1,1].flatMap(side=>[
  [side*23.85,4.45,1.12,1.18],[side*24.1,21.62,1.20,1.32],[side*10.05,24.85,.96,1.14]
]);
for(const [x,z,w,d] of RONG_HALL_PIERS)
  window.FutianRongAtriumSolids.push([x-w/2,x+w/2,z-d/2,z+d/2,.15,9.82]);
for(const side of [-1,1]){
  const a=side*6.32,b=side*27.92;
  window.FutianRongAtriumSolids.push([Math.min(a,b),Math.max(a,b),23.025,26.07,4.69,5.28]);
}
window.makeRongAtrium = function makeRongAtrium(scene) {
  const T=THREE,root=new T.Group();
  root.name='荣超大厦 · 双层大堂与六部客梯';
  scene.add(root);

  const stats={elevators:6,cafe:'瑞幸咖啡',cafeTables:RONG_CAFE_TABLES.length,perimeterWalk:true,ceilingHeight:9.9,batches:0,triangles:0,active:false};
  const mat={plaster:0,stone:1,floor:2,carpet:3,metal:4,door:5,luminous:6,leaf:7,jade:8,groundcover:9};
  const eye={value:new T.Vector3()},exposure={value:1};
  let built=false,plantMap,plantBase,plantPhoto,plantPhotoRequested=false;
  // Two periodic channels for granitoid crystals with antialiasing from the hardware mip chain.
  function mineralTexture(){
    const n=256,data=new Uint8Array(n*n*4);
    let seed=4083;const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const knots=new Float32Array(64*64);for(let i=0;i<knots.length;i++)knots[i]=noise();
    const field=(x,y,f)=>{
      const a=x*f/n,b=y*f/n,ix=Math.floor(a),iy=Math.floor(b),dx=a-ix,dy=b-iy;
      const at=(i,j)=>knots[(((j%f)+f)%f)*64+((i%f)+f)%f];
      const ux=dx*dx*(3-2*dx),uy=dy*dy*(3-2*dy);
      return (1-uy)*((1-ux)*at(ix,iy)+ux*at(ix+1,iy))+uy*((1-ux)*at(ix,iy+1)+ux*at(ix+1,iy+1));
    };
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const j=(y*n+x)*4,grit=noise(),cluster=field(x,y,32),coarse=field(x,y,8);
      data[j]=Math.min(255,45+78*coarse+65*cluster+35*grit+(grit>.92&&cluster>.45?45:0));
      data[j+1]=Math.round(grit*255);data[j+2]=Math.round((.55*cluster+.45*coarse)*255);data[j+3]=255;
    }
    const tex=new T.DataTexture(data,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
  }
  // Thousands of small, overlapping shade plants form the substrate beneath the
  // modelled fronds. Generate it locally once, with a single mipmapped sampler.
  function plantTexture(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
    const ctx=canvas.getContext('2d');ctx.scale(.25,.25);let seed=85701;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    ctx.fillStyle='#263a28';ctx.fillRect(0,0,512,512);
    const cover=[['#4b663b','#3c5f36','#617743','#324935'],['#30563d','#3f6949','#3d6844','#52764a'],['#514c36','#64533d','#493f35','#485e41'],['#587843','#6e874e','#546e3f','#778c4e']];
    for(let j=0;j<2200;j++){
      const x=rand()*514-1,y=rand()*516-2;
      const field=x/512*7.56+.49*Math.sin((1-y/512)*8.77*.50)+.28*Math.sin((1-y/512)*8.77*.99);
      const species=field<1.15?0:field<2.17?2:field<4.62?1:field<5.12?2:3;
      const angle=Math.sin(x*.034+y*.013)*.51+(rand()-.5)*1.8,dx=Math.sin(angle),dy=Math.cos(angle);
      const span=4+rand()*6,len=5+rand()*8,A=x-dx*len,B=y-dy*len;
      const X=x+dx*len,Y=y+dy*len;
      ctx.fillStyle=cover[species][Math.floor(rand()*4)];ctx.beginPath();ctx.moveTo(A,B);
      ctx.quadraticCurveTo(x+dy*span,y-dx*span,X,Y);ctx.quadraticCurveTo(x-dy*span,y+dx*span,A,B);ctx.fill();
      if(j%4===1){ctx.strokeStyle='rgba(174,195,132,.33)';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(A,B);ctx.lineTo(x+dx*len*.5,y+dy*len*.5);ctx.stroke();}
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  const vert=`
    attribute float finish;attribute vec2 surfaceUv;
    varying vec3 loc,nor,tint;varying float kind;varying vec2 texUv;
    void main(){loc=position;nor=normal;tint=color;kind=finish;texUv=surfaceUv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `;
  // A box-projected lighting probe in room coordinates reproduces the coffered
  // ceiling, green wall and doorway on polished stone without a second render.
  const frag=`
    ${FutianRongRadiance.glsl}
    uniform vec3 localEye;uniform float night;uniform sampler2D granite,plants;
    varying vec3 loc,nor,tint;varying float kind;varying vec2 texUv;
    float rect(vec2 p,vec2 halfSize,float b){vec2 d=abs(p)-halfSize;return 1.-smoothstep(-b,b,max(d.x,d.y));}
    float bands(float t,float scale,float width){float a=abs(fract(t/scale+.5)-.5)*scale;float aa=max(fwidth(t)*.6,.001);return 1.-smoothstep(width,width+aa,a);}
    vec3 floorProbe(vec3 p,vec3 r,float blur){
      bool insideHall=abs(p.x)<${RONG_LIFT_EDGE} && p.z>10.9 && p.z<23.;
      vec3 lo=insideHall?vec3(-${RONG_LIFT_EDGE},.14,10.9):vec3(-29.85,.14,.015);
      vec3 hi=insideHall?vec3(${RONG_LIFT_EDGE},3.55,23.):vec3(29.85,9.86,29.19);
      vec3 start=clamp(p,lo+.01,hi-.01),edge=mix(lo,hi,step(vec3(0.),r));
      vec3 distances=abs(edge-start)/max(vec3(.0001),abs(r));
      float d=min(distances.x,min(distances.y,distances.z));
      vec3 hit=start+r*d,c;
      if(distances.y<=d+.01 && !insideHall && r.y>.001){
        vec2 pitch=vec2(3.98,3.65),offset=vec2(1.99,0.);
        vec2 cell=mod(hit.xz+offset,pitch)-.5*pitch;
        vec2 lamp=mod(hit.xz-r.xz*((hi.y-9.06)/r.y)+offset,pitch)-.5*pitch;
        float edge=max(abs(cell.x)/1.99,abs(cell.y)/1.825);
        float diffuser=rect(cell,vec2(.48,.45),.06+blur);
        float ring=length(lamp),soft=.035+blur*.45;
        float housing=1.-smoothstep(.045,.06+soft,abs(ring-1.045));
        float lumen=1.-smoothstep(.012,.03+soft,abs(ring-.992));
        c=mix(vec3(.45,.45,.42),vec3(.23,.24,.22),smoothstep(.84,1.,edge));
        c=mix(c,vec3(1.18,1.14,1.04),diffuser);
        return mix(c,vec3(.032,.034,.029),housing)+vec3(.88,.84,.73)*lumen;
      }else if(distances.y<=d+.01){
        vec2 cell=mod(hit.xz+vec2(29.84,0.),vec2(3.98,3.65))-vec2(1.99,1.825);
        if(insideHall) cell=vec2(hit.x,mod(hit.z-11.025,3.95)-1.975);
        float radius=length(cell),coffer=1.-smoothstep(.67-blur,.88+blur,radius);
        c=mix(vec3(.47,.49,.46),vec3(.79,.80,.73),coffer);
      }else if(insideHall && distances.x<=d+.01){
        float bay=mod(hit.z-11.025,3.95)-1.975;
        c=mix(vec3(.34,.37,.32),vec3(.085,.093,.086),rect(vec2(bay,hit.y-1.49),vec2(.90,1.30),.11+blur));
      }else{
        float axis=distances.x<=d+.01?hit.z:hit.x;
        c=mix(vec3(.045,.063,.084),vec3(.13,.18,.22),smoothstep(.08,.38,abs(fract(axis/2.75+.5)-.5)));
        c+=vec3(.041,.082,.12)*smoothstep(0.,6.,hit.y);
      }
      return rongRoomRadiance(c,hit,insideHall?1.:0.,blur);
    }
    void main(){
      vec3 n=normalize(nor);if(!gl_FrontFacing)n=-n;
      vec3 toEye=normalize(localEye-loc),r=reflect(-toEye,n);
      float facing=clamp(dot(n,toEye),0.,1.),hall=(1.-smoothstep(${RONG_LIFT_CLEAR},${RONG_LIFT_EDGE+.10},abs(loc.x)))*smoothstep(10.8,11.0,loc.z)*(1.-smoothstep(22.9,23.1,loc.z));
      vec2 uv=abs(n.y)>.65?loc.xz:(abs(n.x)>.65?loc.zy:loc.xy);
      vec3 grains=texture2D(granite,uv*.91).rgb;
      float fleck=grains.r,cloud=texture2D(granite,uv*.16+vec2(.41,.73)).b;
      vec3 light=vec3(.90,.87,.80);
      float side=.75+.20*max(n.y,0.)+.11*max(-n.z,0.)+.095*max(-n.x,0.);
      float coves=.15*exp(-abs(loc.z-15.45)*.66)+.09*exp(-abs(loc.x+8.)*.75);
      float shadows=.72+.28*smoothstep(0.,.52,loc.y-.07);
      if(abs(n.y)>.7)shadows=1.;
      vec3 color=tint*light*side*(.86+coves)*shadows;
      // Local illumination: cool street spill through the open glass entrance,
      // downlights in the portico and warmer reflected light half way up the stone.
      float entranceBeam=exp(-max(loc.z,0.)*.15)*(.42+.58*exp(-abs(loc.x)*.22));
      float liftCove=exp(-abs(loc.z-15.25)*.5)*exp(-abs(loc.y-3.2)*.33);
      vec2 lights=mod(loc.xz-vec2(-9.43,0.),vec2(3.96,3.82))-vec2(1.98,1.91);
      float ceilingPool=exp(-.62*dot(lights,lights));
      float apronPool=exp(-.30*pow(mod(loc.x+1.32,2.64)-1.32,2.))*exp(-abs(loc.z-15.3)*.42);
      float upper=clamp((loc.y-.12)/7.,0.,1.);
      float across=.83+.17*exp(-abs(loc.x-1.2)*.12);
      float bounced=mix(.89+.10*ceilingPool+.12*apronPool,.65+.35*upper,abs(n.x)+abs(n.z));
      if(n.y<-.5)bounced=.70+.24*(1.-smoothstep(.40,2.5,length(lights)))+.08*smoothstep(.15,3.,abs(loc.z-15.));
      color*=across*bounced;
      color+=tint*(mix(vec3(.23,.28,.30),vec3(.11,.22,.29),night)*entranceBeam+vec3(.22,.14,.07)*liftCove+vec3(.09,.07,.04)*ceilingPool*(.9-.55*upper));
      if(n.y>.65){vec2 edge=abs(vec2(abs(loc.x)-4.9,loc.z-16.95))-vec2(1.4,6.05);float occ=length(max(edge,vec2(0.)));color*=.72+.28*smoothstep(.0,1.1,occ);}
      float f=.045+.72*pow(1.-facing,4.);
      if(kind>.5&&kind<2.5){
        float veins=smoothstep(.56,.72,cloud)*smoothstep(.4,.72,fleck);
        color*=.54+1.15*fleck+.16*cloud;
        color+=vec3(.026,.027,.030)*veins;
        if(kind>1.5&&n.y>.5){
          float seam=max(bands(loc.x+.14,1.22,.0045),bands(loc.z+.13,1.22,.005));
          color*=1.-.34*seam;
          float wet=(1.-smoothstep(.2,4.5,loc.z))*(.35+.55*cloud);
          float fmix=clamp(.12+f*.68+.11*wet,.10,.72);
          color=mix(color,rongNearbyReflection(floorProbe(loc,r,.07+(1.-fleck)*.065),loc,.24),fmix);
          float hot=exp(-pow((mod(loc.z+1.6,3.82)-1.91)/1.05,2.));
          color+=vec3(.017,.014,.009)*hot;
        }else{
          float bounce=.045+.15*pow(1.-facing,3.);
          color+=vec3(.27,.27,.25)*bounce*(.4+.6*smoothstep(-.65,.7,r.y));
          float wash=exp(-abs(loc.z-15.50)*.30)*exp(-abs(loc.y-4.38)*.89);
          color+=vec3(.065,.057,.044)*wash*pow(.5+.5*cos(loc.x*2.41),2.);
        }
      }else if(kind>2.5&&kind<3.5){
        float weave=grains.g-.5;
        color*=.72+.30*fleck+.14*cloud+.12*weave;
        float strand=sin(loc.x*997.)+.55*sin(loc.z*619.);
        color*=1.+.028*strand*(1.-smoothstep(.15,1.3,fwidth(loc.x)*997.));
        color+=vec3(.048,.012,.014)*pow(1.-facing,3.);
      }else if(kind>3.5&&kind<5.5){
        float streak=texture2D(granite,vec2(uv.x*2.,uv.y*.047)).g;
        float lamp=pow(max(0.,dot(r,normalize(vec3(.32,.76,-.4)))),18.);
        float stripe=smoothstep(.065,.57,r.y)-smoothstep(.67,.98,r.y);
        color=tint*(.28+.52*stripe+.41*max(r.y,0.)) + vec3(.79,.73,.60)*(.15*stripe+.39*lamp)+vec3(.021)*streak;
        float useHall=hall;
        vec3 lo=mix(vec3(-29.85,.15,.015),vec3(-${RONG_LIFT_EDGE},.15,10.90),useHall);
        vec3 hi=mix(vec3(29.85,9.86,29.19),vec3(${RONG_LIFT_EDGE},3.55,23.00),useHall);
        vec3 rayStart=clamp(loc+.025*n,lo+.015,hi-.015);
        vec3 span=mix(lo,hi,step(vec3(0.),r))-rayStart;
        vec3 along=abs(span)/max(vec3(.0001),abs(r));
        vec3 seen=rayStart+r*min(along.x,min(along.y,along.z));
        vec3 polished=rongRoomRadiance(color,seen,useHall,.12);
        color=mix(color,polished*(.65+tint*.32),kind>4.5?.39:.43);
        if(kind>4.5){
          float satin=texture2D(granite,vec2(loc.z*.15,loc.y*2.1)).g;
          float leafEdge=abs(mod(loc.z-13.+1.975,3.95)-1.975);
          float edgeBand=1.-smoothstep(.026,.075,abs(leafEdge-.78));
          vec2 dotUv=loc.zy*104.;
          float printDot=1.-smoothstep(.12,.28,length(fract(dotUv)-.5));
          float resolved=1.-smoothstep(.24,.8,max(fwidth(dotUv.x),fwidth(dotUv.y)));
          color+=tint*(.11+.05*satin);
          color-=vec3(.016)*printDot*edgeBand*resolved;
        }
      }else if(kind>5.5&&kind<6.5){color=tint;}
      else if(kind>10.5){
        // Milky stone cladding reflects the opposite portals through a soft polish.
        vec3 lo=vec3(-${RONG_LIFT_EDGE},.15,10.90),hi=vec3(${RONG_LIFT_EDGE},3.55,23.);
        vec3 start=clamp(loc+n*.04,lo+.016,hi-.016);
        vec3 reach=abs(mix(lo,hi,step(vec3(0.),r))-start)/max(abs(r),vec3(.0001));
        vec3 seen=start+r*min(reach.x,min(reach.y,reach.z));
        vec3 base=mix(color,tint*.87,.66);
        color=mix(base,rongRoomRadiance(base,seen,1.,.21),.12+.18*pow(1.-facing,3.));
      }else if(kind>6.5&&kind<7.5){
        float midrib=1.-smoothstep(.018,.065+fwidth(texUv.x),abs(texUv.x-.5));
        float vein=1.-smoothstep(.025,.10+fwidth(texUv.y)*7.,abs(fract(7.*texUv.y-abs(texUv.x-.5)*3.+.5)-.5));
        color*=.92+.32*grains.r+.10*midrib+.065*vein;
        color+=vec3(.017,.024,.009)*pow(1.-facing,3.);
      }else if(kind>9.5){
        // Off-white glazed panels carry soft, view-dependent ceiling highlights.
        vec2 ceiling=loc.xz+r.xz*((9.74-loc.y)/max(r.y,.04));
        vec2 grid=mod(ceiling+vec2(29.85,0.),vec2(3.98,3.65))-vec2(1.99,1.825);
        float aa=clamp(.08+length(fwidth(ceiling))*.6,.08,.40);
        float ring=1.-smoothstep(.07,.07+aa,abs(length(grid)-.86));
        float square=1.-smoothstep(.56,.56+aa,max(abs(grid.x),abs(grid.y)));
        float nearCeiling=smoothstep(-29.,-20.,ceiling.x)*smoothstep(-.5,2.,ceiling.y)*(1.-smoothstep(26.,29.,ceiling.y));
        color=mix(color,tint*.94,.43)+vec3(.27,.26,.22)*(ring*.30+square*.62)*nearCeiling*smoothstep(.08,.37,r.y);
      }else if(kind>8.5){
        vec2 st=vec2(1.-(loc.z-11.53)/7.56,(loc.y-.29)/8.77);
        color=texture2D(plants,st).rgb*(.82+.13*ceilingPool+.08*upper);
      }
      else if(kind>7.5){
        color*=.94+.10*cloud;float framing=smoothstep(.3,.7,r.y)-smoothstep(.76,.98,r.y);
        color+=vec3(.085,.086,.073)*framing*(.6+.4*f);
      }
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`;
  function build(){
    if(built)return;
    const position=[],normal=[],color=[],finish=[],surfaceUv=[],idx=[];
    const glyphPos=[],glyphUvs=[],glyphIdx=[],clearPos=[],clearIndex=[];
    const palette=new Map();const getColor=hex=>{if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray());return palette.get(hex);};
    const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3();
    // The shop and garden face across the lobby toward its central aisle.
    const shopPoint=([x,y,z])=>[-15.65-(z-10.35),y,15.30+x+17.4];
    const gardenPoint=([x,y,z])=>[-23.80+14.90-z,y,11.53+x-6.82];
    let transformPoint;
    function face(points,hex,kind,uv){
      if(transformPoint)points=points.map(transformPoint);
      const base=position.length/3,rgb=getColor(hex);
      a.fromArray(points[1]).sub(b.fromArray(points[0]));n.fromArray(points[2]).sub(b.fromArray(points[0]));n.crossVectors(a,n).normalize();
      for(let j=0;j<points.length;j++){
        position.push(...points[j]);normal.push(n.x,n.y,n.z);color.push(...rgb);finish.push(kind);
        surfaceUv.push(...(uv?.[j]||[0,0]));
      }
      for(let j=1;j<points.length-1;j++)idx.push(base,base+j,base+j+1);
    }
    function box(x,y,z,w,h,d,hex,kind=mat.plaster){
      const x0=x-w/2,x1=x+w/2,y1=y+h,z0=z-d/2,z1=z+d/2;
      const p=[[x0,y,z0],[x1,y,z0],[x1,y1,z0],[x0,y1,z0],[x0,y,z1],[x1,y,z1],[x1,y1,z1],[x0,y1,z1]];
      for(const ids of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]])face(ids.map(i=>p[i]),hex,kind);
    }
    function flat(x0,x1,z0,z1,y,hex,kind){face([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]],hex,kind);}
    function panelXY(x0,x1,y0,y1,z,hex,kind){face([[x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z]],hex,kind);}
    function clear(points){const i=clearPos.length/3;points.forEach(p=>clearPos.push(...(transformPoint?transformPoint(p):p)));clearIndex.push(i,i+1,i+2,i,i+2,i+3);}
    const stone=mat.stone,metal=mat.metal,floor=mat.floor,light=mat.luminous,pale=mat.jade;
    const ivory='#cecfc3',deep='#424347',joint='#484743',alloy='#abb3ae';
    // The whole tower footprint is a single public room with a free perimeter.
    flat(-29.855,29.855,-.005,29.205,.150,'#474747',floor);
    for(const [x0,x1] of [[-27.05,-22.92],[-10.15,-7.50],[7.50,10.15],[22.92,27.05]]){
      for(let z=.17;z<29.03;z+=.72)flat(x0,x1,z,Math.min(29.03,z+.29),.152,'#c4c2b8',floor);
    }
    // The runner reaches the first pair of lift doors. The waiting gallery
    // beyond it shows the same polished dark stone as the photographed hall.
    const runnerStart=-2.49,runnerEnd=12.98,runnerLength=runnerEnd-runnerStart;
    box(0,.154,(runnerStart+runnerEnd)/2,2.77,.014,runnerLength,'#8a2431',mat.carpet);
    for(const side of [-1,1]){
      box(side*1.346,.169,(runnerStart+runnerEnd)/2,.045,.002,runnerLength,'#702633',mat.carpet);
      flat(side*1.292-.008,side*1.292+.008,runnerStart+.01,runnerEnd-.01,.172,'#bd8b6b',mat.carpet);
    }
    for(const z of [-2.42,-.12,runnerEnd-.17,runnerEnd-.09])flat(-1.295,1.295,z,z+.014,.172,'#bd8b6b',mat.carpet);
    // Two short freestanding lift banks. Occupied shafts do not extend to any façade.
    for(const side of [-1,1]){
      const shaftWidth=6.30-RONG_LIFT_EDGE-.21,x=side*(6.30-shaftWidth/2);
      box(x,.153,16.95,shaftWidth,9.70,12.1,'#535555',stone);
      for(let j=0;j<7;j++){
        const z=11.78+j*1.72;
        box(side*6.303,.21,z,.035,4.52,1.698,j%3?'#515254':'#494c4d',stone);
        box(side*6.303,4.75,z,.034,4.93,1.698,j%3?'#c6c8bc':'#c0c3b7',pale);
      }
      for(const z of [10.88,23.02]){
        box(x,.23,z,shaftWidth,4.67,.048,'#37383a',stone);
        box(x,5.02,z,shaftWidth,4.68,.045,'#c9c9bc',pale);
        box(side*(RONG_LIFT_EDGE+.17),.16,z,.42,3.58,.15,'#323434',stone);
      }
    }
    // The gallery sits above the core, leaving the long sides and rear open.
    box(0,3.76,16.96,8.01,1.52,12.12,'#c5c6ba',pale);
    for(const z of [10.84,23.07]){
      box(0,4.82,z,12.63,.45,.32,ivory,pale);
      box(0,4.84,z-.166,12.60,.028,.05,'#f4e7ce',light);
      box(0,5.22,z,12.60,.067,.085,'#96a19c',metal);
      box(0,6.30,z,12.62,.057,.07,alloy,metal);
      for(let i=0;i<7;i++){
        const left=-6.28+i*1.795;
        clear([[left,5.23,z],[left+1.775,5.23,z],[left+1.775,6.3,z],[left,6.3,z]]);
        box(left,5.22,z,.032,1.09,.061,'#868e87',metal);
      }
    }
    // An open gallery runs to each wing behind the display areas. The gallery
    // edge shares the lift core datum and leaves the carpet unobstructed.
    for(const side of [-1,1]){
      const mid=side*17.12;
      box(mid,4.69,24.55,21.60,.54,3.03,'#d4d4ce');
      box(mid,5.23,24.55,21.60,.05,3.03,'#9c9e96',pale);
      panelXY(mid-10.8,mid+10.8,4.96,5.125,23.025,'#323535',mat.plaster);
      for(let line=0;line<4;line++)
        panelXY(mid-10.8,mid+10.8,4.978+line*.035,4.986+line*.035,23.021,'#a8aaa4',mat.plaster);
      box(mid,4.655,23.32,21.36,.035,.16,'#e6e6dc',light);
      box(mid,5.28,23.10,21.6,.072,.12,'#737d79',metal);
      box(mid,6.39,23.10,21.6,.046,.062,'#a2aaa6',metal);
      for(let i=0;i<12;i++){
        const x=mid-10.8+1.8*i,z=23.10;
        clear([[x+.014,5.35,z],[x+1.786,5.35,z],[x+1.786,6.39,z],[x+.014,6.39,z]]);
        if(i%2===0){
          box(x+.018,5.285,z+.035,.040,1.105,.048,'#79857e',metal);
          box(x+.91,4.677,24.28,.18,.012,.18,'#e8e7d9',light);
        }
      }
    }
    for(const [x,z,w,d] of RONG_HALL_PIERS){
      box(x,.15,z,w-.016,9.69,d-.016,'#1b1e1e',mat.plaster);
      for(let tier=0;tier<6;tier++){
        const col=tier%3===1?'#323435':'#353738';
        box(x,.18+tier*1.60,z,w,1.583,d,col,stone);
      }
    }
    // The three lift-hall fixtures are set flush into their lower ceiling.
    function liftWell(x,z,w,d,y,deep,radius,segments){
      const ring=(r,yy,i,outer=false)=>{
        const theta=2*Math.PI*i/segments,c=Math.cos(theta),s=Math.sin(theta),dist=outer?1/Math.max(Math.abs(c)/(w*.5),Math.abs(s)/(d*.5)):r;
        return [x+c*dist,yy,z+s*dist];
      };
      for(let i=0;i<segments;i++){
        const j=i+1;
        face([ring(0,y,i,true),ring(0,y,j,true),ring(radius+.18,y,j),ring(radius+.18,y,i)],'#d9d9ce',mat.plaster);
        face([ring(radius+.18,y,i),ring(radius+.18,y,j),ring(radius+.13,y+deep,j),ring(radius+.13,y+deep,i)],'#f1ead9',light);
        face([ring(radius+.133,y+deep,i),ring(radius+.133,y+deep,j),ring(radius+.045,y+deep-.005,j),ring(radius+.045,y+deep-.005,i)],'#74766f',metal);
        face([ring(radius+.045,y+deep-.005,i),ring(radius+.045,y+deep-.005,j),ring(radius,y+deep+.027,j),ring(radius,y+deep+.027,i)],'#b1a992',metal);
        face([ring(radius,y+deep+.027,i),ring(radius,y+deep+.027,j),[x,y+deep+.03,z]],'#c6c8b6',pale);
      }
    }
    // Each main bay has a square light well and a separate open suspended ring.
    // Its dark outer casing is visible above the narrower inward-facing diffuser.
    function pendant(x,z){
      const rectLoop=(a,b,y)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(([u,v])=>[x+u,y,z+v]);
      const outer=rectLoop(1.966,1.804,9.39),lip=rectLoop(1.83,1.67,9.39),inner=rectLoop(1.57,1.41,9.78);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face([outer[i],outer[j],lip[j],lip[i]],'#dadbd2',mat.plaster);
        face([lip[i],lip[j],inner[j],inner[i]],i%2?'#bbc0b7':'#c9ccc3',mat.plaster);
      }
      face(inner,'#d5d7ce',mat.plaster);
      flat(x-.48,x+.48,z-.45,z+.45,9.772,'#fbf5e5',light);
      const arc=(r,y,i)=>[x+r*Math.cos(i*Math.PI/12),y,z+r*Math.sin(i*Math.PI/12)];
      for(let i=0;i<24;i++){
        const j=i+1;
        face([arc(1.092,9.032,i),arc(1.092,9.032,j),arc(1.092,9.125,j),arc(1.092,9.125,i)],'#272b2c',mat.plaster);
        face([arc(1.092,9.032,i),arc(1.092,9.032,j),arc(1.011,9.028,j),arc(1.011,9.028,i)],'#333738',mat.plaster);
        face([arc(1.011,9.028,i),arc(1.011,9.028,j),arc(.974,9.044,j),arc(.974,9.044,i)],'#fff8e9',light);
        face([arc(.974,9.044,i),arc(.974,9.044,j),arc(.974,9.125,j),arc(.974,9.125,i)],'#545a56',mat.plaster);
        if(i%8===0){
          const [cx,,cz]=arc(1.044,0,i);
          panelXY(cx-.011,cx+.011,9.12,9.77,cz,'#777c77',mat.plaster);
        }
      }
    }
    for(let ix=0;ix<15;ix++)for(let iz=0;iz<8;iz++){
      const x=(ix-7)*3.98,z=(iz+.5)*3.65;
      if(Math.abs(x)<6.25 && z>10.85 && z<23.08)continue;
      pendant(x,z);
    }
    box(0,9.855,14.60,59.72,.105,29.20,'#bcbbae');
    for(let i=0;i<=15;i++)box(-29.85+i*3.98,9.37,14.60,.054,.49,29.18,'#c6c6ba');
    for(let i=0;i<=8;i++)box(0,9.37,i*3.65,59.67,.49,.052,'#c6c6ba');
    transformPoint=gardenPoint;
    // At the far right a tall living wall anchors the room, with leaf-sized geometry
    // above a planted substrate instead of a repeating photograph.
    box(10.60,.17,15.04,7.85,9.0,.27,'#343b32',metal);
    box(10.60,.29,14.90,7.56,8.77,.06,'#385038',mat.groundcover);
    let seed=23791;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const plants=[['#486136','#435d3a','#375532','#577443'],['#294f35','#3b6846','#426b43','#46623f'],['#4a4736','#555e3b','#584d3e','#3d5137'],['#698147','#77914c','#648344','#5f7841']];
    for(let iy=0;iy<39;iy++)for(let ix=0;ix<39;ix++){
      const x=6.88+(ix+random()*.85)*.193,y=.35+(iy+random()*.84)*.222,z=14.84-random()*.13;
      const bend=(x-6.9+.49*Math.sin(y*.50)+.28*Math.sin(y*.99));
      const style=bend<1.15?0:bend<2.17?2:bend<4.62?1:bend<5.12?2:3;
      const size=.079+random()*.062,dx=(random()-.5)*.15,hex=plants[style][Math.floor(random()*4)];
      const top=[x,y+size*.8,z],left=[x-size*.63,y-size*.05,z-.016],right=[x+size*.63,y-size*.04,z-.012];
      const tip=[x+dx,y-size,z-.056],mid=[x+dx*.28,y-size*.10,z-.079];
      face([top,left,tip,mid],hex,mat.leaf,[[.5,1],[0,.59],[.5,0],[.5,.47]]);
      face([top,mid,tip,right],plants[style][(ix+iy)%4],mat.leaf,[[.5,1],[.5,.47],[.5,0],[1,.57]]);
    }
    // Trailing fronds form a second, directional layer above the small cladding
    // plants. Their tips catch ceiling light and cast dark returns over the wall.
    for(let j=0;j<116;j++){
      const x=7.07+random()*7.15,y=.89+random()*7.85,tilt=(random()-.5)*.60;
      const z=14.63-random()*.07,len=.33+random()*.47,shade=plants[Math.floor(random()*2)];
      for(let k=0;k<6;k++){
        const f=k/6,yy=y-len*f,xx=x+tilt*f,span=.065+.082*Math.sin(Math.PI*f),oz=z-.031*Math.sin(Math.PI*f);
        for(const dir of [-1,1]){
          face([[xx,yy,oz],[xx+dir*span*.67,yy+.029,oz-.027],[xx+dir*span,yy-.023,oz-.047],[xx+dir*.02,yy-.032,oz-.019]],shade[(j+k)%4],mat.leaf);
        }
      }
    }
    box(10.60,.17,14.64,7.92,.25,.77,'#423f39',stone);
    transformPoint=null;
    function taper(x,z,ys,rs,tints,k){
      const segments=20;
      for(let i=0;i<segments;i++){
        const ang=i*2*Math.PI/segments,end=(i+1)*2*Math.PI/segments;
        const at=(a,l)=>[x+rs[l]*Math.cos(a),ys[l],z+rs[l]*Math.sin(a)];
        for(let l=1;l<ys.length;l++)face([at(ang,l-1),at(ang,l),at(end,l),at(end,l-1)],tints[l-1],k);
      }
    }
    function ficus(x,z){
      taper(x,z,[.155,.21,.66,.70,.715],[.164,.173,.267,.270,.245],['#71736b','#959c92','#c2c3af','#7c8377'],metal);
      taper(x,z,[.67,.69],[.245,.035],['#4e493a'],stone);
      taper(x,z,[.68,1.04,1.36],[.033,.025,.014],['#634e36','#6d5e41'],mat.plaster);
      for(let j=0;j<99;j++){
        const h=random(),angle=random()*2*Math.PI,rad=.15+.18*Math.sin(Math.PI*h);
        const ox=Math.cos(angle)*rad,oz=Math.sin(angle)*rad,yy=1.08+h*.78;
        const dx=.041*Math.sin(angle),dz=.041*Math.cos(angle),tip=[x+ox*1.12,yy-.075,z+oz*1.12];
        const stem=[x+ox*.62,yy+.022,z+oz*.62],left=[x+ox+dx,yy,z+oz-dz],right=[x+ox-dx,yy,z+oz+dz];
        face([stem,left,tip,right],plants[0][j%4],mat.leaf);
      }
    }
    for(const [x,z] of RONG_FICUS)ficus(x,z);
    for(const [x,z] of RONG_SEATS){
      const side=z<14?1:-1;
      box(x,.226,z,2.92,.18,.72,'#4c4947',metal);
      for(const a of [-1,0,1])box(x+a*.93,.414,z,.89,.14,.72,'#806e61',mat.plaster);
      box(x,.53,z+side*.32,2.89,.55,.13,'#75655c',mat.plaster);
      for(const a of [-1,1])box(x+a*1.48,.46,z,.075,.26,.65,'#a29277',metal);
    }
    // Freestanding brushed-steel kiosk. Four slim posts carry a full square
    // canopy above the black counter and the glazed side return.
    transformPoint=shopPoint;
    const cx=-17.4,blue='#262932',midnight='#27292f',white='#bec0b5',wood='#aa825c';
    box(cx,.162,12.85,8.51,.165,5.13,'#aaa99e',metal);
    for(const x of [-21.57,-13.23])for(const z of [10.36,15.33]){
      box(x,1.21,z,.073,1.95,.073,'#c4c7c2',metal);
    }
    for(const x of [-21.58,-13.22]){
      box(x,.29,12.845,.12,.86,4.99,blue);
      box(x,1.14,12.845,.16,.08,5.02,white,metal);
      clear([[x,1.22,10.43],[x,1.22,15.26],[x,3.03,15.26],[x,3.03,10.43]]);
      box(x,1.21,13.88,.052,1.85,.068,'#8e9899',metal);
    }
    box(cx,3.04,12.84,8.62,.47,5.19,'#a6aaa6',metal);
    box(cx,3.022,12.84,8.62,.026,5.19,'#a8aba7',metal);
    for(const z of [10.62,13.55,15.07]){
      box(cx,3.013,z,7.83,.016,.036,'#f3f1e7',light);
    }
    box(cx,3.507,12.84,8.55,.042,5.10,'#828a89',metal);
    box(cx,.168,11.01,8.37,.965,1.26,blue);
    box(cx,.174,10.38,8.30,.11,.034,midnight);
    box(cx,1.13,11.01,8.48,.104,1.39,white,stone);
    for(let k=0;k<5;k++)box(-21.45+k*1.92,.29,10.363,.011,.78,.014,'#383b40');
    box(cx,.17,10.355,8.22,.19,.028,'#a2a49f',metal);
    box(-21.13,.17,12.83,.81,.94,3.02,blue);
    box(-21.13,1.115,12.83,.91,.096,3.13,white,stone);
    box(cx,.165,14.74,8.26,.93,1.28,'#92958a',metal);
    box(cx,1.096,14.74,8.34,.084,1.32,'#c8c8bb',metal);
    for(let i=0;i<8;i++){
      box(-21.0+i*1.03,.29,14.085,.989,.68,.043,'#849496',metal);
      box(-20.71+i*1.03,.69,14.055,.14,.028,.022,'#d7d7cf',metal);
    }
    // Back bar equipment is visible under the fascia through the front
    // service opening; it makes the counter readable at eye level.
    for(const x of [-20.64,-19.94,-16.72]){
      box(x,1.18,14.14,.53,.82,.49,'#51545b',metal);
      box(x,1.35,13.88,.37,.33,.039,'#24262b');
      box(x,1.80,13.88,.32,.107,.038,'#96a89c',mat.plaster);
      box(x,1.22,13.87,.43,.037,.15,'#bcc3ca',metal);
    }
    // Twin brew groups, drip grille, steam arms, bean hoppers and cup stacks.
    box(-17.64,1.244,11.25,1.35,.073,.61,'#78847f',metal);
    box(-17.64,1.311,11.42,1.35,.42,.21,'#c6cdc6',metal);
    box(-17.64,1.63,11.23,1.40,.20,.60,'#5b6672',metal);
    for(const x of [-17.95,-17.41]){
      box(x,1.53,11.12,.19,.12,.18,'#8d9387',metal);
      box(x+.12,1.55,10.985,.23,.039,.08,'#333936');
    }
    function cup(x,z,y,h=.16){
      taper(x,z,[y,y+.025,y+h],[.039,.043,.064],['#c1c4b8','#dadcca'],mat.plaster);
      taper(x,z,[y+h-.010,y+h,y+h+.004],[.064,.065,.056],['#c6cbbf','#94887b'],mat.plaster);
    }
    for(const x of [-18.73,-19.11]){
      box(x,1.24,11.22,.29,.33,.36,'#444f57',metal);
      taper(x,11.26,[1.55,1.67,1.84,1.875],[.07,.134,.131,.125],['#7a6049','#594536','#b0aba0'],mat.plaster);
      box(x,1.421,11.00,.10,.05,.11,'#a7b0a5',metal);
    }
    for(const x of [-16.58,-16.40,-16.22])cup(x,11.14,1.235,.27);
    // Order terminal faces the customer. The lit screen is below eye height.
    box(-14.39,1.235,10.91,.24,.2,.16,'#37444f',metal);
    box(-14.39,1.42,10.9,.37,.234,.069,'#263340',metal);
    panelXY(-14.555,-14.225,1.445,1.635,10.861,'#aac4bf',light);
    // Floor-standing drinks board at the glazed corner, clear of the bank aisle.
    box(-21.19,.16,10.11,.74,.045,.36,'#5b5d5b',metal);
    box(-21.19,.20,10.11,.032,.40,.04,'#71716b',metal);
    box(-21.19,.48,10.11,.71,1.10,.036,'#979a97',metal);
    for(const x of [-19.62,-17.41,-15.20]){
      box(x,2.05,14.86,1.98,.85,.087,'#273443',metal);
      for(const dx of [-.80,.80])box(x+dx,1.17,14.88,.026,.91,.032,'#637174',metal);
    }
    transformPoint=null;
    for(const [x,z] of RONG_CAFE_TABLES){
      taper(x,z,[.165,.20,.24,.75,.77],[.31,.32,.056,.056,.39],['#687578','#6b7478','#687377',wood],metal);
      taper(x,z,[.762,.795,.806],[.49,.49,.001],[wood,'#bc9e76'],mat.plaster);
      cup(x+.1,z,.806,.13);
      for(const side of [-1,1]){
        const sx=x+side*.84;
        box(sx,.476,z,.43,.069,.42,'#6995aa',mat.plaster);
        box(sx+side*.209,.52,z,.041,.40,.40,blue);
        for(const dx of [-.16,.16])for(const dz of [-.15,.15])box(sx+dx,.158,z+dz,.028,.32,.028,'#777a73',metal);
      }
    }

    // The living wall and the adjacent bank portal share one pale jade wall.
    // The centre of the lower glazing is open all the way into the banking hall.
    const bankX=-24.02,bankBlue='#195fa7',bankTrim='#a1ada8';
    const bankPane=(z0,z1,y0,y1)=>{
      clear([[bankX+.11,y0,z1],[bankX+.11,y0,z0],[bankX+.11,y1,z0],[bankX+.11,y1,z1]]);
    };
    box(bankX,.16,5.46,.38,8.98,.38,'#adc1b5',mat.jade);
    box(bankX,.16,10.99,.36,8.98,.25,'#bccab7',mat.jade);
    box(bankX,.16,19.48,.38,8.98,.55,'#c1cfbd',mat.jade);
    for(const [a,b] of [[5.65,6.86],[9.09,10.87]]){
      bankPane(a,b,.19,3.06);
      box(bankX+.115,.18,(a+b)/2,.047,.073,b-a,bankTrim,metal);
      box(bankX+.117,1.00,(a+b)/2,.037,.126,b-a,bankBlue);
      box(bankX+.117,1.17,(a+b)/2,.037,.024,b-a,'#6699b9');
      for(const z of [a,b])box(bankX,.18,z,.19,2.90,.051,bankTrim,metal);
    }
    box(bankX,3.05,8.27,.37,1.14,5.41,'#0f5dab',light);
    box(bankX+.197,3.055,8.27,.037,.065,5.47,bankTrim,metal);
    box(bankX+.197,4.17,8.27,.037,.055,5.47,bankTrim,metal);
    for(const z of [5.60,8.27,10.94])box(bankX+.201,3.11,z,.035,1.04,.018,'#5186a7',metal);
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const x=bankX,z=6.47+col*1.80,y=4.21+row*1.65;
      box(x,y,z,.34,1.632,1.787,['#c7d4bd','#bbcbb9','#c0cdbc'][(row+col)%3],mat.jade);
    }
    flat(-29.25,-21.50,5.65,10.87,.164,'#adafa9',stone);
    for(let i=0;i<10;i++){
      const x=-21.56-i*.76;
      flat(x-.18,x-.056,5.65,10.87,.178,'#403f3d',stone);
      flat(x-.23,x-.205,5.65,10.87,.178,'#a1a09a',stone);
    }
    // Through the glazed portal the building's internal branch has its own
    // illuminated wall, service counter, display and workstation.
    box(-29.21,.16,8.32,.19,4.02,5.45,'#d7d9ca');
    box(-26.63,4.02,8.28,5.35,.095,5.35,'#ddded1');
    for(const z of [5.63,10.86]){
      box(-26.72,.16,z,4.86,3.87,.11,'#d2d5c9');
      for(let i=0;i<4;i++)box(-24.58-i*1.12,.24,z+(z<8?.063:-.063),.022,3.60,.022,'#9eaca4',metal);
    }
    for(const z of [6.51,8.23,9.95])box(-26.55,4.00,z,4.31,.026,.062,'#fff9df',light);
    box(-29.085,1.76,8.13,.089,1.19,4.31,'#eff2e4',light);
    box(-28.30,.166,8.30,.79,.82,2.58,'#a6ada8');
    box(-28.31,.98,8.30,.88,.085,2.65,'#e2e4d6',stone);
    box(-28.31,1.06,8.84,.17,.16,.14,'#676c68',metal);
    box(-28.33,1.20,8.84,.081,.32,.49,'#52616a',metal);
    box(-28.25,1.06,7.47,.078,.24,.23,'#667e90');

    // Three opposing pairs of lift doors. Every reveals, leaf, sill and call button
    // has its own depth, so the hall reads properly even at an oblique grazing view.
    for(const side of [-1,1]){
      const edge=side*RONG_LIFT_EDGE;
      const piece=(inset,y,z,w,h,d,c,k)=>box(edge+side*inset,y,z,w,h,d,c,k);
      piece(.20,.15,16.95,.36,3.58,12.08,'#43473f',stone);
      for(let bay=0;bay<3;bay++){
        const z=13+bay*3.95;
        for(const delta of [-1.48,1.48]){
          const shade=bay%2?'#c5c9b8':'#d0d0bd';
          piece(-.012,.23,z+delta,.09,1.29,.92,shade,11);
          piece(-.012,1.532,z+delta,.09,1.69,.92,shade,11);
        }
        piece(-.014,3.245,z,.089,.34,3.924,'#c9cebf',11);
        // The narrow bevel folds out over the doors; its lower edge returns
        // towards the brushed-metal jambs, catching a separate line of light.
        const a=edge-side*.045,b=edge-side*.235,c=edge-side*.19,z0=z-1.08,z1=z+1.08;
        face([[a,2.70,z0],[a,2.70,z1],[b,3.045,z1],[b,3.045,z0]],'#bec2bf',metal);
        face([[b,3.045,z0],[b,3.045,z1],[c,3.17,z1],[c,3.17,z0]],'#e3e6dc',metal);
        for(const end of [z0,z1])face([[a,2.70,end],[b,3.045,end],[c,3.17,end],[a,3.17,end]],'#8d9697',metal);
        for(const d of [-1.0,1.0])piece(-.025,.16,z+d,.22,2.63,.112,'#958e79',metal);
        piece(-.02,.155,z,.26,.026,1.95,'#999c95',metal);
        for(let leaf=0;leaf<2;leaf++){
          piece(.013,.185,z+(leaf?1:-1)*.457,.05,2.53,.903,'#aaaead',mat.door);
        }
        piece(-.247,2.967,z,.036,.115,.33,'#2a302e',metal);
        piece(-.075,1.012,z+.142+1.03,.054,.42,.16,'#989b8f',metal);
        piece(-.111,1.22,z+1.172,.025,.063,.063,'#efe9bf',light);
        piece(-.111,1.11,z+1.172,.025,.060,.06,'#82857b',metal);
      }
      piece(-.014,.16,16.95,.08,.065,12.05,'#575c53',metal);
      piece(-.09,3.43,16.95,.21,.095,12.05,'#787e71',metal);
      for(const z of [14.90,18.86])piece(-.104,3.435,z,.045,.072,3.67,'#3e4343',mat.plaster);
    }
    box(0,3.75,16.95,7.65,.14,12.08,'#b7b7aa');
    for(let i=0;i<3;i++){
      const z=13+i*3.95;
      liftWell(0,z,2*RONG_LIFT_EDGE,3.95,3.54,.15,.83,40);
      for(const xx of [-.29,.29]){
        const point=(r,y,k)=>[xx+r*Math.cos(k*Math.PI/6),y,z-1.34+r*Math.sin(k*Math.PI/6)];
        for(let k=0;k<12;k++){
          face([point(.096,3.535,k),point(.096,3.535,k+1),point(.071,3.529,k+1),point(.071,3.529,k)],'#929795',metal);
          face([point(.071,3.529,k),point(.071,3.529,k+1),[xx,3.531,z-1.34]],'#fff9eb',light);
        }
      }
    }
    // Small signage atlas, mapped only to directory and lift displays.
    const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=1280;
    const c=atlas.getContext('2d'),sans='"PingFang SC","Microsoft YaHei",sans-serif';
    function label(txt,x,y,size,ink,weight=500){c.fillStyle=ink;c.font=weight+' '+size+'px '+sans;c.fillText(txt,x,y);}
    c.fillStyle='#b8c4b8';c.fillRect(0,0,510,510);
    label('荣 超 大 厦',28,72,42,'#37473e',600);label('RONGCHAO TOWER',29,104,15,'#4f5c50');
    c.fillStyle='#768174';c.fillRect(29,125,450,2);
    label('楼层导览',29,173,28,'#3e4c43',600);
    for(const [j,row] of [[0,'17F     先锋学会 OPC 课程'],[1,'2–21F    办公楼层'],[2,'1F       接待大堂 · 客梯'],[3,'B1–B3    停车场']]){
      label(row,29,238+j*61,23,'#35453d');c.fillStyle='#9ba99c';c.fillRect(29,256+j*61,450,1);
    }
    c.fillStyle='#525e56';c.fillRect(515,0,505,238);label('荣超大厦',554,115,63,'#e2e4cf',600);label('R O N G C H A O   T O W E R',556,162,17,'#d5d8c4');
    c.fillStyle='#171c1c';c.fillRect(515,245,505,257);
    for(let j=0;j<6;j++)label(['↑ 1','↓ 17','↑ 6','↓ 8','↑ 1','↓ 12'][j],522+(j%3)*161,322+Math.floor(j/3)*120,35,'#f0c89b',600);
    // Decals use transparency so the silver fascia remains visible between
    // the mounted letters, as on the freestanding kiosk in the lobby.
    label('luckin coffee',19,616,100,'#ffffff',670);
    label('瑞幸',672,577,39,'#fffdf3',630);label('咖啡',672,617,39,'#fffdf3',630);
    for(let j=0;j<3;j++){
      const x=j*337,names=[['经典咖啡','拿铁   ·   澳瑞白','美式   ·   卡布奇诺'],['生椰系列','生椰拿铁','丝绒拿铁'],['瑞幸轻食','可颂   ·   贝果','甜点   ·   三明治']][j];
      c.fillStyle=['#363039','#41343e','#2c2d38'][j];c.fillRect(x,672,326,182);
      const ink='#f3efe3';label(names[0],x+15,721,35,ink,600);
      c.fillStyle='#a68c91';c.fillRect(x+16,735,293,2);
      label(names[1],x+16,780,24,ink);label(names[2],x+16,824,24,ink);
    }
    c.save();c.translate(68,933);
    c.beginPath();c.ellipse(0,1,58,61,0,0,2*Math.PI);c.fillStyle='#153b95';c.fill();
    c.fillStyle='#fffdf0';c.strokeStyle='#fffdf0';c.lineJoin='round';c.lineCap='round';c.lineWidth=4;
    c.beginPath();c.moveTo(-23,44);c.bezierCurveTo(-13,31,-22,20,-15,7);
    c.bezierCurveTo(-11,-1,-6,-4,-1,-11);c.lineTo(-13,-22);c.lineTo(4,-17);
    c.bezierCurveTo(13,-14,22,-10,29,-10);c.lineTo(43,-7);c.bezierCurveTo(38,3,25,7,16,9);
    c.bezierCurveTo(1,19,4,32,15,50);c.bezierCurveTo(5,60,-15,58,-23,44);c.fill();
    for(const a of [-1,1]){
      c.beginPath();c.moveTo(9,-13);c.quadraticCurveTo(a*24,-27,a*23,-45);
      c.moveTo(a*20,-31);c.quadraticCurveTo(a*33,-33,a*34,-40);
      c.moveTo(a*22,-38);c.lineTo(a*15,-46);c.stroke();
    }
    c.restore();
    c.save();c.translate(213,932);c.rotate(-Math.PI/4);c.strokeStyle='#174d91';c.lineWidth=9;c.lineJoin='miter';
    c.beginPath();c.moveTo(27,-7);c.lineTo(27,-27);c.lineTo(-27,-27);c.lineTo(-27,27);c.lineTo(27,27);c.lineTo(27,5);c.lineTo(-4,5);c.stroke();c.restore();
    label('中国建设银行',266,944,58,'#183d70',650);label('China Construction Bank',272,980,20,'#315575',550);
    c.fillStyle='#b93332';c.fillRect(815,865,185,152);label('瑞幸咖啡',826,897,23,'#fff2d4',700);
    for(const [dx,dy,ink] of [[21,33,'#e7d0ab'],[66,45,'#e5a386'],[109,39,'#f5d6a0']]){
      c.save();c.translate(815+dx,865+dy);c.rotate((dx-60)*.002);
      c.fillStyle=ink;c.beginPath();c.moveTo(0,12);c.lineTo(35,12);c.lineTo(31,68);c.lineTo(5,68);c.closePath();c.fill();
      c.fillStyle='#fff2dc';c.fillRect(-2,10,38,5);c.fillRect(0,6,34,4);c.restore();
    }
    label('生椰拿铁',832,1001,21,'#fff2da',700);
    const lettering=new T.CanvasTexture(atlas);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=4;
    function print(points,crop){
      const i=glyphPos.length/3;points.forEach(p=>glyphPos.push(...p));glyphIdx.push(i,i+1,i+2,i,i+2,i+3);
      const [x,y,w,h]=crop;glyphUvs.push(x/1024,1-(y+h)/atlas.height,(x+w)/1024,1-(y+h)/atlas.height,(x+w)/1024,1-y/atlas.height,x/1024,1-y/atlas.height);
    }
    box(4.94,.53,10.82,2.43,2.75,.09,'#919d93',metal);
    print([[6.13,.58,10.765],[3.75,.58,10.765],[3.75,3.22,10.765],[6.13,3.22,10.765]],[0,0,508,508]);
    print([[2.10,3.88,10.884],[-2.10,3.88,10.884],[-2.10,4.74,10.884],[2.10,4.74,10.884]],[517,0,501,238]);
    const shopPrint=(points,crop)=>print(points.map(shopPoint),crop);
    const brandCrop=[12,532,757,102],deerCrop=[4,870,128,127];
    shopPrint([[-15.35,3.085,10.239],[-20.22,3.085,10.239],[-20.22,3.49,10.239],[-15.35,3.49,10.239]],brandCrop);
    shopPrint([[-14.56,2.99,10.196],[-15.18,2.99,10.196],[-15.18,3.64,10.196],[-14.56,3.64,10.196]],deerCrop);
    shopPrint([[-21.722,3.11,10.51],[-21.722,3.11,14.89],[-21.722,3.48,14.89],[-21.722,3.48,10.51]],brandCrop);
    shopPrint([[-21.731,2.46,10.56],[-21.731,2.46,11.15],[-21.731,3.09,11.15],[-21.731,3.09,10.56]],deerCrop);
    shopPrint([[-20.854,.49,10.084],[-21.526,.49,10.084],[-21.526,1.56,10.084],[-20.854,1.56,10.084]],[815,866,184,150]);
    function bankPrint(u,v0,v1,y0,y1,crop){
      print([[u,y0,v1],[u,y0,v0],[u,y1,v0],[u,y1,v1]],crop);
    }
    bankPrint(-29.029,6.60,9.81,1.99,2.75,[164,874,491,118]);
    for(const [i,x] of [-19.62,-17.41,-15.20].entries()){
      shopPrint([[x+.955,2.08,14.808],[x-.955,2.08,14.808],[x-.955,2.87,14.808],[x+.955,2.87,14.808]],[i*337,672,326,182]);
    }
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const j=(side>0?0:3)+i,z=13+i*3.95,x=side*(RONG_LIFT_EDGE-.268),dx=side*.14;
      print([[x,2.986,z-dx],[x,2.986,z+dx],[x,3.066,z+dx],[x,3.066,z-dx]],[518+(j%3)*161,271+Math.floor(j/3)*120,127,50]);
    }
    stats.visitor=FutianVisitorCentre.build({box,face,clear,taper,mat,c,print,label,lettering});
    const geometry=new T.BufferGeometry();
    for(const [name,array,width] of [['position',position,3],['normal',normal,3],['color',color,3],['finish',finish,1],['surfaceUv',surfaceUv,2]]){
      geometry.setAttribute(name,new T.Float32BufferAttribute(array,width));
    }
    geometry.setIndex(idx);geometry.computeBoundingSphere();
    plantBase=plantTexture();plantMap={value:plantBase};
    const surface=new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,uniforms:{...FutianRongRadiance.uniforms,granite:{value:mineralTexture()},plants:plantMap,localEye:eye,night:exposure},vertexShader:vert,fragmentShader:frag});
    const solid=new T.Mesh(geometry,surface);solid.name='大堂 · 石材、植物墙、织毯、圆环天花与电梯构件';root.add(solid);
    const gm=new T.BufferGeometry();gm.setAttribute('position',new T.Float32BufferAttribute(glyphPos,3));gm.setAttribute('uv',new T.Float32BufferAttribute(glyphUvs,2));gm.setIndex(glyphIdx);
    const signs=new T.Mesh(gm,new T.MeshBasicMaterial({map:lettering,color:0xf1f1e7,alphaTest:.14,side:T.DoubleSide}));signs.name='大堂 · 导览与客梯指示';root.add(signs);
    const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(clearPos,3));cg.setIndex(clearIndex);cg.computeVertexNormals();
    const glass=new T.Mesh(cg,new T.MeshStandardMaterial({color:0xbad5c9,roughness:.16,metalness:.24,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide}));
    glass.name='大堂 · 二层夹胶玻璃栏板';root.add(glass);
    stats.batches=3;stats.triangles=(idx.length+glyphIdx.length+clearIndex.length)/3;built=true;
  }
  let wasNight;
  function update(t,camera,q,night){
    if(wasNight!==night){FutianRongPlan.align(root,night);wasNight=night;exposure.value=night?1:0;}
    const pos=FutianRongPlan.local(camera.position,night);
    const visible=Math.hypot(pos.u,pos.v-14.6)<132&&camera.position.y<82;
    root.visible=visible;stats.active=visible;
    if(!visible)return;
    if(!built)build();
    if(q>.5&&!plantPhotoRequested&&Math.hypot(pos.u+18,pos.v-14)<35){
      plantPhotoRequested=true;
      const key='rong-living-wall40.webp';
      new T.TextureLoader().load(window.LOCAL_TEXTURES?.[key]||key,tex=>{
        tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;plantPhoto=tex;
      });
    }
    plantMap.value=q>.5&&plantPhoto?plantPhoto:plantBase;
    eye.value.set(pos.u,camera.position.y,pos.v);
  }
  root.visible=false;
  return {root,stats,update,prepare:build};
};
