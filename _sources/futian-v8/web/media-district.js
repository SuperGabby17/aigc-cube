// Editorial artwork is drawn once. The facades share one texture and one LED program.
(() => {
  'use strict';
  const T=window.THREE,TAU=Math.PI*2;
  const inkFont='"PingFang SC","Microsoft YaHei",sans-serif';
  const films=[
    ['潮汐潜航','深海影像馆','PELAGIC CINEMA','#44eeef','#056888','#051d39','jelly'],
    ['花期','夜间植物展','AFTER DARK BOTANICA','#ff549c','#a61968','#260d39','petal'],
    ['磁悬夜行','湾区实验列车','BAY TRANSIT','#73f6ec','#2370be','#101c55','rail'],
    ['弦外之音','电子音乐现场','WAVE / LIVE','#ff74ba','#9f3299','#211442','rings'],
    ['微光轨道','天文影像季','ORBITAL SCREEN','#b1b1ff','#6659e9','#131541','moon'],
    ['鳐游','深海设计展','ABYSSAL FORM','#85fff2','#087f98','#0b2846','ray'],
    ['风暴跑团','夜跑装备','RUN / CITY','#d4ff68','#528f39','#102d30','shoe'],
    ['蓝调时分','城市爵士现场','BLUE HOUR','#62c8ff','#3755d8','#141b4e','brass'],
    ['夜市开场','金田夜食','LATE SHIFT KITCHEN','#ff97a6','#cc385a','#351748','bowl'],
    ['漫游声场','沉浸音乐放映','SURROUND SOUND','#f79dff','#7645c5','#221748','ear'],
    ['城市夜航','湾区夜班服务','NIGHT SERVICE','#62e9ef','#236fc6','#0b2447','rail'],
    ['入夜来读','金田文化街','READ INTO THE NIGHT','#ff89c2','#923768','#361a45','ribbon']
  ];
  // [mapped building, artwork, normal x/z, centre height, width, height, mounting profile, wall fraction]
  // Under-16 m retail crowns sit above the existing shop fascia.
  const placements=[
    [269895567,11,0,1,14.1,39,3.1,'strip',.68],[269895572,8,1,0,14.7,25,2.2,'strip'],
    [270044907,2,1,0,13.55,18,3.45,'strip'],[617162834,0,.60,.80,169,34,15,'wrap'],
    [617162834,1,0,1,44,22,28,'tall',.63],[617162834,10,1,0,41,29,8,'wide'],
    [270044916,5,.50,.85,154,34,16,'wrap'],[270044916,9,1,0,42,17,29,'tall'],
    [160902163,4,.48,.88,139,35,15.3,'wrap'],[160902163,2,0,1,30,34,5.5,'strip'],
    [270044025,3,.2,1,100,33,16,'wide'],[270044025,10,1,0,26,26,8,'wide'],
    [545448764,7,.06,1,112,26,17,'wide'],[545448765,1,0,1,75,14,30,'tall'],
    [270044910,6,0,1,126,35,12,'wide'],[612997286,4,.2,-1,111,28,18,'wide'],
    [925221214,10,0,1,129,33,13,'wide'],[776141685,1,.35,1,88,35,12,'wide'],
    [345406920,3,.2,1,114,21,22,'wide'],[237818420,7,-.42,1,134,30,15,'wide'],
    [269895565,11,-.38,1,132,35,14,'wide'],[304053218,9,-.62,1,87,38,12.2,'wrap'],
    [617162822,5,-.58,1,180,34,16,'wrap'],[617162830,4,-.55,1,184,32,12.4,'wrap'],
    [269895573,1,-1,.06,148,16,29,'tall'],[529086136,3,-.25,1,207,36,14.5,'wide'],
    [529086137,0,-.62,1,144,31,15.5,'wrap'],[529086138,6,-.24,1,158,37,13.4,'wide'],
    [776182836,3,-.30,1,76,31,13.5,'wide'],[269950857,2,-.35,1,155,33,12,'wide'],
    [237818424,1,-.1,1,152,23,21,'wide'],[773719239,8,0,-1,25,31,8,'wide'],
    [529086139,7,-1,0,94,25,18,'wide'],[269950840,9,-1,.15,88,15,30,'tall']
  ];
  function seed(n){return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);}
  function ellipse(c,x,y,rx,ry,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);}
  function fill(c,col){c.fillStyle=col;c.fill();}
  function stroke(c,col,width){c.strokeStyle=col;c.lineWidth=width;c.stroke();}
  function radial(c,x,y,r,stops){const g=c.createRadialGradient(x,y,0,x,y,r);for(const [u,k] of stops)g.addColorStop(u,k);return g;}
  function curve(c,points){c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.bezierCurveTo(...p);}
  function illustration(c,kind,color,mid,rng){
    c.lineJoin='round';c.lineCap='round';
    if(kind==='jelly'){
      c.save();c.rotate(-.23);
      for(let i=0;i<33;i++){
        const x=-65+i*4.0,k=Math.abs(x)/65,end=104+35*Math.sin(i*.37);
        curve(c,[[x,-4],[x+21,35,x-30,47,x-5,70],[x+34,83,x-24,end-11,x+15,end]]);
        stroke(c,i%3===0?'#c4fff2':color,i%5===0?1.8:.7);
        if(i%3===0){for(let n=0;n<12;n++){let a=n/12;ellipse(c,x+12*Math.sin(8*a+i),5+94*a,.8+1.2*rng(),1.7);fill(c,'#7cedff');}}
      }
      curve(c,[[-82,-4],[-78,-103,61,-124,84,-7],[61,13,43,-5,27,6],[13,16,-4,-1,-20,8],[-43,21,-64,-4,-82,-4]]);c.closePath();
      fill(c,radial(c,-28,-77,112,[[0,'#edfff4'],[.23,'#a3fff4'],[.53,color],[.77,mid],[1,'#9dfcf2']]));stroke(c,'#bffffc',1.6);
      for(let i=-7;i<=7;i++){curve(c,[[i*9.1,-2],[i*11,-35,i*5-12,-78,-7,-81]]);stroke(c,i%2?'#5bbfc7':'#c2fff7',.8);}
      for(let i=0;i<110;i++){let x=rng()*142-71,y=-rng()*78;if(x*x/75**2+(y+5)**2/88**2<.80){ellipse(c,x,y,.45+rng()*.9,.45+rng()*.7);fill(c,'#c0fff2');}}
      c.restore();return;
    }
    if(kind==='petal'){
      const light=['#ffc4df','#ff7faf','#ff5f9e','#ed5297','#ffb8dd'];
      for(let j=0;j<7;j++){
        c.save();c.rotate(j*TAU/7+.25);const g=c.createLinearGradient(0,0,0,-108);g.addColorStop(0,'#74255c');g.addColorStop(.48,color);g.addColorStop(1,light[j%5]);
        curve(c,[[0,1],[-31,-25,-55,-72,-22,-102],[-8,-117,3,-116,10,-96],[35,-115,47,-78,32,-52],[20,-27,8,-12,0,1]]);fill(c,g);
        for(let k=-3;k<=3;k++){curve(c,[[1,-7],[k*4,-27,k*10,-67,k*8-1,-88]]);stroke(c,'#f893c1',.9);}
        c.restore();
      }for(let i=0;i<32;i++){const a=rng()*TAU,r=rng()*22;ellipse(c,r*Math.cos(a),r*Math.sin(a),2+rng()*2,1.9);fill(c,i%3?'#ffe7ab':'#ffb7aa');}return;
    }
    if(kind==='rail'){
      c.save();c.rotate(-.16);
      for(let j=0;j<7;j++){c.beginPath();c.moveTo(-132,57+j*4);c.lineTo(128,48+j*2.4);stroke(c,j%2?color:'#477492',j%2?1.7:1);}
      const g=c.createLinearGradient(0,-51,0,58);g.addColorStop(0,'#d5fbff');g.addColorStop(.20,'#769bb4');g.addColorStop(.45,'#183a59');g.addColorStop(.49,'#76eced');g.addColorStop(.56,'#d9fbf8');g.addColorStop(.70,'#a7ccda');g.addColorStop(1,'#374d6f');
      curve(c,[[-138,-31],[-83,-42,-7,-49,39,-38],[73,-29,116,15,127,25],[135,39,112,47,88,50],[23,56,-67,52,-138,51]]);c.closePath();fill(c,g);stroke(c,'#a5e0e7',1.6);
      curve(c,[[31,-29],[61,-27,92,4,103,16],[81,13,62,3,47,-4],[42,-12,35,-21,31,-29]]);fill(c,'#153c5c');
      for(let i=0;i<5;i++){c.fillStyle='#1f435d';c.fillRect(-125+33*i,-21,23,15);}
      ellipse(c,111,28,10,2.7,.18);fill(c,'#f4fff3');c.restore();return;
    }
    if(kind==='rings'||kind==='ear'){
      c.save();c.rotate(kind==='ear'?-.41:-.26);c.scale(.83,1);
      for(let i=80;i>=0;i--){let r=20+i*.95;ellipse(c,0,0,r,r*.92);stroke(c,i%9===0?'#ffe7fb':i%4===0?color:mid,i%9===0?1.75:.85);}
      if(kind==='ear'){
        curve(c,[[-90,2],[-103,-115,60,-144,91,-25],[98,-4,98,9,92,24]]);stroke(c,'#f4cfff',12);
        for(const x of [-83,85]){ellipse(c,x,24,21,48,x<0?-.16:.20);fill(c,'#df9cea');stroke(c,color,3);ellipse(c,x+3,24,10,36);fill(c,'#62387c');}
      }else{ellipse(c,0,0,24,22);fill(c,'#ffbde8');ellipse(c,0,0,7,6);fill(c,'#502945');}
      c.restore();return;
    }
    if(kind==='moon'){
      c.save();c.rotate(-.38);ellipse(c,0,0,114,40);stroke(c,color,3);
      ellipse(c,0,0,72,72);fill(c,radial(c,-24,-33,103,[[0,'#f3dcff'],[.29,'#ccccff'],[.69,mid],[1,'#302d69']]));
      c.save();c.clip();for(let i=0;i<640;i++){const x=rng()*150-75,y=rng()*150-75;c.globalAlpha=.06+.22*rng();ellipse(c,x,y,.6+5.5*rng(),1+2*rng());fill(c,i%2?'#423679':'#faeeff');}c.restore();
      c.beginPath();c.ellipse(0,0,114,40,0,0,Math.PI);stroke(c,'#efbdfb',5);c.beginPath();c.ellipse(0,0,124,44,0,0,Math.PI);stroke(c,color,1.1);ellipse(c,104,-44,7,7);fill(c,'#f7d6ff');c.restore();return;
    }
    if(kind==='ray'){
      c.save();c.rotate(.18);
      curve(c,[[0,-44],[-19,-63,-67,-47,-109,-85],[-99,-42,-85,-3,-42,21],[-20,35,-17,49,-2,51],[15,36,24,17,46,6],[92,-21,99,-56,119,-83],[70,-42,24,-46,0,-44]]);
      fill(c,radial(c,6,-16,115,[[0,'#d9fffc'],[.36,'#66e6dc'],[.78,'#368fb5'],[1,'#8ef0ee']]));stroke(c,color,1.4);
      curve(c,[[-2,23],[-20,58,33,74,7,133]]);stroke(c,'#a0fff4',3.4);
      for(let i=0;i<17;i++){let k=i/17;curve(c,[[-104+100*k,-69+37*k],[-84+57*k,-35+39*k,-71+49*k,-7+17*k,-25+20*k,20+20*k]]);stroke(c,'#81d9da',1);}
      c.restore();return;
    }
    if(kind==='shoe'){
      c.save();c.rotate(-.23);
      curve(c,[[-108,18],[-120,1,-100,-28,-88,-44],[-73,-29,-49,-13,-35,-24],[-19,-45,-18,-58,0,-56],[25,-27,41,-2,65,2],[86,6,111,7,119,26],[93,45,50,57,10,53],[-41,51,-96,46,-108,18]]);
      const g=c.createLinearGradient(0,-64,0,55);g.addColorStop(0,'#efffd6');g.addColorStop(.5,color);g.addColorStop(1,'#52824c');fill(c,g);
      curve(c,[[-110,22],[-60,48,56,51,118,24],[119,45,59,65,5,64],[-48,62,-100,55,-110,39]]);fill(c,'#e4ffc7');
      for(let i=0;i<5;i++){c.beginPath();c.moveTo(-22+i*12,-26+i*4);c.lineTo(-3+i*12,-39+i*5);stroke(c,'#4d7f4e',3.2);}
      for(let j=0;j<4;j++)for(let i=0;i<18;i++){ellipse(c,-78+i*7+j,5+j*4,.8,1.2);fill(c,'#5c9154');}c.restore();return;
    }
    if(kind==='brass'){
      c.save();c.rotate(-.25);for(let j=0;j<3;j++){let x=-20+j*13;curve(c,[[x,-45],[x+5,-10,x-9,39,x+11,36],[x+26,32,x+24,0,x+24,-11]]);stroke(c,j%2?'#ffd1dc':'#9fe3ff',5);}
      curve(c,[[-94,-26],[-75,-26,-60,-3,-32,-5],[4,-7,45,-22,66,-35],[76,-45,85,-61,94,-77],[112,-45,108,-5,106,17],[64,4,53,-9,22,-4],[-16,5,-44,13,-71,5]]);fill(c,'#a2d7f8');stroke(c,color,2);
      ellipse(c,101,-31,11,48,-.12);fill(c,'#4c6dae');stroke(c,'#e8f5ff',3);c.restore();return;
    }
    if(kind==='bowl'){
      for(let i=0;i<4;i++){const x=-48+i*30;curve(c,[[x,-32],[x-25,-61,x+20,-74,x,-96]]);stroke(c,'#fdbace',2);}
      curve(c,[[-107,1],[-86,68,-10,90,38,63],[69,49,98,26,107,1]]);c.closePath();fill(c,'#f9a8af');
      ellipse(c,0,0,107,32);fill(c,'#773957');stroke(c,'#ffe4cc',5);
      for(let i=0;i<13;i++){curve(c,[[-78+i*5,-5],[-54+i*4,-35,10+i*3,34,70-i*3,-4]]);stroke(c,i%2?'#e7c39c':'#f7dbaf',2);}
      for(let i=0;i<5;i++){ellipse(c,18+i*9,-9+i*.7,4.5,5);fill(c,'#9acf9b');}return;
    }
    for(let j=0;j<17;j++){const shift=j*3.1;curve(c,[[-109,-47+shift],[8,-120+shift,-2,127-shift,105,58-shift]]);stroke(c,j%5===0?'#fff0f4':color,2.2);}
  }
  function artwork(atlas,film,index,mode) {
    const [title,shop,edition,col,mid,dark,kind]=film;
    const x=index%4*512,y=Math.floor(index/4)*256,r=seed(9821+index*73);
    atlas.save();atlas.translate(x,y);atlas.beginPath();atlas.rect(0,0,512,256);atlas.clip();
    const bg=atlas.createLinearGradient(0,-40,520,270);bg.addColorStop(0,dark);bg.addColorStop(.49,mid);bg.addColorStop(1,dark);atlas.fillStyle=bg;atlas.fillRect(0,0,512,256);
    atlas.fillStyle=radial(atlas,330,90,230,[[0,col+'85'],[.66,mid+'36'],[1,dark+'00']]);atlas.fillRect(0,0,512,256);
    for(let s=0;s<180;s++){const u=r()*512,v=r()*256,rad=.25+r()*.8;atlas.globalAlpha=.14+r()*.37;ellipse(atlas,u,v,rad,rad);fill(atlas,'#daeeee');}atlas.globalAlpha=1;
    atlas.save();atlas.translate(mode==='tall'?358:350,123);atlas.scale(.98,1);illustration(atlas,kind,col,mid,r);atlas.restore();
    const shade=atlas.createLinearGradient(0,0,300,0);shade.addColorStop(0,dark+'ce');shade.addColorStop(.63,dark+'80');shade.addColorStop(1,dark+'00');atlas.fillStyle=shade;atlas.fillRect(0,0,315,256);
    atlas.fillStyle=col;atlas.fillRect(17,22,24,3);atlas.font='600 11px '+inkFont;atlas.fillText(edition,47,28);
    atlas.fillStyle='#f1f8fa';atlas.font='800 '+(title.length>3?43:63)+'px '+inkFont;atlas.fillText(title,15,157,226);
    atlas.font='500 17px '+inkFont;atlas.fillStyle=col;atlas.fillText(shop,18,190,195);
    atlas.fillStyle=col;atlas.fillRect(18,224,70,1.8);
    for(let k=0;k<19;k++)if(r()>.24)atlas.fillRect(392+k*4,226,1.1,5+r()*6);
    atlas.restore();
  }
  function makeAtlas(){
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1024;const c=canvas.getContext('2d',{alpha:false});c.fillStyle='#111b2b';c.fillRect(0,0,2048,1024);
    films.forEach((film,i)=>artwork(c,film,i,'wide'));
    // Portrait surfaces share a dedicated band. Physically tall screens keep glyphs upright.
    for(let t=0;t<2;t++){
      const id=[1,9][t],f=films[id],x=t*512,y=768;c.save();c.translate(x,y);c.scale(2,0.5);
      const g=c.createLinearGradient(0,0,250,500);g.addColorStop(0,f[5]);g.addColorStop(.68,f[4]);g.addColorStop(1,f[5]);c.fillStyle=g;c.fillRect(0,0,256,512);
      c.fillStyle=f[3];c.font='600 13px '+inkFont;c.fillText(f[2],15,37,224);
      c.font='800 '+(f[0].length>2?'51':'74')+'px '+inkFont;c.fillStyle='#fff5fe';c.fillText(f[0],12,122,232);
      c.fillStyle=f[3];c.font='500 16px '+inkFont;c.fillText(f[1],15,157);
      c.save();c.translate(128,307);c.scale(1.04,1.04);illustration(c,f[6],f[3],f[4],seed(t*19+18));c.restore();
      c.fillStyle=f[3];c.fillRect(16,465,76,2);c.restore();
    }
    for(const [i,id] of [11,2,8].entries()){
      const f=films[id],y=768+i*84;c.save();c.translate(1024,y);c.beginPath();c.rect(0,0,1024,84);c.clip();
      c.fillStyle=f[3];c.fillRect(0,0,1024,84);c.fillStyle=f[5];c.fillRect(0,0,222,84);
      c.fillStyle=f[3];c.font='700 29px '+inkFont;c.fillText(f[1],17,53,196);
      c.fillStyle=f[5];c.font='900 56px '+inkFont;c.fillText(f[0],242,63,492);
      c.font='700 13px '+inkFont;c.fillText(f[2],586,49,226);
      for(let k=0;k<4;k++){const x=858+k*37;c.beginPath();c.moveTo(x,12);c.lineTo(x+25,42);c.lineTo(x,74);stroke(c,f[5],6);}
      c.restore();
    }
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;return map;
  }
  const normalize=(x,z)=>{const len=Math.hypot(x,z)||1;return [x/len,z/len];};
  const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  function orderedEdges(ring){
    const r=ring.slice();if(distance(r[0],r.at(-1))<.01)r.pop();
    if(r.reduce((sum,a,i)=>{const b=r[(i+1)%r.length];return sum+a[0]*b[1]-a[1]*b[0];},0)>0)r.reverse();
    return r.map((a,i)=>{const b=r[(i+1)%r.length],d=distance(a,b),u=normalize(b[0]-a[0],b[1]-a[1]);return {a,b,d,u,n:[-u[1],u[0]]};});
  }
  function selectWall(ring,normal,width,type,fraction){
    const E=orderedEdges(ring);let best=null,high=-Infinity;
    if(type==='wrap')for(const [i,l] of E.entries()){
      const r=E[(i+1)%E.length],cross=l.u[0]*r.u[1]-l.u[1]*r.u[0];if(cross>-.50||l.d<7||r.d<7)continue;
      const n=normalize(l.n[0]+r.n[0],l.n[1]+r.n[1]),dot=n[0]*normal[0]+n[1]*normal[1];
      const left=Math.min(l.d-.7,width*.61),right=Math.min(r.d-.7,width-left);if(left+right<width*.76)continue;
      const score=dot+.06*(left+right)/width;if(score<=high)continue;
      high=score;const a=l.b,point=(edge,k)=>[a[0]+edge.u[0]*k+edge.n[0]*.83,a[1]+edge.u[1]*k+edge.n[1]*.83];
      const path=[point(l,-left),point(l,0)];
      for(let j=1;j<6;j++){const f=j/6,t=normalize(l.n[0]*(1-f)+r.n[0]*f,l.n[1]*(1-f)+r.n[1]*f);path.push([a[0]+t[0]*.83,a[1]+t[1]*.83]);}
      path.push(point(r,0),point(r,right));best=path;
    }
    if(best)return best;
    for(const e of E){
      const actual=Math.min(width,e.d-1.1);if(actual<Math.min(8,width*.55))continue;
      const score=e.n[0]*normal[0]+e.n[1]*normal[1]+.45*actual/width;if(score<=high)continue;
      high=score;const m=Math.max(actual/2+.5,Math.min(e.d-actual/2-.5,e.d*fraction));
      best=[m-actual/2,m+actual/2].map(s=>[e.a[0]+e.u[0]*s+e.n[0]*.84,e.a[1]+e.u[1]*s+e.n[1]*.84]);
    }
    return best;
  }
  function rect(film,mode){
    let x=film%4*512,y=Math.floor(film/4)*256,w=512,h=256;
    if(mode==='tall'){x=film===1?0:512;y=768;}
    if(mode==='strip'){x=1024;y=768+Math.max(0,[11,2,8].indexOf(film))*84;w=1024;h=84;}
    return [(x+1.5)/2048,1-(y+h-1.5)/1024,(w-3)/2048,(h-3)/1024];
  }
  function surfaceData(){return {pos:[],uv:[],box:[],tune:[],hue:[],idx:[]};}
  function append(buf,path,y,h,tile,controls,col,halo){
    const pos=buf.pos,start=pos.length/3,L=[0];for(let i=1;i<path.length;i++)L.push(L.at(-1)+distance(path[i-1],path[i]));
    for(let i=0;i<path.length;i++){
      const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)],u=normalize(next[0]-prev[0],next[1]-prev[1]),n=[-u[1],u[0]];
      let [x,z]=path[i],across=L[i]/L.at(-1),span=h;
      if(halo){
        const pad=2.6,edge=i===0?-pad:i===path.length-1?pad:0;
        x+=u[0]*edge-n[0]*.34;z+=u[1]*edge-n[1]*.34;across=(L[i]+edge)/L.at(-1);span+=2*pad;
      }
      pos.push(x,y-span*.5,z,x,y+span*.5,z);
      const extend=(span-h)/(2*h);buf.uv.push(across,-extend,across,1+extend);
      for(let k=0;k<2;k++){buf.box.push(...tile);buf.tune.push(...controls);buf.hue.push(col.r,col.g,col.b);}
      if(i>0){const p=start+i*2;buf.idx.push(p-2,p,p-1,p-1,p,p+1);}
    }
  }
  function geometry(buf){
    const g=new T.BufferGeometry();for(const [name,items,size] of [['position',buf.pos,3],['uv',buf.uv,2],['tile',buf.box,4],['tune',buf.tune,4],['hue',buf.hue,3]])g.setAttribute(name,new T.Float32BufferAttribute(items,size));g.setIndex(buf.idx);g.computeBoundingSphere();return g;
  }
  const vertex=`attribute vec4 tile,tune;attribute vec3 hue;
    varying vec4 rect,show;varying vec2 st;varying vec3 ledColor;varying float range;
    void main(){rect=tile;show=tune;st=uv;ledColor=hue;vec4 mv=modelViewMatrix*vec4(position,1.);
    range=-mv.z;gl_Position=projectionMatrix*mv;}`;
  const filmShader=`uniform sampler2D poster;uniform float clock;
    varying vec4 rect,show;varying vec2 st;varying vec3 ledColor;varying float range;
    void main(){
      float t=clock+show.z;vec2 p=st;float wave=.5+.5*sin(.76*t-st.y*6.2),fx=0.;
      float graphic=smoothstep(.43,.62,st.x)*(1.-smoothstep(.96,1.,st.x));
      if(show.w>.5 && show.w<1.5)graphic=smoothstep(.32,.47,1.-st.y)*(1.-smoothstep(.83,.95,1.-st.y));
      if(show.w>1.5){
        float beam=fract(t*.14);fx=.12*exp(-abs(fract(st.x*.43-beam)-.5)*19.);
      }else{
        // Motifs breathe and drift independently of the stationary, readable typography.
        p.y+=(.010*sin(t*.83+st.x*8.)+.009*cos(t*.46))*graphic;
        p.x+=.010*cos(t*.61+st.y*7.)*graphic;
        vec2 centre=show.w>.5?vec2(.50,.42):vec2(.69,.51);float expand=.035*sin(t*.76);
        p+=(p-centre)*expand*graphic;
        float dist=length((p-centre)*vec2(show.x/show.y,1.));
        fx=.14*exp(-abs(dist-fract(t*.16)*.82)*38.)*graphic;
      }
      vec3 rgb=texture2D(poster,rect.xy+clamp(p,0.001,0.999)*rect.zw).rgb;
      float frame=min(min(st.x,1.-st.x)*show.x,min(st.y,1.-st.y)*show.y);
      float scan=1.-smoothstep(18.,85.,range);
      rgb*=1.32-.056*scan*(.5+.5*cos(st.y*show.y*48.));
      rgb+=ledColor*(fx+.017+.008*wave);
      rgb=mix(vec3(.012,.017,.028),rgb,smoothstep(.035,.12,frame));
      rgb=mix(rgb,vec3(.024,.044,.075),min(.27,range*.000094));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`;
  const spillShader=`varying vec4 show;varying vec3 ledColor;varying vec2 st;
    void main(){
      vec2 edge=(abs(st-.5)-.5)*show.xy;float outside=max(edge.x,edge.y);
      float rainGlow=exp(-1.33*length(max(edge,0.)))*smoothstep(-.18,.08,outside);
      gl_FragColor=vec4(ledColor,.47*rainGlow);
      #include <colorspace_fragment>
    }`;
  window.makeMediaDistrict=(scene,geo,far,board)=>{
    const all=[...geo.buildings,...far.buildings],byId=new Map(all.map(b=>[b.id,b]));
    const section=new Map(geo.parts.map(b=>[b.id,b])),shared=makeAtlas(),clock={value:0};
    const bank=surfaceData(),spill=surfaceData(),group=new T.Group(),mounts=[];
    group.name='楼群影像与夜间文化灯箱';scene.add(group);
    const heroArea=(board?.width||39)*(board?.height||19);
    for(const [id,film,nx,nz,y,width,height,mode,fraction=.5] of placements){
      const key='way/'+id,b=byId.get(key);if(!b)continue;
      const part=id===617162834?'way/617162833':id===270044916?'way/269895563':null;
      const wall=(part&&section.get(part))||b;
      if(y+height/2>wall.height||y-height/2<(wall.minHeight||0))continue;
      let path=selectWall(wall.outer,normalize(nx,nz),width,mode,fraction);
      if(!path)continue;path=path.map(([x,z])=>FutianLayout.localPoint(b,x,z));
      let len=0;for(let i=1;i<path.length;i++)len+=distance(path[i-1],path[i]);
      if(len*height>heroArea*.84)continue;
      const tile=rect(film,mode),ctl=[len,height,mounts.length*1.99,mode==='tall'?1:mode==='strip'?2:0],color=new T.Color(films[film][3]);
      append(bank,path,y,height,tile,ctl,color,false);append(spill,path,y,height,tile,ctl,color,true);
      const half=len/2;let acc=0,centre,n;
      for(let j=1;j<path.length;j++){
        const a=path[j-1],c=path[j],d=distance(a,c);
        if(acc+d>=half){const f=(half-acc)/d;centre=[a[0]+f*(c[0]-a[0]),y,a[1]+f*(c[1]-a[1])];n=normalize(a[1]-c[1],c[0]-a[0]);break;}acc+=d;
      }
      const entry={name:films[film][0],host:key,position:centre,width:len,height,normal:n,style:mode};mounts.push(entry);
      const anchor=new T.Object3D();anchor.position.fromArray(centre);anchor.name=entry.name;
      anchor.userData={fictional:true,footprintId:key,groundEmitter:{x:centre[0],z:centre[2],y,dx:n[0],dz:n[1],color:films[film][3],width:len,height}};group.add(anchor);
    }
    const screens=new T.Mesh(geometry(bank),new T.ShaderMaterial({uniforms:{poster:{value:shared},clock},vertexShader:vertex,fragmentShader:filmShader}));
    screens.name='楼宇媒体屏面';group.add(screens);
    const bloom=new T.Mesh(geometry(spill),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:spillShader,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    bloom.name='贴墙霓虹漫反射';group.add(bloom);
    const stats={count:mounts.length,hosts:new Set(mounts.map(m=>m.host)).size,wraps:mounts.filter(m=>m.style==='wrap').length,drawCalls:2,maxArea:Math.max(...mounts.map(m=>m.width*m.height)),heroArea};
    return {group,mounts,count:mounts.length,stats,setNight(on){group.visible=!!on;},update(t){if(group.visible)clock.value=t;}};
  };
})();
