// Public approach to the Civic Center. OSM supplies centerlines and connections.
// Vertical sections are fitted to the 3.4 m civic terrace, the Book City roof
// and the traffic clearance below the two bridges. All coordinates are survey metres.
(() => {
  'use strict';
  const groundWalks=new Set(['way/776182774','way/853601610','way/853601611']);
  const routes=new Map(),segments=[],solids=[];
  const mix=(a,b,f)=>a+(b-a)*f,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  function route(id,width,type,points) {
    const spans=[];
    for(let i=1;i<points.length;i++){
      const [x,z,y]=points[i-1],[bx,bz,by,stairs=0]=points[i],dx=bx-x,dz=bz-z,len=Math.hypot(dx,dz);
      const span={x,z,y,bx,bz,by,len,tx:dx/len,tz:dz/len,width,type,stairs};
      segments.push(span);spans.push(span);
    }
    routes.set(typeof id==='number'?'way/'+id:id,{width,type,spans});
  }
  route(269888647,8.8,'stairs',[[340.68,-680.25,.15],[341.03,-669.21,5.9,35]]);
  route(557288296,8.8,'bridge',[[341.03,-669.21,5.9],[341.16,-644.7,5.9],[341.24,-634.45,3.44,15]]);
  route(616988559,8.8,'terrace',[[341.24,-634.45,3.44],[343.8,-485.55,3.44]]);
  route(616988535,9.2,'bridge',[[343.8,-485.55,3.44],[343.95,-473.1,4.15],[344.07,-465.8,4.15],[344.49,-443.9,6.7],[345.23,-404.4,10.10]]);
  // The east and west stair and service approaches share an open landing on the north bridge.
  route(616988578,2.60,'stairs',[[394.29,-472.29,.14],[385.2,-472.17,.14],[371.2,-471.99,2.14,12],[365.2,-471.91,2.14],[351.3,-471.73,4.15,12],[348.52,-471.7,4.15]]);
  route(781536973,2.60,'stairs',[[297.7,-471.03,.14],[306.1,-471.14,.14],[319.1,-471.31,2.14,12],[324.1,-471.38,2.14],[337.1,-471.55,4.15,12],[339.44,-471.58,4.15]]);
  route(616988574,3.22,'service',[[405.61,-469.06,.06],[398.4,-469.01,.06],[352.0,-468.67,4.15],[348.64,-468.65,4.15]]);
  route(616988576,3.22,'service',[[296.09,-468.17,.06],[299.4,-468.20,.06],[336.8,-468.55,4.15],[339.46,-468.57,4.15]]);
  // Short flanking flights give the public pavement its own entrance to the
  // platform, with the central crossing kept free above Fuzhong 3rd Road.
  for(const [id,x,topZ] of [['eastTerraceStair',314.4,-634.05],['westTerraceStair',371.6,-634.76]]){
    route(id,21.6,'terraceStairs',[[x,topZ-6.42,.145],[x+.08,topZ+.10,3.42,20]]);
  }
  const height=(s,f)=>mix(s.y,s.by,s.stairs?Math.min(1,Math.floor(clamp(f,0,1)*s.stairs)/(s.stairs-1)):clamp(f,0,1));
  function surfaceAt(x,z) {
    if(x<293||x>409||z< -681||z> -404.3)return null;
    let y=null;
    for(const s of segments){
      const dx=x-s.x,dz=z-s.z,along=dx*s.tx+dz*s.tz;
      if(along<-.08||along>s.len+.08||Math.abs(-dx*s.tz+dz*s.tx)>s.width*.5+.06)continue;
      y=Math.max(y??-1,height(s,along/s.len));
    }
    return y;
  }
  function build(scene,geo,{MeshData,tube,cuboid}){
    const T=THREE,body=new MeshData(),lights=new MeshData();
    solids.length=0;
    function pier(x,y,z,w,h,d,tint){
      cuboid(body,x,y,z,w,h,d,tint);
      solids.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,lo:y-h/2,hi:y+h/2});
    }
    for(const s of segments){
      const {width,type,len,stairs,tx,tz}=s,half=width/2;
      const point=(f,n,y)=>[mix(s.x,s.bx,f)-tz*n,y,mix(s.z,s.bz,f)+tx*n];
      const low=f=>type==='terraceStairs'?.018:Math.max(.018,mix(s.y,s.by,f)-(type==='bridge'?.55:.31));
      const count=stairs||Math.max(1,Math.ceil(len/(type==='terrace'?3.2:2.6)));
      for(let j=0;j<count;j++){
        const a=j/count,b=(j+1)/count,A=stairs?height(s,(a+b)/2):mix(s.y,s.by,a),B=stairs?A:mix(s.y,s.by,b);
        const c=type==='service'?'#55616a':j%5===0?'#a2abad':j%3===0?'#98a3a6':'#9da8ab';
        const strip=(n,m,col,offset=0)=>body.quad(point(a,n,A+offset),point(a,m,A+offset),point(b,m,B+offset),point(b,n,B+offset),col);
        // Five fitted strips leave a contrasting edge and a thin expansion joint on either side of the main pavement.
        strip(-half,-half+.20,'#77838a');strip(-half+.20,-half+.245,'#404e55');strip(-half+.245,half-.245,c);
        strip(half-.245,half-.20,'#404e55');strip(half-.20,half,'#77838a');
        if(j&&stairs){
          const prev=height(s,(j-.5)/count);
          body.quad(point(a,-half,prev),point(a,half,prev),point(a,half,A),point(a,-half,A),'#758389');
          if(type==='terraceStairs'&&j%4===0){
            lights.quad(point(a-.0008,-half+.45,A-.047),point(a-.0008,half-.45,A-.047),
              point(a-.0008,half-.45,A-.081),point(a-.0008,-half+.45,A-.081),'#e4c49a');
          }
        }
        if(type==='terrace')continue;
        const baseA=low(a),baseB=low(b);
        body.quad(point(a,-half,baseA),point(b,-half,baseB),point(b,half,baseB),point(a,half,baseA),'#717d82');
        for(const sign of [-1,1]){
          const n=sign*half;
          body.quad(point(a,n,A),point(a,n,baseA),point(b,n,baseB),point(b,n,B),'#879298');
          // Warm, recessed linear downlights terminate at each expansion joint.
          if((type==='bridge'||type==='service')&&A>2&&B>2&&j%3!==2){
            const mid=type==='bridge'?.22:.13;
            lights.quad(point(a+.05/count,n-sign*mid,baseA-.012),point(b-.05/count,n-sign*mid,baseB-.012),
              point(b-.05/count,n-sign*(mid+.075),baseB-.012),point(a+.05/count,n-sign*(mid+.075),baseA-.012),'#eacba0');
          }
        }
      }
      if(type==='terrace')continue;
      const railBays=Math.max(1,Math.ceil(len/2.6)),guard=s.y>1.0||s.by>1.0;
      if(!guard)continue;
      for(const sign of (type==='terraceStairs'?[-1,0,1]:[-1,1])){
        if(type==='bridge'&&s.z===-473.1)continue;
        const n=sign*(half-.12);
        for(const h of [.55,1.08]){
          const r=h>1?.047:.025;
          tube(body,point(0,n,s.y+h),point(1,n,s.by+h),r,r,5,'#a7b4b9');
        }
        for(let k=0;k<=railBays;k++){
          const f=k/railBays;
          tube(body,point(f,n,height(s,f)),point(f,n,mix(s.y,s.by,f)+1.08),.036,.032,5,'#85969c');
        }
      }
      // Bridge piers sit clear of the mapped carriageways, including their margins.
      if(type==='bridge'&&len>12){
        for(const f of (len>29?[.16,.82]:[.44])){
          const [x,,z]=point(f,0,0);
          const inLane=geo.roads.some(r=>!routes.has(r.id)&&r.points.slice(1).some(([bx,bz],i)=>{
            const [ax,az]=r.points[i],dx=bx-ax,dz=bz-az;
            const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);
            return Math.hypot(x-ax-t*dx,z-az-t*dz)<r.width/2+1.8;
          }));
          if(inLane)continue;
          const H=low(f);pier(x,H/2,z,1.6,H,1.15,'#829096');
          pier(x,H-.20,z,half*1.6,.40,1.35,'#79888c');
        }
      }
      if(type==='service'||type==='stairs'){
        const count=Math.floor(len/10);
        for(let k=0;k<count;k++){
          const f=(k+.5)/count,h=low(f),[x,,z]=point(f,0,0);
          if(h>.72)pier(x,h*.5,z,.78,h,width*.70,'#77858a');
        }
      }
    }
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.64,metalness:.16});
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 deckPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeckPoint=position;');
      shader.fragmentShader='varying vec3 deckPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=deckPoint.xz*vec2(1.05,1.65);p.x+=.5*mod(floor(p.y),2.);
        vec2 aa=max(fwidth(p),vec2(.0005)),d=min(fract(p),1.-fract(p));
        vec2 joint=1.-smoothstep(vec2(.003),vec2(.007)+aa,d);
        float visible=(1.-smoothstep(.09,.52,max(aa.x,aa.y)))*abs(normalize(cross(dFdx(deckPoint),dFdy(deckPoint))).y);
        diffuseColor.rgb*=1.-.16*max(joint.x,joint.y)*visible;`);
    };
    const deck=new T.Mesh(body.geom(),mat);deck.name='市民中心 · 步桥、梯级与北侧服务坡道';scene.add(deck);
    const glow=new T.Mesh(lights.geom(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
    glow.name='市民中心 · 桥底导向灯';scene.add(glow);return glow;
  }
  window.FutianCivicAccess={groundWalks,routes,solids,surfaceAt,build};
})();
