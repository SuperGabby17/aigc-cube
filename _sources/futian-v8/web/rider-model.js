// Two instanced silhouettes share the street tracks. All coordinates below are metres, facing +Z.
window.FutianRiderModels=(()=>{
  'use strict';
  const T=THREE,TAU=2*Math.PI;
  const commuter={axle:.535,wheel:.344,steerZ:.36},delivery={axle:.555,wheel:.278,steerZ:.43};
  const uniform='#ffd52b',trim='#222d34',reflect='#eeedc8',silver='#9aafb6',skin='#cb9673';
  let decal;
  function boxLettering(){
    if(decal)return decal;
    const c=document.createElement('canvas');c.width=512;c.height=160;
    const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,25,20);
    ctx.fillStyle='#181b20';ctx.font='900 82px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('美团外卖',256,82,473);
    decal=new T.CanvasTexture(c);decal.colorSpace=T.SRGBColorSpace;decal.anisotropy=4;return decal;
  }
  function geometry(far,courier){
    const spec=courier?delivery:commuter,R=spec.wheel,A=spec.axle;
    const pos=[],colors=[],bones=[],dyes=[],effects=[],uv=[],idx=[],t=new T.Color();
    const v=(x,y,z)=>new T.Vector3(x,y,z);
    let bone=0,dye=0,fx=0,rightSleeve=false;
    function point(p,col,u=.015,w=.96){
      const i=pos.length/3;t.set(col);pos.push(p.x,p.y,p.z);colors.push(t.r,t.g,t.b);bones.push(bone);dyes.push(rightSleeve?-1-dye:dye);
      effects.push(fx||(col===reflect?3:dye||col===uniform||col==='#303b46'||col==='#3d4650'?-1:0));
      if(courier&&!far)uv.push(u,w);return i;
    }
    function tube(a,b,ra,rb,col,n=far?4:8){
      if(far)n=Math.min(4,n);
      const axis=b.clone().sub(a).normalize(),ux=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.9?v(0,0,1):v(0,1,0)).normalize();
      const uz=new T.Vector3().crossVectors(axis,ux),i=pos.length/3;
      for(const end of [0,1])for(let j=0;j<n;j++){
        const angle=TAU*j/n,r=end?rb:ra;point((end?b:a).clone().addScaledVector(ux,r*Math.cos(angle)).addScaledVector(uz,r*Math.sin(angle)),col);
      }
      for(let j=0;j<n;j++){const a=i+j,b=i+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n);
        if(!far&&j>0&&j<n-1)idx.push(i,i+j+1,i+j,i+n,i+n+j,i+n+j+1);}
    }
    // Flat-faced or softly curved shells, with offset ring centres for lids, cloth and swept bodywork.
    function shell(rows,col,n=far?6:12,power=1){
      if(far){
        n=Math.min(n,power<.33?4:5);
        if(rows.length>3)rows=[rows[0],rows[Math.floor(rows.length/2)],rows[rows.length-1]];
      }
      const i=pos.length/3;
      for(const [x,y,z,rx,rz] of rows)for(let j=0;j<n;j++){
        const angle=TAU*(j+.5)/n,a=Math.cos(angle),b=Math.sin(angle);
        point(v(x+rx*Math.sign(a)*Math.pow(Math.abs(a),power),y,z+rz*Math.sign(b)*Math.pow(Math.abs(b),power)),col);
      }
      for(let row=0;row<rows.length-1;row++)for(let j=0;j<n;j++){
        const a=i+row*n+j,b=i+row*n+(j+1)%n;idx.push(a,a+n,b+n,a,b+n,b);
      }
      const k=i+(rows.length-1)*n;
      for(let j=1;j<n-1;j++)idx.push(i,i+j,i+j+1,k,k+j+1,k+j);
    }
    function oval(x,y,z,rx,ry,rz,col,n=far?6:11,steps=far?3:6){
      if(far){n=Math.min(n,5);steps=2;}const rows=[];
      for(let i=0;i<=steps;i++){const a=(i/steps-.5)*Math.PI;rows.push([x,y+ry*Math.sin(a),z,rx*Math.max(.001,Math.cos(a)),rz*Math.max(.001,Math.cos(a))]);}
      shell(rows,col,n);
    }
    function band(x,z,y,h,rx,rz,col,square=.18){
      shell([[x,y,z,rx,rz],[x,y+h,z,rx,rz]],col,far?6:12,square);
    }
    function tyre(z){
      const profile=courier?.048:.026,n=far?12:28,k=far?3:7,i=pos.length/3;
      for(let j=0;j<n;j++)for(let h=0;h<k;h++){const a=TAU*j/n,b=TAU*h/k,r=R-profile+profile*Math.cos(b);
        point(v(profile*Math.sin(b),R+r*Math.cos(a),z+r*Math.sin(a)),'#242a31');}
      for(let j=0;j<n;j++)for(let h=0;h<k;h++){
        const a=i+j*k+h,b=i+(j+1)%n*k+h,c=i+(j+1)%n*k+(h+1)%k,d=i+j*k+(h+1)%k;idx.push(a,b,c,a,c,d);}
      const rad=R-profile*(courier?1.68:1.4);
      for(let j=0;j<(far?4:courier?6:10);j++){
        const a=TAU*j/(far?4:courier?6:10),start=courier?.082:.025;
        tube(v(0,R+start*Math.cos(a-.25),z+start*Math.sin(a-.25)),v(0,R+rad*Math.cos(a),z+rad*Math.sin(a)),courier?.028:.009,courier?.013:.005,silver,far?3:5);}
      tube(v(-.054,R,z),v(.054,R,z),courier?.100:.032,courier?.100:.032,courier?'#68767a':silver,far?6:16);
      if(!far){
        const n=24,k=4,i=pos.length/3;
        for(let j=0;j<n;j++)for(let h=0;h<k;h++){const a=TAU*j/n,b=TAU*h/k,r=rad+.010*Math.cos(b);point(v(.014*Math.sin(b),R+r*Math.cos(a),z+r*Math.sin(a)),silver);}
        for(let j=0;j<n;j++)for(let h=0;h<k;h++){const a=i+j*k+h,b=i+(j+1)%n*k+h,c=i+(j+1)%n*k+(h+1)%k,d=i+j*k+(h+1)%k;idx.push(a,b,c,a,c,d);}
      }
    }
    function sidePrint(sign){
      const x=sign*.2552,z=-.724,y=.975,l=.204,h=.069,i=pos.length/3;
      // Right-face text reads towards the tail, left-face text towards the front.
      for(const [u,w] of [[0,0],[1,0],[1,1],[0,1]])point(v(x,y+(2*w-1)*h,z+sign*(1-2*u)*l),uniform,.018+u*.964,.135+w*.73);
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    function tailPrint(){
      const z=-.999,y=.975,i=pos.length/3;
      for(const [u,w] of [[0,0],[1,0],[1,1],[0,1]])point(v((1-2*u)*.213,y+(2*w-1)*.068,z),uniform,.018+u*.964,.135+w*.73);
      idx.push(i,i+1,i+2,i,i+2,i+3);
    }
    bone=1;tyre(-A);bone=2;tyre(A);bone=0;
    if(courier){
      // The battery well and footboard sit below the saddle. The rain shell steps through at the front.
      shell([[0,.255,-.13,.120,.34],[0,.310,-.125,.195,.45],[0,.407,-.19,.189,.39],[0,.50,-.29,.146,.19]],'#38454c',far?8:14,.54);
      shell([[0,.43,-.34,.143,.19],[0,.57,-.36,.183,.226],[0,.78,-.29,.158,.191],[0,.823,-.23,.134,.138]],'#546469',far?6:12,.55);
      band(0,-.03,.379,.029,.206,.335,'#253039',.32);
      shell([[0,.385,.25,.182,.090],[0,.475,.284,.188,.108],[0,.84,.398,.166,.10],[0,.94,.409,.118,.067]],'#596b71',far?6:12,.48);
      for(const s of [-1,1])tube(v(s*.089,R,-A),v(s*.104,.65,-.29),.030,.032,trim);
      shell([[0,.775,-.183,.122,.212],[0,.837,-.175,.152,.241],[0,.860,-.164,.146,.227]],'#20282c',far?6:12,.58);
      const cz=-.724;
      for(const s of [-1,1]){tube(v(s*.127,.36,-A),v(s*.156,.75,-.807),.018,.017,trim);
        tube(v(s*.121,.69,-.34),v(s*.156,.742,-.91),.017,.018,silver);}
      band(0,cz,.736,.036,.242,.263,trim);
      shell([[0,.769,cz,.235,.255],[0,.803,cz,.250,.270],[0,1.136,cz,.254,.274]],uniform,far?8:16,.12);
      if(!far)band(0,cz,.798,.024,.253,.273,'#30373a');band(0,cz,1.117,.022,.256,.277,trim);
      shell([[0,1.135,cz,.261,.279],[0,1.160,cz,.261,.279],[0,1.181,cz,.244,.261]],'#e5b71e',far?8:16,.12);
      if(!far){
        sidePrint(-1);sidePrint(1);tailPrint();
        for(const s of [-1,1]){tube(v(s*.171,.812,-.994),v(s*.171,1.115,-.994),.010,.012,trim,5);
          tube(v(s*.243,.839,-.887),v(s*.243,.839,-.553),.010,.010,reflect,5);
          tube(v(s*.215,.828,-.936),v(s*.215,1.104,-.942),.009,.008,'#c49b25',5);
          for(let j=0;j<3;j++)tube(v(s*.143,.416,-.15+j*.053),v(s*.188,.416,-.15+j*.053),.004,.004,'#849294',4);}
        tube(v(-.13,1.169,-.726),v(-.095,1.189,-.726),.011,.011,trim,5);
        tube(v(-.095,1.189,-.726),v(.095,1.189,-.726),.011,.011,trim,5);
        tube(v(.095,1.189,-.726),v(.13,1.169,-.726),.011,.011,trim,5);
      }
      fx=2;oval(0,.709,-.971,.066,.023,.019,'#eb5552',far?5:9,3);fx=0;
    }else{
      dye=1;
      tube(v(0,.35,-.035),v(0,.90,-.17),.033,.026,'#d5dddd');tube(v(0,.35,-.035),v(0,.835,.34),.045,.033,'#eee8d6');
      tube(v(0,.833,-.162),v(0,.881,.34),.025,.030,'#e1ecec');
      for(const s of [-1,1]){tube(v(s*.052,R,-A),v(s*.032,.89,-.17),.015,.019,'#cad9da');tube(v(s*.052,R,-A),v(s*.040,.342,-.035),.019,.021,'#bdccce');}
      dye=0;tube(v(0,.87,-.17),v(0,.951,-.185),.022,.022,silver);oval(0,.946,-.184,.120,.043,.164,trim);
      if(!far){tube(v(-.059,.36,-A),v(-.059,.418,-.035),.007,.008,trim,4);tube(v(-.059,.323,-A),v(-.059,.265,-.035),.007,.008,trim,4);
        tube(v(-.064,.342,-.035),v(-.047,.342,-.035),.078,.078,'#677981',16);}
      fx=2;oval(0,.894,-.307,.030,.025,.023,'#ed5554',6,3);fx=0;
    }
    // Both fork tubes, light, grips and hands turn around one steering bearing.
    bone=9;
    for(const s of [-1,1])tube(v(s*(courier?.076:.043),R,A),v(s*(courier?.08:.047),courier?.73:.81,spec.steerZ),courier?.028:.018,courier?.036:.024,silver);
    const gripZ=courier?.342:.425,gripY=courier?1.080:1.05;
    tube(v(0,.78,spec.steerZ),v(0,gripY,spec.steerZ),.027,.022,silver);
    for(const s of [-1,1]){tube(v(0,gripY,spec.steerZ),v(s*.229,gripY,gripZ),.018,.014,silver);
      tube(v(s*.190,gripY,gripZ),v(s*.273,gripY,gripZ),.022,.020,trim,far?4:8);}
    if(courier){
      // A stationary mudguard describes a short arc around the rotating front tyre.
      const n=far?6:14,i=pos.length/3;
      for(let j=0;j<=n;j++){
        const a=-1.14+j/n*2.19;
        for(const [x,h] of [[-.064,.005],[-.046,.032],[.046,.032],[.064,.005]])point(v(x,R+(R+h)*Math.cos(a),A+(R+h)*Math.sin(a)),'#596b71');
      }
      for(let j=0;j<n;j++)for(let k=0;k<3;k++){const a=i+j*4+k;idx.push(a,a+1,a+5,a,a+5,a+4);}
      oval(0,1.015,.463,.140,.075,.083,'#364850');fx=1;oval(0,1.018,.531,.090,.038,.020,'#effbff',far?6:12,4);fx=0;
      if(!far){for(const s of [-1,1]){
        tube(v(s*.185,1.061,.378),v(s*.287,1.241,.411),.009,.008,silver,5);
        oval(s*.292,1.245,.408,.047,.029,.021,'#91a0a5',8,4);}
        band(0,.432,1.068,.015,.069,.038,'#7d9eaa',.32);}
    }else{fx=1;oval(0,1.016,.443,.037,.033,.039,'#fbf3ce',6,3);fx=0;}
    bone=0;
    const hy=courier?.91:1.015,hz=courier?-.174:-.17,sy=courier?1.374:1.407,sz=courier?-.064:.079;
    const coat=courier?uniform:'#e4e4df',sleeve=courier?uniform:'#cfd3d1',pants=courier?'#303b46':'#42505d';
    oval(0,hy,hz,.150,.096,.149,pants);dye=Number(!courier);
    shell([[0,hy+.028,hz,.148,.121],[0,hy+.137,hz+.030,.143,.115],[0,sy-.068,sz-.038,.194,.125],
      [0,sy,sz,.174,.115],[0,sy+.026,sz+.013,.078,.067]],coat,far?7:14,.90);
    dye=0;
    if(courier){
      const chestBand=[sy-.137,sy-.110].map(y=>{
        const f=(y-hy-.137)/(sy-.068-hy-.137);
        return [0,y,(hz+.030)*(1-f)+(sz-.038)*f,.147+.051*f,.119+.010*f];
      });
      shell(chestBand,reflect,far?7:14,.9);
      if(!far)shell([[0,hy+.032,hz,.153,.127],[0,hy+.075,hz+.010,.151,.129]],'#3e4246',14);
      if(!far){tube(v(0,hy+.094,hz+.144),v(0,sy+.003,sz+.112),.007,.008,trim,5);
        shell([[0,sy-.133,sz-.154,.106,.047],[0,sy-.08,sz-.14,.136,.070],[0,sy+.009,sz-.060,.115,.07]],'#d7ad23',12,.85);
        shell([[0,sy-.012,sz+.011,.091,.081],[0,sy+.043,sz+.013,.075,.066]],'#303840',12);
        for(const s of [-1,1])tube(v(s*.147,hy+.12,hz+.033),v(s*.160,hy+.177,hz+.037),.009,.008,'#837932',5);}
    }
    const faceZ=sz+(courier?.054:.094),headY=sy+.158;
    bone=-1; // Head, helmet and neck form one removable set in the rider's own view.
    tube(v(0,sy,sz+.016),v(0,sy+.105,faceZ),.072,.067,skin,far?5:8);
    oval(0,headY,faceZ,.099,.128,.099,skin);
    if(!far){oval(0,headY-.002,faceZ+.093,.024,.026,.031,skin,9,4);
      oval(0,headY-.049,faceZ+.090,.024,.005,.005,'#986557',7,3);
      for(const s of [-1,1]){
        oval(s*.096,headY-.004,faceZ,.021,.034,.022,skin,6,3);
        oval(s*.043,headY+.028,faceZ+.090,.011,.0045,.006,'#4c382e',7,3);
        tube(v(s*.027,headY+.046,faceZ+.091),v(s*.058,headY+.044,faceZ+.079),.0035,.003,'#4a352a',5);
        oval(s*.092,headY+.042,faceZ-.028,.014,.034,.030,'#45392e',7,4);
        tube(v(s*.096,headY+.05,faceZ),v(s*.071,headY-.078,faceZ+.031),.009,.008,trim,4);}
    }
    const cap=courier?'#ffda25':'#a6b9b8';
    shell([[0,headY+.038,faceZ-.003,.111,.112],[0,headY+.070,faceZ-.013,.118,.133],
      [0,headY+.115,faceZ-.015,.092,.106],[0,headY+.145,faceZ-.017,.025,.035]],cap,far?7:14);
    oval(0,headY+.057,faceZ+.076,.112,.014,.09,courier?'#e4b829':'#536267',far?6:12,3);
    if(courier&&!far){band(0,faceZ-.009,headY+.042,.011,.113,.125,reflect,.86);
      oval(0,headY+.099,faceZ+.105,.039,.012,.010,'#3b3c38',6,3);}
    for(const sign of [-1,1]){
      const elbowY=courier?1.215:1.239,elbowZ=courier?.114:.246;
      // The upper arm and forearm carry explicit joint ids on BOTH sides.
      bone=0;rightSleeve=sign<0;dye=Number(!courier);
      const shoulder=v(sign*.149,sy-.020,sz),elbow=v(sign*.205,elbowY,elbowZ);
      tube(shoulder,elbow,.072,.052,sleeve,far?5:9);
      if(!far)oval(shoulder.x,shoulder.y,shoulder.z,.071,.069,.071,sleeve,9,4);dye=0;
      if(courier&&!far)tube(shoulder.clone().lerp(elbow,.40),shoulder.clone().lerp(elbow,.52),.066,.064,reflect,9);
      bone=sign<0?10:11;tube(v(sign*.205,elbowY,elbowZ),v(sign*.231,gripY+.012,gripZ),courier?.053:.046,.031,courier?'#393f41':skin,far?5:8);
      bone=9;oval(sign*.231,gripY+.014,gripZ,.042,.030,.044,courier?'#343a3c':skin,far?5:8,3);
      rightSleeve=false;
      if(courier){
        bone=0;const x=sign*.119,hip=v(x,hy,hz),knee=v(sign*.145,.698,.109),ankle=v(sign*.135,.445,.064);
        tube(hip,knee,.083,.062,pants);if(!far)oval(knee.x,knee.y,knee.z,.062,.067,.067,pants,8,3);
        tube(knee,ankle,.061,.037,'#3d4650');oval(ankle.x,.446,.117,.059,.046,.113,'#32383d',far?5:8,4);
        if(!far){
          band(ankle.x,.116,.404,.012,.055,.108,'#91998e',.55);
          oval(knee.x,knee.y,knee.z+.040,.049,.069,.032,'#37414c',8,4);
          for(const z of [.096,.117,.138])tube(v(ankle.x-.025,.478,z),v(ankle.x+.025,.478,z+.005),.0025,.0025,'#78818a',4);
        }
      }else{
        const j=sign<0?3:6,x=sign*.107;
        bone=j;tube(v(x,0,0),v(x,1,0),.083,.059,pants,far?5:8);
        bone=j+1;tube(v(x,0,0),v(x,1,0),.060,.033,'#505f69',far?5:8);
        bone=j+2;oval(x,.002,.045,.055,.042,.113,'#d9d6c6',far?5:9,4);
        bone=sign<0?12:13;tube(v(x,.342,-.035),v(x,.498,-.035),.014,.013,silver,far?4:6);
        bone=sign<0?14:15;tube(v(x-.055,0,0),v(x+.055,0,0),.014,.014,trim,far?4:6);
      }
    }
    const g=new T.BufferGeometry();for(const [name,values,n] of [['position',pos,3],['color',colors,3],['cycleBone',bones,1],['cycleDye',dyes,1],['cycleLight',effects,1]]){
      g.setAttribute(name,new T.Float32BufferAttribute(values,n));
    }
    if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function material(far,courier,night){
    const spec=courier?delivery:commuter,map=courier&&!far?boxLettering():null;
    const mat=far?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):
      new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:map?.20:0,roughness:.60,metalness:.085});
    const pivot=spec.steerZ.toFixed(3);
    mat.onBeforeCompile=shader=>{
      shader.uniforms.riderNight=night;
      shader.vertexShader=`
attribute float cycleBone,cycleDye,cycleLight;
attribute vec4 cycleMotion;
varying float riderLens;
${far?'':'varying vec3 riderLocal;'}
mat2 wheelTurn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
mat2 steerTurn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void riderPose(inout vec3 p,inout vec3 n){
  float j=cycleBone;
  if((j<-.5&&cycleMotion.w>.5)||(cycleDye<0.&&cycleMotion.w>1.5)){p=vec3(0.,1.36,0.);return;}
  if(j<.5)return;
  if(j<2.5){
    vec2 hub=vec2(${spec.wheel},j<1.5?-${spec.axle}:${spec.axle});
    mat2 spin=wheelTurn(cycleMotion.x);p.yz=hub+spin*(p.yz-hub);n.yz=spin*n.yz;
  }
  if((j>1.5&&j<2.5)||(j>8.5&&j<9.5)){
    mat2 turn=steerTurn(cycleMotion.z);
    p.xz=vec2(0.,${pivot})+turn*(p.xz-vec2(0.,${pivot}));n.xz=turn*n.xz;
  }else if(j>9.5&&j<11.5){
    vec2 grip=vec2(j<10.5?-.231:.231,${courier?'.342':'.425'}-${pivot});
    float w=clamp((${courier?'1.215':'1.239'}-p.y)/${courier?'.123':'.177'},0.,1.);
    mat2 turn=steerTurn(cycleMotion.z);p.xz+=w*(turn*grip-grip);n.xz=mix(n.xz,turn*n.xz,w);
  }
  ${courier?'':`
  if(j>=3.&&j<=8.||j>=12.){
    bool right=j>=6.&&j<=8.||j==13.||j==15.;float angle=cycleMotion.y+(right?3.141593:0.);
    vec2 crank=vec2(.342,-.035),pedal=crank+.156*vec2(cos(angle),sin(angle));
    if(j<8.5){
      float k=j-(right?3.:0.);vec2 hip=vec2(1.015,-.17),ankle=pedal+vec2(.05,-.045),delta=ankle-hip;
      float d=length(delta);vec2 link=delta/d;float span=clamp((.415*.415-.432*.432+d*d)/(2.*d),0.,.415);
      vec2 knee=hip+span*link+vec2(link.y,-link.x)*sqrt(max(0.,.415*.415-span*span));
      if(k<4.5){
        vec2 a=k<3.5?hip:knee,b=k<3.5?knee:ankle,axis=normalize(b-a),side=vec2(-axis.y,axis.x);
        p.yz=mix(a,b,p.y)+side*p.z;n.yz=axis*n.y+side*n.z;
      }else p.yz+=ankle;
    }else if(j<14.){mat2 spin=wheelTurn(angle);p.yz=crank+spin*(p.yz-crank);n.yz=spin*n.yz;}
    else p.yz+=pedal;
  }`}
}
`+shader.vertexShader
        .replace('#include <color_vertex>',`#include <color_vertex>
          vColor.xyz=color*mix(vec3(1.),instanceColor,cycleDye<0.?-cycleDye-1.:cycleDye);riderLens=cycleLight;${far?'':'riderLocal=position;'}`)
        .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          vec3 riderPosition=position;riderPose(riderPosition,objectNormal);`)
        .replace('#include <begin_vertex>','vec3 transformed=riderPosition;');
      shader.fragmentShader='uniform float riderNight; varying float riderLens;\n'+(far?'':'varying vec3 riderLocal;\n')+shader.fragmentShader
        .replace('#include <opaque_fragment>',`${far?'':`if(riderLens<-.5){
          vec2 fabric=vec2(riderLocal.x+riderLocal.z,riderLocal.y)*610.;
          vec2 visibility=1.-smoothstep(vec2(.55),vec2(2.8),fwidth(fabric));
          outgoingLight*=1.+.038*dot(sin(fabric),visibility);
        }`}
          if(riderLens>2.5)outgoingLight+=riderNight*vec3(.12,.15,.13);
          else if(riderLens>.5)outgoingLight+=riderNight*(riderLens<1.5?vec3(1.1,1.26,1.3):vec3(1.4,.055,.034));
          #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey=()=>'futian-rider-20-'+Number(far)+'-'+Number(courier);
    return mat;
  }
  return {commuter,delivery,geometry,material};
})();
