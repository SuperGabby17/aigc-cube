// Passenger-car body in metres, +Z forward. Paint, cabin, lamps and glazing
// share the existing instanced batches; the running gear has its own pivots.
window.FutianCoachwork=(()=>{
  'use strict';
  const T=THREE,mix=(a,b,k)=>a+(b-a)*k;
  const palettes={
    0:{roof:[[-.90,.06],[-.58,.64],[-.32,.94],[-.01,1],[.23,.93],[.44,.58],[.66,.09]],rear:-.56,front:.25,b:-.07,shoulder:.80},
    1:{roof:[[-.93,0],[-.85,.67],[-.72,.94],[-.56,.985],[-.15,1],[.21,.95],[.31,.82],[.47,.49],[.655,0]],rear:-.78,front:.235,b:-.115,shoulder:.963},
    2:{roof:[[-.94,.22],[-.82,.82],[-.61,.98],[-.17,1],[.18,.95],[.34,.83],[.63,.10]],rear:-.80,front:.265,b:-.135,shoulder:.92},
    3:{roof:[[-.96,.22],[-.88,.89],[-.68,.99],[-.10,1],[.27,.985],[.44,.89],[.63,.49],[.81,.09]],rear:-.87,front:.350,b:-.19,shoulder:1.02},
    6:{roof:[[-.82,.07],[-.61,.39],[-.40,.88],[-.22,.99],[.10,1],[.25,.92],[.42,.63],[.65,.08]],rear:-.445,front:.238,b:-.09,shoulder:.84}
  };
  // Shape-preserving cubic interpolation avoids flat facets and overshoot at a roof peak.
  function curve(points,z){
    let i=0;while(i+2<points.length&&z>points[i+1][0])i++;
    const a=points[i],b=points[i+1],dz=b[0]-a[0],u=Math.max(0,Math.min(1,(z-a[0])/dz));
    const slope=(p,q)=>(q[1]-p[1])/(q[0]-p[0]);
    const tangent=j=>{
      if(j===0)return slope(points[0],points[1]);
      if(j===points.length-1)return slope(points[j-1],points[j]);
      const l=slope(points[j-1],points[j]),r=slope(points[j],points[j+1]);return l*r>0?2*l*r/(l+r):0;
    };
    return mix(a[1],b[1],u*u*(3-2*u))+dz*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
  }
  function panel(g,a,b,c,d,tint,nx,ny,nz){
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    if(a.every((v,i)=>v===d[i])&&b.every((v,i)=>v===c[i]))return;
    if((uy*vz-uz*vy)*nx+(uz*vx-ux*vz)*ny+(ux*vy-uy*vx)*nz<0)g.quad(d,c,b,a,tint);else g.quad(a,b,c,d,tint);
  }
  function smooth(g){
    const p=g.attributes.position,n=g.attributes.normal,k=new Map();
    if(!p||!n)return g;
    for(let i=0;i<p.count;i++){
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*8192)).join(',');
      if(!k.has(key))k.set(key,[]);k.get(key).push(i);
    }
    const orig=n.array.slice();
    for(const joins of k.values())for(const i of joins){
      let x=0,y=0,z=0;
      for(const j of joins){const a=j*3,b=i*3;if(orig[a]*orig[b]+orig[a+1]*orig[b+1]+orig[a+2]*orig[b+2]<.78)continue;
        x+=orig[a];y+=orig[a+1];z+=orig[a+2];}
      const len=Math.hypot(x,y,z)||1;n.setXYZ(i,x/len,y/len,z/len);
    }
    return g;
  }
  function passenger(type,s,kit){
    const {w,l,rr,hh,axle}=s,{MeshData,cuboid:box,profile,tube}=kit,f=palettes[type];
    const shell=new MeshData(),trim=new MeshData(),glass=new MeshData(),lamp=new MeshData();
    shell.glaze=.65;glass.glaze=1;
    const white='#eceef0',black='#171d22',arch=rr+.045;
    const width=z=>w*(1-.275*Math.pow(Math.abs(z/l),6)+.008*Math.exp(-Math.pow((Math.abs(z)-axle)/.45,2))-.008*(z/l));
    const lower=z=>{
      const d=Math.abs(Math.abs(z)-axle);
      return d<=arch?rr+Math.sqrt(Math.max(0,arch*arch-d*d)):.185+.046*Math.abs(z/l)**3;
    };
    const belt=z=>f.shoulder+.048*(1-z/l)*.5-(z>0?.173:.094)*Math.abs(z/l)**4;
    // A continuous crease above a convex quarter-panel; samples on both sides
    // of each arch termination retain the short vertical part of the wheel well.
    const sideRings=(z,n)=>{
      const x=width(z),lo=lower(z),base=.18,hi=Math.max(belt(z),lo+.068);
      const levels=[0,.16,.53,.78,.86,.91,1],widths=[-.066,-.023,.007,.016,.020,.008,-.034];
      // The same shoulder crease runs above the doors AND the fenders.
      // Crop the pressed body section at the tyre opening without pulling
      // the sheet metal and its reflections up at the ends of the wheel arch.
      return levels.map(t=>{
        const y=Math.max(lo,mix(base,hi,t)),u=(y-base)/(hi-base);
        let j=0;while(j+2<levels.length&&u>levels[j+1])j++;
        const inset=mix(widths[j],widths[j+1],(u-levels[j])/(levels[j+1]-levels[j]));
        return [n*(x+inset),y,z];
      });
    };
    const top=(z,u)=>{const q=sideRings(z,1).at(-1);return [q[0]*u,q[1]+(.044+.039*Math.exp(-((z/l-.78)**2)/.07))*(1-u*u),z];};
    const sidePoint=(z,y,n,offset=.004)=>{
      const a=sideRings(z,n);let i=0;while(i+2<a.length&&y>a[i+1][1])i++;
      const b=a[i+1],dy=b[1]-a[i][1],v=dy>.00001?Math.max(0,Math.min(1,(y-a[i][1])/dy)):0;
      return [mix(a[i][0],b[0],v)+offset*n,y,z];
    };
    const rl=f.roof[0][0],rh=f.roof.at(-1)[0];
    const zs=[rl*l,(rl+.043)*l,(rh-.051)*l,rh*l];for(let i=0;i<=30;i++)zs.push(l*(i/15-1));
    for(const a of [-axle,axle]){
      zs.push(a-arch-.012,a-arch,a+arch,a+arch+.012);
      for(let k=1;k<15;k++)zs.push(a+arch*Math.cos(Math.PI*k/15));
    }
    zs.sort((a,b)=>a-b);const stations=zs.filter((z,i)=>i===0||z-zs[i-1]>.0001);
    const colors=['#a5abb0','#d1d6d9','#f4f4f3','#e8e9e9','#ffffff','#e3e7e8'];
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      for(const n of [-1,1]){
        const A=sideRings(a,n),B=sideRings(b,n);
        for(let j=0;j<A.length-1;j++){
          if(type!==1){panel(shell,A[j],B[j],B[j+1],A[j+1],colors[j],n,0,0);continue;}
          // The taxi livery is painted into the skin. Cutting each physical
          // strip at the colour boundaries also clips paint at the wheel arch.
          const breaks=(z,R)=>{
            const pointAt=y=>{
              const dy=R[j+1][1]-R[j][1],u=dy>.00001?Math.min(1,Math.max(0,(y-R[j][1])/dy)):0;
              return R[j].map((v,k)=>mix(v,R[j+1][k],u));
            };
            const bottom=.443+.025*z/l,hi=belt(z)-.114;
            return [R[j],pointAt(bottom),pointAt(hi),pointAt(hi+.018),R[j+1]];
          };
          const aa=breaks(a,A),bb=breaks(b,B);
          for(let k=0;k<4;k++)panel(shell,aa[k],bb[k],bb[k+1],aa[k+1],[colors[j],'#246eb9','#85bdd4',colors[j]][k],n,0,0);
        }
        trim.quad(A[0],[A[0][0]-n*.16,A[0][1],a],[B[0][0]-n*.16,B[0][1],b],B[0],'#22272b');
      }
      const inside=(a+b)*.5>(rl+.043)*l&&(a+b)*.5<(rh-.051)*l;
      for(let j=0;j<6;j++)panel(inside?trim:shell,top(a,j/3-1),top(a,(j+1)/3-1),top(b,(j+1)/3-1),top(b,j/3-1),inside?'#384044':white,0,1,0);
    }
    // Painted arches and matt wheel housings stay concentric with the independent wheels.
    for(const n of [-1,1])for(const az of [-axle,axle]){
      for(let j=0;j<18;j++){
        const point=(k,r,inset)=>{const a=Math.PI*k/18,z=az+r*Math.cos(a);return [n*(width(z)-inset),rr+r*Math.sin(a),z];};
        trim.quad(point(j,arch,.052),point(j+1,arch,.052),point(j+1,arch,.192),point(j,arch,.192),black);
        const hub=[n*(w-.315),rr,az];
        trim.tri(hub,point(j,arch+.027,.275),point(j+1,arch+.027,.275),'#171c20');
        shell.quad(point(j,arch,.051),point(j+1,arch,.051),point(j+1,arch+.026,.038),point(j,arch+.026,.038),'#9ca5ac');
      }
    }
    // Rounded bumper cover and horizontal lower air intake. A recessed lamp bucket
    // carries a separate lens/DRL, so only the active optics turn bright at night.
    for(const n of [-1,1]){
      const z=n*l,h=belt(z),bumpWidth=width(z);
      const face=(u,y,depth=0)=>[u*bumpWidth,y,n*(l+depth+(.036-.052*u*u)*Math.sin((y-.17)/(h-.17)*Math.PI))];
      for(let i=0;i<12;i++)for(const [y1,y2,tint] of [[.19,.29,'#b8bec2'],[.29,.405,'#e1e4e5'],[.405,h-.075,white],[h-.075,h+.007,'#d9dfe3']]){
        const a=(i/6-1),b=(i+1)/6-1;panel(shell,face(a,y1),face(b,y1),face(b,y2),face(a,y2),tint,0,0,n);
      }
      for(let i=0;i<12;i++){
        const u=i/6-1,v=(i+1)/6-1;
        const a=top(z,u),b=top(z,v),lead=(point)=>[point[0],point[1]-.014,z+n*.019];
        panel(shell,a,b,lead(b),lead(a),'#dce2e5',0,.6,n);
        panel(shell,lead(a),lead(b),face(v,h+.007),face(u,h+.007),'#cbd2d5',0,.3,n);
      }
      for(const side of [-1,1]){
        const ring=sideRings(z,side);
        for(let j=1;j<ring.length;j++)shell.quad(ring[j-1],ring[j],face(side,Math.min(h+.007,ring[j][1])),face(side,Math.min(h+.007,ring[j-1][1])),'#bcc5c9');
      }
      const zLip=n*(l+.045);trim.glaze=.03;
      trim.quad([-.70,.238,zLip],[.70,.238,zLip],[.54,.335,zLip],[-.54,.335,zLip],black);
      if(n>0)for(let g=0;g<3;g++)box(trim,0,.255+g*.030,zLip+n*.005,.97-g*.024,.007,.010,'#51606a');
      for(const sign of [-1,1]){
        const edge=[[.34,h-.075,l+.051],[.58,h-.060,l+.048],[.71,h-.057,l+.025],[.91,h+.025,l*.94]];
        if(type===6){edge[0][0]=.39;edge[1][1]-=.025;}
        for(let j=0;j<3;j++){
          const path=(k,o,d)=>{const a=edge[k];return [sign*(k===3?width(a[2])-.015:w*a[0]),a[1]+o,n*(a[2]+d)];};
          trim.glaze=.48;trim.quad(path(j,-.058,0),path(j+1,-.058,0),path(j+1,.026,0),path(j,.026,0),'#24313b');
          lamp.quad(path(j,-.009,.005),path(j+1,-.009,.005),path(j+1,.012,.005),path(j,.012,.005),n>0?'#c9e9f5':'#f02e36');
          if(n>0&&j===1){for(let k=0;k<2;k++)box(lamp,sign*w*(.625+k*.057),h-.087,n*(l+.053),.035,.022,.009,'#fff3d6');}
        }
        trim.glaze=0;
        const sy=h-.155;
        if(n>0){trim.quad(face(sign*.75,.31,.042),face(sign*.95,.34,.044),face(sign*.91,sy,.035),face(sign*.76,sy-.03,.041),'#24313b');}
        if(n<0)box(lamp,sign*w*.75,.325,-l-.036,.132,.018,.009,'#b92531');
      }
      box(trim,0,.432,n*(l+.058),.455,.145,.017,'#1e292d');
      if(type!==1){box(trim,0,.434,n*(l+.071),.419,.117,.010,type===6?'#3d6985':'#79a694');}
      if(n<0&&(type===0||type===2))box(lamp,0,h-.078,-l-.05,w*.73,.012,.011,'#d9353a');
      box(trim,0,h-.082,n*(l+.047),.076,.024,.012,'#b9c1c3');
    }
    // The glass and shoulder start on the same cross-section as the bonnet.
    // Fade the first / last roof station to zero rather than capping a step.
    const cabinHeight=z=>curve(f.roof,z)*Math.min(1,Math.max(0,(z-rl)/.055))*Math.min(1,Math.max(0,(rh-z)/.055));
    const baseY=z=>top(z*l,1)[1];
    const rail=(z,side)=>{const k=cabinHeight(z),base=top(z*l,1);
      return [side*(base[0]-(type===3?.132:.189)*k),mix(base[1],hh,k),z*l];};
    const glassSkin=(z,fraction,side)=>{
      const rz=rail(z,side),base=top(z*l,1),x=base[0],y=base[1];
      return [mix(side*x,rz[0],fraction)+side*.014*Math.sin(Math.PI*fraction),mix(y,rz[1],fraction),z*l];
    };
    const crown=(z,u)=>{const r=rail(z,1),k=cabinHeight(z);
      return [u*r[0],r[1]+mix(top(z*l,u)[1]-baseY(z),.057*(1-u*u),k),z*l];};
    // One side light opening with physical pillars. Intermediate loft stations
    // curve the glass without adding spurious dark pillars or gaps.
    const divides=[rl,f.rear-.01,f.b-.022,f.b+.022,f.front+.01,rh];
    const taxiOrVan=type===1||type===2||type===3;
    if(taxiOrVan)divides.push(-.56,-.525);
    const solidD=type===1?rl+.086:rl+.033,dLeaning=type===1?.179:.075;
    divides.push(solidD,solidD+dLeaning,rh-.051,rh-.020,rh-.013);
    const keys=[...new Set([...divides,...f.roof.map(p=>p[0]),f.rear,f.front])];
    for(let j=0;j<32;j++)keys.push(mix(rl,rh,j/31));keys.sort((a,b)=>a-b);
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];if(b-a<.0001)continue;
      const mid=(a+b)*.5,roofPanel=mid>=f.rear&&mid<=f.front;
      const sidePane=mid>rl+.055&&mid<rh-.052&&Math.abs(mid-f.b)>.022&&(!taxiOrVan||mid<-.56||mid>-.525);
      for(const side of [-1,1]){
        const sill=z=>(type===1?.105:.072)+(type===1?.19:.08)*Math.min(1,Math.max(0,(-.41-z)/.43));
        const ribbon=(g,loA,loB,hiA,hiB,col)=>panel(g,glassSkin(a,loA,side),glassSkin(b,loB,side),glassSkin(b,hiB,side),glassSkin(a,hiA,side),col,side,0,0);
        const sa=sill(a),sb=sill(b),peak=.914;
        ribbon(shell,0,0,sa,sb,white);
        ribbon(trim,sa,sb,sa+.018,sb+.018,'#2c3337');
        ribbon(trim,peak,peak,peak+.023,peak+.023,'#2c3337');
        ribbon(shell,peak+.023,peak+.023,1,1,white);
        const clear=(z,s)=>mix(s+.018,peak,Math.max(0,Math.min(1,(z-solidD)/dLeaning)));
        const ca=clear(a,sa),cb=clear(b,sb);
        ribbon(sidePane?glass:trim,sa+.018,sb+.018,ca,cb,sidePane?'#d4dfe1':'#30393e');
        ribbon(shell,ca,cb,peak,peak,white);
      }
      for(let j=0;j<7;j++){
        const u=j/3.5-1,v=(j+1)/3.5-1;
        const cowling=mid>rh-.013,seal=mid>rh-.02||mid<rl+.018;
        const g=roofPanel||cowling?shell:seal?trim:glass;
        panel(g,crown(a,u),crown(a,v),crown(b,v),crown(b,u),g===shell?white:g===trim?'#343c40':'#d2dfe5',0,1,0);
      }
    }
    // Narrow A/D pillars follow the glazing independently of its tessellation.
    for(const side of [-1,1])for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i],mid=(a+b)*.5;
      if(b-a<.0001||mid>=f.rear&&mid<=f.front)continue;
      const p=(z,u)=>{const v=crown(z,side*u);v[1]+=.003;return v;};
      panel(shell,p(a,1),p(a,.942),p(b,.942),p(b,1),white,side*.25,1,0);
      panel(trim,p(a,.942),p(a,.924),p(b,.924),p(b,.942),'#2c353a',side*.25,1,0);
    }
    // A dark tub, instrument hood, seats and driver read through the actual windows.
    const floorHeight=f.shoulder+.072;
    box(trim,0,floorHeight-.226,-.115,1.48,.071,l*(rh-rl)*.79,'#353b3c');
    for(const zz of [-.92,.29])for(const sign of [-1,1]){
      const x=sign*.396,z=zz*l/2.3,y=floorHeight;
      profile(trim,[[y+.006,.235,.215,z,x],[y+.088,.224,.210,z,x],[y+.30,.195,.09,z-.09,x]],10,'#465056');
      profile(trim,[[y+.28,.083,.05,z-.085,x],[y+.34,.118,.067,z-.102,x],[y+.406,.10,.058,z-.108,x]],8,'#515b60');
    }
    const driverX=-.396,driverY=floorHeight+.24,typeLift=type===3?.050:0;
    profile(trim,[[driverY-.115,.156,.089,.27,driverX],[driverY+.022,.155,.102,.29,driverX],[driverY+.081,.08,.062,.29,driverX]],10,'#344247');
    profile(trim,[[driverY+.064+typeLift,.057,.049,.31,driverX],[driverY+.146+typeLift,.088,.081,.32,driverX],[driverY+.22+typeLift,.078,.069,.30,driverX]],10,'#b6937e');
    profile(trim,[[driverY+.16+typeLift,.087,.079,.299,driverX],[driverY+.222+typeLift,.076,.064,.292,driverX],[driverY+.234+typeLift,.040,.042,.285,driverX]],10,'#333334');
    box(trim,0,baseY(f.front)+.113,l*f.front+.40,1.46,.12,.32,'#283136');
    for(let j=0;j<12;j++){const at=k=>[driverX+.156*Math.cos(k*Math.PI/6),driverY+.001+.094*Math.sin(k*Math.PI/6),.705+.087*Math.sin(k*Math.PI/6)];
      tube(trim,at(j),at(j+1),.012,.012,5,'#22282c');}
    for(const n of [-1,1]){
      const shoulder=[driverX+n*.125,driverY+.025,.30],elbow=[driverX+n*.172,driverY-.085,.454];
      const hand=[driverX+n*.137,driverY+.040,.725];
      tube(trim,shoulder,elbow,.054,.043,7,'#36494f');tube(trim,elbow,hand,.043,.029,7,'#425258');
      profile(trim,[[hand[1]-.030,.031,.039,hand[2],hand[0]],[hand[1]+.032,.025,.034,hand[2],hand[0]]],7,'#ae8b78');
    }
    for(const side of [-1,1]){
      const z=l*f.front+.08,y=baseY(z/l)+.146;
      tube(trim,[side*(width(z)-.050),y-.062,z],[side*(w+.079),y-.010,z-.023],.022,.028,6,'#212a30');
      const x=side*(w+.104);
      profile(shell,[[y-.043,.069,.080,z,x],[y+.002,.115,.121,z-.019,x],[y+.046,.081,.095,z-.024,x]],12,'#d6dce0');
      box(trim,x,y+.010,z-.106,.136,.054,.032,'#8198a7');
      for(const k of [-.53,f.b,.46]){
        const P=(amount,dy)=>sidePoint(l*(k+dy*.023),amount,side,.007);
        tube(trim,P(.31,-1),P(belt(k*l)-.129,0),.006,.005,4,'#39424a');
      }
      for(const k of [-.46,-.07]){
        const yy=belt(k*l)-.126;const a=sidePoint(k*l-.070,yy,side,.010),b=sidePoint(k*l+.073,yy+.004,side,.009);
        tube(trim,a,b,.017,.013,6,'#647179');
      }
      if(type===2||type===3){const a=crown(-.61,side*.86),b=crown(.18,side*.86);
        a[1]+=.041;b[1]+=.041;tube(trim,a,b,.025,.024,8,'#667580');}
    }
    // Wiper rests on the lower third of the windscreen, aligned to its crown.
    for(const [u,v,z1,z2] of [[-.72,-.06,rh-.054,rh-.067],[-.10,.67,rh-.047,rh-.075]]){
      const a=crown(z1,u),b=crown(z2,v);a[1]+=.007;b[1]+=.007;tube(trim,a,b,.006,.005,5,'#1d282f');
    }
    if(taxiOrVan){
      // Rear hatch, wiper and high-mounted stop lamp belong to the body.
      // The stamped metal spoiler follows the crown above the rear glass.
      const lip=(u,back,low)=>{const p=crown(f.rear+.008,u*.97);p[1]+=.025-.022*low;p[2]-=back*(.083+.038*(1-u*u));return p;};
      for(let j=0;j<10;j++){
        const a=j*.2-1,b=(j+1)*.2-1;
        panel(shell,lip(a,0,0),lip(b,0,0),lip(b,1,0),lip(a,1,0),white,0,1,0);
        panel(trim,lip(a,1,0),lip(b,1,0),lip(b,1,1),lip(a,1,1),'#515b61',0,0,-1);
        if(j>=3&&j<7){
          const brake=(u,k)=>{const p=lip(u,1,k);p[2]-=.003;return p;};
          panel(lamp,brake(a,.32),brake(b,.32),brake(b,.80),brake(a,.80),'#c52432',0,0,-1);
        }
      }
      const a=crown(rl+.039,.41),b=crown(rl+.057,-.37);a[2]-=.010;b[2]-=.010;
      tube(trim,a,b,.010,.006,6,'#333b40');
      box(trim,0,.665,-l-.041,.23,.030,.020,'#677175');
      for(const sign of [-1,1]){
        const x=sign*w*.584;
        tube(trim,[x,.355,-l-.038],[sign*w*.641,belt(-l)-.15,-l-.028],.006,.005,5,'#616a70');
      }
    }
    const decal=type===1?FutianTransitDesign.makeTaxiDetail(kit,{shell,trim,lamp},{...s,sidePoint,belt,lower}):null;
    if(type===6){box(trim,0,hh+.096,-.1,.46,.093,.18,'#213037');box(lamp,0,hh+.099,-.005,.39,.054,.008,'#9fdbbf');}
    return {shell:smooth(shell.geom()),trim:trim.geom(),glass:smooth(glass.geom()),lamp:lamp.geom(),...(decal?{decal}:{})};
  }
  function cityBus(s,kit){
    const {w,l,rr,hh,axle}=s,{MeshData,cuboid:box,tube,profile}=kit;
    const shell=new MeshData(),trim=new MeshData(),glazing=new MeshData(),lamp=new MeshData();
    shell.glaze=.52;
    const xAt=z=>w-.146*Math.abs(z/l)**12;
    const bottom=z=>{
      const dz=Math.abs(Math.abs(z)-axle),r=rr+.056;
      return dz<=r?rr+Math.sqrt(Math.max(0,r*r-dz*dz)):.23;
    };
    const zs=Array.from({length:25},(_,i)=>l*(i/12-1));
    for(const a of [-axle,axle])for(let j=0;j<=12;j++)zs.push(a+(rr+.056)*Math.cos(j*Math.PI/12));
    zs.sort((a,b)=>a-b);
    for(let i=1;i<zs.length;i++){
      const a=zs[i-1],b=zs[i];if(b-a<.0001)continue;
      for(const n of [-1,1]){
        const side=(z,y,inset=0)=>[n*(xAt(z)-inset),y,z],lowerColor='#729d9e';
        shell.quad(side(a,bottom(a),.065),side(b,bottom(b),.065),side(b,1.055),side(a,1.055),lowerColor);
        shell.quad(side(a,1.055),side(b,1.055),side(b,1.17,.006),side(a,1.17,.006),'#ecede7');
        trim.quad(side(a,1.17,.006),side(b,1.17,.006),side(b,1.207,.008),side(a,1.207,.008),'#2d424a');
        trim.quad(side(a,2.54,.025),side(b,2.54,.025),side(b,2.68,.025),side(a,2.68,.025),'#263b45');
        shell.quad(side(a,2.68,.025),side(b,2.68,.025),side(b,2.83,.066),side(a,2.83,.066),'#e2e7e5');
        shell.quad(side(a,2.83,.066),side(b,2.83,.066),side(b,2.86,.20),side(a,2.86,.20),'#eef0ed');
        const gl=(z,y)=>side(z,y,.036);
        glazing.quad(gl(a,1.202),gl(b,1.202),gl(b,2.55),gl(a,2.55),'#bfced1');
      }
      shell.quad([-xAt(a)+.20,2.86,a],[xAt(a)-.20,2.86,a],[xAt(b)-.20,2.86,b],[-xAt(b)+.20,2.86,b],'#dae0df');
    }
    for(const n of [-1,1]){
      for(const k of [-.974,-.77,-.50,-.23,.04,.31,.58,.79,.97]){
        const z=k*l;box(trim,n*(xAt(z)-.026),1.88,z,.065,1.37,.068,'#26353c');
      }
      for(const k of [-.46,.66]){
        const z=k*l;
        if(n>0)for(const e of [-1,0,1])box(trim,n*(xAt(z)+.004),1.41,z+e*.51,.034,e?2.30:2.19,.042,'#303c42');
      }
      for(const k of [-.65,-.34,-.027,.29]){
        const x=n*.82,z=l*k;
        profile(trim,[[.925,.215,.18,z,x],[1.028,.22,.18,z,x],[1.42,.197,.08,z-.135,x],[1.49,.126,.049,z-.134,x]],8,'#4c6e73');
      }
      tube(trim,[n*.66,2.28,-3.60],[n*.66,2.28,3.64],.026,.026,6,'#b5aa91');
      for(const k of [-.62,-.18,.36])tube(trim,[n*.73,1.0,k*l],[n*.73,2.34,k*l],.022,.022,6,'#bbafa0');
    }
    const face=(x,y,end,zoff=0)=>[x,y,end*(l-.09*Math.max(0,y-1.15)+zoff-.09*(Math.abs(x)/w)**4)];
    for(const end of [-1,1]){
      for(let i=0;i<8;i++){
        const x=mix(-xAt(l),xAt(l),i/8),X=mix(-xAt(l),xAt(l),(i+1)/8);
        for(const [a,b,col,g] of [[.24,.40,'#47636e',trim],[.40,.75,'#87a5a5',shell],[.75,1.17,'#e4e8e6',shell],
          [1.17,1.23,'#273842',trim],[1.23,2.48,'#cfdbdc',glazing],[2.48,2.69,'#21303c',trim],[2.69,2.83,'#d8e1e0',shell]]){
          panel(g,face(x,a,end),face(X,a,end),face(X,b,end),face(x,b,end),col,0,0,end);
        }
      }
      for(const n of [-1,1]){
        const x=n*.82;
        box(trim,x,.868,end*(l+.029),.37,.175,.058,'#24343e');
        for(let k=0;k<2;k++)box(lamp,n*(.734+k*.126),.858,end*(l+.064),.081,.047,.016,end>0?'#f0f4eb':'#ef3938');
        box(lamp,n*.858,.908,end*(l+.066),.22,.015,.015,end>0?'#bfe3f1':'#f02b37');
        tube(trim,face(n*.08,1.273,end,.015),face(n*.69,1.316,end,.015),.009,.009,5,'#252d32');
        box(trim,n*(w+.059),2.145,end*(l-.42),.142,.231,.124,'#26333a');
      }
    }
    box(trim,0,.765,0,2.14,.109,7.96,'#39484e');
    box(trim,-.53,1.225,l-.58,1.02,.204,.49,'#38444a');
    profile(trim,[[1.10,.19,.115,l-.83,-.55],[1.46,.205,.126,l-.85,-.55],[1.54,.084,.070,l-.83,-.55]],9,'#364e53');
    profile(trim,[[1.53,.065,.067,l-.81,-.55],[1.63,.092,.081,l-.81,-.55],[1.725,.063,.056,l-.82,-.55]],10,'#b49680');
    box(trim,0,hh-.010,-1.03,1.33,.166,2.49,'#a5b4b6');
    for(let k=0;k<14;k++)box(trim,0,hh+.076,-2.14+k*.16,1.12,.014,.035,'#667477');
    return {shell:smooth(shell.geom()),trim:trim.geom(),glass:smooth(glazing.geom()),lamp:lamp.geom(),decal:FutianTransitDesign.makeBusMarks(w,l)};
  }
  return {passenger,cityBus,smooth};
})();
