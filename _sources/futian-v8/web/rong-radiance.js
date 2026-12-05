// Three stationary HDR panoramas baked from the atrium, lift gallery and coffee bar.
// A camera ray is reprojected at its intersection with the actual room box.
(() => {
 const T=THREE,uniforms={rongProbe:{value:null},rongProbeMix:{value:0},
   rongActorTex:{value:null},rongActorsOn:{value:0},rongActorProjection:{value:new T.Matrix4()},rongActorPixel:{value:new T.Vector2()}};
 let loading=false,ready=false,lastTry=-Infinity;
 function update(camera,quality,night,requestDraw){
   if(quality<.65||!night){uniforms.rongProbeMix.value=0;return;}
   if(ready){uniforms.rongProbeMix.value=1;return;}
   if(loading||performance.now()-lastTry<12000)return;
   const p=FutianRongPlan.local(camera.position,night);
   if(Math.abs(p.u)>45||Math.abs(p.v-12)>55||camera.position.y>24)return;
   loading=true;lastTry=performance.now();
   new T.TextureLoader().load(window.LOCAL_TEXTURES?.['rong-atrium41-lobby.webp']||'rong-atrium41-lobby.webp',tex=>{
     tex.colorSpace=T.NoColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;
     uniforms.rongProbe.value=tex;ready=true;loading=false;requestDraw();
   },undefined,()=>{loading=false;});
 }
 const glsl=`
   uniform sampler2D rongProbe,rongActorTex;uniform float rongProbeMix,rongActorsOn;
   uniform mat4 rongActorProjection;uniform vec2 rongActorPixel;
   vec3 rongNearbyReflection(vec3 base,vec3 p,float rough){
    if(rongActorsOn<.5)return base;
    vec4 clip=rongActorProjection*vec4(p,1.);
    vec2 uv=clip.xy/max(.0001,clip.w),edge=min(uv,1.-uv);
    if(clip.w<=0.||min(edge.x,edge.y)<.006)return base;
    vec2 shift=rongActorPixel*(.8+rough*3.);
    vec4 sampleA=texture2D(rongActorTex,uv)*.40;
    sampleA+=.15*(texture2D(rongActorTex,uv+shift)+texture2D(rongActorTex,uv-shift)+
       texture2D(rongActorTex,uv+vec2(-shift.x,shift.y))+texture2D(rongActorTex,uv+vec2(shift.x,-shift.y)));
    return base*(1.-sampleA.a*.92)+.92*sampleA.rgb;
   }
   vec3 rongProbeLight(vec3 hit,float cell,float blur){
    vec3 origin=cell>.5?(cell>1.5?vec3(-17.5,1.65,7.7):vec3(0.,1.75,16.4)):vec3(0.,1.8,6.1);
    vec3 ray=normalize(hit-origin);
    vec2 st=vec2(atan(ray.z,ray.x)*.159154943+.5,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
    // A half-texel gutter prevents the adjacent room crossing the meridian.
    st=clamp(st,vec2(.0016,.0032),vec2(.9984,.9968));
    vec3 packedLight=texture2D(rongProbe,vec2((st.x+cell)/3.,st.y),.35+blur*3.).rgb;
    return 3.*pow(packedLight,vec3(2.2));
   }
   vec3 rongRoomRadiance(vec3 fallback,vec3 hit,float hall,float blur){
    if(rongProbeMix<.5)return fallback;
    if(hall>.5)return mix(fallback,rongProbeLight(hit,1.,blur),.88);
    float cafe=1.-smoothstep(-15.,-8.,hit.x);
    vec3 hdr=cafe>=1.?rongProbeLight(hit,2.,blur):rongProbeLight(hit,0.,blur);
    if(cafe>0. && cafe<1.)hdr=mix(hdr,rongProbeLight(hit,2.,blur),cafe);
    return mix(fallback,hdr,.88);
   }`;
 window.FutianRongRadiance={uniforms,glsl,update,get ready(){return ready;}};
})();
