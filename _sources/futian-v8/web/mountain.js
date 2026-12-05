// Lianhuashan's elevation, land cover, terrace and path coordinates come from park-elevation.js.
(() => {
  'use strict';
  const T=THREE,data=FutianPark,{width:W,height:H,step,origin:[x0,z0],landscape}=data;
  const bytes=Uint8Array.from(atob(data.samples),ch=>ch.charCodeAt(0)),cell=(i,j)=>2*(j*W+i);
  const h=(i,j)=>bytes[cell(i,j)+1],kind=(i,j)=>bytes[cell(i,j)];
  function ground(x,z){
    const fx=(x-x0)/step,fz=(z-z0)/step,i=Math.floor(fx),j=Math.floor(fz);
    if(i<0||i+1>=W||j<0||j+1>=H)return 0;
    const u=fx-i,v=fz-j;
    return T.MathUtils.lerp(T.MathUtils.lerp(h(i,j),h(i+1,j),u),T.MathUtils.lerp(h(i,j+1),h(i+1,j+1),u),v);
  }
  function inside(x,z,ring){
    let hit=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])hit=!hit;
    }
    return hit;
  }
  const segments=[];
  for(const [w,points] of landscape.paths)for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],dx=b[0]-a[0],dz=b[1]-a[1];
    if(dx*dx+dz*dz>0)segments.push({a,dx,dz,d2:dx*dx+dz*dz,r:w*.5+2.2});
  }
  function noCrown(x,z){
    const [sx,sz]=landscape.statue;
    // Keep the viewing forecourt, monument and the short link between the two surveyed terraces open.
    if(((x-sx)/40)**2+((z-sz+4)/50)**2<1)return true;
    if(landscape.terraces.some(r=>inside(x,z,r))||landscape.lakes.some(r=>inside(x,z,r)))return true;
    for(const {a,dx,dz,d2,r} of segments){
      const rx=x-a[0],rz=z-a[1];if(rx<Math.min(dx,0)-r||rx>Math.max(dx,0)+r||rz<Math.min(dz,0)-r||rz>Math.max(dz,0)+r)continue;
      const t=T.MathUtils.clamp((rx*dx+rz*dz)/d2,0,1);if((rx-t*dx)**2+(rz-t*dz)**2<r*r)return true;
    }
    return false;
  }
  function batch(group,name,material){
    const pos=[],colors=[],order=[];
    function vertex(x,y,z,color){const i=pos.length/3;pos.push(x,y,z);colors.push(color.r,color.g,color.b);return i;}
    function finish(){if(!pos.length)return;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(order);geo.computeVertexNormals();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,material);mesh.name=name;group.add(mesh);}
    return {vertex,tri:(a,b,c)=>order.push(a,b,c),quad:(a,b,c,d)=>order.push(a,b,c,a,c,d),finish};
  }
  // Four independent broadleaf silhouettes in one local atlas.
  function crownMap(random){
    const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');
    for(let k=0;k<4;k++){
      ctx.save();ctx.translate(256*k,0);const cx=127,cy=[134,120,117,129][k],rx=[105,91,82,104][k],ry=[71,91,96,79][k];
      ctx.strokeStyle='#403f34';ctx.lineWidth=5.4;ctx.beginPath();ctx.moveTo(126,253);ctx.quadraticCurveTo(126,230,128,177);ctx.stroke();
      const lobes=[];
      for(let i=0;i<125;i++){
        const a=random()*Math.PI*2,d=Math.sqrt(random());
        lobes.push([cx+rx*Math.cos(a)*d,cy+ry*Math.sin(a)*d,5+random()*12]);
      }
      // Broadleaf crowns read as irregular overlapping sprays. The darker
      // branch mass is visible through scattered gaps between sunlit leaves.
      lobes.sort((a,b)=>a[1]-b[1]);
      for(const [x,y,r] of lobes){
        const light=.27*(1-x/256)+.38*(1-y/256)+.12*random();
        const rgb=(v)=>'rgb('+Math.round(11+v*.53)+' '+Math.round(25+v*.66)+' '+Math.round(25+v*.45)+')';
        const base=24+38*light+13*random();
        ctx.fillStyle=rgb(base);ctx.beginPath();
        for(let i=0;i<18;i++){
          const a=i*2*Math.PI/18,d=r*(.68+.39*random()),xx=x+d*Math.cos(a),yy=y+d*Math.sin(a);
          if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
        }
        ctx.closePath();ctx.fill();
        for(let j=0;j<105;j++){
          const a=random()*6.283,d=Math.sqrt(random())*r,dx=Math.cos(a)*d,dy=Math.sin(a)*d;
          const u=x+dx,v=y+dy,size=.6+random()*1.6;
          ctx.fillStyle=rgb(Math.max(6,base+8-17*(dx+dy)/(2*r)+(random()-.44)*37));
          ctx.beginPath();ctx.moveTo(u-size,v+.45*size);ctx.lineTo(u-.1*size,v-size*.65);
          ctx.lineTo(u+size*1.28,v-size*.5);ctx.lineTo(u+.2*size,v+.5*size);ctx.fill();
        }
      }ctx.restore();
    }
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=2;return map;
  }
  window.makeLianhuaPark=scene=>{
    let seed=190441126;const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
    const group=new T.Group();group.name='莲花山公园 · 实测地形与游径';group.visible=false;scene.add(group);
    const lambert=()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const terrainMat=lambert(),land=batch(group,'莲花山 · 公园高程',terrainMat),details=batch(group,'莲花山 · 峰顶平台、登山径与铜像',lambert());
    const waterMat=new T.MeshPhongMaterial({vertexColors:true,color:0xffffff,specular:0x728878,shininess:48,side:T.DoubleSide});
    const water=batch(group,'莲花山 · 莲花湖及漾日湖',waterMat),lampMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),lamps=batch(group,'莲花山 · 步道低位灯',lampMat);
    const palette=['#101e1a','#294841','#527142','#375637'].map(x=>new T.Color(x)),tint=new T.Color(),light=new T.Color('#ffce81'),stone=new T.Color('#9b9b88'),granite=new T.Color('#74736d');
    const [sx,sz]=landscape.statue,upper=ground(sx,sz)+.75;
    for(let j=0;j<H;j++)for(let i=0;i<W;i++){
      const x=x0+i*step,z=z0+j*step,index=j*W+i,k=kind(i,j),y=h(i,j);
      const slope=i>0&&j>0?(h(i-1,j)-h(i,j)+h(i,j-1)-h(i,j))*.012:0;
      tint.copy(palette[k]).multiplyScalar(.9+.15*rand()+T.MathUtils.clamp(slope,-.15,.2));land.vertex(x,k?y-.3:-.4,z,tint);
      if(i+1<W&&j+1<H&&k&&kind(i+1,j)&&kind(i,j+1)&&kind(i+1,j+1))land.quad(index,index+W,index+W+1,index+1);
    }land.finish();
    const polygon=(buf,ring,ys,col)=>{
      const pts=ring.slice();if(pts.length>2&&pts[0][0]===pts.at(-1)[0]&&pts[0][1]===pts.at(-1)[1])pts.pop();
      const ids=pts.map(([x,z])=>buf.vertex(x,ys(x,z),z,col));
      const tris=T.ShapeUtils.triangulateShape(pts.map(p=>new T.Vector2(...p)),[]);for(const [a,b,c] of tris)buf.tri(ids[c],ids[b],ids[a]);return pts;
    };
    for(const ring of landscape.lakes){
      // Lakes use a level surface; low riverbanks remain at their actual elevation.
      const lowest=ring.map(([x,z])=>ground(x,z)).sort((a,b)=>a-b),line=lowest[Math.floor(lowest.length*.36)]+.15;
      polygon(water,ring,()=>line,new T.Color('#3f645e'));
    }water.finish();
    function rod(buf,a,b,ra,rb,col,sides=7){
      const axis=new T.Vector3().subVectors(b,a).normalize(),right=new T.Vector3(axis.y>.96?1:0,axis.y>.96?0:1,0).cross(axis).normalize(),front=new T.Vector3().crossVectors(axis,right),lo=[],hi=[];
      for(let j=0;j<sides;j++){const phi=j/sides*2*Math.PI,q=right.clone().multiplyScalar(Math.cos(phi)).addScaledVector(front,Math.sin(phi)),v=a.clone().addScaledVector(q,ra),w=b.clone().addScaledVector(q,rb);
        lo.push(buf.vertex(v.x,v.y,v.z,col));hi.push(buf.vertex(w.x,w.y,w.z,col));}
      for(let j=0;j<sides;j++){const k=(j+1)%sides;buf.quad(lo[k],lo[j],hi[j],hi[k]);if(j>0&&j+1<sides)buf.tri(hi[0],hi[j],hi[k]);}
    }
    const vec=(x,y,z)=>new T.Vector3(x,y,z);
    const square=makeSummitSquare(group,upper,ground);
    for(const [width,path] of landscape.paths){
      let distance=0,nextLamp=18;
      for(let j=1;j<path.length;j++){
        const a=path[j-1],b=path[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.02)continue;
        const n=Math.ceil(len/6),ex=-dz/len*width/2,ez=dx/len*width/2;
        for(let k=0;k<n;k++){
          const x=a[0]+dx*k/n,z=a[1]+dz*k/n,xx=a[0]+dx*(k+1)/n,zz=a[1]+dz*(k+1)/n;
          const fx=Math.round((x-x0)/step),fz=Math.round((z-z0)/step);if(fx<0||fx>=W||fz<0||fz>=H||!kind(fx,fz))continue;
          const ids=[[x+ex,z+ez],[xx+ex,zz+ez],[xx-ex,zz-ez],[x-ex,z-ez]].map(([px,pz])=>details.vertex(px,ground(px,pz)+.13,pz,granite));details.quad(...ids);
          distance+=len/n;
          if(distance>nextLamp){nextLamp+=32+rand()*12;const lx=x+ex*1.19,lz=z+ez*1.19,y=ground(lx,lz);rod(details,vec(lx,y,lz),vec(lx,y+1.32,lz),.13,.13,granite,4);rod(lamps,vec(lx,y+1.09,lz),vec(lx,y+1.34,lz),.24,.20,light,4);}
        }
      }
    }
    details.finish();lamps.finish();
    const map=crownMap(rand),foliage=new T.MeshBasicMaterial({map,alphaTest:.30,vertexColors:true,side:T.DoubleSide});
    // Turn each tree towards the viewer in the horizontal plane, while retaining natural vertical trunks.
    foliage.onBeforeCompile=shader=>{shader.vertexShader='attribute vec4 canopy;\n'+shader.vertexShader.replace('#include <begin_vertex>',`vec2 look=normalize((cameraPosition.xz-(modelMatrix*vec4(canopy.xyz,1.)).xz)+vec2(1e-5));vec2 across=vec2(look.y,-look.x);vec3 transformed=canopy.xyz+vec3(across.x*position.x,position.y,across.y*position.x)*canopy.w;`);};
    const pos=[],uv=[],colors=[],centers=[],indices=[];let trees=0;
    for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
      const k=kind(i,j);if(k!==3&&k!==2)continue;
      const density=k===3?3+(h(i,j)>17?2:0):rand()>.83?1:0;
      for(let n=0;n<density;n++){
        const x=x0+(i+rand())*step,z=z0+(j+rand())*step;if(noCrown(x,z))continue;
        const type=Math.floor(rand()*4),size=(k===3?13.8:8.3)+rand()*9.4,tall=.83+rand()*.31,idx=pos.length/3,base=ground(x,z)-.35;
        const groves=.13*Math.sin(x*.023+z*.016)+.085*Math.cos(z*.039-x*.009);
        const aspect=T.MathUtils.clamp((ground(x,z+12)-ground(x,z-12))*.022,-.18,.18),lightness=.83+rand()*.35+groves+aspect;
        for(const [fx,fy,ux,uy] of [[-.52,0,0,0],[.52,0,1,0],[.52,tall,1,1],[-.52,tall,0,1]]){
          pos.push(fx,fy,0);uv.push((type+.006+.988*ux)*.25,uy);centers.push(x,base,z,size);colors.push(lightness*(.93+type*.018),lightness,lightness*(.86+type*.025));
        }indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);trees++;
      }
    }
    const geo=new T.BufferGeometry();for(const [attr,arr,n] of [['position',pos,3],['color',colors,3],['canopy',centers,4],['uv',uv,2]])geo.setAttribute(attr,new T.Float32BufferAttribute(arr,n));
    geo.setIndex(indices);geo.boundingSphere=new T.Sphere(vec(x0+W*step*.5,54,z0+H*step*.5),Math.hypot(W*step,H*step)*.51);
    const treeMesh=new T.Mesh(geo,foliage);treeMesh.name='莲花山 · 常绿阔叶混交林';group.add(treeMesh);
    // A common screen-door mask lets trees and terrain dissolve together while preserving depth.
    const reveal={value:0};
    const surfaces=new Set();group.traverse(mesh=>{if(mesh.isMesh)for(const m of [].concat(mesh.material))surfaces.add(m);});
    for(const mat of surfaces){
      const prior=mat.onBeforeCompile,priorKey=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>priorKey+'-lianhua-reveal';
      mat.onBeforeCompile=function(shader,renderer){
        prior.call(this,shader,renderer);shader.uniforms.mountainReveal=reveal;
        shader.fragmentShader='uniform float mountainReveal;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
          if(mountainReveal<.999){
            float threshold=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(threshold>mountainReveal)discard;
          }`);
      };
    }
    const stats={heightSamples:W*H,gridMetres:step,peakMetres:Math.max(...Array.from({length:W*H},(_,i)=>bytes[2*i+1])),trees,terraces:landscape.terraces.length,railing:square.railing,visitors:square.visitors.stats,paths:landscape.paths.length,lakes:landscape.lakes.length,visible:false,opacity:0};
    return {group,stats,visitors:square.visitors,setNight(on){terrainMat.color.set(on?0x94b8a6:0xf1eed8);terrainMat.emissive.set(on?0x10251f:0x000000);foliage.color.set(on?0xb0c3cb:0xf4f4df);waterMat.color.set(on?0x7ca1a9:0xbacbc2);lampMat.color.set(on?0xffe3a7:0x74766e);square.setNight(on);},
      update(rig,dt,camera,quality,t){
        // The camera rig's skyline weight is continuous through route changes and pauses.
        // Reveal only near the destination; on the return flight fade out before the skyline settles.
        const alpha=!rig.travelling&&rig.index===0?0:1-T.MathUtils.smoothstep(rig.frame,.009,.148);
        reveal.value=alpha;group.visible=alpha>.001;stats.visible=group.visible;stats.opacity=alpha;if(group.visible)square.update(camera,quality,t);
      }};
  };
})();
