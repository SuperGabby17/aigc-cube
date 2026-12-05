// Near-field material response in addition to the existing facade photographs.
// One mipmapped, periodic linear texture supplies stone aggregate and brushing.
window.finishFutianStreetMaterials=function({glass,generic,stone,trim}){
 const T=THREE,n=128,bytes=new Uint8Array(n*n*4);let seed=88931;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const coarse=Array.from({length:256},rand),smooth=t=>t*t*(3-2*t);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=i/8,y=j/8,a=Math.floor(x),b=Math.floor(y),s=smooth(x-a),t=smooth(y-b);
  const v=(k,l)=>coarse[((b+l)%16)*16+(a+k)%16];
  const field=(1-t)*((1-s)*v(0,0)+s*v(1,0))+t*((1-s)*v(0,1)+s*v(1,1));
  const off=4*(j*n+i);bytes[off]=Math.round(255*rand());
  bytes[off+1]=Math.round(255*field);bytes[off+2]=Math.round(255*(.5+.25*Math.sin(2*Math.PI*j/4)+.25*rand()));bytes[off+3]=255;
 }
 const tex=new T.DataTexture(bytes,n,n);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter;
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 for(const [type,material] of [['glazing',glass],['glazing',generic],['masonry',stone],['alloy',trim]]){
  const compile=material.onBeforeCompile,prior=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,...rest){
   compile.call(this,shader,...rest);
   const garnish=type==='glazing'?`
    vec2 cell=vMapUv*8.,pane=fract(cell),aa=fwidth(cell);
    vec2 edge=min(pane,1.-pane);
    float glassArea=smoothstep(.11,.22,pane.x)*smoothstep(.27,.34,pane.y)*(1.-smoothstep(.91,.98,pane.y));
    float resolved=1.-smoothstep(.045,.34,max(aa.x,aa.y));
    float direction=sin(dot(floor(cell),vec2(1.9,3.7))+.38);
    vec3 vAxis=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)),hAxis=cross(vAxis,normal);
    vec2 bend=(pane-.5)*(vec2(.033,.020)+direction*.009);
    normal=normalize(normal+amount*resolved*glassArea*(bend.x*hAxis+bend.y*vAxis));
    roughnessFactor=clamp(roughnessFactor+.045*amount*resolved*smoothstep(.16,.03+ .16,1.-pane.y),.13,1.);`:`
    vec3 worldN=abs(inverseTransformDirection(normal,viewMatrix));
    vec2 planar=worldN.y>.65?facadeWorld.xz:(worldN.x>worldN.z?facadeWorld.zy:facadeWorld.xy);
    vec3 g=texture2D(surfaceFinish,planar*${type==='alloy'?'vec2(.67,2.7)':'1.4'}).rgb;
    ${type==='masonry'?`float band=1.-smoothstep(.22,2.4,facadeWorld.y);
     diffuseColor.rgb*=1.+amount*((g.r-.5)*.13+(g.g-.5)*.135-.095*band);
     roughnessFactor=clamp(roughnessFactor+amount*((g.g-.5)*.13-.18*band*surveyNight),.23,.93);`:
    `roughnessFactor=clamp(roughnessFactor+amount*((g.b-.55)*.16+.035),.24,.78);`}`;
   shader.uniforms.surfaceFinish={value:tex};
   shader.fragmentShader='uniform sampler2D surfaceFinish;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{float amount=fineFacade*(1.-smoothstep(35.,94.,distance(cameraPosition,facadeWorld)));if(amount>.001){'+garnish+'}}');
  };
  material.customProgramCacheKey=()=>prior+'-street-finish-'+type;
 }
};
