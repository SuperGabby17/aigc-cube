// Night-time vision lights inside the three uppermost rows of Rongchao's existing Blender curtain wall.
// Storey and mullion stations match the model in blender-futian-priority-v5.py.
(() => {
'use strict';
const T=THREE;
function officeAtlas(){
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');
 const cell=256;
 function fill(color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h);}
 for(let i=0;i<8;i++){
  g.save();g.translate((i%4)*cell,Math.floor(i/4)*cell);g.beginPath();g.rect(0,0,cell,cell);g.clip();
  const grad=g.createLinearGradient(0,0,i%2?80:-70,247);grad.addColorStop(0,'#eeede3');grad.addColorStop(.19,'#e9e9de');grad.addColorStop(.76,'#919798');grad.addColorStop(1,'#666e74');fill(grad,0,0,256,256);
  // A suspended ceiling return, door revealed in the jamb, and skirting anchor scale across different rooms.
  fill('#7a858b',0,13,256,3);fill('#afbab7',0,212,256,16);fill('#414b52',0,225,256,31);
  if(i===0||i===4||i===7){
   const x=i===4?16:201;fill('#525f66',x,47,34,178);fill('#acb8b9',x+3,50,28,171);
   fill('#657780',x+6,62,21,78);fill('#d5d7ca',x+23,151,5,3);
  }
  if(i%3===0){
   // Built-in bookcase with occasional binders, storage doors and a figure with a matte ceramic finish.
   fill('#75828a',31,49,91,138);fill('#b2b9b7',34,52,85,132);
   for(let j=0;j<4;j++){let y=69+29*j;fill('#69747b',35,y+13,83,3);
    for(let k=0;k<7;k++){if((k+j+i)%4===1)continue;fill(['#859393','#7e8488','#bdab92','#a7aaa5'][(k+i+j)%4],43+8*k,y-3+(k%2)*3,5,15-(k%2)*3);}}
  }else if(i%3===1){
   fill('#7e8c8b',41,55,91,59);fill('#d4d6c9',44,58,85,53);
   g.strokeStyle='#a0b4af';g.lineWidth=2;g.beginPath();g.moveTo(50,97);g.lineTo(68,86);g.lineTo(75,89);g.lineTo(93,70);g.lineTo(108,79);g.lineTo(121,66);g.stroke();
   fill('#74878a',45,108,17,2);
  }else{
   for(let j=0;j<3;j++){fill('#737d7d',27+j*42,68,30,43);fill(j===1?'#b4b6a8':'#c9ccbd',30+j*42,71,24,37);}
  }
  // Worktops with drawers and restrained monitor light; different silhouettes between adjoining offices.
  const x=[32,14,99,143,92,17,74,29][i], y=[164,170,165,155,164,177,156,163][i];
  fill('#8e8e7d',x-5,y,88,6);fill('#667174',x-4,y+6,5,51);fill('#677173',x+68,y+6,10,52);
  fill('#495a63',x+12,y-29,28,22);fill(i%3===1?'#acb9bb':'#70868f',x+14,y-27,24,17);
  fill('#56616a',x+24,y-7,4,8);fill('#697378',x+18,y-2,15,2);
  if(i%2===0){fill('#7c8888',x+44,y+8,21,34);for(let j=0;j<2;j++)fill('#a2a79c',x+50,y+15+11*j,8,2);}
  if(i===2||i===3||i===6){
   const px=i===3?37:218;fill('#8c8f81',px-6,174,14,23);g.lineWidth=1.6;
   for(let j=0;j<8;j++){const xx=px+Math.sin(j*4.1)*13,yy=152+(j%3)*5;g.strokeStyle='#667b70';g.beginPath();g.moveTo(px,177);g.quadraticCurveTo(px+(xx-px)*.25,yy+3,xx,yy);g.stroke();
    g.fillStyle=j%2?'#667d6d':'#82917a';g.beginPath();g.ellipse(xx,yy,5.5,2.7,Math.sin(j),0,2*Math.PI);g.fill();}
  }
  g.restore();
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=2;return tex;
}
window.makeRongTowerWindows=(scene,geo)=>{
 const host=geo.buildings.find(b=>b.id===geo.landmarks.rongchao.id),ring=host.outer.slice(0,-1),[cx,cz]=FutianLayout.center(host);
 const root=new T.Group();root.name='荣超大厦 · 顶部三层办公室窗光';root.position.set(cx,0,cz);scene.add(root);
 const positions=[],uv=[],rooms=[],parameters=[],directions=[],glass=[],indices=[];
 const bands=[15,16,17].map(i=>7.2+i*3.83);
 const stats={draws:1,storeys:3,levels:bands.map(low=>({sill:+(low+.78).toFixed(2),head:+(low+3.83-.13).toFixed(2),lit:0,dark:0})),facades:[],offset:.255};
 const rand=(e,f,i)=>{let seed=Math.imul(457+e*781+f*3331+i*7919,0x45d9f3b);seed=Math.imul(seed^(seed>>>16),0x45d9f3b);return ((seed^(seed>>>16))>>>0)/4294967296;};
 for(let e=0;e<ring.length;e++){
  const a=ring[e],b=ring[(e+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),tx=dx/length,tz=dz/length;
  const mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5,sgn=(mx-cx)*tz-(mz-cz)*tx>0?1:-1,nx=tz*sgn,nz=-tx*sgn;
  const north=mz>cz+9,side=Math.abs(mx-cx)>20,bays=Math.round(length/(north?2.25:side?1.48:2.68)),pitch=length/bays;
  stats.facades.push({edge:e,bays,normal:[nx,nz]});
  for(let floor=0;floor<3;floor++){
   const y0=bands[floor]+.78,y1=bands[floor]+3.83-.13;
   for(let first=0;first<bays;){
    const n=Math.min(bays-first,2+Math.floor(rand(e,floor,first+6)*3)),seed=rand(e+81,floor+12,first),q=rand(e+14,floor+11,first);
    const darkZones=[[5,20],[2,18],[8,22]];
    const dark=north?darkZones[floor].some(k=>first<=k&&first+n>k):q<(floor===0?.21:floor===1?.27:.18);
    // The north logo mounts outside this glass. Reduce office brightness behind its white letters.
    const logoBehind=north&&floor>0&&first/bays<.68;
    const warm=rand(e+28,floor+18,first)<[.70,.43,.30][floor];
    const intensity=dark?.075+.055*seed:(1.38+1.12*seed)*(logoBehind?.77:1);
    const color=warm?mixTemp([1.00,.78,.55],[1,.91,.77],seed):mixTemp([.58,.80,.92],[.82,.93,.99],seed);
    const style=Math.min(7,Math.floor(rand(e+37,floor+2,first)*8)),depth=2.5+rand(e+47,floor,first)*2.15;
    for(let j=0;j<n;j++){
     const bay=first+j,shutter=rand(e+19,floor+31,bay),shade=shutter>.81?.42+(shutter-.81)*1.2:shutter>.58?.20:0;
     const start=bay*pitch+.16,end=(bay+1)*pitch-.16,roomWidth=n*pitch,idx=positions.length/3;
     if(dark)stats.levels[floor].dark++;else stats.levels[floor].lit++;
     for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const s=u?end:start,x=a[0]+s*tx+nx*stats.offset,z=a[1]+s*tz+nz*stats.offset;
      positions.push(x-cx,v?y1:y0,z-cz);uv.push(u,v);rooms.push((s-first*pitch)/roomWidth,v);
      parameters.push(roomWidth,depth,style,intensity);directions.push(tx,tz,nx,nz);
      glass.push(...color,shade);
     }
     indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
    }
    first+=n;
   }
  }
 }
 function mixTemp(a,b,u){return a.map((v,i)=>v+(b[i]-v)*u);}
 stats.panes=indices.length/6;stats.triangles=indices.length/3;
 const g=new T.BufferGeometry();for(const [name,data,size] of [['position',positions,3],['uv',uv,2],['roomUV',rooms,2],['roomParams',parameters,4],['wallFrame',directions,4],['glazing',glass,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,size));
 g.setIndex(indices);g.computeBoundingSphere();
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{offices:{value:officeAtlas()}},vertexShader:`
 attribute vec2 roomUV; attribute vec4 roomParams,wallFrame,glazing;
 varying vec2 pane,aperture; varying vec4 room,gl; varying vec3 toEye;
 void main(){pane=uv;aperture=roomUV;room=roomParams;gl=glazing;
 vec4 world=modelMatrix*vec4(position,1.);vec3 eye=cameraPosition-world.xyz;
 vec3 right=normalize(mat3(modelMatrix)*vec3(wallFrame.x,0.,wallFrame.y));vec3 front=normalize(mat3(modelMatrix)*vec3(wallFrame.z,0.,wallFrame.w));
 toEye=vec3(dot(eye,right),eye.y,dot(eye,front));gl_Position=projectionMatrix*viewMatrix*world;}`,
 fragmentShader:`
 varying vec2 pane,aperture; varying vec4 room,gl; varying vec3 toEye; uniform sampler2D offices;
 float rect(vec2 p,vec2 lo,vec2 hi,float aa){vec2 m=smoothstep(lo-aa,lo+aa,p)*(1.-smoothstep(hi-aa,hi+aa,p));return m.x*m.y;}
 vec3 backImage(vec2 at){vec2 tile=vec2(mod(room.z,4.),floor(room.z/4.));
 return texture2D(offices,(vec2(tile.x,1.-tile.y)+mix(vec2(.008),vec2(.992),clamp(at,0.,1.)))/vec2(4.,2.)).rgb;}
 void main(){
 vec3 view=normalize(toEye);if(view.z<=.002)discard;
 float aa=clamp(fwidth(pane.x)*.5,.004,.10);
 vec3 ray=vec3(-view.x/room.x,-view.y/2.92,max(.006,view.z)/room.y);
 vec2 face=step(vec2(0.),ray.xy);
 vec2 limits=(face-aperture)/(sign(ray.xy+vec2(.000001))*max(abs(ray.xy),vec2(.00001)));
 float back=1./ray.z,hit=max(0.,min(back,min(limits.x,limits.y)));
 vec3 h=vec3(aperture,0.)+ray*hit;float z=clamp(h.z,0.,1.);
 vec3 roomLight;
 if(back<=limits.x&&back<=limits.y){
   roomLight=backImage(h.xy);
 }else if(limits.y<limits.x&&ray.y>0.){
   float fixture=rect(vec2(h.x,z),vec2(.16,.34),vec2(.84,.48),.024)+rect(vec2(h.x,z),vec2(.24,.78),vec2(.77,.85),.02);
   float seam=1.-smoothstep(.015,.028,abs(fract(z*4.+.5)-.5));
   roomLight=vec3(.69,.72,.71)*(.86+.13*z)-seam*.045+fixture*vec3(.33,.34,.32);
 }else if(limits.y<limits.x){
   float baseboard=smoothstep(.87,1.,z);roomLight=mix(vec3(.31,.35,.37),vec3(.43,.45,.44),baseboard);
 }else{
   float sideStrip=rect(vec2(z,h.y),vec2(.43,.32),vec2(.67,.70),.015);
   roomLight=mix(vec3(.69,.72,.72),vec3(.46,.53,.55),sideStrip*.48)*(.52+.42*h.y)*(.89+.11*z);
 }
 float tDesk=.47/ray.z;if(tDesk<hit){vec2 q=aperture+ray.xy*tDesk;
  float off=fract(room.z*.317)*.30;
  float desk=rect(q,vec2(.10+off,.236),vec2(.65+off,.259),aa*.5);
  float monitor=rect(q,vec2(.20+off,.279),vec2(.34+off,.429),aa*.5);
  float glassLCD=rect(q,vec2(.209+off,.295),vec2(.330+off,.412),aa*.4);
  float chair=rect(q,vec2(.49+off,.10),vec2(.58+off,.278),aa*.5);
  roomLight=mix(roomLight,vec3(.28,.32,.34),max(desk,max(monitor,chair))*.83);
  roomLight=mix(roomLight,vec3(.47,.64,.72),glassLCD*.83);
 }
 float tPendant=.68/ray.z;if(tPendant<hit){
  vec2 q=aperture+ray.xy*tPendant;
  float diffuser=rect(q,vec2(.19,.825),vec2(.82,.856),aa*.5);
  roomLight=mix(roomLight,vec3(1.04,1.04,1.),diffuser*.91);
 }
 float frame=clamp(min(min(pane.x,1.-pane.x)*10.,min(pane.y,1.-pane.y)*12.),0.,1.);
 float blind=1.-smoothstep(gl.a-aa,gl.a+aa,1.-pane.y);
 if(gl.a>.01){float slat=.72+.18*cos((1.-pane.y)*93.);roomLight=mix(roomLight,vec3(.66,.66,.63)*slat,blind*.85);}
 float distant=smoothstep(.07,.41,max(fwidth(pane.x),fwidth(pane.y)));
 roomLight=mix(roomLight,vec3(.78,.79,.75)*(.86+.14*pane.y),distant*.76);
 vec3 linear=pow(max(vec3(.001),roomLight*gl.rgb),vec3(2.1))*room.w;
 float fresnel=.11+.35*pow(1.-view.z,3.);
 vec3 reflection=mix(vec3(.022,.054,.078),vec3(.052,.102,.14),pane.y);
 linear=mix(linear,reflection,fresnel)*mix(.53,1.,frame);
 gl_FragColor=vec4(linear,1.);
 #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(g,mat);mesh.name='玻璃后方的办公室、吊顶与百叶';root.add(mesh);
 function setNight(on){root.visible=!!on;const f=on?FutianLayout.buildingFactor(host):1;root.scale.set(f,1,f);}
 setNight(true);
 return {group:root,setNight,stats};
};
})();
