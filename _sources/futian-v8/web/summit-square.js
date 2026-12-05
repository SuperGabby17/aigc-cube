// The mapped summit terraces and monument point set the plaza's bounds.
// The plan between surveyed edges, planting, handrails and luminaires are reconstructed.
(() => {
  'use strict';
  const T=THREE,[sx,sz]=FutianPark.landscape.statue;
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const points=FutianPark.landscape.terraces.flat().map(([x,z])=>[x-sx,z-sz]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function chain(points){const out=[];for(const p of points){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}out.pop();return out;}
  const bounds=[...chain(points),...chain(points.slice().reverse())];
  const contains=(x,z)=>bounds.every((a,i)=>cross(a,bounds[(i+1)%bounds.length],[x,z])>=0);
  const obstructions=[];
  const plan=window.FutianSummit={x:sx,z:sz,base:3.68,bounds,obstructions,upper:0,
    onPlaza(x,z){return contains(x-sx,z-sz);},
    onPlanting(x,z){const a=x-sx,b=z-sz;return (a/11.2)**2+(b/8.9)**2<1&&!(Math.abs(a)<1.78&&b< -2.6);},
    pavingHeight(x,z){
      const a=x-sx,b=z-sz;
      if(Math.abs(a)<1.88&&b>=-9.25&&b< -2.43)return plan.upper+.035+1.42*Math.min(1,Math.floor((b+9.25)/6.82*11)/10);
      return plan.upper+.035;
    },
    record:{name:'莲花山顶 · 邓小平铜像',verified:['铜像面向南方，高6米。花岗岩基座高3.68米，北侧设题词石墙。'],inferred:['铜像面部、风衣褶皱、广场铺石和夜间照明为参照实景的三维重建。'],sources:[
      {label:'深圳市政府 · 邓小平塑像',url:'https://www.sz.gov.cn/szstory/202303/content/post_10474783.html'},
      {label:'《深圳市地名志》· 莲花山公园',url:'https://pnr.sz.gov.cn/attachment/1/1285/1285348/10537364.pdf#page=111'}]}};
  class Batch{
    constructor(){this.pos=[];this.cols=[];this.idx=[];this.c=new T.Color();}
    face(points,tint){
      this.c.set(tint);const k=this.pos.length/3;
      for(const p of points){this.pos.push(...p);this.cols.push(this.c.r,this.c.g,this.c.b);}
      for(let i=1;i+1<points.length;i++)this.idx.push(k,k+i,k+i+1);
    }
    add(group,mat,name){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.cols,3));g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat);mesh.name=name;group.add(mesh);return mesh;
    }
  }
  function box(b,x,z,y,w,d,h,color){
    const a=x-w/2,c=x+w/2,e=z-d/2,f=z+d/2,t=y+h;
    b.face([[a,t,e],[a,t,f],[c,t,f],[c,t,e]],color);
    const r=[[a,e],[a,f],[c,f],[c,e]];
    for(let i=0;i<4;i++){const [x,z]=r[i],[u,v]=r[(i+1)%4];b.face([[x,y,z],[u,y,v],[u,t,v],[x,t,z]],color);}
  }
  function shaft(b,a,c,w,d,tint){
    const axis=new T.Vector3().subVectors(new T.Vector3(...c),new T.Vector3(...a)).normalize();
    const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.95?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(w*.5),v=new T.Vector3().crossVectors(axis,u).normalize().multiplyScalar(d*.5);
    const ends=[a,c].map(p=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>new T.Vector3(...p).addScaledVector(u,i).addScaledVector(v,j).toArray()));
    for(let i=0;i<4;i++){const j=(i+1)%4;b.face([ends[0][i],ends[1][i],ends[1][j],ends[0][j]],tint);}
  }
  function letters(group,lines,w,h,x,y,z,south){
    const canvas=document.createElement('canvas');canvas.width=lines.length===1?768:1024;canvas.height=lines.length===1?150:288;
    const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=(lines.length===1?'600 101':'600 75')+'px "Songti SC","Noto Serif CJK SC","SimSun",serif';
    ctx.shadowColor='rgba(32,29,24,.82)';ctx.shadowBlur=2;ctx.shadowOffsetY=1.4;ctx.fillStyle='#aa8744';
    lines.forEach((s,i)=>ctx.fillText(s,canvas.width/2,(i+.5)*canvas.height/lines.length,canvas.width-20));
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.15,depthWrite:false,toneMapped:false});
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.name=lines.join('');m.rotation.y=south?Math.PI:0;m.position.set(x,y,z);group.add(m);
  }
  window.makeSummitSquare=(mountain,upper,ground)=>{
    plan.upper=upper;plan.terrain=ground;obstructions.length=0;
    const group=new T.Group();group.name='莲花山顶 · 纪念广场';group.position.set(sx,upper,sz);mountain.add(group);
    const paving=new Batch(),stone=new Batch(),trees=new Batch(),lamps=new Batch();
    let seed=323619;const rand=()=>(seed=(1664525*seed+1013904223)>>>0)/4294967296;
    const twoPi=2*Math.PI,rectSolid=(x,z,w,d,lo,hi)=>obstructions.push({minX:sx+x-w/2,maxX:sx+x+w/2,minZ:sz+z-d/2,maxZ:sz+z+d/2,lo:upper+lo,hi:upper+hi});
    const tris=T.ShapeUtils.triangulateShape(bounds.map(p=>new T.Vector2(...p)),[]);
    for(const t of tris)paving.face(t.slice().reverse().map(i=>[bounds[i][0],.035,bounds[i][1]]),'#b1aba1');
    makeSummitSlope(group,plan,ground,stone,Batch);
    const carving=new Batch(),railing=buildSummitRailing(plan,stone,{box,shaft,ground,carving});
    const nightLevel={value:1};
    const tileMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.14,side:T.DoubleSide});
    tileMat.onBeforeCompile=s=>{
      s.uniforms.memorialNight=nightLevel;
      s.vertexShader='varying vec2 pavingPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npavingPoint=position.xz;');
      s.fragmentShader='uniform float memorialNight; varying vec2 pavingPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=pavingPoint,uv=p/vec2(1.18,.64);uv.x+=.5*mod(floor(uv.y),2.);
        vec2 dd=max(fwidth(uv),vec2(.0001));vec2 gap=(.5-abs(fract(uv)-.5))/dd;
        float joint=(1.-smoothstep(.20,1.05,min(gap.x,gap.y)))*(1.-smoothstep(.15,.8,max(dd.x,dd.y)));
        float block=fract(sin(dot(floor(uv),vec2(13.17,57.91)))*4231.937);
        float fleck=sin(p.x*143.7+p.y*16.3)*sin(p.y*174.9-p.x*41.3)*(1.-smoothstep(.001,.035,max(fwidth(p).x,fwidth(p).y)));
        float band=1.-smoothstep(.058,.13,abs(length(p*vec2(.94,1.)) - 16.35));
        diffuseColor.rgb*=.92+.10*block+.031*fleck-.19*joint-.28*band;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec2 pabs=abs(pavingPoint);
        float edgeLight=exp(-length((pabs-vec2(23.,18.))*vec2(.57,.36)));
        float baseLight=exp(-length((pabs-vec2(8.3,8.1))*vec2(.52,.43)));
        totalEmissiveRadiance+=memorialNight*vec3(.095,.073,.040)*(edgeLight+baseLight);`);
    };
    paving.add(group,tileMat,'山顶广场 · 花岗岩石缝与嵌带');
    // A planted berm rises to the pale granite pedestal. Leave a wedge open for the axial stairway.
    const ring=(r,a)=>[r[0]*Math.sin(a),r[1],r[2]*Math.cos(a)];
    const sections=[[11.25,.05,8.95],[11.24,.37,8.94],[10.94,.50,8.64],[10.81,.67,8.53],[9.63,.89,7.55],[6.35,1.38,4.62],[4.06,1.50,3.0]],tones=['#825f54','#574243','#633f47','#793c4b','#8a914b','#717b48'];
    for(let j=0;j+1<sections.length;j++)for(let i=0;i<96;i++){
      const a=i*twoPi/96,b=(i+1)*twoPi/96,mid=(a+b)/2;
      if(Math.cos(mid)<0&&Math.abs(Math.sin(mid)*sections[j+1][0])<1.88)continue;
      const c=new T.Color(tones[j]).multiplyScalar(.84+.25*rand());
      stone.face([ring(sections[j],a),ring(sections[j+1],a),ring(sections[j+1],b),ring(sections[j],b)],c);
    }
    stone.face(Array.from({length:72},(_,i)=>ring(sections.at(-1),i*twoPi/72)),'#7c824d');
    box(stone,0,0,1.47,7.38,5.65,.12,'#ab8880');
    for(let i=0;i<11;i++){
      const z=-9.25+(i+.5)*6.82/11,level=1.42*i/10+.035;
      box(stone,0,z,.018,3.8,6.82/11+.002,level-.018,i%3===0?'#b88d82':'#c39b8c');
    }
    box(stone,0,0,1.53,6.06,4.82,.21,'#a3a09a');box(stone,0,0,1.74,5.83,4.58,1.68,'#c5c0b7');
    box(stone,0,0,3.42,5.86,4.60,.16,'#cec9bc');box(stone,0,0,3.58,3.12,3.14,.10,'#646360');
    rectSolid(0,0,6.06,4.82,0,3.69);
    rectSolid(0,0,2.15,3.1,3.67,9.69);
    for(const x of [-1.92,1.92])box(stone,x,-2.292,1.76,.022,.009,1.63,'#817f7c');
    letters(group,['邓小平同志'],4.35,.76,0,2.65,-2.302,true);
    // The engraved screen stands north of the monument, with separate front and back inscriptions.
    const wz=15.9;box(stone,0,wz,.035,14.35,2.48,.26,'#a59c90');box(stone,0,wz,.295,13.05,1.16,4.02,'#bcafa1');box(stone,0,wz,4.315,13.12,1.24,.07,'#b1a79b');
    rectSolid(0,wz,14.35,2.48,0,4.385);
    letters(group,['我是中国人民的儿子。','我深情地爱着我的祖国和人民。'],10.9,1.78,0,2.34,wz-.59,true);
    letters(group,['深圳的发展和经验证明，','我们建立经济特区的政策是正确的。'],11.2,1.76,0,2.34,wz+.59,false);
    // Clustered small flowers at the stair, and clipped foliage around their stone edging.
    const petals=['#a43947','#b93445','#d35e6a','#cca14c','#d2bc82','#d29d93'];
    for(let i=0;i<1750;i++){
      const a=rand()*twoPi,r=.62+.366*Math.sqrt(rand()),x=r*10.85*Math.sin(a),z=r*8.50*Math.cos(a);
      if(z<0&&Math.abs(x)<2.08)continue;
      const y=.735+(1-r)*1.68,rad=.055+rand()*.052,flower=(r>.88&&z<2.5)||(Math.abs(x)<3.30&&z< -3.5);
      const tint=flower?petals[Math.floor(rand()*4)]:['#748342','#829351','#82924d','#67793f'][i%4];
      const n=flower?5:3;
      for(let j=0;j<n;j++){
        const angle=a+j*twoPi/n,dx=rad*Math.cos(angle),dz=rad*Math.sin(angle);
        trees.face([[x,y,z],[x+dx*.68-dz*.37,y+.026,z+dz*.68+dx*.37],[x+dx,y+.042,z+dz],[x+dx*.68+dz*.37,y+.029,z+dz*.68-dx*.37]],tint);
      }
    }
    const cypress=makeSummitCypresses(group,rand,(x,z,h)=>rectSolid(x,z,.75,.75,0,h*.82));
    for(const x of [-22.5,22.6])for(const z of [-14,2]){
      box(stone,x,z,.15,.7,3.52,.42,'#908b81');
      for(let k=0;k<4;k++)box(stone,x+(k-1.5)*.16,z,.57,.145,3.56,.075,'#887364');
      rectSolid(x,z,.76,3.60,0,.68);
    }
    for(const [x,z] of [[-8.3,-8.1],[8.3,-8.1],[-9.8,1.5],[9.8,1.5],[-4.5,13.8],[4.5,13.8],[-23,-18],[23,-18]]){
      const y=.045;box(stone,x,z,y,.57,.52,.18,'#4a5755');box(lamps,x,z,y+.19,.42,.31,.03,'#eed9a6');
    }
    const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.12,side:T.DoubleSide});
    finish.onBeforeCompile=shader=>{
      shader.uniforms.memorialNight=nightLevel;
      shader.vertexShader='varying vec3 summitPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsummitPoint=position;');
      shader.fragmentShader='uniform float memorialNight; varying vec3 summitPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=summitPoint;float granite=sin(dot(p,vec3(80.,111.,94.)))*sin(dot(p,vec3(117.,-84.,143.)));
        float detail=1.-smoothstep(.008,.055,length(fwidth(p)));
        float strata=.023*sin(13.1*p.y+2.0*sin(p.x*.73+p.z*.31))+.012*sin(27.*p.y+.51*p.z);
        diffuseColor.rgb*=1.+detail*granite*.10+strata;
      `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec3 q=summitPoint;
        float lampOffset=abs(q.x)-2.1;
        float baseWash=exp(-.33*lampOffset*lampOffset)*(1.-smoothstep(2.95,4.8,abs(q.z)))
          *smoothstep(1.48,1.8,q.y)*(1.-smoothstep(2.,5.6,q.y));
        float bedWash=exp(-length((abs(q.xz)-vec2(8.3,8.1))*vec2(.54,.40)))*.27;
        totalEmissiveRadiance+=memorialNight*vec3(.19,.149,.097)*(baseWash+bedWash)*diffuseColor.rgb;`);
    };
    const fineRail=carving.add(group,finish,'山顶灰色石栏 · 雕花栏板与宝瓶栏杆');
    stone.add(group,finish,'纪念广场 · 花岗岩基座、题词墙、花台与坐凳');
    trees.add(group,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'山顶 · 柏树、花境与献花');
    const glow=lamps.add(group,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),'广场 · 嵌地投光灯');
    const statue=makeSummitStatue(group,0,3.68,0);
    const visitors=makeSummitVisitors(group,0,0,0);
    return {group,statue,railing,visitors,update(camera,quality,t){
      const dist=Math.hypot(camera.position.x-sx,camera.position.z-sz);
      fineRail.visible=dist<(quality<.65?150:245);cypress.visible=dist<670;
      visitors.update(t,dist<260);
    },setNight(on){
      nightLevel.value=on?1:0;glow.visible=on;statue.userData.setNight(on);
      finish.color.set(on?0xc3c7cb:0xffffff);tileMat.color.set(on?0x9aa8b1:0xffffff);
      finish.emissive.set(on?0x201b13:0x000000);tileMat.emissive.set(on?0x11151a:0x000000);
    }};
  };
})();
