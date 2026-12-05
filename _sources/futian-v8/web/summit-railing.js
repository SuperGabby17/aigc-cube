// Follow the edge of the mapped summit terraces. The three openings match the
// two side trails and the northern approach; posts and panels share the stone batch.
window.buildSummitRailing=(plan,stone,tools)=>{
  const {box,shaft,ground,carving}=tools,ring=plan.bounds,T=THREE;
  const gates=[{x:-30.9,z:-12.7,width:3.3},{x:31.7,z:-12,width:3.3},{x:4.0,z:27.9,width:4.8}];
  const line=[],posts=new Set(),stairs=[];
  const local=(x,y,z)=>[x,y,z];
  const sides=8;
  function post(x,z){
    const key=Math.round(x*50)+','+Math.round(z*50);if(posts.has(key))return;posts.add(key);
    const shape=[[.035,.232],[.15,.232],[.20,.185],[.26,.166],[1.06,.166],[1.09,.202],[1.17,.215],[1.22,.182],[1.25,.154],[1.32,.112],[1.36,.066]];
    const rings=shape.map(([h,r])=>Array.from({length:sides},(_,i)=>{const a=Math.PI/8+i*2*Math.PI/sides;return [x+Math.cos(a)*r,h,z+Math.sin(a)*r];}));
    for(let j=0;j+1<rings.length;j++)for(let k=0;k<sides;k++){const n=(k+1)%sides;stone.face([rings[j][k],rings[j+1][k],rings[j+1][n],rings[j][n]],j===4||j===7?'#999e9c':'#b3b6b3');}
    stone.face(rings.at(-1),'#bcbfba');
  }
  function span(x,z,xx,zz){
    const length=Math.hypot(xx-x,zz-z),tx=(xx-x)/length,tz=(zz-z)/length;
    const P=(t,h,off=0)=>[x+(xx-x)*t-tz*off,h,z+(zz-z)*t+tx*off];
    post(x,z);post(xx,zz);
    line.push([x,z,xx,zz]);
    shaft(stone,P(0,.122),P(1,.122),.31,.17,'#979c99');
    shaft(stone,P(0,.296),P(1,.296),.164,.14,'#aeb1ab');
    shaft(stone,P(0,.893),P(1,.893),.152,.12,'#b8bab5');
    shaft(stone,P(0,1.015),P(1,1.015),.23,.126,'#c0c1bb');
    // Carved balusters narrow at the neck. Each has a broad foot and an
    // overhanging shoulder visible in silhouette against the skyline.
    const n=Math.max(3,Math.round(length/.40));
    for(let i=0;i<n;i++){
      const f=(i+.5)/n;const levels=[[.35,.077],[.40,.09],[.44,.063],[.54,.049],[.603,.077],[.68,.070],[.735,.052],[.82,.067],[.84,.08]];
      for(let j=1;j<levels.length;j++){const [lo,r]=levels[j-1],[hi,R]=levels[j];
        const a=r/length,b=R/length;
        const A=[P(f-a,lo,-r),P(f-a,lo,r),P(f+a,lo,r),P(f+a,lo,-r)];
        const B=[P(f-b,hi,-R),P(f-b,hi,R),P(f+b,hi,R),P(f+b,hi,-R)];
        for(let k=0;k<4;k++)carving.face([A[k],B[k],B[(k+1)%4],A[(k+1)%4]],j===4?'#aaada7':'#b4b7b1');
      }
    }
  }
  const openings=gates.map(g=>({...g,blocked:0}));
  for(let k=0;k<ring.length;k++){
    const [x,z]=ring[k],[xx,zz]=ring[(k+1)%ring.length],dx=xx-x,dz=zz-z,l=Math.hypot(dx,dz);
    const cuts=[[0,0],[1,1]];
    for(const g of openings){
      const along=((g.x-x)*dx+(g.z-z)*dz)/l,across=Math.abs((g.x-x)*dz-(g.z-z)*dx)/l,r=g.width*.5+.42;
      if(across>r||along< -r||along>l+r)continue;
      const d=Math.sqrt(Math.max(0,r*r-across*across));
      cuts.push([Math.max(0,(along-d)/l),Math.min(1,(along+d)/l)]);g.blocked++;
    }
    cuts.sort((a,b)=>a[0]-b[0]);let start=0;
    for(const [a,b] of cuts){
      if(a>start+.01){
        const count=Math.max(1,Math.round((a-start)*l/2.35));
        for(let j=0;j<count;j++){
          const f=start+(a-start)*j/count,t=start+(a-start)*(j+1)/count;
          span(x+dx*f,z+dz*f,x+dx*t,z+dz*t);
        }
      }
      start=Math.max(start,b);
    }
  }
  // Extend each mapped trail onto the actual terrace elevation. Individual
  // treads are shared by the camera's ground sampler.
  for(const [width,points] of FutianPark.landscape.paths){
    for(let i=1;i<points.length;i++){
      let [x,z]=points[i-1], [xx,zz]=points[i];
      if(plan.onPlaza(x,z)===plan.onPlaza(xx,zz))continue;
      if(plan.onPlaza(x,z)){[x,xx]=[xx,x];[z,zz]=[zz,z];}
      // Exact ring intersection along the surveyed centerline.
      let a=0,b=1;for(let j=0;j<20;j++){const mid=(a+b)/2;if(plan.onPlaza(x+(xx-x)*mid,z+(zz-z)*mid))b=mid;else a=mid;}
      const gx=x+(xx-x)*b,gz=z+(zz-z)*b,len=Math.hypot(x-gx,z-gz);if(len<.02)continue;
      const tx=(x-gx)/len,tz=(z-gz)/len,run=Math.min(22,len),ax=gx+tx*run,az=gz+tz*run,low=ground(ax,az)+.13,high=plan.upper+.035;
      const count=Math.max(2,Math.ceil(Math.abs(high-low)/.16)),w=width+.2;
      const P=(f,d,y)=>local(gx-plan.x+tx*run*f-tz*d,y-plan.upper,gz-plan.z+tz*run*f+tx*d);
      for(let j=0;j<count;j++){
        const h=high+(low-high)*j/(count-1),next=high+(low-high)*Math.min(j+1,count-1)/(count-1),f=j/count,t=(j+1)/count;
        stone.face([P(f,-w/2,h),P(t,-w/2,h),P(t,w/2,h),P(f,w/2,h)],j%4===0?'#aaa69f':'#b7b1a7');
        stone.face([P(t,-w/2,h),P(t,w/2,h),P(t,w/2,next),P(t,-w/2,next)],'#908e87');
        for(const side of [-1,1]){
          const d=side*w/2,foot=f=>ground(gx+tx*run*f-tz*d,gz+tz*run*f+tx*d)-.32;
          stone.face([P(f,d,h),P(t,d,h),P(t,d,foot(t)),P(f,d,foot(f))],'#8b8982');
        }
      }
      stairs.push({gx,gz,tx,tz,run,w,low,high,count});
    }
  }
  plan.railSegments=line;plan.gates=gates;
  plan.hitsRail=(x,z)=>{
    x-=plan.x;z-=plan.z;if(Math.abs(x)>34||z< -45||z>30)return false;
    return line.some(([a,b,c,d])=>{const u=c-a,v=d-b,f=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));return (a+f*u-x)**2+(b+f*v-z)**2<.46**2;});
  };
  plan.accessHeight=(x,z)=>{
    for(const s of stairs){const dx=x-s.gx,dz=z-s.gz,t=(dx*s.tx+dz*s.tz)/s.run;
      if(t>=-.003&&t<=1.002&&Math.abs(dx*s.tz-dz*s.tx)<s.w/2+.04)return s.high+(s.low-s.high)*Math.max(0,Math.min(s.count-1,Math.floor(t*s.count)))/(s.count-1);
    }return null;
  };
  return {bays:line.length,posts:posts.size,entrances:openings.filter(g=>g.blocked).length};
};
