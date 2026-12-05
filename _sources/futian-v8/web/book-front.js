// The north forecourt faces +Z. Geometry follows the two surveyed wall segments.
window.makeBookFront = function (parent) {
  const T=THREE;
  const group=new T.Group();
  group.name='中心书城 · 北馆夜读橱窗与雨廊';
  parent.add(group);
  const night={value:0},wall=x=>x<319.95?-49.15-(x-300.48)*.21/19.47:-49.36-(x-319.95)*.55/31.32;
  function point(x,y,out){return [x,y,wall(x)+out];}

  // One atlas for the printed covers, paper event posters and fascia lettering.
  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512;
  const c=atlas.getContext('2d');
  const sans='"PingFang SC","Microsoft YaHei",sans-serif',serif='"Songti SC","STSong",serif';
  function label(title,x,y,size,color,face,weight=600){
    c.font=weight+' '+size+'px '+face;c.fillStyle=color;c.fillText(title,x,y);
  }
  c.fillStyle='#142a2b';c.fillRect(0,0,1024,512);
  label('深圳书城',26,94,82,'#fff2c7',serif,800);
  label('中心城',380,86,38,'#e7d6a8',serif,700);
  c.fillStyle='#a48c62';c.fillRect(543,23,2,83);
  label('SHENZHEN',581,60,34,'#f1e6cc',sans,500);
  label('BOOK CITY',581,99,34,'#f1e6cc',sans,500);
  const titles=['夜的尺度','城与树','雨季手记','看见福田','海风','南方来信','建筑漫游','窗边'];
  const covers=['#455d70','#e0d7b2','#923f39','#294d48','#376f82','#d9ac67','#d7d4c7','#28504f'];
  const ink=['#ece3c5','#355647','#fff2cf','#d7d0ac','#d9e7d8','#713e33','#363d54','#ead7b1'];
  const cuts=[];
  for(let j=0;j<8;j++){
    const x=(j%4)*128,y=144+Math.floor(j/4)*176;
    cuts.push([x+1,y+1,126,174]);c.save();c.translate(x,y);
    c.fillStyle=covers[j];c.fillRect(0,0,128,176);
    c.strokeStyle=ink[j];c.lineWidth=j%2?1.8:3;
    for(let k=0;k<9;k++){
      c.beginPath();
      if(j%3===0){c.moveTo(0,142+k*3);c.bezierCurveTo(30,62+k*4,79,152-k*5,128,77+k*5);}
      else if(j%3===1){c.moveTo(13+k*9,148);c.lineTo(67+k*5,60+k*5);c.lineTo(112-k*6,147);}
      else{c.arc(87,141,12+k*6,Math.PI*1.06,Math.PI*1.92);}
      c.stroke();
    }
    label(titles[j],10,36,j===6?22:24,ink[j],serif,700);
    label('深 圳  ·  选 读',11,157,10,ink[j],sans);c.restore();
  }
  function poster(x,background,inkColor,title,sub,number){
    c.fillStyle=background;c.fillRect(x,145,246,350);
    label(number,x+16,188,18,inkColor,sans,500);
    c.save();c.beginPath();c.rect(x+12,218,222,165);c.clip();c.strokeStyle=inkColor;c.lineWidth=2.4;
    for(let j=0;j<18;j++){
      c.beginPath();c.moveTo(x-9,260+j*6);c.bezierCurveTo(x+82,178+j*4,x+156,393-j*5,x+261,301+j*4);c.stroke();
    }c.restore();
    label(title,x+13,423,48,inkColor,serif,800);label(sub,x+15,459,18,inkColor,sans);
  }
  poster(520,'#cc593e','#251f26','晚八点','深圳书城  ·  夜间阅读','20:00');
  poster(774,'#d2cbb0','#244d4e','南方来信','城市文学主题书选','文学 / 城市');
  const tex=new T.CanvasTexture(atlas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const parts={solid:[],print:[],glass:[]},colour=new T.Color();
  function quad(batch,points,tint,fill=0,rect){
    const col=colour.set(tint).toArray(),uv=rect?[
      [rect[0]/1024,1-(rect[1]+rect[3])/512],[(rect[0]+rect[2])/1024,1-(rect[1]+rect[3])/512],
      [(rect[0]+rect[2])/1024,1-rect[1]/512],[rect[0]/1024,1-rect[1]/512]]:null;
    batch.push({points,col,fill,uv});
  }
  function front(batch,x1,x2,y1,y2,z,tint,fill,rect){
    quad(batch,[point(x1,y1,z),point(x2,y1,z),point(x2,y2,z),point(x1,y2,z)],tint,fill,rect);
  }
  function box(x,y,z,w,h,d,tint,fill=0){
    const a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,j=y+h;
    const p=[point(a,y,e),point(b,y,e),point(b,j,e),point(a,j,e),point(a,y,f),point(b,y,f),point(b,j,f),point(a,j,f)];
    for(const ids of [[4,5,6,7],[1,0,3,2],[0,4,7,3],[5,1,2,6],[7,6,2,3],[0,1,5,4]])quad(parts.solid,ids.map(i=>p[i]),tint,fill);
  }
  // The books and display plinths sit behind a separate line of glazing.
  // Their real depth keeps the shop legible when walking along the windows.
  const edge=301.7,bayWidth=5.80;
  const spine=['#707e72','#b9aaa2','#c1a47b','#60848a','#ac7463','#c5c2a3','#677185','#b08253'];
  let seed=7291;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let bay=0;bay<8;bay++){
    const left=edge+bay*bayWidth,right=left+bayWidth,center=(left+right)/2,door=bay===3||bay===7;
    front(parts.solid,left,right,.06,4.2,.20,door?'#26322f':'#655641',.33);
    box(left,.05,1.42,.14,4.18,.18,'#566260',.23);
    box(center,3.85,1.4,bayWidth-.12,.065,.12,'#5b645e',.2);
    box(center,.13,1.41,bayWidth,.1,.16,'#7f8278',.21);
    if(door){
      for(const sign of [-1,1]){box(center+sign*.29,1.03,1.53,.029,.60,.055,'#cad0c6',.36);}
      box(center,.23,1.45,.07,3.49,.075,'#78817c',.23);
      if(bay===3)front(parts.print,left+.35,left+1.52,.65,2.32,.59,'#fff4de',.7,[522,147,241,345]);
    }else{
      for(let level=0;level<4;level++){
        const shelf=.56+level*.68;
        box(center,shelf-.055,.57,bayWidth-.37,.059,.58,'#a58767',.42);
        for(let i=0;i<26;i++){
          const bx=left+.30+i*.199,sz=.24+rand()*.22;
          // Row ends, small gaps and a few face-out titles break up the ranks.
          if((i+2*bay+level*5)%17===0)continue;
          const depth=.52+rand()*.06,w=.10+rand()*.07;
          box(bx,shelf,depth,w,sz,.24,spine[Math.floor(rand()*spine.length)],.58);
          if(i%3!==1)front(parts.solid,bx-w*.32,bx+w*.32,shelf+sz*.67,shelf+sz*.71,depth+.121,'#d6cbbb',.52);
          if((i+level)%5===0)front(parts.solid,bx-w*.49,bx+w*.49,shelf+sz*.15,shelf+sz*.28,depth+.121,'#435356',.40);
        }
      }
      box(center,.24,1.06,bayWidth-1.2,.37,.53,'#997852',.45);
      for(let j=0;j<4;j++){
        const xx=left+1.02+j*1.08,cover=cuts[(bay*3+j)%cuts.length];
        quad(parts.print,[point(xx,.625,1.21),point(xx+.31,.625,1.21),point(xx+.31,1.08,1.10),point(xx,1.08,1.10)],'#fff4de',.8,cover);
      }
      if(bay===0||bay===5){
        front(parts.print,left+.27,left+1.68,1.30,3.30,1.13,'#ffedcc',.82,bay===0?[522,147,241,345]:[776,147,241,345]);
      }
    }
    front(parts.glass,left+.10,right-.10,.24,3.83,1.44,'#ffffff');
  }
  box(edge+bayWidth*4,4.08,1.12,bayWidth*8,.59,1.73,'#253d3c',.31);
  // A cantilevered rain canopy leaves the performance circle and skating line open.
  for(let j=0;j<12;j++){
    const a=edge+j*3.88,b=a+3.81;
    quad(parts.solid,[point(a,5.49,.50),point(b,5.49,.50),point(b,4.92,8.26),point(a,4.92,8.26)],j%3?'#48585a':'#516267',.20);
    quad(parts.solid,[point(a,5.28,.45),point(a,4.76,8.28),point(a+.11,4.76,8.28),point(a+.11,5.28,.45)],'#96988c',.28);
    quad(parts.solid,[point(a,4.86,1.0),point(a,5.40,1.0),point(a,4.89,8.14),point(a,4.74,8.14)],'#626f6e',.22);
    if(j%2===1)box(a+1.49,4.77,7.15,2.67,.035,.067,'#ffe3b7',.98);
  }
  box(edge+23.24,4.76,8.27,46.55,.20,.21,'#465451',.28);
  // Shallow fascia at the building line, distinct from the thin gutter lip.
  box(316.9,5.65,.40,22.6,2.85,.43,'#203c3b',.32);
  front(parts.print,306.2,327.6,5.87,8.32,.648,'#ffffff',.90,[0,0,1024,126]);
  // Low-light joints and damp paving on the dry side of the drainage channel.
  const dryMat=new T.MeshStandardMaterial({color:0x8b887a,roughness:.72,metalness:.1});
  dryMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 apron;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\napron=position;');
    shader.fragmentShader='varying vec3 apron;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 grid=apron.xz/vec2(1.26,.64);grid.x+=.5*mod(floor(grid.y),2.);
      vec2 stepSize=max(fwidth(grid),vec2(.005)),edgeDist=abs(fract(grid+.5)-.5);
      float joint=1.-min(smoothstep(.007-stepSize,.007+stepSize,edgeDist).x,smoothstep(.011-stepSize,.011+stepSize,edgeDist).y);
      float grit=fract(sin(dot(floor(grid),vec2(9.3,47.1)))*5347.);
      diffuseColor.rgb*=mix(.91+grit*.14,.43,joint);`);
  };
  const groundPoints=[point(edge-.65,.016,.12),point(edge-.65,.016,8.1),point(edge+47.0,.016,8.1),point(edge+47.0,.016,.12)];
  function slab(points,mat){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
    const mesh=new T.Mesh(g,mat);parent.add(mesh);return mesh;
  }
  slab(groundPoints,dryMat).name='北馆 · 檐下防滑砖';
  const apron=new T.MeshStandardMaterial({color:0x919287,roughness:.49});
  apron.userData.wetStone=true;
  slab([point(edge-.65,.016,8.1),point(edge-.65,.016,20.7),point(edge+47,.016,20.7),point(edge+47,.016,8.1)],apron).name='北馆 · 雨后花岗岩前场';
  box(edge+23.2,.017,8.12,47.24,.010,.19,'#333b39',.29);
  for(let j=0;j<158;j++)box(edge-.25+j*.298,.029,8.12,.065,.007,.18,'#77817e',.34);
  function batchMesh(data,mat,name){
    const p=[],color=[],fill=[],uv=[],index=[];
    for(const q of data){
      const a=p.length/3;
      q.points.forEach((v,n)=>{p.push(...v);color.push(...q.col);fill.push(q.fill);if(q.uv)uv.push(...q.uv[n]);});
      index.push(a,a+1,a+2,a,a+2,a+3);
    }
    const g=new T.BufferGeometry();
    for(const [key,val,len] of [['position',p,3],['color',color,3],['bookFill',fill,1],['uv',uv,2]])if(val.length)g.setAttribute(key,new T.Float32BufferAttribute(val,len));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);
    mesh.name=name;group.add(mesh);return mesh;
  }
  const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.14,side:T.DoubleSide});
  shell.onBeforeCompile=shader=>{
    shader.uniforms.windowNight=night;
    shader.vertexShader='attribute float bookFill;varying float bookShelfFlux;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbookShelfFlux=bookFill;');
    shader.fragmentShader='uniform float windowNight;varying float bookShelfFlux;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=windowNight*bookShelfFlux*bookShelfFlux*vColor.rgb*vec3(1.08,.86,.61);');
  };
  const printed=new T.MeshBasicMaterial({map:tex,vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const glazed=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 p;void main(){vec3 eye=normalize(cameraPosition-p);
      float f=pow(1.-clamp(eye.z,0.,1.),3.);float strip=smoothstep(.975,1.,sin(eye.x*17.+p.y*.6));
      gl_FragColor=vec4(mix(vec3(.08,.14,.16),vec3(.26,.37,.42),strip),.037+.24*f+.035*strip);
      #include <colorspace_fragment>
    }`});
  const frame=batchMesh(parts.solid,shell,'书城北馆 · 展柜、悬挑廊与排水槽');
  frame.userData.streetLamps=[307,318,330,342].map(x=>({x,y:4.82,z:wall(x)+6.8,dx:0,dz:1,color:'#ffe2b5'}));
  batchMesh(parts.print,printed,'书城北馆 · 夜读选书与书城铭牌');
  batchMesh(parts.glass,glazed,'书城北馆 · 玻璃橱窗');
  // Wind-driven rain drips from a few gutter joints. Each impact starts
  // a ripple at the same instant and position on the wet side of the channel.
  const drops=[],corners=[],seeds=[],ids=[],clock={value:0};
  for(const [i,x] of [305.58,317.22,332.74,344.38].entries()){
    for(const ring of [0,1]){
      const base=drops.length/3;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        drops.push(...point(x,.043,8.37));corners.push(u,v);seeds.push(i*.269,ring);
      }
      ids.push(base,base+1,base+2,base,base+2,base+3);
    }
  }
  const dripGeo=new T.BufferGeometry();
  dripGeo.setAttribute('position',new T.Float32BufferAttribute(drops,3));dripGeo.setAttribute('corner',new T.Float32BufferAttribute(corners,2));
  dripGeo.setAttribute('drip',new T.Float32BufferAttribute(seeds,2));dripGeo.setIndex(ids);
  const runoff=new T.Mesh(dripGeo,new T.ShaderMaterial({uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec2 corner,drip;uniform float clock;varying vec2 uvDrop;varying float phase,ripple;
      void main(){
        float p=fract(clock*(.64+drip.x*.15)+drip.x);
        phase=p;ripple=drip.y;uvDrop=corner;vec3 loc=position;
        if(ripple>.5){float radius=.035+.24*p;loc.xz+=radius*corner;}
        else{loc.x+=corner.x*.009;loc.y+=4.72*(1.-p*p)+corner.y*(.017+.05*p);}
        gl_Position=projectionMatrix*modelViewMatrix*vec4(loc,1.);
      }`,
    fragmentShader:`varying vec2 uvDrop;varying float phase,ripple;
      void main(){float edge=length(uvDrop);
        float a=ripple>.5?(1.-smoothstep(.04,.17+fwidth(edge),abs(edge-.76)))*pow(1.-phase,2.):
          (1.-smoothstep(.32,1.,abs(uvDrop.x)))*(1.-abs(uvDrop.y));
        gl_FragColor=vec4(.37,.47,.50,.38*a);
        #include <colorspace_fragment>
      }`}));
  runoff.name='书城檐沟 · 滴水与落点涟漪';runoff.frustumCulled=false;group.add(runoff);
  return {
    setNight(on){night.value=+on;printed.color.setScalar(on?.77:.86);},
    update(cam,t){const dx=cam.position.x-325,dz=cam.position.z+44,r2=dx*dx+dz*dz+cam.position.y**2;
      group.visible=r2<340*340;runoff.visible=night.value>.5&&r2<65*65;clock.value=t;},
    solids:[[edge-.12,edge+bayWidth*8+.12,-49.91,-47.55,0,4.38],
      [edge,edge+46.55,-49.5,-40.86,4.73,5.5]]
  };
};
