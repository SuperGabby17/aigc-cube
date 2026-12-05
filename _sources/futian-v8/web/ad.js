// Blue-hour identity for the principal facade. A static glyph plate and a procedural
// GPU film keep the wall legible at street level without uploading video frames.
(() => {
  'use strict';
  function identityPlate(aspect){
    const a=document.createElement('canvas');a.width=1024;a.height=512;
    const c=a.getContext('2d'),width=512*aspect;
    // Work in the panel's physical proportions, even when the texture used by
    // its mobile mip chain has a different aspect ratio from the actual frame.
    c.scale(a.width/width,1);
    const x=width*.044,logoWidth=width*.604;
    FutianBrand.draw(c,'lockup',x,49,logoWidth,355);
    c.fillStyle='#ffffff';c.fillRect(x,421,logoWidth*.62,1.6);
    c.font='600 20px "PingFang SC","Microsoft YaHei",sans-serif';c.textBaseline='middle';
    c.fillText('点击大屏　关注 AIGC 先锋方舟',x,457,logoWidth);
    const tex=new THREE.CanvasTexture(a);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  const fragment=`precision highp float;
    uniform sampler2D titles;uniform float clock;uniform float aspect;
    varying vec2 uvWall;varying float range;
    vec3 chrome(vec3 n,float u,float t,float metal){
      vec3 reflected=reflect(vec3(0.,0.,-1.),n);
      float light=pow(max(0.,dot(n,normalize(vec3(-.48,.66,.68)))),5.);
      float strip=exp(-abs(reflected.y-.28+.09*sin(reflected.x*5.+t*.20))*16.);
      float back=exp(-abs(reflected.x+.68)*10.);
      float edge=pow(1.-max(0.,n.z),2.);
      vec3 dark=mix(vec3(.013,.071,.25),vec3(.033,.114,.47),metal);
      vec3 cobalt=vec3(.040,.28,1.12),ice=vec3(.66,1.02,1.19);
      float ribs=.92+.08*cos(172.*u+metal);
      return (dark+cobalt*(.17+.38*light+.34*edge)+ice*(strip*.95+back*.3+light*.48))*ribs;
    }
    void orbit(in vec2 p,in vec3 normal,in float radius,in float tube,in float time,in float metal,
               inout float zFront,inout vec3 scene,inout float aura){
      vec3 axis=normalize(normal),u=normalize(cross(vec3(0.,1.,0.),axis)),v=cross(axis,u);
      // Invert the 2D projection of this orbit. Its gradient gives distance to the
      // tube in screen coordinates, including the narrowed ends of oblique rings.
      float det=u.x*v.y-u.y*v.x;
      vec2 coeff=vec2(v.y*p.x-v.x*p.y,-u.y*p.x+u.x*p.y)/det;
      float rho=max(.0001,length(coeff));vec2 dir=coeff/rho;
      vec2 grad=vec2(dir.x*v.y-dir.y*u.y,-dir.x*v.x+dir.y*u.x)/det;
      float sd=(rho-radius)/max(.01,length(grad));
      float aa=max(.0007,fwidth(sd)*.80);
      aura+=exp(-abs(sd)*67.)*.17;
      if(abs(sd)>tube+aa)return;
      float lateral=clamp(sd/tube,-1.,1.),nose=sqrt(max(0.,1.-lateral*lateral));
      vec3 center=radius*(u*dir.x+v*dir.y);
      float depth=center.z+tube*nose;
      if(depth<zFront)return;
      vec3 norm=normalize(vec3(normalize(grad)*lateral,nose));
      vec3 finish=chrome(norm,atan(dir.y,dir.x),time,metal);
      float seam=smoothstep(.955,.997,cos(atan(dir.y,dir.x)*24.+time*.07));
      finish*=1.-seam*.25;
      scene=mix(scene,finish,1.-smoothstep(tube-aa,tube+aa,abs(sd)));zFront=depth;
    }
    float panes(vec2 a){return step(.71,fract(sin(dot(a,vec2(85.41,17.13)))*43758.531));}
    vec3 city(vec2 p,float t){
      vec2 q=vec2(p.x+.015*t,p.y);vec3 col=vec3(0.);float base=-.23;
      for(int k=0;k<3;k++){
        float layer=float(k),unit=.057+.025*layer,x=q.x*(.84+.11*layer);
        float idx=floor(x/unit),within=fract(x/unit),h=.035+.20*panes(vec2(idx,layer+1.))+.11*fract(sin(idx*14.93+layer)*319.27);
        float bottom=base-.014*layer,top=bottom+h;
        if(q.y>bottom&&q.y<top&&within>.07&&within<.91) {
          float floors=(q.y-bottom)*100.,cols=within*(4.+layer*2.);
          float room=panes(vec2(floor(cols)+23.*idx,floor(floors)+layer));
          float lit=smoothstep(.09,.21,fract(cols))*(1.-smoothstep(.69,.91,fract(cols)))*smoothstep(.18,.3,fract(floors))*(1.-smoothstep(.68,.8,fract(floors)));
          col=mix(vec3(.018,.07,.20),vec3(.11,.54,.94),lit*room);
          if(abs(q.y-top)<.0025)col+=vec3(.13,.62,.99);
        }
      }
      if(q.y<base){float water=exp((q.y-base)*13.)*(.38+.62*pow(.5+.5*cos(180.*q.y+10.*q.x+t),7.));col+=water*vec3(.032,.20,.67);}
      return col;
    }
    void main(){
      float t=mod(clock,360.);vec2 st=uvWall,p=(st-vec2(.812,.526))*vec2(aspect,1.);
      float blue=exp(-length((st-vec2(.81,.72))*vec2(1.30,.9))*2.5);
      vec3 col=mix(vec3(.002,.007,.038),vec3(.018,.164,.91),blue);
      col+=vec3(.013,.083,.29)*exp(-abs(st.y-.43-st.x*.09)*2.6)*smoothstep(.28,1.,st.x);
      float side=smoothstep(.623,.700,st.x);
      if(side>.0001){
        vec2 pp=p;float sweep=.79+.038*sin(t*.43);pp/=sweep;
        vec3 picture=col;float depth=-2.,halo=0.;
        orbit(pp,vec3(.18+.23*sin(t*.32),.89,.32+.12*cos(t*.22)),.394,.022,t,0.,depth,picture,halo);
        orbit(pp,vec3(.84,.14+.29*sin(t*.25),.37),.30,.022,t,1.,depth,picture,halo);
        orbit(pp,vec3(-.38,.48+.14*sin(t*.24),.76),.247,.014,t,0.,depth,picture,halo);
        float r=length(pp),core=.129;
        if(r<core){
          float z=sqrt(max(0.,core*core-r*r));
          if(z>depth){vec3 n=normalize(vec3(pp,z));picture=chrome(n,0.,t,.65);
            float meridian=pow(.5+.5*cos(atan(n.z,n.x)*21.+t*.78),21.);picture+=meridian*vec3(.03,.20,.45);}
        }
        picture+=vec3(.013,.14,.65)*min(halo,1.);
        float segment=mod(t,20.);float nightCity=smoothstep(7.4,8.8,segment)*(1.-smoothstep(12.,13.5,segment));
        if(nightCity>.001){vec3 alternate=col+city(p*1.15,mod(t,12.));
          float crescent=exp(-abs(length((p-vec2(.09,.12))*vec2(1.,1.1))-.09)*145.);
          picture=mix(picture,alternate+vec3(.13,.65,.9)*crescent,nightCity);}
        float shell=smoothstep(13.1,14.4,segment)*(1.-smoothstep(18.1,19.7,segment));
        if(shell>.001){vec3 threads=vec3(0.);for(int j=0;j<13;j++){
          float k=float(j)/12.,sy=.18*sin(5.*p.x+4.*k-t*.47)+.10*cos(8.*p.x+3.3*k+t*.34)+(k-.5)*.35;
          threads+=mix(vec3(.06,.27,1.),vec3(.25,.90,1.1),k)*exp(-abs(p.y-sy)*190.)*.85;}
          picture=mix(picture,col+threads,shell);}
        col=mix(col,picture,side);
      }
      // Coverage-only compositing preserves the fine white serifs in the
      // mipmaps. Their intensity is independent of the empty surrounding texels.
      float ink=texture2D(titles,st).a;
      float distanceFade=smoothstep(48.,280.,range);
      float coverage=mix(ink,pow(ink,.80),distanceFade);
      vec3 paper=mix(vec3(.57,.87,1.12),vec3(1.39,1.49,1.56),smoothstep(.13,.22,st.y));
      col=mix(col,paper,coverage);
      float closeUp=1.-smoothstep(20.,88.,range);
      col*=1.-.035*closeUp*(.5+.5*cos(st.y*870.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`;
  window.makeMetricAd=(scene,anchor)=>{
    const aspect=anchor.width/anchor.height;
    const clock={value:0},material=new THREE.ShaderMaterial({uniforms:{titles:{value:identityPlate(aspect)},clock,aspect:{value:aspect}},
      vertexShader:'varying vec2 uvWall;varying float range;void main(){uvWall=uv;vec4 mv=modelViewMatrix*vec4(position,1.);range=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader:fragment,extensions:{derivatives:true},polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(anchor.width,anchor.height),material);
    mesh.name='深蓝主屏 · AIGC 先锋学会';mesh.position.fromArray(anchor.position);mesh.rotation.y=anchor.rotationY;scene.add(mesh);
    return {mesh,update(t){if(mesh.visible)clock.value=t;}};
  };
})();
