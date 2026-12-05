(() => {
const T=THREE;
// Directional coordinates are fixed to the city. The moon and any airborne object behind the deck
// use the same optical depth, independent of camera position, viewport size and frame rate.
const moonDirection=new T.Vector3(-.126,.161,-1).normalize(),moonRadius=.0106;
// R retains the local photographic cloud deck. G stores a rounded cloud height field, B drifting
// filaments. Packing them once gives the aircraft and the sky exactly the same mip-filtered weather.
function packWeather(image){
  const n=256,mask=new Uint8Array(n*n*2),lattice=new Float32Array(n*n);
  let seed=20371;for(let i=0;i<lattice.length;i++)lattice[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const smooth=t=>t*t*(3-2*t),blend=(a,b,t)=>a+(b-a)*t;
  function sample(x,y,period){
    const ix=Math.floor(x*period),iy=Math.floor(y*period),u=smooth(x*period-ix),v=smooth(y*period-iy);
    const left=(ix%period+period)%period,top=(iy%period+period)%period;
    const right=left+1===period?0:left+1,bottom=top+1===period?0:top+1;
    const r0=top*n,r1=bottom*n;
    return blend(blend(lattice[r0+left],lattice[r0+right],u),blend(lattice[r1+left],lattice[r1+right],u),v);
  }
  // The two cellular fields use periodic feature points. Cache their wrapping
  // once, including a neighbour on each side of the first and last cell.
  const wrapped={};
  for(const period of [6,12]){
    const stride=period+2,rows=new Uint32Array(stride*stride);
    for(let j=-1;j<=period;j++)for(let i=-1;i<=period;i++){
      rows[(j+1)*stride+i+1]=((j+period)%period)*n+(i+period)%period;
    }
    wrapped[period]=rows;
  }
  function lobe(x,y,p){
    const xx=x*p,yy=y*p,ix=Math.floor(xx),iy=Math.floor(yy);let near=2;
    const stride=p+2,rows=wrapped[p],start=((iy%p+p)%p)*stride+(ix%p+p)%p;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const addr=rows[start+(j+1)*stride+i+1];
      const dx=ix+i+.15+lattice[addr]*.70-xx,dy=iy+j+.13+lattice[addr+27]*.74-yy;near=Math.min(near,dx*dx+dy*dy);
    }return Math.sqrt(Math.max(0,1-Math.min(1,near*1.75)));
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,wu=u+.115*(sample(u+.21,v,4)-.5),wv=v+.14*(sample(u,v+.73,4)-.5);
    const small=sample(wu+.57,wv+.22,32)*.63+sample(wu,wv,64)*.37;
    const coarse=sample(wu+.17,wv+.51,3),round=lobe(wu,wv,6),finer=lobe(wu+.053,wv-.039,12);
    const mass=(coarse*.58+round*.26+finer*.10+small*.06-.25)*1.60;
    const curl=sample(u+.15*sample(u+.58,v,4),v+.17*sample(u,v+.12,4),8);
    const wisp=Math.max(0,Math.min(1,1-Math.abs(curl-.52)*6.1))*(.30+.70*sample(u-.29,v+.52,4));
    const i=2*(y*n+x);mask[i]=255*Math.max(0,Math.min(1,mass));mask[i+1]=255*Math.max(0,Math.min(1,wisp*.86+small*.14));
  }
  const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');
  g.drawImage(image,0,0,c.width,c.height);
  const photographed=g.getImageData(348,193,n,n).data,relief=new Uint8Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const margin=Math.min(x,y,n-1-x,n-1-y),f=smooth(Math.min(1,margin/29));
    const p=photographed[(y*n+x)*4],alternate=photographed[(((y+128)%n)*n+(x+128)%n)*4];
    relief[y*n+x]=Math.max(38,Math.min(249,(blend(alternate,p,f)-115)*1.46+130));
  }
  const pixels=g.getImageData(0,0,c.width,c.height),data=pixels.data;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    // Fixed 4×2 expansion from the periodic 256² mask into the 1024×512 deck.
    const xx=x>>2,yy=y>>1,fx=(x&3)*.25,fy=(y&1)*.5;
    const nextX=(xx+1)&255,nextY=(yy+1)&255;
    const a=(yy*n+xx)*2,b=(yy*n+nextX)*2,d=(nextY*n+xx)*2,e=(nextY*n+nextX)*2,offset=(y*c.width+x)*4;
    for(let j=0;j<2;j++)data[offset+1+j]=blend(blend(mask[a+j],mask[b+j],fx),blend(mask[d+j],mask[e+j],fx),fy);
    data[offset+3]=blend(blend(relief[a>>1],relief[b>>1],fx),blend(relief[d>>1],relief[e>>1],fx),fy);
  }
  g.putImageData(pixels,0,0);const deck=new T.CanvasTexture(c);deck.wrapS=deck.wrapT=T.RepeatWrapping;deck.minFilter=T.LinearMipmapLinearFilter;return deck;
}
const cloudGLSL=`
  vec2 ftSkyUV(vec3 d){
    return vec2(.5+atan(d.x,-d.z)*.15915494,asin(clamp(d.y,0.,.99999))*.63661977);
  }
  vec2 ftHighUV(vec2 uv,float t){return vec2(uv.x+.14+t*.00022,.055+pow(uv.y,.72)*.73);}
  vec2 ftLowUV(vec2 uv,float farPlate,float t){return vec2(uv.x*3.+.171+.13*uv.y+t*.00086,.125+uv.y*1.21+farPlate*.024-t*.00021);}
  vec2 ftVeilUV(vec2 uv,float lowPlate,float t){return vec2(uv.x*7.+uv.y*.88+.245-t*.00193,uv.y*2.38-.25*sin(uv.x*6.283185)+lowPlate*.038+t*.00058);}
  vec2 ftDetailUV(vec2 uv,float t){return vec2(uv.x*9.+uv.y*.72+t*.00112,uv.y*2.77+.14*sin(uv.x*6.283185)-t*.00046);}
  vec3 ftCloudLayersAt(vec2 uv,sampler2D deck,float t,out float detail){
    float farPlate=texture2D(deck,ftHighUV(uv,t)).r;
    float roundMass=texture2D(deck,ftLowUV(uv,farPlate,t)).g;
    detail=texture2D(deck,ftDetailUV(uv,t)).a;
    float lowPlate=roundMass+(detail-.51)*.31;
    float veil=texture2D(deck,ftVeilUV(uv,lowPlate,t)).b;
    // A wind-bent bank below the high deck. Its rolling upper edge crosses a fixed world
    // direction; different parts of the moon pass behind it at different times.
    float longitude=(uv.x-.48)*6.283185;
    float crest=.139+.060*sin(longitude*4.+t*.053-.64)+.015*sin(longitude*13.-t*.018+.30)+.025*(veil-.50);
    float span=(1.5707963*uv.y-crest)/(.010+.012*veil);
    float scud=exp(-span*span)*(.86+.13*detail);
    return vec3(farPlate,lowPlate,max(veil,scud));
  }
  vec3 ftCloudDensity(vec3 plates){
    return smoothstep(vec3(.115,.28,.25),vec3(.64,.83,.66),plates);
  }
  vec3 ftCloudLayers(vec3 d,sampler2D deck,float t){
    float detail;
    return ftCloudLayersAt(ftSkyUV(normalize(d)),deck,t,detail);
  }
  float ftTransmissionFromLayers(vec3 plates){
    return exp2(-.05-dot(ftCloudDensity(plates),vec3(.47,2.20,1.68))-smoothstep(.69,.91,plates.z)*3.88);
  }
  float ftCloudTransmittance(vec3 worldRay,sampler2D deck,float t){
    return ftTransmissionFromLayers(ftCloudLayers(worldRay,deck,t));
  }`;
window.FutianSkyWeather={glsl:cloudGLSL,moonDirection,moonRadius};
function environment(scene,renderer,cloudDeck,prefilter){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,256);
  g.addColorStop(0,'#142030');g.addColorStop(.29,'#2d4258');g.addColorStop(.49,'#839197');g.addColorStop(.54,'#504b50');g.addColorStop(.8,'#1b222b');g.addColorStop(1,'#222835');c.fillStyle=g;c.fillRect(0,0,512,256);
  let seed=915;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let x=0;x<512;){const w=6+rand()*21,h=15+rand()*66,y=137-h;
    c.fillStyle=['#2a3542','#273842','#42434a','#20313f'][Math.floor(rand()*4)];c.fillRect(x,y,w,h);
    for(let k=1;k<w;k+=2.5)for(let j=3;j<h;j+=3.5)if(rand()>.54){c.fillStyle=rand()>.5?'#bba48c':'#80a9bd';c.fillRect(x+k,y+j,1,1.5);}
    if(rand()>.57){c.fillStyle=rand()>.4?'#e9936b':'#60c9d2';c.fillRect(x,y+12,w,4);}
    x+=w+2;
  }
  const env=new T.CanvasTexture(canvas);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
  const generated=prefilter.fromEquirectangular(env);scene.environment=generated.texture;env.dispose();
  scene.fog=new T.FogExp2(0x253847,.0043);
  const sky=new T.Mesh(new T.SphereGeometry(2500,28,16),new T.ShaderMaterial({uniforms:{cloudDeck:{value:cloudDeck},wind:{value:0},moonDirection:{value:moonDirection},moonRadius:{value:moonRadius},moonStrength:{value:1},showHue:{value:new T.Color(.05,.38,1.)}},side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:'varying vec3 ray;void main(){vec4 w=modelMatrix*vec4(position,1.);ray=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 ray;uniform sampler2D cloudDeck;uniform float wind,moonStrength,moonRadius;uniform vec3 moonDirection,showHue;
    ${cloudGLSL}
    float mare(vec2 p,vec2 c,vec2 scale){
      vec2 q=(p-c)/scale;return 1.-smoothstep(.58,1.15,dot(q,q));
    }
    void main(){
      vec3 d=normalize(ray);
      vec2 az=normalize(d.xz+vec2(.00001));
      float blue=pow(max(0.,dot(az,normalize(vec2(.27,-1.)))),18.);
      float rose=pow(max(0.,dot(az,normalize(vec2(-.34,-1.)))),14.);
      vec3 showScatter=mix(vec3(.035,.21,.34),showHue,.30);
      vec3 urbanHaze=vec3(.0020,.0043,.0082)+.015*blue*showScatter+.003*rose*vec3(.16,.38,.55);
      if(d.y<=-.016){
        gl_FragColor=vec4(urbanHaze,1.);
        #include <colorspace_fragment>
        return;
      }
      vec2 uv=ftSkyUV(d);
      float detail;
      vec3 plates=ftCloudLayersAt(uv,cloudDeck,wind,detail),density=ftCloudDensity(plates);
      float h=max(0.,d.y),haze=exp(-h*4.2);
      float highLight=(texture2D(cloudDeck,ftHighUV(uv,wind)+vec2(-.0037,.012)).r-plates.x)*4.9;
      vec2 lowUV=ftLowUV(uv,plates.x,wind),toMoon=normalize(vec2((ftSkyUV(moonDirection).x-uv.x)*4.,ftSkyUV(moonDirection).y-uv.y)+vec2(.0001));
      vec2 grainUV=ftDetailUV(uv,wind);
      float roundMass=plates.y-(detail-.51)*.31;
      float nearSun=(texture2D(cloudDeck,lowUV+vec2(-.009,.018)).g-roundMass)*4.1;
      float smallRelief=(detail-texture2D(cloudDeck,grainUV+vec2(.012,-.017)).a)*3.1;
      float rimLight=(roundMass-texture2D(cloudDeck,lowUV+toMoon*.018).g)*4.6;
      float lowLight=nearSun+rimLight*.24+smallRelief*.51;
      vec3 color=mix(vec3(.0028,.0063,.019),vec3(.024,.040,.069),haze);
      vec3 distantCloud=mix(vec3(.014,.026,.048),vec3(.085,.116,.153),clamp(.31+.62*plates.x+highLight,0.,1.));
      color=mix(color,distantCloud,.77*density.x);
      vec3 lowerCloud=mix(vec3(.003,.008,.016),vec3(.101,.132,.170),clamp(.09+.30*plates.y+.40*detail+lowLight,0.,1.));
      color=mix(color,lowerCloud,.89*density.y);
      float bank=smoothstep(.63,.91,plates.z);
      vec3 wisps=mix(vec3(.011,.017,.033),vec3(.085,.098,.129),clamp(.18+.58*detail+smallRelief,0.,1.));
      color=mix(color,wisps,density.z*(.13+.12*clamp(lowLight+.45,0.,1.))+bank*.44);
      float lightUnder=exp(-h*6.55)*(.08+.42*density.x+.53*density.y)*(.76+.46*plates.z);
      // Most of the cloud deck is lit only by a dark sky. Low cloud above
      // the display district takes the current colour of the performance.
      color*=mix(vec3(.047,.059,.085),vec3(.085,.106,.138),haze);
      color+=lightUnder*(blue*.048*showScatter+rose*vec3(.007,.005,.013));
      float radius=length(d-moonDirection)/moonRadius;
      if(radius<13.&&moonStrength>0.){
        float through=ftTransmissionFromLayers(plates),a=max(.035,fwidth(radius));
        float soft=.030+(1.-through)*.18;
        float disc=1.-smoothstep(1.-soft-a,1.+soft+a,radius);
        float mist=1.-through;
        float aureole=exp(-max(0.,radius-1.)*(1.68-mist*.74));
        float halo=exp(-radius*radius/(9.+mist*21.));
        float strands=.23+1.13*plates.z+.77*clamp(rimLight,0.,1.)+.35*detail;
        vec3 bloom=(vec3(.115,.162,.203)*halo*(.38+.81*plates.z)+vec3(.27,.33,.40)*aureole*.55)*mist*sqrt(through)*strands;
        vec3 moon=vec3(0.);
        if(radius<1.3){
          vec3 right=normalize(cross(moonDirection,vec3(0.,1.,0.))),up=normalize(cross(right,moonDirection));
          vec2 p=vec2(dot(d,right),dot(d,up))/moonRadius;
          float z=sqrt(max(0.,1.-dot(p,p)));vec3 n=normalize(vec3(p,z+.02));
          float sunshine=.48+.52*max(0.,dot(n,normalize(vec3(-.27,.30,.91))));
          float seas=.105*mare(p,vec2(-.23,.22),vec2(.46,.33))+.105*mare(p,vec2(.28,.18),vec2(.25,.30))+.060*mare(p,vec2(-.51,-.10),vec2(.23,.26));
          float highlands=.955-seas+.027*sin(p.x*13.+sin(p.y*9.))*cos(p.y*11.);
          moon=disc*pow(through,1.18)*sunshine*highlands*vec3(1.12,1.14,1.15);
        }
        color+=moonStrength*(moon+bloom);
      }
      // Below the cloud base, rain haze obscures the sky texture near the horizon.
      color=mix(urbanHaze,color,smoothstep(-.016,.074,d.y));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`}));
  sky.name='雨夜层云与雾月';sky.userData.moonDirection=moonDirection;sky.userData.weather={cloudDeck:sky.material.uniforms.cloudDeck,wind:sky.material.uniforms.wind,glsl:cloudGLSL,moonRadius};
  sky.renderOrder=-9;scene.add(sky);
  return sky;
}
function rain(scene,lightField,readLightField){
  const n=2100, positions=new Float32Array(n*6),tails=new Float32Array(n*2);
  let seed=919;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<n;i++){const x=(rand()-.5)*69,y=rand()*45,z=(rand()-.5)*69,l=.10+rand()*.31;
    positions.set([x,y,z,x,y,z],i*6);tails[i*2+1]=l;}
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(positions,3));geom.setAttribute('tail',new T.BufferAttribute(tails,1));
  const u={time:{value:0},eye:{value:new T.Vector3()},streetLight:{value:lightField.tex},lightBounds:{value:lightField.bounds},
    mapScale:{value:FutianLayout.horizontal},moonDir:{value:moonDirection},
    rongOrigin:{value:new T.Vector2()},rongU:{value:new T.Vector2(FutianRongPlan.ux,FutianRongPlan.uz)},rongScale:{value:FutianLayout.buildingFactor(FutianRongPlan.host)}};
  const door=FutianRongPlan.point(0,0,0,true);u.rongOrigin.value.set(door.x,door.z);
  const mat=new T.ShaderMaterial({uniforms:u,defines:readLightField?{RAIN_LIGHT_FIELD:1}:{},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform vec3 eye,moonDir;uniform vec2 rongOrigin,rongU;uniform float time,mapScale,rongScale;attribute float tail;varying float opacity;varying vec3 dropColor;
      #ifdef RAIN_LIGHT_FIELD
      uniform sampler2D streetLight;uniform vec4 lightBounds;
      #endif
      void main(){
      vec3 p=position;float level=mod(position.y-time*(14.+3.*sin(position.x*.7)),45.);
      p.y=level+floor(max(0.,eye.y-4.)/8.)*8.;
      p.x=mod(p.x-eye.x+34.5+mod(time*1.3,69.),69.)-34.5+eye.x;
      p.z=mod(p.z-eye.z+34.5,69.)-34.5+eye.z;
      p+=tail*vec3(.062,-1.,-.047);
      float dist=distance(p,eye);opacity=(.11+.13*fract(position.y))*(1.-smoothstep(15.,40.,dist))*smoothstep(1.,4.,dist);
      vec2 mapXZ=p.xz/mapScale;
      vec2 localOffset=(mapXZ-rongOrigin)/rongScale;
      vec2 foyer=vec2(dot(localOffset,rongU),dot(localOffset,vec2(-rongU.y,rongU.x)));
      if(abs(foyer.x)<29.87&&foyer.y>0.&&foyer.y<29.23&&p.y<77.7)opacity=0.;
      if(foyer.x>=-7.30&&foyer.x<=8.90&&foyer.y>=-2.85&&foyer.y<=0.&&p.y<4.95)opacity=0.;
      float fromWall=mapXZ.y+49.15+(mapXZ.x-300.48)*.014;
      if(mapXZ.x>301.7&&mapXZ.x<348.25&&fromWall>.42&&fromWall<8.23&&p.y<5.49-.073*fromWall)opacity=0.;
      float backlight=pow(max(0.,dot(normalize(p-eye),moonDir)),14.);
      dropColor=vec3(.085,.125,.175)+backlight*vec3(.165,.24,.31);
      #ifdef RAIN_LIGHT_FIELD
      vec2 uv=(p.xz/mapScale-lightBounds.xy)*lightBounds.zw;
      vec3 lamp=texture2D(streetLight,vec2(uv.x,1.-uv.y)).rgb;
      dropColor+=1.65*lamp*(1.-smoothstep(7.,28.,p.y));
      #endif
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying float opacity;varying vec3 dropColor;void main(){gl_FragColor=vec4(dropColor,opacity);}`});
  const streaks=new T.LineSegments(geom,mat);streaks.name='体积雨丝';streaks.frustumCulled=false;streaks.renderOrder=4;scene.add(streaks);
  return {update(t,camera,q){u.time.value=t%300;u.eye.value.copy(camera.position);geom.setDrawRange(0,Math.floor(n*(q<.5?.22:q<.8?.56:1))*2);},mesh:streaks};
}
function grade(renderer,principalScreen){
  const rt=new T.WebGLRenderTarget(512,512,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  const hasDepth=renderer.capabilities.isWebGL2;
  if(renderer.capabilities.isWebGL2)rt.texture.colorSpace=T.SRGBColorSpace;
  if(hasDepth){rt.depthTexture=new T.DepthTexture(512,512,T.UnsignedIntType);}
  const glow=new T.WebGLRenderTarget(144,144,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false});
  // Linear-light bloom. Three differently sized footprints reproduce a sharp
  // emitter behind a narrow lens halo and a longer tail in humid air.
  const middle=glow.clone(),wide=glow.clone();
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.PlaneGeometry(2,2);
  const vert='varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass=(uniforms,fragmentShader)=>{
    const scene=new T.Scene();
    scene.add(new T.Mesh(quad,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:vert,fragmentShader})));
    return scene;
  };
  const u1={source:{value:rt.texture},stepUV:{value:new T.Vector2()}};
  const u2={source:{value:rt.texture},glow:{value:glow.texture},middleGlow:{value:middle.texture},wideGlow:{value:wide.texture},
    depths:{value:rt.depthTexture},pixel:{value:new T.Vector2()},effectPixel:{value:new T.Vector2()},fullEffects:{value:true}};
  const blurUniforms={source:{value:glow.texture},stepUV:{value:new T.Vector2()},
    moistAir:{value:0},depths:{value:rt.depthTexture},eyeToPanel:{value:new T.Matrix4()},
    inverseProjection:{value:new T.Matrix4()},fogColor:{value:new T.Color(principalScreen.userData.groundEmitter.color)},
    fogRadii:{value:new T.Vector3(principalScreen.geometry.parameters.width*.84,principalScreen.geometry.parameters.height*.96,18)}};
  const fogIntegral=hasDepth?`
    uniform float moistAir;
    uniform mat4 eyeToPanel,inverseProjection;
    uniform sampler2D depths;
    uniform vec3 fogRadii,fogColor;
    vec3 screenFog(vec2 uv){
      if(moistAir<=0.)return vec3(0.);
      // In the display's local space a finite ellipsoid touches the emitting
      // face. The back half-space receives no screen light. Integrate a
      // parabolic density up to the first opaque surface, without ray marching.
      vec3 eye=(eyeToPanel[3].xyz-vec3(0.,0.,fogRadii.z))/fogRadii;
      vec4 unprojected=inverseProjection*vec4(2.*uv-1.,1.,1.);
      vec3 ray=unprojected.xyz/-unprojected.z;
      vec3 v=(mat3(eyeToPanel)*ray)/fogRadii;
      float vv=dot(v,v),nearest=-dot(eye,v)/vv;
      vec3 closest=eye+v*nearest;
      float clearance=1.-dot(closest,closest);
      if(clearance<=0.)return vec3(0.);
      float halfSpan=sqrt(clearance/vv);
      float depth=texture2D(depths,uv).r;
      float firstSurface=.14*6000./(6000.-depth*(6000.-.14));
      float a=max(-nearest,-halfSpan),b=min(firstSurface-nearest,halfSpan);
      if(a>=b)return vec3(0.);
      float integral=(b-a)*(clearance-vv*(a*a+a*b+b*b)/3.);
      return fogColor*(moistAir*.045/fogRadii.z)*length(ray)*max(0.,integral);
    }`:'vec3 screenFog(vec2 uv){return vec3(0.);}';
  const extract=pass(u1,`varying vec2 st;uniform sampler2D source;uniform vec2 stepUV;
    vec3 emitter(vec2 xy){
      vec3 c=texture2D(source,xy).rgb;
      float peak=max(c.r,max(c.g,c.b)),lum=dot(c,vec3(.2126,.7152,.0722));
      // A saturated blue LED can have a modest luminance while driving its
      // blue channel very hard. Preserve the colour of that source in the halo.
      return c*smoothstep(.19,.68,max(lum,.77*peak));
    }
    void main(){
      vec2 d=stepUV;
      vec3 c=emitter(st)*.20;
      c+=(emitter(st+vec2(d.x,0.))+emitter(st-vec2(d.x,0.))+emitter(st+vec2(0.,d.y))+emitter(st-vec2(0.,d.y)))*.12;
      c+=(emitter(st+d)+emitter(st-d)+emitter(st+vec2(d.x,-d.y))+emitter(st+vec2(-d.x,d.y)))*.08;
      gl_FragColor=vec4(c,1.);
    }`);
  // An offset tent filter stabilises small signs as the camera travels. The
  // broadest pass contains only a few thousand pixels on a phone.
  const soften=pass(blurUniforms,`varying vec2 st;uniform sampler2D source;uniform vec2 stepUV;
    ${fogIntegral}
    void main(){
      vec2 d=stepUV;
      vec3 c=texture2D(source,st).rgb*.20;
      c+=(texture2D(source,st+vec2(d.x,0.)).rgb+texture2D(source,st-vec2(d.x,0.)).rgb+
          texture2D(source,st+vec2(0.,d.y)).rgb+texture2D(source,st-vec2(0.,d.y)).rgb)*.12;
      c+=(texture2D(source,st+d).rgb+texture2D(source,st-d).rgb+
          texture2D(source,st+vec2(d.x,-d.y)).rgb+texture2D(source,st+vec2(-d.x,d.y)).rgb)*.08;
      gl_FragColor=vec4(c+screenFog(st),1.);
    }`);
  const panelCenter=new T.Vector3();
  let effectScale=1;
  const contact=hasDepth?`float cz=linearDepth(st);if(cz<5900.){ float occ=0.;vec2 radius=effectPixel*clamp(36./(1.+cz*.1),1.8,9.);
    for(int j=0;j<5;j++){float a=float(j)*1.256637+.3;float delta=cz-linearDepth(st+vec2(cos(a),sin(a))*radius);occ+=smoothstep(.06,.48,delta)*(1.-smoothstep(.8,2.4,delta));}
    original*=1.-occ*.067;}`:'';
  const composite=pass(u2,`varying vec2 st;uniform sampler2D source,glow,middleGlow,wideGlow,depths;
    uniform vec2 pixel,effectPixel;uniform bool fullEffects;
    float linearDepth(vec2 uv){float z=texture2D(depths,uv).r;return .14*6000./(6000.-z*(6000.-.14));}
    void main(){
      vec3 original=texture2D(source,st).rgb;
      const vec3 luma=vec3(.2126,.7152,.0722);
      vec3 nearGlow=texture2D(glow,st).rgb,air=texture2D(wideGlow,st).rgb;
      vec3 scatter=nearGlow*.135+air*.64;
      if(fullEffects){
        vec3 ca=texture2D(source,st-pixel*.59).rgb,cb=texture2D(source,st+pixel*.59).rgb;
        float edge=abs(dot(cb-ca,luma));original=mix(original,(ca+cb)*.5,.23*smoothstep(.08,.34,edge));
        ${contact}
        scatter+=texture2D(middleGlow,st).rgb*.235;
      }
      float brightness=max(original.r,max(original.g,original.b));
      float exposure=mix(.53,1.015,smoothstep(.009,.34,brightness));
      vec3 col=original*exposure+scatter;
      // Compress a hot sign as a colour, not as three independent channels:
      // its white strokes and blue body remain distinct at the shoulder.
      float peak=max(col.r,max(col.g,col.b));
      if(peak>.71)col*=(.71+.29*(1.-exp(-(peak-.71)/.29)))/peak;
      col*=1.-.07*dot(st-.5,st-.5);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
      float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=grain*(.70/255.);
    }`);
  function visibleBand(target,margin,bleed){
    const y=Math.max(0,Math.floor(target.height*margin)-bleed);
    target.scissorTest=y>0;target.scissor.set(0,y,target.width,target.height-2*y);
  }
  return {
    get depthTexture(){return rt.depthTexture;},
    warm(scene,camera){
      // Match the offscreen colour space of the night pass during compilation.
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      try{return renderer.compileAsync(scene,camera);}
      finally{renderer.setRenderTarget(previous);}
    },
    resize(w,h,detailed,scale=1){
      rt.setSize(w,h);effectScale=detailed?Math.max(1,scale):1;
      const x=Math.max(40,Math.round(w/(5*effectScale))),y=Math.max(40,Math.round(h/(5*effectScale)));
      glow.setSize(x,y);middle.setSize(Math.max(12,Math.ceil(x*.5)),Math.max(12,Math.ceil(y*.5)));
      wide.setSize(Math.max(8,Math.ceil(x*.2)),Math.max(8,Math.ceil(y*.2)));
      u1.stepUV.value.set(1.75*effectScale/w,1.75*effectScale/h);
      u2.effectPixel.value.set(effectScale/w,effectScale/h);u2.pixel.value.set(1/w,1/h);
    },
    draw(scene,camera,margin,quality){
      const fullEffects=quality>.62;
      u2.fullEffects.value=fullEffects;
      visibleBand(rt,margin,Math.ceil(128*effectScale));
      renderer.setRenderTarget(rt);renderer.render(scene,camera);
      visibleBand(glow,margin,24);renderer.setRenderTarget(glow);renderer.render(extract,cam);
      if(quality<.5){
        u2.wideGlow.value=glow.texture;
        renderer.setRenderTarget(null);renderer.render(composite,cam);
        return;
      }
      u2.wideGlow.value=wide.texture;
      let input=glow;
      blurUniforms.moistAir.value=0;
      if(fullEffects){
        blurUniforms.source.value=glow.texture;blurUniforms.stepUV.value.set(1.45/glow.width,1.45/glow.height);
        visibleBand(middle,margin,10);renderer.setRenderTarget(middle);renderer.render(soften,cam);
        input=middle;
      }
      blurUniforms.source.value=input.texture;
      if(hasDepth&&principalScreen.visible){
        panelCenter.setFromMatrixPosition(principalScreen.matrixWorld);
        const reach=panelCenter.distanceTo(camera.position);
        if(reach<520){
          blurUniforms.eyeToPanel.value.copy(principalScreen.matrixWorld).invert().multiply(camera.matrixWorld);
          blurUniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
          blurUniforms.moistAir.value=1.-T.MathUtils.smoothstep(reach,360,520);
        }
      }
      const radius=fullEffects?2.65:4.4;
      blurUniforms.stepUV.value.set(radius/input.width,radius/input.height);
      visibleBand(wide,margin,3);renderer.setRenderTarget(wide);renderer.render(soften,cam);
      renderer.setRenderTarget(null);renderer.render(composite,cam);
    }
  };
}
window.MetricAtmosphere={environment,packWeather,rain,grade};
})();
