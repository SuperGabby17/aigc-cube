/* Fictional night-only media, mounted on surveyed building perimeters. */
(() => {
  'use strict';
  const T=window.THREE, TAU=Math.PI*2;
  const font='"PingFang SC","Microsoft YaHei",sans-serif';
  const boards=[
    {id:'way/617162834',wall:'way/617162833',title:'今夜有花',line:'夜间花房',index:'01',color:'#fa615d',dark:'#34151d',light:'#ffe3c4',theme:0,width:24.8,height:6.8,y:24,facing:[.79,.61]},
    {id:'way/270044916',title:'听海电台',line:'雨中夜航',index:'02',color:'#4fcec8',dark:'#10363f',light:'#c8f2da',theme:1,width:22.6,height:4.6,y:8.6,facing:[.70,.71]},
    {id:'way/160902163',title:'早安面包',line:'清晨出炉',index:'03',color:'#d29b62',dark:'#422f2c',light:'#f1d4a8',theme:2,width:17.4,height:4.8,y:18.5,facing:[.86,.51]},
    {id:'way/270044905',title:'折光',line:'眼镜研究所',color:'#66cecf',dark:'#10313b',light:'#ddffee',theme:3,width:8.0,height:22.4,y:25.2,facing:[1,0],layout:'portrait',fraction:.51},
    {id:'way/270044907',title:'手冲咖啡',line:'南街咖啡',color:'#e39360',dark:'#432823',light:'#fbe9c2',theme:4,width:22.2,height:4.5,y:7.9,facing:[1,.5]},
    {id:'way/269895567',title:'入夜书局',line:'夜间阅读',color:'#83cad9',dark:'#183342',light:'#e6ead1',theme:5,width:25.3,height:5.8,y:9.0,facing:[1,.45]},
    {id:'way/269895572',title:'晚场电影',line:'街角放映室',color:'#dc6c8d',dark:'#342032',light:'#f8d9bc',theme:6,width:24.8,height:7.4,y:10.1,facing:[.9,.7]},
    {id:'way/617162834',wall:'way/617162833',title:'听见',line:'城市声场',color:'#d76484',dark:'#352438',light:'#ffd5b3',theme:7,width:8.6,height:25.0,y:74,facing:[0,1],layout:'portrait',fraction:.22},
    {id:'way/270044905',title:'南方设计周',line:'福田展讯',color:'#c77e65',dark:'#281f28',light:'#ffddbf',theme:8,width:38.2,height:2.7,y:10.1,facing:[0,1],layout:'ticker',fraction:.52}
  ];

  function portrait(b){
    const a=document.createElement('canvas');a.width=256;a.height=640;
    const c=a.getContext('2d',{alpha:false});
    const g=c.createLinearGradient(0,0,240,640);g.addColorStop(0,b.dark);g.addColorStop(.62,b.dark);g.addColorStop(1,b.color);
    c.fillStyle=g;c.fillRect(0,0,256,640);
    c.strokeStyle=b.color;c.lineWidth=1;c.strokeRect(8,8,240,624);
    c.fillStyle=b.light;c.font='bold 15px '+font;c.fillText(b.theme===3?'光学镜片':'夜间广播',22,38);
    c.font='800 82px '+font;c.fillText(b.title,18,130,213);
    c.fillStyle=b.color;c.font='500 20px '+font;c.fillText(b.line,24,164,206);
    c.save();c.translate(128,380);
    if(b.theme===3){
      // The tilted glass lens is drawn in its own zone so its focus can rack in the shader.
      c.rotate(-.31);
      const lens=c.createRadialGradient(-12,-14,4,0,0,109);
      lens.addColorStop(0,'#dfedcb');lens.addColorStop(.24,'#72bcaf');lens.addColorStop(.47,'#31636a');lens.addColorStop(.53,'#d9ebc0');lens.addColorStop(.59,'#538792');lens.addColorStop(.87,'#213c52');lens.addColorStop(1,'#95cab6');
      c.fillStyle=lens;c.beginPath();c.ellipse(0,0,90,103,0,0,TAU);c.fill();
      for(let i=0;i<8;i++){const r=64+i*5;c.strokeStyle=i%2?'#c2f3d8':'#30677b';c.lineWidth=i%2?.9:1.5;c.beginPath();c.ellipse(0,0,r*.85,r,0,0,TAU);c.stroke();}
      c.strokeStyle='#f2ffe3';c.lineWidth=3;c.beginPath();c.ellipse(-4,-3,66,73,.08,3.67,4.92);c.stroke();
      c.fillStyle='#f5f3cd';c.fillRect(-2,-114,4,12);c.fillRect(-2,102,4,12);
    }else{
      for(let i=0;i<36;i++){const radius=13+i*2.8,t=i/35;
        c.lineWidth=i%5===0?2:1;c.strokeStyle=i%3===0?'#f0a6a2':'#bf5f83';
        c.beginPath();c.ellipse(0,0,radius,radius*.89,-t*.12-0.21,t*.7,TAU-.06+t*.7);c.stroke();
      }
      c.fillStyle='#f5c197';c.beginPath();c.arc(0,0,16,0,TAU);c.fill();c.fillStyle=b.dark;c.fillRect(-2,-2,4,4);
    }
    c.restore();
    c.fillStyle=b.dark;c.fillRect(16,559,224,60);c.fillStyle=b.light;c.font='bold 24px '+font;c.fillText(b.theme===3?'视界试验场':'听城市呼吸',29,598);
    return a;
  }
  function artwork(b){
    if(b.layout==='portrait')return portrait(b);
    const a=document.createElement('canvas');a.width=896;a.height=232;
    const c=a.getContext('2d',{alpha:false}),w=a.width,h=a.height;
    const sky=c.createLinearGradient(0,0,w,h);sky.addColorStop(0,b.dark);sky.addColorStop(.55,b.dark);sky.addColorStop(1,b.color);
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.save();c.beginPath();c.rect(w*.55,0,w*.45,h);c.clip();
    if(b.theme===0){
      // An illustrated camellia, expanded from a small fan of veined petals.
      const cx=w*.807,cy=h*.52;
      for(let ring=2;ring>=0;ring--){
        const n=[6,9,11][ring],radius=[31,59,86][ring];
        for(let i=0;i<n;i++){
          c.save();c.translate(cx,cy);c.rotate(i*TAU/n+ring*.39);
          const r=radius*(1+.07*Math.sin(i*17.9)),grad=c.createLinearGradient(0,0,0,-r*1.3);
          grad.addColorStop(0,'#6c282b');grad.addColorStop(.53,ring===0?'#e77965':'#cd5952');grad.addColorStop(1,'#ffab83');
          c.fillStyle=grad;c.strokeStyle='#efa18c';c.lineWidth=.9;
          c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-r*.46,-r*.42,-r*.48,-r*.91,-r*.14,-r*1.18);c.bezierCurveTo(r*.28,-r*1.27,r*.50,-r*.72,3,0);c.fill();c.stroke();
          c.beginPath();c.moveTo(1,-r*.2);c.bezierCurveTo(-r*.04,-r*.51,r*.07,-r*.78,-r*.11,-r*1.06);c.stroke();c.restore();
        }
      }
      c.fillStyle='#ffd48a';
      for(let i=0;i<33;i++){const phi=i*2.4,rr=Math.sqrt(i)*2.13;c.fillRect(cx+Math.cos(phi)*rr,cy+Math.sin(phi)*rr,1.9,2.7);}
    }else if(b.theme===1){
      c.save();c.translate(734,105);c.rotate(-.27);c.scale(1,.87);
      for(let i=29;i>0;i--){const r=19+i*3.65;
        c.strokeStyle=i%4===0?'#b9ede1':i%3===0?'#83dad7':'#528189';
        c.lineWidth=i%4===0?1.65:.8;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();}
      c.fillStyle='#a6decc';c.beginPath();c.arc(0,0,30,0,TAU);c.fill();c.fillStyle='#20434c';c.beginPath();c.arc(0,0,8,0,TAU);c.fill();c.restore();
      c.fillStyle='#a7e6db';for(let i=0;i<38;i++)c.fillRect(550+i*8,204-Math.sin(i*.38)*3,2,i%5===0?7:3);
    }else if(b.theme===2){
      c.save();c.translate(726,119);c.rotate(-.23);
      const grad=c.createLinearGradient(0,-60,0,63);grad.addColorStop(0,'#f9db9b');grad.addColorStop(.45,'#d9a566');grad.addColorStop(.9,'#af7345');grad.addColorStop(1,'#784935');
      c.fillStyle=grad;c.beginPath();c.moveTo(-122,29);c.bezierCurveTo(-124,-7,-87,-48,-21,-52);c.bezierCurveTo(40,-66,117,-24,123,8);
      c.bezierCurveTo(128,49,56,66,-39,57);c.bezierCurveTo(-92,51,-119,44,-122,29);c.fill();
      for(let k=0;k<5;k++){const x=-75+k*33;c.fillStyle='#f6d994';c.beginPath();c.moveTo(x-8,-32);c.bezierCurveTo(x+10,-33,x+29,-15,x+26,11);c.bezierCurveTo(x+18,-9,x+6,-19,x-8,-21);c.fill();}
      c.fillStyle='#f8deae';for(let i=0;i<83;i++){const x=Math.sin(i*71.7)*102,y=Math.cos(i*91.1)*33;if(x*x/11500+y*y/1600<1)c.fillRect(x,y,1.5,1);}
      c.restore();
    }else if(b.theme===4){
      c.save();c.translate(724,130);
      const mug=c.createLinearGradient(-95,-57,92,46);
      mug.addColorStop(0,'#876653');mug.addColorStop(.17,'#f3d6af');mug.addColorStop(.44,'#d7ad88');mug.addColorStop(.80,'#94634f');mug.addColorStop(1,'#5d4040');
      c.strokeStyle='#e7c9a6';c.lineWidth=13;c.beginPath();c.ellipse(77,-6,30,26,0,0,TAU);c.stroke();
      c.fillStyle=mug;c.beginPath();c.moveTo(-80,-42);c.bezierCurveTo(-78,18,-63,68,2,73);c.bezierCurveTo(62,68,76,30,79,-42);c.fill();
      c.fillStyle='#fae2be';c.beginPath();c.ellipse(0,-42,80,23,0,0,TAU);c.fill();c.fillStyle='#83503a';c.beginPath();c.ellipse(0,-42,72,16,0,0,TAU);c.fill();
      for(let i=0;i<6;i++){c.strokeStyle='#f0ce97';c.lineWidth=1.8;c.beginPath();c.ellipse(-2,-42,i*5+3,i*1.6+1,0,.1,5.85);c.stroke();}
      c.restore();
    }else if(b.theme===5){
      c.save();c.translate(714,130);c.rotate(-.20);
      for(let i=0;i<5;i++){let x=i*.9,y=42-i*10;
        c.fillStyle=i%2?'#497070':'#beab91';c.beginPath();c.moveTo(x-90,y-13);c.lineTo(x+32,y-48);c.lineTo(x+110,y-22);c.lineTo(x-8,y+18);c.closePath();c.fill();
        c.fillStyle=i%2?'#b9afa0':'#c5cdad';c.beginPath();c.moveTo(x-90,y-13);c.lineTo(x-8,y+18);c.lineTo(x-9,y+25);c.lineTo(x-91,y-6);c.closePath();c.fill();
      }
      c.strokeStyle='#e0ddba';c.lineWidth=1.3;for(let i=0;i<8;i++){c.beginPath();c.moveTo(-70+i*11,-36-i*3);c.lineTo(-26+i*11,-19-i*3);c.stroke();}c.restore();
    }else if(b.theme===6){
      c.save();c.translate(719,121);c.rotate(-.18);
      const halo=c.createRadialGradient(0,0,8,0,0,94);halo.addColorStop(0,'#fbd1a6');halo.addColorStop(.55,'#d57679');halo.addColorStop(.82,'#864360');halo.addColorStop(1,'#372336');c.fillStyle=halo;c.beginPath();c.arc(0,0,92,0,TAU);c.fill();
      for(let i=0;i<16;i++){const y=-70+i*9;c.strokeStyle=i%4?'#623650':'#e5bc9f';c.lineWidth=i%4?1:2.2;c.beginPath();c.moveTo(-89,y);c.lineTo(89,y);c.stroke();}
      c.fillStyle='#372d43';c.beginPath();c.moveTo(-117,71);c.lineTo(-31,3);c.lineTo(2,38);c.lineTo(53,-17);c.lineTo(113,78);c.closePath();c.fill();c.restore();
    }
    c.restore();
    if(b.layout==='ticker'){
      c.fillStyle=b.color;c.fillRect(0,0,w,h);
      c.fillStyle=b.dark;c.font='800 102px '+font;c.fillText('南方设计周',18,159,326);
      c.font='700 69px '+font;c.fillText('展览开放中',438,147,277);
      for(let i=0;i<3;i++){const x=774+i*32;c.beginPath();c.moveTo(x,72);c.lineTo(x+24,111);c.lineTo(x,150);c.strokeStyle=b.dark;c.lineWidth=8;c.stroke();}
      return a;
    }
    c.fillStyle=b.color;c.fillRect(34,36,39,3);
    c.fillStyle=b.light;c.font='600 21px '+font;c.fillText(b.line,33,70);
    c.font='800 88px '+font;c.fillText(b.title,28,166,454);
    c.fillStyle=b.color;c.fillRect(35,191,88,3);
    for(let i=0;i<5;i++)c.fillRect(135+i*9,191,3,3);
    return a;
  }

  function unit(x,z){const n=Math.hypot(x,z)||1;return [x/n,z/n];}
  function length(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  function trimmedCorner(outer,width,facing){
    let ring=outer.slice();
    if(length(ring[0],ring[ring.length-1])<.05)ring.pop();
    let area=0;
    for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];area+=a[0]*b[1]-b[0]*a[1];}
    if(area>0)ring.reverse();
    const head=width*.73,tail=width-head;
    let best;
    for(let i=0;i<ring.length;i++){
      const prev=ring[(i+ring.length-1)%ring.length],p=ring[i],next=ring[(i+1)%ring.length];
      if(length(prev,p)<head+1||length(p,next)<tail+1)continue;
      const f=unit(p[0]-prev[0],p[1]-prev[1]),g=unit(next[0]-p[0],next[1]-p[1]),bend=f[0]*g[1]-f[1]*g[0];
      if(bend>-.45)continue;
      const a=[-f[1],f[0]],b=[-g[1],g[0]],n=unit(a[0]+b[0],a[1]+b[1]),score=n[0]*facing[0]+n[1]*facing[1];
      if(!best||score>best.score)best={p,a,b,f,g,score};
    }
    if(!best)return null;
    const {p,a,b,f,g}=best,r=.47;
    const c=[p[0]+a[0]*r,p[1]+a[1]*r],d=[p[0]+b[0]*r,p[1]+b[1]*r];
    const pts=[[c[0]-f[0]*head,c[1]-f[1]*head],c];
    for(let i=1;i<7;i++){
      const t=i/7,v=unit((1-t)*a[0]+t*b[0],(1-t)*a[1]+t*b[1]);
      pts.push([p[0]+v[0]*r,p[1]+v[1]*r]);
    }
    pts.push(d,[d[0]+g[0]*tail,d[1]+g[1]*tail]);return pts;
  }
  function flatPanel(outer,b){
    const ring=outer.slice();if(length(ring[0],ring.at(-1))<.05)ring.pop();
    const area=ring.reduce((v,a,i)=>{const e=ring[(i+1)%ring.length];return v+a[0]*e[1]-e[0]*a[1];},0);
    if(area>0)ring.reverse();
    let score=-Infinity,best=null;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],e=ring[(i+1)%ring.length],d=length(a,e);if(d<b.width+.7)continue;
      const u=unit(e[0]-a[0],e[1]-a[1]),n=[-u[1],u[0]];
      const s=n[0]*b.facing[0]+n[1]*b.facing[1];if(s<=score)continue;
      const center=Math.max(b.width/2+.3,Math.min(d-b.width/2-.3,(b.fraction||.5)*d));
      best=[center-b.width*.5,center+b.width*.5].map(k=>[a[0]+u[0]*k+n[0]*.6,a[1]+u[1]*k+n[1]*.6]);score=s;
    }
    return best;
  }
  // The static art for all nine displays shares a single atlas. All media motion happens in the sampler.
  function posterAtlas(entries){
    const cvs=document.createElement('canvas');cvs.width=2048;cvs.height=1024;const ctx=cvs.getContext('2d',{alpha:false});
    let wide=0,tall=0;ctx.fillStyle='#161e22';ctx.fillRect(0,0,cvs.width,cvs.height);
    for(const entry of entries){
      const portrait=entry.b.layout==='portrait',img=artwork(entry.b);
      const x=portrait?tall++*256:(wide%4)*512,y=portrait?512:Math.floor(wide++/4)*256;
      const w=portrait?256:512,h=portrait?512:256;
      ctx.drawImage(img,x,y,w,h);const pad=2;
      entry.tile=[(x+pad)/2048,1-(y+h-pad)/1024,(w-2*pad)/2048,(h-2*pad)/1024];
    }
    const texture=new T.CanvasTexture(cvs);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;return texture;
  }
  function screenBank(entries,clock){
    const map=posterAtlas(entries),pos=[],uv=[],tiles=[],themes=[],accents=[],idx=[],housing=[];
    function quad(a,b,c,d){housing.push(...a,...b,...d,...b,...c,...d);}
    for(const {b,path,tile} of entries){
      const bottom=b.y-b.height*.5,top=b.y+b.height*.5,start=pos.length/3,acc=[0],shade=new T.Color(b.color);
      for(let i=1;i<path.length;i++)acc.push(acc[i-1]+length(path[i-1],path[i]));
      for(let i=0;i<path.length;i++){
        const [x,z]=path[i],u=acc[i]/acc.at(-1);
        pos.push(x,bottom,z,x,top,z);uv.push(u,0,u,1);tiles.push(...tile,...tile);themes.push(b.theme,b.theme);accents.push(shade.r,shade.g,shade.b,shade.r,shade.g,shade.b);
        if(!i)continue;const j=start+i*2;idx.push(j-2,j,j-1,j-1,j,j+1);
        const [px,pz]=path[i-1],dx=x-px,dz=z-pz,n=unit(-dz,dx),back=.41;
        for(const y of [top,bottom]){
          const edge=y===top?.14:-.14;
          quad([px,y+edge,pz],[x,y+edge,z],[x-n[0]*back,y+edge,z-n[1]*back],[px-n[0]*back,y+edge,pz-n[1]*back]);
          quad([px,y,pz],[x,y,z],[x,y+edge,z],[px,y+edge,pz]);
        }
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,buffer,size] of [['position',pos,3],['uv',uv,2],['atlasRect',tiles,4],['theme',themes,1],['accent',accents,3]])g.setAttribute(key,new T.Float32BufferAttribute(buffer,size));
    g.setIndex(idx);g.computeBoundingSphere();
    const material=new T.ShaderMaterial({uniforms:{poster:{value:map},clock},vertexShader:`
      attribute vec4 atlasRect;attribute vec3 accent;attribute float theme;
      varying vec4 rect;varying vec2 st;varying vec3 ink;varying float mode,dist;
      void main(){rect=atlasRect;st=uv;ink=accent;mode=theme;vec4 mv=modelViewMatrix*vec4(position,1.);dist=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`
      uniform sampler2D poster;uniform float clock;varying vec4 rect;varying vec2 st;varying vec3 ink;varying float mode,dist;
      mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
      float band(float a,float b,float x){return smoothstep(a,a+.018,x)*(1.-smoothstep(b-.018,b,x));}
      void main(){
        vec2 p=st;float t=clock*.68+mode*1.37,fx=0.;
        if(mode>7.5){
          p.x=fract(st.x+mod(t*.082,1.)); // Exhibition text travels along the base of the facade.
        }else if(abs(mode-3.)<.2||abs(mode-7.)<.2){
          vec2 k=(st-vec2(.5,.40625))*vec2(1.,2.5);float mask=band(.175,.65,st.y);
          if(mode<5.){
            float focus=1.+.097*sin(t*1.38);k=turn(.17*sin(t*.68))*k/focus;
            float radius=.14+.27*fract(t*.26);fx=.2*exp(-abs(length(k)-radius)*65.)*mask;
          }else{
            k=turn(t*.82)*k;float arm=atan(k.y,k.x)+3.14159;
            fx=.16*pow(.5+.5*cos(arm*2.-t*1.9),12.)*band(.15,.40,length(k))*mask;
          }
          p=mix(st,vec2(.5,.40625)+k/vec2(1.,2.5),mask);
        }else{
          vec2 center=vec2(.809,.48),k=(st-center)*vec2(3.86,1.);
          float mask=band(.56,.985,st.x)*band(.04,.96,st.y);
          if(mode<.5){k=turn(.16*sin(t*.58))*k/(1.+.065*sin(t*1.55));}
          else if(mode<1.5){k=turn(t*.54)*k;fx=.15*exp(-abs(length(k)-fract(t*.31)*.52)*46.)*mask;}
          else if(abs(mode-4.)<.1){
            vec2 steam=st-vec2(.81,.71);float rise=fract(t*.43);
            fx=.13*exp(-abs(steam.x-sin(steam.y*21.-t*2.7)*.009)*95.)*band(.0,.22,steam.y)*(.55+.45*cos(steam.y*30.-rise*6.283));
            k.y-=.007*sin(t*.73);
          }else if(abs(mode-5.)<.1){k=turn(.065*sin(t*.74))*k;k.y-=.033*sin(t*1.2);}
          else if(abs(mode-6.)<.1){k.y-=.045*cos(t*.64);fx=.16*exp(-abs(st.y-fract(t*.14)) * 25.)*mask;}
          else{k+=vec2(.035*cos(t*.65),.024*sin(t*.88));}
          p=mix(st,center+k/vec2(3.86,1.),mask);
        }
        vec3 rgb=texture2D(poster,rect.xy+rect.zw*clamp(p,vec2(.001),vec2(.999))).rgb*.88+ink*fx;
        float nearMask=1.-smoothstep(35.,95.,dist);
        float led=.97+.03*cos(st.y*630.)*nearMask;
        float bezel=min(min(st.x,1.-st.x)*2.,min(st.y,1.-st.y));
        float level=max(rgb.r,max(rgb.g,rgb.b));
        rgb*=mix(.48,1.23,smoothstep(.025,.55,level))*led*mix(.35,1.,smoothstep(.0,.008,bezel));
        rgb=mix(rgb,vec3(.006,.014,.023),min(.46,dist*.00018));
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`});
    const screens=new T.Mesh(g,material);screens.name='九面街区媒体 · 合并屏面';
    const frame=new T.BufferGeometry();frame.setAttribute('position',new T.Float32BufferAttribute(housing,3));frame.computeVertexNormals();
    const trim=new T.Mesh(frame,new T.MeshStandardMaterial({side:T.DoubleSide,color:0x41505a,roughness:.35,metalness:.62}));trim.name='铝制包边与灯箱进深';
    return [screens,trim];
  }
  function mainHousing(parent,mesh,board){
    const g=new T.Group();g.position.copy(mesh.position);g.rotation.copy(mesh.rotation);parent.add(g);
    const w=board.width,h=board.height;
    const shell=new T.Shape();shell.moveTo(-w/2-.24,-h/2-.28);shell.lineTo(w/2+.24,-h/2-.28);shell.lineTo(w/2+.24,h/2+.22);shell.lineTo(-w/2-.24,h/2+.22);shell.closePath();
    const hole=new T.Path();hole.moveTo(-w/2,-h/2);hole.lineTo(-w/2,h/2);hole.lineTo(w/2,h/2);hole.lineTo(w/2,-h/2);hole.closePath();shell.holes.push(hole);
    const frame=new T.Mesh(new T.ShapeGeometry(shell),new T.MeshStandardMaterial({color:0x393c40,metalness:.65,roughness:.37}));
    frame.position.z=.012;g.add(frame);
    const halo=new T.Mesh(new T.PlaneGeometry(w+8,h+8),new T.ShaderMaterial({
      uniforms:{aspect:{value:new T.Vector2(w,h)}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform vec2 aspect;varying vec2 st;void main(){
        vec2 d=abs((st-.5)*(aspect+8.))-aspect*.5;float edge=max(d.x,d.y);
        float radius=length(max(d,vec2(0.)));
        // The lip shields the backing. A broader, faint blue return and a
        // short tight penumbra graze the glass immediately outside the case.
        float spill=(.56*exp(-2.5*radius)+.44*exp(-.67*radius))*
             smoothstep(-.12,.16,edge)*(1.-smoothstep(2.8,3.95,radius));
        float imageWhite=smoothstep(.2,.72,st.y)*(1.-smoothstep(.56,.89,st.x));
        vec3 hue=mix(vec3(.016,.18,.94),vec3(.115,.39,.81),imageWhite);
        gl_FragColor=vec4(hue,.61*spill);
        #include <colorspace_fragment>
      }`}));
    halo.position.z=-.145;g.add(halo);
    mesh.material.toneMapped=false;
  }
  window.makeCityAds=function(scene,geo,mainAdMesh,board){
    const group=new T.Group();group.name='夜间虚构楼宇媒体';scene.add(group);
    const clock={value:0},targets=mainAdMesh?[mainAdMesh]:[];
    if(mainAdMesh&&board){
      mainHousing(group,mainAdMesh,board);const p=mainAdMesh.position,n=board.normal;
      mainAdMesh.userData.groundEmitter={x:p.x,z:p.z,y:p.y,dx:n[0],dz:n[2],color:'#63abff',width:board.width,height:board.height,mainScreen:true};
    }
    const maxArea=(board?.width||36)*(board?.height||17)/3;
    const entries=[];
    for(const b of boards){
      const building=geo.buildings.find(it=>it.id===b.id);
      if(!building||b.y+b.height/2>building.height||b.width*b.height>maxArea)continue;
      const wall=b.wall?geo.parts.find(part=>part.id===b.wall):building;if(!wall)continue;
      let path=b.layout?flatPanel(wall.outer,b):trimmedCorner(wall.outer,b.width,b.facing);
      if(!path)path=flatPanel(wall.outer,b);if(!path)continue;
      const layout=window.FutianLayout,center=layout?.center(building),scale=layout?.buildingFactor(building)||1;
      if(center&&scale!==1)path=path.map(([x,z])=>[center[0]+(x-center[0])*scale,center[1]+(z-center[1])*scale]);
      entries.push({b,path});
      const a=path[0],e=path[1],n=unit(a[1]-e[1],e[0]-a[0]),anchor=new T.Object3D();
      anchor.position.set((a[0]+e[0])*.5,b.y,(a[1]+e[1])*.5);anchor.name=b.title+' · '+(building.name||'金田路街廊');
      anchor.userData={fictional:true,footprintId:b.id,screenArea:b.width*b.height,groundEmitter:{x:anchor.position.x,z:anchor.position.z,y:b.y,dx:n[0],dz:n[1],color:b.color,width:b.width*scale,height:b.height}};
      group.add(anchor);
    }
    group.add(...screenBank(entries,clock));
    return {targets,count:entries.length+targets.length,setNight(on){group.visible=Boolean(on);if(mainAdMesh)mainAdMesh.visible=Boolean(on);},update(t){if(group.visible&&Number.isFinite(t))clock.value=t;}};
  };
})();
