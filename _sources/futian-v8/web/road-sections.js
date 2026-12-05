// Street cross-sections in survey metres. Original OSM vertices and frontage anchors remain available.
(() => {
  'use strict';
  const geo=window.MetricGeo, medianWidth=.50;
  const mainClasses=new Set(['primary','secondary','tertiary','unclassified']);
  const ground=r=>!(Number(r.layer)||r.tunnel||r.bridge);
  const eligible=r=>ground(r)&&r.oneway&&r.name&&mainClasses.has(r.cls)&&!r.name.includes('深南大道');
  const size=r=>{
    if(!ground(r)||!mainClasses.has(r.cls)||r.name?.includes('深南大道')||r.widthSource==='osm-width')return {width:r.width,lanes:r.lanes};
    const lanes=Number(r.lanes)||(Number(r.oneway)?Math.max(1,Math.round(r.width/3.4)):2);
    // Reserve the outer bus lane. Other through lanes use urban-street dimensions.
    const curbLane=r.cls==='primary'?3.35:3.20,through=r.cls==='primary'?3.15:3.05;
    const curbLanes=Math.min(lanes,r.oneway?1:2);
    return {lanes,width:Math.min(r.width,curbLane*curbLanes+through*(lanes-curbLanes))};
  };
  const lerp=(a,b,u)=>a+(b-a)*u, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const key=p=>p[0]+','+p[1],dimensions=new Map(geo.roads.map(r=>[r.id,size(r)]));
  const groups=new Map(),members=new Map(),displacements=new Map(),ownership=new Set();
  for(const r of geo.roads)if(eligible(r)){
    if(!groups.has(r.name))groups.set(r.name,{name:r.name,ways:[],slices:[]});
    groups.get(r.name).ways.push(r);
  }
  function sampleSlice(s,station) {
    const a=s.lower,b=s.upper;
    const ta=a.ta+(station-a.sa)*a.slope,tb=b.ta+(station-b.sa)*b.slope;
    const scale=Math.hypot(1,(a.slope+b.slope)*.5),wl=dimensions.get(a.id).width,wr=dimensions.get(b.id).width;
    const mid=(ta+tb)*.5+(wl-wr)*scale*.25;
    const desired=(wl*.5+wr*.5+medianWidth)*scale,spare=Math.max(0,(tb-ta-desired)*.5);
    return {mid,ta,tb,lo:ta+spare,hi:tb-spare,wide:tb-ta>=desired-.025,scale};
  }
  function xy(g,s,t){return g.axis===0?[s,t]:[t,s];}
  for(const group of groups.values()){
    const vs=group.ways.flatMap(w=>w.points),span=i=>Math.max(...vs.map(p=>p[i]))-Math.min(...vs.map(p=>p[i]));
    const axis=group.axis=span(0)>=span(1)?0:1,t=1-axis;
    const legs=[],stations=new Set();
    for(const way of group.ways){
      for(let i=1;i<way.points.length;i++){
        const a=way.points[i-1],b=way.points[i],ds=b[axis]-a[axis],dt=b[t]-a[t];
        if(Math.abs(ds)<.035||Math.abs(dt/ds)>.45)continue;
        const lo=Math.min(a[axis],b[axis]),hi=Math.max(a[axis],b[axis]);
        const seg={id:way.id,lo,hi,ta:a[t],sa:a[axis],slope:dt/ds,dir:Math.sign(ds*way.oneway)};
        stations.add(lo);stations.add(hi);legs.push(seg);
      }
    }
    const sorted=[...stations].sort((a,b)=>a-b);group.stations=sorted;
    const right=axis===0?1:-1;
    for(let i=1;i<sorted.length;i++){
      const start=sorted[i-1],end=sorted[i],s=(start+end)*.5;
      const active=legs.filter(e=>e.lo<s&&e.hi>s);
      const val=e=>e.ta+(s-e.sa)*e.slope;
      let row=null,best=Infinity;
      for(const a of active)for(const b of active){
        const gap=val(b)-val(a);
        if(a.dir!==-right||b.dir!==right||gap<.01||gap>37||Math.abs(a.slope-b.slope)>.43||gap>=best)continue;
        best=gap;row={start,end,lower:a,upper:b};
      }
      if(!row)continue;
      group.slices.push(row);
      for(const e of [row.lower,row.upper]){members.set(e.id,group);ownership.add(e.id);}
    }
  }
  function sliceAt(g,s,id) {
    let l=0,h=g.slices.length;
    while(l<h){const m=(l+h)>>1;if(g.slices[m].end<s-1e-7)l=m+1;else h=m;}
    let closest=null;
    for(let i=l;i<g.slices.length&&g.slices[i].start<=s+1e-7;i++){
      const sec=g.slices[i];if(!id||sec.lower.id===id||sec.upper.id===id){closest=sec;break;}
    }
    return closest;
  }
  function shift(g,p,id) {
    const s=p[g.axis],slice=sliceAt(g,s,id);if(!slice)return 0;
    const v=sampleSlice(slice,s);return id===slice.lower.id?v.lo-v.ta:v.hi-v.tb;
  }
  // Two crossing named roads constrain different axes at the same source node.
  // All adjoining ways (including slip lanes) reuse this single translated node.
  for(const r of geo.roads){
    const g=members.get(r.id);if(!g)continue;
    for(const p of r.points){
      const k=key(p),v=displacements.get(k)||[0,0],i=1-g.axis,d=shift(g,p,r.id);
      if(Math.abs(d)>Math.abs(v[i]))v[i]=d;
      displacements.set(k,v);
    }
  }
  const shifted=p=>{const d=displacements.get(key(p));return d?[p[0]+d[0],p[1]+d[1]]:p;};
  const pairs=[];
  const roads=geo.roads.map(r=>{
    const group=members.get(r.id),axis=group?.axis,points=[],source=[];
    for(let i=0;i<r.points.length;i++){
      const end=r.points[i];
      if(i&&group){
        const start=r.points[i-1],a=start[axis],b=end[axis];
        const knots=group.stations.filter(s=>s>Math.min(a,b)+.18&&s<Math.max(a,b)-.18);
        if(a>b)knots.reverse();
        for(const s of knots){
          if(!sliceAt(group,s,r.id))continue;
          const f=(s-a)/(b-a),p=xy(group,s,lerp(start[1-axis],end[1-axis],f));
          const np=[...p];np[1-axis]+=shift(group,p,r.id);
          // Carry the junction's longitudinal correction into the adjacent segment.
          np[axis]+=lerp((displacements.get(key(start))||[0,0])[axis],(displacements.get(key(end))||[0,0])[axis],f);
          points.push(np);source.push(p);
        }
      }
      points.push(ground(r)?shifted(end):end);source.push(end);
    }
    const fixed={...r,...dimensions.get(r.id),points,divided:!!group,outerSide:group?Math.sign(r.oneway):0};
    if(group&&fixed.lanes>=2){
      // Values increase from centre divider to kerb, in driving direction;
      // paint and traffic sample the very same boundaries.
      const outer=r.cls==='primary'?3.35:3.20,inner=(fixed.width-outer)/(fixed.lanes-1);
      fixed.laneEdges=Array.from({length:fixed.lanes},(_,i)=>-fixed.width*.5+i*inner);
      fixed.laneEdges.push(fixed.width*.5);
    }
    if(ground(r))for(let i=1;i<points.length;i++)pairs.push({a:points[i-1],b:points[i],oa:source[i-1],ob:source[i],road:fixed});
    return fixed;
  });
  const roadById=new Map(roads.map(r=>[r.id,r]));
  function spatial(edgeA,edgeB){
    const bins=new Map(),side=42;
    for(const e of pairs){
      const a=e[edgeA],b=e[edgeB],pad=e.road.width*.5+13;
      for(let x=Math.floor((Math.min(a[0],b[0])-pad)/side);x<=Math.floor((Math.max(a[0],b[0])+pad)/side);x++)
        for(let z=Math.floor((Math.min(a[1],b[1])-pad)/side);z<=Math.floor((Math.max(a[1],b[1])+pad)/side);z++){
          const k=x+','+z;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(e);
        }
    }
    return (x,z)=>bins.get(Math.floor(x/side)+','+Math.floor(z/side))||[];
  }
  const current=spatial('a','b'),original=spatial('oa','ob');
  function projection(a,b,x,z){
    const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
    const u=len2?clamp(((x-a[0])*dx+(z-a[1])*dz)/len2,0,1):0;
    const px=a[0]+u*dx,pz=a[1]+u*dz;return {px,pz,u,d2:(x-px)**2+(z-pz)**2};
  }
  function mapAnchor(x,z){
    const exact=displacements.get(key([x,z]));if(exact)return {x:x+exact[0],z:z+exact[1]};
    let record=null,hit=null;
    for(const e of original(x,z)){const q=projection(e.oa,e.ob,x,z);if(q.d2>(e.road.width*.5+9)**2||hit&&q.d2>=hit.d2)continue;hit=q;record=e;}
    if(!hit)return {x,z};
    const e=record,u=hit.u;
    return {x:x+lerp(e.a[0],e.b[0],u)-hit.px,z:z+lerp(e.a[1],e.b[1],u)-hit.pz};
  }
  const crossings=(geo.crossings||[]).map(p=>({...p,...mapAnchor(p.x,p.z)}));
  const signalHeads=(geo.furniture||[]).filter(p=>p.kind==='traffic_signals').map(p=>({...p,...mapAnchor(p.x,p.z)}));
  // A raised bed must stop before an intersecting carriageway, a crossing, or a
  // shared turn opening. Slip lanes wholly outside the centre strip do not cut it.
  const medians=[],medianBase=[];
  for(const g of groups.values()){
    const axis=g.axis,t=1-axis,openings=[];
    for(const f of crossings){
      const s=axis===0?f.x:f.z,sec=sliceAt(g,s);if(!sec)continue;
      const v=sampleSlice(sec,s),across=axis===0?f.z:f.x;
      if(Math.abs(across-v.mid)<Math.max(Math.abs(v.tb-v.ta)*.5+3,11))
        openings.push([s-3.85,s+3.85]);
    }
    function active(s,sec,v){
      if(!v.wide||openings.some(([a,b])=>s>=a&&s<=b))return false;
      const [x,z]=xy(g,s,v.mid);
      const local=current(x,z);
      // Resolve the final inner kerbs on curves after the crossing street has
      // applied its longitudinal node displacement. End the planting where
      // two approaches taper together; a full-width planter cannot fit there.
      let lower=-Infinity,upper=Infinity;
      for(const e of local){
        const ds=e.b[axis]-e.a[axis],dt=e.b[t]-e.a[t];
        if(e.road.name!==g.name||Math.abs(ds)<.01||Math.abs(dt/ds)>.6)continue;
        const k=(s-e.a[axis])/ds;if(k<0||k>1)continue;
        const transverse=e.a[t]+dt*k,half=e.road.width*.5*Math.hypot(1,dt/ds);
        if(transverse<v.mid)lower=Math.max(lower,transverse+half);
        else upper=Math.min(upper,transverse-half);
      }
      if(!Number.isFinite(lower+upper)||upper-lower<.478*v.scale)return false;
      v.mid=(lower+upper)*.5;
      return !local.some(e=>{
        if(e.road.name===g.name)return false;
        const ds=Math.abs(e.b[axis]-e.a[axis]),dt=Math.abs(e.b[t]-e.a[t]);
        if(dt<.28*ds)return false;
        const q=projection(e.a,e.b,x,z);
        return q.d2<(e.road.width*.5+4.2)**2;
      });
    }
    let run=[],previousEnd=-Infinity;
    function flush(){
      if(run.length>1){
        const simplified=[run[0]];
        for(let i=1;i<run.length-1;i++){
          const a=simplified.at(-1),b=run[i+1],p=run[i];
          if(projection(a,b,p[0],p[1]).d2>.000004)simplified.push(p);
        }
        simplified.push(run.at(-1));
        if(Math.abs(simplified.at(-1)[axis]-simplified[0][axis])>5.5)medians.push({name:g.name,width:medianWidth,points:simplified});
      }
      run=[];
    }
    for(const sec of g.slices){
      if(Math.abs(sec.start-previousEnd)>.03)flush();
      const a=sampleSlice(sec,sec.start),b=sampleSlice(sec,sec.end);
      medianBase.push([xy(g,sec.start,a.mid),xy(g,sec.end,b.mid)]);
      const n=Math.max(1,Math.ceil((sec.end-sec.start)/1.8));
      for(let k=0;k<=n;k++){
        const s=lerp(sec.start,sec.end,k/n),v=sampleSlice(sec,s);
        if(!active(s,sec,v)){flush();continue;}
        if(!run.length||s-run.at(-1)[axis]>.02)run.push(xy(g,s,v.mid));
      }
      previousEnd=sec.end;
    }
    flush();
  }
  const beds=medians.flatMap(m=>m.points.slice(1).map((b,i)=>({a:m.points[i],b,width:m.width})));
  const vehicleBins=new Map();
  for(const e of beds){
    const [ax,az]=e.a,[bx,bz]=e.b,length=Math.hypot(bx-ax,bz-az);
    e.x=(ax+bx)/2;e.z=(az+bz)/2;e.dx=(bx-ax)/length;e.dz=(bz-az)/length;e.hl=length/2;
    // The full night-scaled bus hull has a circumscribed radius below 5.5 m.
    for(let i=Math.floor((Math.min(ax,bx)-6)/32);i<=Math.floor((Math.max(ax,bx)+6)/32);i++)
      for(let j=Math.floor((Math.min(az,bz)-6)/32);j<=Math.floor((Math.max(az,bz)+6)/32);j++){
        const k=i*65536+j;if(!vehicleBins.has(k))vehicleBins.set(k,[]);vehicleBins.get(k).push(e);
      }
  }
  function nearbyBeds(x,z){
    return vehicleBins.get(Math.floor(x/32)*65536+Math.floor(z/32));
  }
  function medianStepHeight(x,z){
    const near=nearbyBeds(x,z);
    if(!near)return 0;
    let lift=0;
    for(const e of near){
      const dx=x-e.x,dz=z-e.z;
      const side=Math.abs(dx*e.dz-dz*e.dx);
      const end=Math.max(0,Math.abs(dx*e.dx+dz*e.dz)-e.hl);
      const reach=e.width*.5+.35;
      if(side>=reach||end>=reach)continue;
      // The stone lip is 17.6 cm high. Ease the footstep over its approach;
      // the taller flower canopy carries no weight.
      const u=clamp((reach-Math.hypot(side,end))/.35,0,1);
      lift=Math.max(lift,.176*u*u*(3-2*u));
    }
    return lift;
  }
  function vehicleClear(p,hw,hl){
    const near=nearbyBeds(p.x,p.z);
    if(!near)return true;
    for(const e of near){
      const x=e.x-p.x,z=e.z-p.z,cos=Math.abs(p.dx*e.dx+p.dz*e.dz),sin=Math.abs(p.dx*e.dz-p.dz*e.dx),h=e.width/2;
      if(Math.abs(x*p.dx+z*p.dz)<hl+e.hl*cos+h*sin&&Math.abs(x*p.dz-z*p.dx)<hw+e.hl*sin+h*cos&&
         Math.abs(x*e.dx+z*e.dz)<e.hl+hl*cos+hw*sin&&Math.abs(x*e.dz-z*e.dx)<h+hl*sin+hw*cos)return false;
    }
    return true;
  }
  function onMedian(x,z,pad=0){
    return beds.some(e=>x>=Math.min(e.a[0],e.b[0])-pad-.25&&x<=Math.max(e.a[0],e.b[0])+pad+.25&&z>=Math.min(e.a[1],e.b[1])-pad-.25&&z<=Math.max(e.a[1],e.b[1])+pad+.25&&projection(e.a,e.b,x,z).d2<=(e.width*.5+pad)**2);
  }
  function inOriginalDivider(x,z,pad=0){
    for(const g of groups.values()){
      const p=[x,z],sec=sliceAt(g,p[g.axis]);if(!sec)continue;
      const v=sampleSlice(sec,p[g.axis]),lower=v.ta+roadById.get(sec.lower.id).width*.5*v.scale,upper=v.tb-roadById.get(sec.upper.id).width*.5*v.scale;
      if(p[1-g.axis]>=lower-pad&&p[1-g.axis]<=upper+pad)return true;
    }
    return false;
  }
  function inCarriageway(x,z,pad=0){
    if(current(x,z).some(e=>projection(e.a,e.b,x,z).d2<=(e.road.width*.5+pad)**2))return true;
    for(const g of groups.values()){
      const p=[x,z],sec=sliceAt(g,p[g.axis]);if(!sec)continue;
      const v=sampleSlice(sec,p[g.axis]);
      if(Math.abs(p[1-g.axis]-v.mid)<=(medianWidth*.5+pad)*v.scale)return true;
    }
    return false;
  }
  const stats={medianWidth,names:[...groups.values()].filter(g=>g.slices.length).map(g=>g.name),dividedWays:ownership.size,
    calibratedWidths:roads.filter((r,i)=>Math.abs(r.width-geo.roads[i].width)>.001).length,medianRuns:medians.length};
  window.FutianRoadSections={roads,roadById,medians,medianBase,mapAnchor,crossings,signalHeads,inCarriageway,inOriginalDivider,onMedian,medianStepHeight,vehicleClear,stats};
})();
