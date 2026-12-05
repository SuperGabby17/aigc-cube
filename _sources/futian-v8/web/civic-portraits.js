// Original paper portraits and mobile outdoor drawing studios in the Civic Square rain garden.
(() => {
 'use strict';
 const T=THREE, tau=Math.PI*2;
 const stalls=[
  {x:276,z:-756,yaw:-Math.PI/2,ink:'#53504b',cloth:'#41665a',edge:'#273f3c',skin:'#ba8971',jacket:'#6d847a',legs:'#4c5961',hair:'#444742',name:'炭笔速写'},
  {x:280,z:-744,yaw:-Math.PI/2,ink:'#354749',cloth:'#b16e50',edge:'#693c35',skin:'#d2a187',jacket:'#ab755e',legs:'#484f62',hair:'#3c302d',name:'水彩侧影'},
  {x:287,z:-733,yaw:0,ink:'#463451',cloth:'#526282',edge:'#333a5a',skin:'#c8987f',jacket:'#d8b88b',legs:'#394757',hair:'#363136',name:'色块肖像'}
 ];
 function paperAtlas(){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
  const c=canvas.getContext('2d',{alpha:false});c.fillStyle='#d7cbbb';c.fillRect(0,0,1024,512);
  let seed=46471;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const draw=(d,fill,line,w=1)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(p);}};
  const ellipse=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fill();};
  for(let i=0;i<3;i++){
   c.save();c.translate(i*336+3,4);c.beginPath();c.rect(0,0,326,496);c.clip();c.lineCap='round';c.lineJoin='round';
   c.fillStyle=['#e0d5ba','#e9dece','#e5d7c2'][i];c.fillRect(0,0,326,496);
   if(i===0){
    // Frontal charcoal study, deep temple shadows and a woollen jacket.
    const dark='#413d36',mid='#77705e';
    draw('M9 431 Q31 359 91 346 L121 330 193 327 Q280 346 314 427L314 460 9 460Z','#68655a');
    draw('M99 346 L122 325 184 317 215 345 162 403Z','#b4a88c',dark,2);
    draw('M69 194 Q59 101 124 74 Q187 50 229 98 Q260 128 243 201 Q237 270 193 305 Q172 327 145 319 Q92 300 75 243Z','#ae9f80',dark,3);
    draw('M66 172Q52 111 94 83Q141 39 207 65Q259 79 252 139L238 164 230 123Q202 120 195 96Q157 122 106 112Q79 125 81 162Z','#565449',dark,2);
    draw('M82 167Q103 141 143 151L141 164Q114 155 94 174ZM166 150Q196 135 226 150L218 159Q195 151 168 164Z',dark);
    draw('M87 188Q107 165 134 180Q110 198 87 188ZM171 180Q194 160 218 177Q203 192 175 185Z','#d2c5a9',dark,3);
    ellipse(117,182,5,6,dark);ellipse(193,177,5,6,dark);
    draw('M148 173 Q144 199 133 221 Q141 232 152 225 Q164 231 173 220',null,dark,3);
    draw('M97 222Q115 229 124 253M195 219Q182 227 179 251M121 260Q145 247 174 252Q155 264 133 262M133 281Q154 289 173 277',null,mid,3);
    for(let j=0;j<75;j++){const x=83+random()*138,y=84+random()*21;draw('M'+x+' '+y+'q8 -8 18 -10',null,random()<.4?'#a79c83':'#686456',.5+random()*1.2);}
    for(let j=0;j<37;j++){const x=88+random()*20,y=200+random()*64;draw('M'+x+' '+y+'l8 12',null,'#92846b',1);}
    draw('M21 441L81 364 112 348 160 401 188 357 216 340 289 407M83 365L101 389 87 397 153 449',null,dark,3);
    draw('M77 185Q108 164 144 174L145 190Q139 210 112 207Q83 207 80 189ZM162 171Q198 154 227 165L226 181Q221 197 193 199Q168 200 164 184ZM146 179Q152 172 164 175',null,'#4e493e',2);
   }else if(i===1){
    // Transparent washes are layered underneath the uninterrupted ink profile.
    for(let j=0;j<55;j++){const x=119+random()*101,y=117+random()*141;c.globalAlpha=.10;ellipse(x,y,14+random()*36,12+random()*31,j%3?'#829d9d':'#b7a17f');}c.globalAlpha=1;
    draw('M24 420Q70 354 119 338L150 291 189 279 209 335Q260 353 293 425L293 449 24 449Z','#859a9a');
    draw('M100 129Q136 66 198 98Q230 111 231 159L246 185Q250 193 239 196L231 196L231 209 236 214 228 221Q226 244 205 251L192 252Q184 281 201 304Q150 338 122 305Q145 265 136 239Q87 202 100 129Z','#d7ab92','#6b5950',2.7);
    draw('M78 147Q65 113 105 83Q149 45 201 80Q237 94 237 142Q220 138 201 116Q177 143 154 153L145 179Q137 174 130 187Q119 204 142 220Q128 265 151 297Q98 333 61 296Q83 285 71 255Q47 233 65 201Z','#56585d');
    draw('M81 151Q86 95 151 83M67 221Q72 175 132 125M88 276Q71 251 85 208M99 298Q84 276 94 247M188 111Q151 126 139 151',null,'#a59b93',2);
    draw('M204 157Q220 151 230 157M209 166Q219 170 228 161M230 202L222 202M230 214Q223 219 214 215M203 250Q191 253 181 246M122 335L156 368 208 324',null,'#67544e',2.6);
    draw('M38 434Q85 361 123 350M164 379Q194 361 219 336M214 375Q261 392 280 430',null,'#566c72',3);
    ellipse(139,211,4,5,'#c59b58');
   }else{
    // Geometric pastel on tinted stock.
    draw('M24 75L201 55 296 152 274 341 62 369 22 243Z','#bac3b5');
    draw('M22 445Q55 360 117 340L190 331Q271 339 309 431L309 455 22 455Z','#3e6674');
    draw('M78 152L114 89 187 83 229 116 245 194 221 272 184 306 147 299 101 259 78 205Z','#d7a078');
    draw('M84 167L104 113 170 96 142 170 119 213 94 195Z','#b86f65');
    draw('M166 113L213 122 234 161 210 180 189 167 169 196 146 205Z','#e8bd91');
    draw('M161 175L178 212 169 224 145 221Z','#af736f');
    draw('M94 203L113 236 141 255 155 285 181 303 140 291 101 257Z','#a3716a');
    draw('M83 181L68 132 94 91 84 82 133 63 169 67 186 51 230 83 239 112 224 139 199 120 177 124 158 107 124 131 101 135Z','#394356');
    draw('M100 171L121 157 147 162 135 177 114 180ZM180 163L206 151 222 160 208 171 189 174Z','#584b52');
    draw('M102 185L126 174 141 179M181 176L206 165 219 169',null,'#efc4a3',3);
    draw('M131 249L155 239 182 241 172 252 150 257Z','#9a5358');
    draw('M127 286L147 303 184 308 194 288 201 336 154 366 117 340Z','#bd826e');
    draw('M17 431L108 345 143 387 98 368 72 411Z','#688c91');draw('M150 389L205 335 249 353 199 364Z','#dbbb90');
   }
   for(let j=0;j<2350;j++){c.fillStyle=j%3?'rgba(88,70,48,.07)':'rgba(255,252,230,.18)';const x=random()*326,y=random()*480;c.fillRect(x,y,.7+random()*1.2,.5+random());}
   c.fillStyle=i===2?'#39465d':'#5b5a4f';c.font='13px "PingFang SC",sans-serif';c.fillText(stalls[i].name,22,475);c.strokeStyle=c.fillStyle;c.lineWidth=1;
   c.beginPath();c.moveTo(224,464);c.bezierCurveTo(253,481,239,443,232,474);c.bezierCurveTo(258,465,261,486,278,460);c.stroke();c.restore();
  }
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;texture.minFilter=T.LinearMipmapLinearFilter;return texture;
 }
 function build(parent,{Batch,box,rod,solids}){
  const rect=(x,z,w,d,y0,y1)=>solids.push({host:false,lo:y0,hi:y1,outer:[[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]]});
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.06,side:T.DoubleSide,envMapIntensity:.66});
  // Warm clamp lamps colour their immediate subjects and the uncoated paper.
  // An analytical diffuse term keeps the lamp cost local to the stalls.
  const daylight={value:1};m.onBeforeCompile=s=>{
   s.uniforms.portraitNight=daylight;
   s.vertexShader='varying vec3 portraitPoint;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nportraitPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='varying vec3 portraitPoint;uniform float portraitNight;uniform vec3 portraitLamps[3];\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float nearLamp=0.;for(int k=0;k<3;k++){vec3 d=portraitPoint-portraitLamps[k];nearLamp+=1./(1.+1.85*dot(d,d));}
    totalEmissiveRadiance+=diffuseColor.rgb*portraitNight*(vec3(.027,.036,.044)+vec3(1.60,1.22,.87)*nearLamp);`);
   s.uniforms.portraitLamps={value:lampPoints};
  };
  const group=new T.Group();group.name='雨水花园 · 三个肖像画摊与树下休息处';parent.add(group);
  const lampMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const solid=new Batch(),lit=new Batch(),positions=[],uv=[],indices=[],people=[],arms=[],lampPoints=[],nearMeshes=[];
  const atlas=paperAtlas(),paperMat=new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.51,roughness:.95,metalness:0});
  const mapPoint=(x,z,yaw,p)=>[x+p[0]*Math.cos(yaw)+p[2]*Math.sin(yaw),p[1],z-p[0]*Math.sin(yaw)+p[2]*Math.cos(yaw)];
  const local=(b,x,z,yaw)=>({face(points,color){b.face(points.map(p=>mapPoint(x,z,yaw,p)),color);}});
  function rings(b,rows,n,col){for(let j=1;j<rows.length;j++)for(let k=0;k<n;k++){
    const P=(r,i)=>[r[1]+r[3]*Math.sin(tau*i/n),r[0],r[2]+r[4]*Math.cos(tau*i/n)];
    b.face([P(rows[j-1],k),P(rows[j-1],k+1),P(rows[j],k+1),P(rows[j],k)],col);
  }}
  function oval(b,x,y,z,rx,ry,rz,col,n=12){
   const rows=[];for(let j=0;j<=8;j++){const a=Math.PI*(j/8-.5),r=Math.max(.005,Math.cos(a));rows.push([y+ry*Math.sin(a),x,z,rx*r,rz*r]);}rings(b,rows,n,col);
  }
  function chair(b,x,y,z,w=.42){box(b,x,y+.40,z,w,.065,.40,'#967350');for(const a of [-1,1]){
   rod(b,[x+a*(w*.44),y+.04,z-.20],[x+a*(w*.44),y+.42,z+.17],.022,.022,5,'#63706c');
   rod(b,[x+a*(w*.44),y+.03,z+.21],[x+a*(w*.44),y+.64,z-.18],.022,.022,5,'#56645e');}
   box(b,x,y+.55,z-.19,w,.13,.04,'#a07e53');
  }
  function human(x,z,yaw,style,seated,elbow){
   const artist=!!elbow;
   const humanBatch=new Batch(),b=local(humanBatch,x,z,yaw);
   const py=seated?.59:.96,sh=py+.45,skin=style.skin;
   rings(b,[[py-.10,0,.00,.16,.12],[py+.02,0,0,.19,.135],[py+.22,0,.01,.208,.116],[sh-.027,0,.007,.22,.104],[sh+.006,0,.012,.105,.085]],12,style.jacket);
   rings(b,[[py-.11,0,.006,.163,.122],[py-.02,0,.006,.18,.130]],12,style.legs);
   for(const sign of [-1,1]){
    const hip=[sign*.105,py-.05,.01],knee=seated?[sign*.13,.46,.37]:[sign*.108,.48,sign*.05],ankle=[sign*.135,.11,seated?.33:sign*.07-.006];
    rod(b,hip,knee,.101,.079,9,style.legs);oval(b,...knee,.08,.086,.08,style.legs,9);rod(b,knee,ankle,.081,.064,8,style.legs);
    oval(b,ankle[0],.082,ankle[2]+.045,.077,.072,.126,'#444b4c');box(b,ankle[0],.022,ankle[2]+.048,.148,.019,.207,'#9a9b8d');
    if(artist&&sign===1)continue;
    const shoulder=[sign*.177,sh-.032,.01],elbow=[sign*.232,sh-.25,.065],hand=[sign*.113,py+.066,seated?.247:.147];
    rod(b,shoulder,elbow,.089,.065,9,style.jacket);rod(b,elbow,hand,.063,.043,9,style.jacket);oval(b,...hand,.049,.062,.041,skin);
   }
   rod(b,[0,sh-.018,0],[0,sh+.124,.015],.066,.061,8,skin);
   const headY=sh+.220;
   rings(b,[[headY-.136,0,.044,.052,.057],[headY-.088,0,.022,.093,.087],[headY-.029,0,.005,.108,.100],[headY+.049,0,.002,.106,.102],[headY+.098,0,-.004,.091,.084],[headY+.128,0,-.005,.048,.055]],14,skin);
   for(const a of [-1,1]){oval(b,a*.104,headY-.003,0,.016,.033,.018,skin,7);oval(b,a*.043,headY+.012,.094,.016,.006,.005,'#403b36',7);
    rod(b,[a*.028,headY+.032,.095],[a*.062,headY+.03,.082],.006,.004,5,style.hair);}
   rod(b,[0,headY+.02,.093],[0,headY-.027,.116],.010,.015,6,skin);
   rod(b,[-.026,headY-.063,.089],[.027,headY-.066,.091],.004,.003,6,'#985e56');
   for(let j=0;j<3;j++)for(let k=0;k<15;k++){
    const P=(row,i)=>{const a=i/15*tau,min=-.29+.52*Math.cos(a),lat=min+(1.54-min)*row/3;
     return [.114*Math.sin(a)*Math.cos(lat),headY+.018+.139*Math.sin(lat),-.006+.106*Math.cos(a)*Math.cos(lat)];};
    b.face([P(j,k),P(j,k+1),P(j+1,k+1),P(j+1,k)],style.hair);
   }
   if(style.cap){oval(b,0,headY+.106,0,.123,.065,.113,style.cap);oval(b,.012,headY+.081,.093,.097,.014,.067,style.cap);}
   if(style.bun)oval(b,0,headY+.049,-.107,.062,.069,.064,style.hair);
   if(artist){b.face([[-.116,sh-.014,.09],[.113,sh-.014,.09],[.141,py-.076,.146],[-.147,py-.076,.146]],style.apron);
    box(b,0,py+.10,.136,.14,.081,.018,'#b3a28a');rod(b,[-.041,py+.15,.148],[-.057,py+.205,.148],.009,.006,5,'#b68f53');
    rod(humanBatch,mapPoint(x,z,yaw,[.177,sh-.032,.01]),elbow,.086,.062,8,style.jacket);}
   const mesh=humanBatch.mesh(m,style.name);group.add(mesh);people.push({x,z,y:0,yaw,height:headY+.13,eye:headY+.016,name:style.name,mesh});
  }
  function paper(stall,side,high,forward,w,h,index){
   const base=positions.length/3,V=(a,b)=>mapPoint(stall.x,stall.z,stall.yaw,[side+a*w/2,high+b*h/2,forward-.078*b]);
   for(const p of [V(-1,-1),V(1,-1),V(1,1),V(-1,1)])positions.push(...p);
   const lo=(index*336+4)/1024,hi=(index*336+328)/1024,top=1-5/512,btm=1-499/512;
   uv.push(lo,btm,hi,btm,hi,top,lo,top);indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  function awning(b,l,i,cloth,edge){
   const y=2.42;
   if(i===1){ // Pipe-framed, sloping canvas awning.
    for(const s of [-1,1]){rod(b,[1.05*s,.04,-.77],[1.05*s,2.54,-.77],.029,.024,7,'#777b73');rod(b,[1.05*s,1.90,-.77],[1.05*s,2.31,.95],.018,.014,5,'#817969');}
    for(let j=0;j<10;j++){const a=-1.26+j*.252,d=a+.252;
     b.face([[a,2.56,-.91],[d,2.56,-.91],[d,2.34,1.03],[a,2.34,1.03]],j%2?'#c09573':cloth);
     b.face([[a,2.34,1.03],[d,2.34,1.03],[d,2.24,1.03],[a,2.24,1.03]],edge);}
   }else{
    const n=i===0?8:6,r=i===0?1.36:1.43;
    const p=(k,scale,h)=>[Math.sin(k/n*tau+.22)*scale*r,h,-.055+Math.cos(k/n*tau+.22)*scale*r];
    rod(b,[.53,.035,-.53],[.53,y-.16,-.53],.036,.026,7,'#685d50');
    rod(b,[.53,y-.21,-.53],[0,y+.19,-.055],.026,.022,7,'#817361');
    for(let k=0;k<n;k++){
     b.face([[0,y+.24,-.055],p(k,.46,y+.18),p(k+1,.46,y+.18)],cloth);
     b.face([p(k,.46,y+.18),p(k,1,y-.07),p(k+1,1,y-.07),p(k+1,.46,y+.18)],k%3?cloth:edge);
     b.face([p(k,1,y-.07),p(k,1,y-.125),p(k+1,1,y-.125),p(k+1,1,y-.07)],edge);
     rod(b,[0,y+.13,-.055],p(k,1,y-.075),.009,.008,4,'#a29d87');}
   }
   rod(b,[.24,1.85,-.05],[.24,1.98,.22],.013,.014,6,'#495250');
   box(b,.03,1.946,.20,.58,.06,.075,'#464c44');box(l,.03,1.936,.209,.53,.016,.060,'#ffe9bc');
  }
  for(const [i,st] of stalls.entries()){
   const b=local(solid,st.x,st.z,st.yaw),l=local(lit,st.x,st.z,st.yaw);
   awning(b,l,i,st.cloth,st.edge);
   for(const sign of [-1,1]){rod(b,[sign*.41,.034,.20],[sign*.17,1.93,-.095],.031,.024,6,'#9b7f5c');rod(b,[sign*.13,.035,-.52],[sign*.12,1.61,-.07],.022,.016,5,'#806d54');}
   box(b,0,.86,.074,.88,.043,.16,'#957450');box(b,0,1.83,-.069,.32,.053,.10,'#745e47');
   b.face([[-.39,.85,.133],[.39,.85,.133],[.39,1.90,-.027],[-.39,1.90,-.027]],'#967c59');
   for(const side of [-1,1]){
    rod(b,[side*.30,1.849,-.009],[side*.30,1.873,.023],.014,.012,6,'#747974');
    box(b,side*.30,1.858,.019,.052,.021,.016,'#56574f');
   }
   paper(st,0,1.374,.077,.72,.99,i);
   // Wooden painter's case, pigments, pigment pot and rolled spare studies.
   box(b,.71,.035,-.01,.44,.23,.38,i===1?'#927555':'#665d4e');
   box(b,.71,.266,-.01,.455,.038,.389,'#a28b68');
   for(let j=0;j<5;j++)box(b,.56+j*.066,.304,.020,.04,.022,.05,['#595468','#9d695f','#b19163','#768f81','#bbc2bb'][j]);
   rod(b,[.82,.302,-.08],[.82,.448,-.08],.045,.052,8,'#a69e86');
   for(let j=0;j<4;j++)rod(b,[.82,.39,-.08],[.79+j*.018,.52+(j%2)*.04,-.08+(j%2)*.03],.005,.003,5,st.ink);
   if(i!==1){chair(b,-.78,0,.31);}
   if(i===2){for(let j=0;j<2;j++){rod(b,[.83+j*.095,.03,-.53],[.81+j*.105,.77,-.50],.043,.043,9,'#c1ad8d');}}
   const localPos=mapPoint(st.x,st.z,st.yaw,[-.74,0,.43]),yaw=st.yaw+2.02,seated=i!==1;
   const anchor=mapPoint(st.x,st.z,st.yaw,[-.47,seated?1.04:1.19,.37]);
   human(localPos[0],localPos[2],yaw,{...st,name:st.name+'画师',cap:i===0?'#4f5c58':null,bun:i===1,apron:['#6b6557','#556c68','#686676'][i]},seated,anchor);
   const limb=new Batch();
   const hand=[.31,i===1?.23:.16,-.19],tip=[.50,i===1?.28:.23,-.265];
   rod(limb,[0,0,0],hand,.060,.042,9,st.jacket);oval(limb,...hand,.060,.046,.043,st.skin);
   rod(limb,[.25,hand[1]-.025,-.12],tip,.009,i===0?.003:.006,6,i===1?'#a66b4a':'#51423d');
   const arm=limb.mesh(m,'执笔的手');arm.position.set(...anchor);arm.rotation.order='YXZ';arm.rotation.y=st.yaw;group.add(arm);arms.push(arm);
   people.at(-1).arm=arm;
   const lamp=mapPoint(st.x,st.z,st.yaw,[0,1.95,.28]);lampPoints.push(new T.Vector3(...lamp)); 
   rect(st.x,st.z,i===2?2.05:1.45,i===2?1.45:2.05,.03,1.88);
  }
  // Residents sit on the outer ring of the actual masonry seats.
  human(282.84,-746.76,-Math.PI/2,{name:'树下看画的居民',skin:'#c09a81',jacket:'#8298a1',legs:'#47545b',hair:'#6b665a'},true);
  human(395.30,-786.15,Math.PI/2,{name:'树池边休息的居民',skin:'#bd947a',jacket:'#9a786d',legs:'#53575c',hair:'#4f4440',bun:true},true);
  const furniture=solid.mesh(m,'雨棚、画架、颜料箱与折凳');const lamps=lit.mesh(lampMat,'画纸照明夹灯');group.add(furniture,lamps);
  const paperGeo=new T.BufferGeometry();paperGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));paperGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));paperGeo.setIndex(indices);paperGeo.computeVertexNormals();paperGeo.computeBoundingSphere();
  const pages=new T.Mesh(paperGeo,paperMat);pages.name='三幅原创纸本肖像';group.add(pages);
  for(const p of people)nearMeshes.push(p.mesh);
  const studioMeshes=[furniture,pages,lamps,...nearMeshes,...arms];
  function setNight(on){daylight.value=on?1:0;paperMat.emissiveIntensity=on?.51:.08;lamps.visible=on;
   // All architecture shares the city's physical horizontal compression.
   group.updateWorldMatrix(true,false);for(let i=0;i<3;i++){
    const st=stalls[i],p=mapPoint(st.x,st.z,st.yaw,[0,1.95,.28]);lampPoints[i].fromArray(p).applyMatrix4(group.matrixWorld);}
  }
  function update(p,q,t,stats){
   const dist=Math.hypot(Math.max(0,Math.abs(p.x-320)-54),Math.max(0,Math.abs(p.z+757)-30),p.y*.6);
   group.visible=dist<(q<.64?67:105);
   if(!group.visible)return;
   for(const [i,arm] of arms.entries()){
    const beat=t*(i===0?1.6:i===1?.74:1.15)+i*2.4;
    arm.rotation.z=.078*Math.sin(beat)+.039*Math.sin(beat*3.12);
    arm.rotation.x=.046*Math.cos(beat*1.62);
   }
   for(const o of studioMeshes)if(o.visible){stats.activeBatches++;stats.activeTriangles+=o.geometry.index.count/3;}
  }
  return {people,update,setNight};
 }
 window.FutianCivicPortraits={stalls,build};
})();
