// u grows to the visitor's left, v from the billboard entrance into the building.
(() => {
  'use strict';
  const host=MetricGeo.buildings.find(b=>b.id===MetricGeo.landmarks.rongchao.id);
  const [cx,cz]=FutianLayout.center(host);
  const front=host.outer.slice(1).map((q,i)=>[host.outer[i],q])
    .sort((a,b)=>(b[0][1]+b[1][1])-(a[0][1]+a[1][1]))[0];
  const a=front[0][0]<front[1][0]?front[0]:front[1],b=a===front[0]?front[1]:front[0];
  const x0=(a[0]+b[0])*.5,z0=(a[1]+b[1])*.5,width=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ux=(a[0]-b[0])/width,uz=(a[1]-b[1])/width,vx=-uz,vz=ux;
  const rotation=Math.atan2(vx,vz),left=-width*.5,right=width*.5;
  const back=Math.max(...host.outer.map(([x,z])=>(x-x0)*vx+(z-z0)*vz));
  const factor=night=>night?FutianLayout.buildingFactor(host):1;
  const lit=()=>FutianLayout.scale!==1;
  function point(u,v,y=0,night=lit()){
    const f=factor(night);
    return new THREE.Vector3(cx+(x0+ux*u+vx*v-cx)*f,y,cz+(z0+uz*u+vz*v-cz)*f);
  }
  function local(p,night=lit()){
    const f=factor(night),x=cx+(p.x-cx)/f-x0,z=cz+(p.z-cz)/f-z0;
    return {u:x*ux+z*uz,v:x*vx+z*vz};
  }
  function align(root,night){
    root.position.copy(point(0,0,0,night));root.rotation.y=rotation;
    const f=factor(night);root.scale.set(f,1,f);
  }
  function inLobby(p){
    const {u,v}=local(p);
    return p.y>=0&&p.y<9.9&&u>left&&u<right&&v>-.10&&v<back;
  }
  function floor(x,z){
    const {u,v}=local({x,z});
    if(v< -3.94||u<left||u>right)return 0;
    if(v>back)return Math.abs(u)<2.24?.15*(1-THREE.MathUtils.smoothstep(v,back,back+1.30)):0;
    return v<0?.15*THREE.MathUtils.smoothstep(v,-3.94,0):.15;
  }
  const walls=[
    [left,-2.20,-.08,.21,0,3.45],[2.20,right,-.08,.21,0,3.45],[left,right,-.08,.21,3.45,9.9],
    [left-.08,left+.12,0,back,0,9.9],[right-.12,right+.08,0,back,0,9.9],
    [left,-2.05,back-.10,back+.08,0,3.43],[2.05,right,back-.10,back+.08,0,3.43],
    [-2.05,2.05,back-.10,back+.08,3.43,9.9]
  ];
  function buildBounds(night,insert){
    const frontage=window.FutianRongFrontageSolids;
    const bounds=[...walls,...(window.FutianRongAtriumSolids||[]),...(window.FutianRongEnvelopeSolids||[]),
      ...(typeof frontage==='function'?frontage(night):frontage||[])];
    for(const [u0,u1,v0,v1,lo,hi] of bounds){
      const outer=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>{
        const p=point(u,v,0,night);return [p.x,p.z];
      });
      insert({outer},lo,hi);
    }
  }
  // When a free-roaming visitor starts behind the lift banks, join the selected
  // shot through open aisles. Most shot pairs have direct line of sight.
  function walkTurns(start,end){
    const pad=.34,inside=window.FutianRongAtriumSolids||[];
    const boxes=inside.filter(b=>b[4]<2.07&&b[5]>.28)
      .map(([x0,x1,z0,z1])=>[x0-pad,x1+pad,z0-pad,z1+pad]);
    function clear(a,b){
      for(const rect of boxes){
        let lo=0,hi=1;
        for(const [origin,delta,min,max] of [[a.u,b.u-a.u,rect[0],rect[1]],[a.v,b.v-a.v,rect[2],rect[3]]]){
          if(Math.abs(delta)<1e-8){if(origin<=min||origin>=max){hi=-1;break;}}
          else{
            const t0=(min-origin)/delta,t1=(max-origin)/delta;
            lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
          }
        }
        if(lo<hi)return false;
      }
      return true;
    }
    if(clear(start,end))return [];
    const nodes=[start,end];
    for(const [x0,x1,z0,z1] of boxes)for(const u of [x0-.04,x1+.04])for(const v of [z0-.04,z1+.04]){
      if(u>left+pad&&u<right-pad&&v>pad&&v<back-pad&&!boxes.some(r=>u>r[0]&&u<r[1]&&v>r[2]&&v<r[3]))nodes.push({u,v});
    }
    const cost=nodes.map(()=>Infinity),last=nodes.map(()=>-1),open=new Set(nodes.keys());
    cost[0]=0;
    while(open.size){
      let best=-1;
      for(const k of open)if(best<0||cost[k]<cost[best])best=k;
      if(best===1||!Number.isFinite(cost[best]))break;
      open.delete(best);
      for(const k of open){
        const d=cost[best]+Math.hypot(nodes[k].u-nodes[best].u,nodes[k].v-nodes[best].v);
        if(d<cost[k]&&clear(nodes[best],nodes[k])){cost[k]=d;last[k]=best;}
      }
    }
    const turns=[];
    for(let i=last[1];i>0;i=last[i])turns.unshift(nodes[i]);
    return turns;
  }
  // The bank signs define the inner edges of the two film-lined storefronts.
  const bankFront={signCenter:18.5,signWidth:7.42};
  const liftEdge=2.28;
  window.FutianRongPlan={bankFront,liftEdge,host,point,local,align,inLobby,floor,buildBounds,walkTurns,left,right,back,rotation,ux,uz,vx,vz};
})();
