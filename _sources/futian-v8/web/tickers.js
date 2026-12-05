// Editable, upright LED text on surveyed commercial facades. Glyphs are rasterized only on edits.
(() => {
  'use strict';
  const T=THREE, limit=32, cell=48;
  const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
  const letters=s=>segments?Array.from(segments.segment(s),part=>part.segment):Array.from(s);
  const clean=s=>String(s).normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim();
  const storedKey=id=>'futian.led.message.1.'+id;
  // Light boxes are attached at independent elevations on the actual tower sections.
  // Facing vectors, width, base and height are in the map's horizontal frame and metres.
  const inventory=[
    ['jintian','荣超大厦 · 红荔路','270044905',null,[0,1],.063,4.55,12.4,38.4,'#58e5ed','今夜福田 未来在场'],
    ['fuzhong','富德生命大厦 · 金田路','617162834','617162833',[1,0],.84,6.15,92,64,'#fd7db5','灵感发生在深圳'],
    ['trade','荣超经贸中心 · 福中路','270044916','269895563',[0,1],.84,5.65,50,76,'#7feabc','雨夜电台 正在播出'],
    ['nord','诺德中心 · 金田路','160902163',null,[1,0],.30,5.8,42,59,'#f8b275','湾区夜航 下一站福田'],
    ['east','彩田片区 · 街坊灯箱','1429639115',null,[0,1],.62,4.7,28,38,'#e89ffa','午夜书房 灯还亮着'],
    ['bank','中银大厦 · 北面','556150900',null,[0,1],.55,5.8,35,60,'#8bd7ff','鹏城光影放映中'],
    ['taiping','太平金融大厦 · 北面','269895573',null,[0,1],.23,7.3,116,75,'#ff89ba','城市夜游计划'],
    ['jiangsu','江苏大厦 · 北面','617162830',null,[0,1],.72,7.1,79,78,'#66efdf','你好 深圳 欢迎抵达'],
    ['broadcast','广电金融中心 · 北面','776182836',null,[0,1],.38,7.3,117,84,'#ffa772','夜色正浓 城市不眠'],
    ['business','中心商务大厦 · 北面','241116491',null,[0,1],.63,6.5,22,56,'#acbfff','听见远方的海']
  ];

  // Cross-sections ray-sampled from the 54 mapped Ping An tower components.
  // Every row lists the height and shell distances at evenly spaced transverse offsets.
  const towerProfile=[
    {angle:0,width:26,rows:[
      [292,29.75,29.73],
      [467,29.75,29.73],
      [489,27.69,27.69]]},
    {angle:-45,width:14,rows:[
      [292,31.12,33.89,35.64,37.39,38.9,37.15,35.4,33.65,30.97],
      [344,31.12,32.96,34.71,36.46,37.99,36.24,34.49,32.74,30.97],
      [390,31.12,32.15,33.9,35.65,37.18,35.43,33.68,31.93,30.97],
      [407,31.12,31.95,33.66,35.38,37.01,35.22,33.44,31.65,30.97],
      [426,31.12,31.95,33.66,34.99,34.99,34.99,33.44,31.65,30.97],
      [444,31.12,31.95,33.03,33.03,33.03,33.03,33.03,31.65,30.97],
      [455,31.12,31.83,31.83,31.83,31.83,31.83,31.83,31.65,30.97],
      [467,31.12,30.74,30.71,30.67,30.64,30.61,30.58,30.55,30.97],
      [478,30.26,29.29,29.29,29.29,29.29,29.29,29.29,29.29,30.17],
      [489,29.26,28.18,27.82,27.82,27.82,27.82,27.82,28.1,29.18]]}
  ];

  function readMessage(id,original){
    try{const saved=localStorage.getItem(storedKey(id));if(saved){const value=clean(saved);if(value&&letters(value).length<=limit)return value;}}catch{}
    return original;
  }

  function wallMount(host,wall,aim,fraction,width){
    const ring=wall.outer.slice();
    if(Math.hypot(ring[0][0]-ring.at(-1)[0],ring[0][1]-ring.at(-1)[1])<.02)ring.pop();
    const area=ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-a[1]*b[0];},0);
    if(area>0)ring.reverse();
    let best=null;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
      if(length<width+1)continue;
      const u=[dx/length,dz/length],n=[-u[1],u[0]],score=n[0]*aim[0]+n[1]*aim[1]+.000015*Math.min(100,length);
      if(best&&best.score>score)continue;
      const k=T.MathUtils.clamp(length*fraction,width*.5+.34,length-width*.5-.34);
      const [x,z]=FutianLayout.localPoint(host,a[0]+u[0]*k+n[0]*1.05,a[1]+u[1]*k+n[1]*1.05);
      best={x,z,u,n,score};
    }
    return best;
  }
  function editor(signs,commit){
    const dialog=document.createElement('dialog');dialog.id='tickerEditor';dialog.className='ticker-editor';dialog.setAttribute('aria-labelledby','ticker-title');
    dialog.innerHTML='<form id="ticker-form"><header><h2 id="ticker-title">编辑楼宇字幕</h2><button type="button" class="ticker-close" aria-label="关闭字幕编辑">×</button></header><label for="ticker-location">楼宇灯牌</label><select id="ticker-location" name="location"></select><label for="ticker-input">滚动文字</label><input id="ticker-input" name="message" type="text" enterkeyhint="done" autocomplete="off" spellcheck="false" maxlength="256" aria-describedby="ticker-help"><div class="ticker-meta"><span id="ticker-help">保存在当前浏览器</span><output id="ticker-count"></output></div><footer><button type="button" class="ticker-reset">恢复原文</button><button class="ticker-submit" type="submit">保存字幕</button></footer></form>';
    document.body.appendChild(dialog);
    const form=dialog.querySelector('form'),select=form.elements.location,input=form.elements.message,count=dialog.querySelector('output'),save=dialog.querySelector('.ticker-submit');
    const draft=new Map();
    let active=null,context,feedback='',last='jintian';
    for(const s of signs)select.add(new Option(s.name,s.id));
    function refresh(){
      const glyphs=letters(clean(input.value));
      count.textContent=glyphs.length+' / '+limit;
      const valid=glyphs.length>0&&glyphs.length<=limit;
      input.setAttribute('aria-invalid',String(!valid));save.disabled=!valid;
      dialog.style.setProperty('--ticker-ink',active.color);
    }
    function selectSign(id){
      active=signs.find(s=>s.id===id)||signs[0];
      last=active.id;select.value=active.id;input.value=draft.get(active.id)??active.text;refresh();
    }
    input.addEventListener('input',()=>{draft.set(active.id,input.value);refresh();});
    select.addEventListener('change',()=>selectSign(select.value));
    dialog.querySelector('.ticker-close').onclick=()=>dialog.close();
    dialog.querySelector('.ticker-reset').onclick=()=>{input.value=active.original;draft.set(active.id,input.value);refresh();input.focus();};
    form.onsubmit=e=>{
      e.preventDefault();const value=clean(input.value);
      if(!value||letters(value).length>limit)return;
      feedback=commit(active,value);dialog.close();
    };
    // Keep the viewer's keyboard navigation away from text composition.
    dialog.addEventListener('keydown',e=>e.stopPropagation());
    dialog.addEventListener('keyup',e=>e.stopPropagation());
    dialog.addEventListener('close',()=>{draft.clear();context?.onClose?.(feedback);feedback='';});
    return {get opened(){return dialog.open;},close(){if(dialog.open)dialog.close();},
      open(id,options){if(dialog.open)return;context=options;draft.clear();selectSign(id||last);options.onOpen?.(active.id);
        dialog.showModal();input.focus({preventScroll:true});input.select();}
    };
  }

  window.makeCityTickers=(scene,geo,far)=>{
    const buildings=[...geo.buildings,...far.buildings],parts=[...geo.parts,...far.parts],signs=[];
    for(const [id,name,osm,part,facing,fraction,w,base,height,color,original] of inventory){
      const host=buildings.find(b=>b.id==='way/'+osm),wall=part?parts.find(b=>b.id==='way/'+part):host;
      if(!host||!wall)continue;
      const mount=wallMount(host,wall,facing,fraction,w);if(!mount)continue;
      signs.push({...mount,id,name,w:w*FutianLayout.buildingFactor(host),base,height,color,original,text:readMessage(id,original)});
    }
    const tower=far.landmarks.pingan,towerHost=buildings.find(b=>b.id===tower.id);
    const towerText='I💗SZ 平安金融中心 深圳向未来';
    const towerSign={id:'pingan',name:'平安金融中心 · 双面塔身',style:1,base:292,height:197,w:26,color:'#9beaff',original:towerText,text:readMessage('pingan',towerText)};
    signs.push(towerSign);
    const dabHost=buildings.find(b=>b.id==='way/612997286'),dabSurface=window.FutianCbdSurfaces?.dab;
    const dabText='大百汇广场 福田夜航';
    const dabSign={id:'dabaihui',name:'大百汇广场 · 塔冠双面',style:2,base:238,height:104,w:18,color:'#ffbb70',original:dabText,text:readMessage('dabaihui',dabText)};
    if(dabHost&&dabSurface)signs.push(dabSign);
    const canvas=document.createElement('canvas');canvas.width=cell*signs.length;canvas.height=cell*limit;
    const ctx=canvas.getContext('2d',{alpha:false}),map=new T.CanvasTexture(canvas);map.flipY=false;
    map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
    const root=new T.Group();root.name='楼宇可编辑竖屏';scene.add(root);
    const vs=[],uv=[],ink=[],channel=[],shape=[],indices=[],triangleSigns=[],faces=[];
    signs.forEach((s,i)=>{
      const {height,base}=s,code=new T.Color(s.color);s.first=vs.length/3;
      const vertex=(p,x,y)=>{
        vs.push(p.x,p.y,p.z);uv.push(x,y);ink.push(code.r,code.g,code.b);channel.push(i,1);
        shape.push(height/(s.w*.87),s===dabSign?.82:.29+(i%4)*.035,s===dabSign?0:.13*(i%5),s.style||0);
      };
      const quad=(a,b,c,d)=>{indices.push(a,b,c,a,c,d);triangleSigns.push(s,s);};
      const face=(normal,corners,center)=>{
        faces.push({s,n:normal,center,corners});if(!s.center)s.center=center;
      };
      if(s===dabSign){
        // Sample the same curved facade as the architectural mesh. Widths are specified in metres.
        for(const [wall,middle,width] of [['north',.58,18],['west',.34,12]]){
          const y0=s.base,y1=y0+s.height,mid=dabSurface(wall,middle,(y0+y1)*.5);
          const nx=mid.normal[0],nz=mid.normal[2],right=new T.Vector3(nz,0,-nx).normalize();
          const a=new T.Vector3().fromArray(dabSurface(wall,middle-.01,(y0+y1)*.5).position);
          const b=new T.Vector3().fromArray(dabSurface(wall,middle+.01,(y0+y1)*.5).position);
          const du=width*.02/b.sub(a).dot(right);
          const grid=[];
          for(let j=0;j<=8;j++){
            const row=[],y=y0+s.height*j/8;
            for(let k=0;k<=4;k++){
              const v=vs.length/3,u=k/4,{position:[x,h,z],normal}=dabSurface(wall,T.MathUtils.clamp(middle+(u-.5)*du,0,1),y);
              const q=FutianLayout.localPoint(dabHost,x+normal[0]*.85,z+normal[2]*.85),p=new T.Vector3(q[0],h,q[1]);
              row.push(p);vertex(p,u,j/8);
              if(j&&k)quad(v-6,v-5,v,v-1);
            }
            grid.push(row);
          }
          face([nx,nz],[grid[0][0],grid[0][4],grid[8][4],grid[8][0]],grid[4][2]);
        }
      }else if(s!==towerSign){
        const {x,z,u,n,w}=s,k=s.first;
        const corner=(side,y)=>new T.Vector3(x+u[0]*w*.5*side,y,z+u[1]*w*.5*side);
        const corners=[corner(-1,base),corner(1,base),corner(1,base+height),corner(-1,base+height)];
        corners.forEach((p,j)=>vertex(p,Number(j===1||j===2),Number(j>=2)));quad(k,k+1,k+2,k+3);
        face(n,corners,new T.Vector3(x,base+height/2,z));
        const source=new T.Object3D();source.userData.groundEmitter={x,z,y:base+height*.35,dx:n[0],dz:n[1],color:s.color,width:w,height};root.add(source);
      }else{
        for(const {angle,width,rows} of towerProfile){
          const a=T.MathUtils.degToRad(angle),n=[Math.sin(a),Math.cos(a)],u=[n[1],-n[0]],rowWidth=rows[0].length-1;
          const projected=[];
          for(const [y,...at] of rows){
            const points=[],start=vs.length/3;
            at.forEach((reach,k)=>{
              const f=k/(rowWidth-1),tw=(f-.5)*width,offset=reach+(angle===0?.67:1.03);
              const [x,z]=FutianLayout.localPoint(towerHost,tower.x+u[0]*tw+n[0]*offset,tower.z+u[1]*tw+n[1]*offset);
              const p=new T.Vector3(x,y,z);points.push(p);vertex(p,f,(y-base)/height);
              if(projected.length&&k)quad(start-rowWidth+k-1,start-rowWidth+k,start+k,start+k-1);
            });
            projected.push(points);
          }
          const low=projected[0],high=projected.at(-1),corners=[low[0],low.at(-1),high.at(-1),high[0]];
          // Keep the diagnostic/click anchor on the actual surface, including the chevron ridge.
          const middle=base+height*.5,j=rows.findIndex(row=>row[0]>=middle),mix=(middle-rows[j-1][0])/(rows[j][0]-rows[j-1][0]);
          const midOf=row=>row[Math.floor((row.length-1)/2)].clone().lerp(row[Math.ceil((row.length-1)/2)],.5);
          face(n,corners,midOf(projected[j-1]).lerp(midOf(projected[j]),mix));
        }
      }
      s.end=vs.length/3;
    });
    const geometry=new T.BufferGeometry(),buf=(a,k)=>new T.Float32BufferAttribute(a,k);
    for(const [key,a,width] of [['position',vs,3],['uv',uv,2],['chroma',ink,3],['channel',channel,2],['shape',shape,4]])geometry.setAttribute(key,buf(a,width));
    geometry.setIndex(indices);geometry.computeBoundingSphere();
    function raster(i){
      const s=signs[i],glyphs=letters(s.text);
      ctx.fillStyle='black';ctx.fillRect(i*cell,0,cell,canvas.height);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=(s.style?'900 44px':'650 39px')+' "PingFang SC","Microsoft YaHei",sans-serif';ctx.fillStyle='white';
      // A separate atlas channel flags the four red glyphs on Ping An. Draw
      // the layered heart as LED artwork so phone emoji fonts cannot recolour it.
      let redUntil=-1;
      glyphs.forEach((g,row)=>{
        if(s===towerSign&&g==='I'&&glyphs.slice(row,row+4).join('')==='I💗SZ')redUntil=row+4;
        const red=row<redUntil, cx=(i+.5)*cell,cy=(row+.5)*cell;
        ctx.fillStyle=red?'#ff0000':'white';
        if(red&&g==='💗'){
          ctx.save();ctx.translate(cx,cy);
          const heart=new Path2D('M0 16 C-4 12 -18 3 -18 -7 C-18 -17 -7 -20 0 -10 C7 -20 18 -17 18 -7 C18 3 4 12 0 16 Z');
          ctx.fill(heart);ctx.scale(.68,.68);ctx.translate(0,1);ctx.lineWidth=2.4;ctx.strokeStyle='#6d0000';ctx.stroke(heart);ctx.restore();
        }else ctx.fillText(g,cx,cy+1.5,cell-7);
      });
      const attr=geometry.getAttribute('channel');
      for(let j=s.first;j<s.end;j++)attr.setY(j,glyphs.length+1);
      attr.needsUpdate=true;map.needsUpdate=true;
    }
    signs.forEach((s,i)=>raster(i));
    const uniforms={atlas:{value:map},time:{value:0},slots:{value:signs.length}};
    const material=new T.ShaderMaterial({uniforms,toneMapped:false,vertexShader:`
      attribute vec3 chroma;attribute vec4 shape;attribute vec2 channel;
      varying vec2 st,ch;varying vec3 light;varying vec4 dimensions;varying float distanceM;
      void main(){st=uv;ch=channel;light=chroma;dimensions=shape;
        vec4 p=modelViewMatrix*vec4(position,1.);distanceM=-p.z;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`
      uniform sampler2D atlas;uniform float slots,time;varying vec2 st,ch;varying vec3 light;varying vec4 dimensions;varying float distanceM;
      void main(){
        float fall=(1.-st.y)*dimensions.x;float scroll=time*dimensions.y+dimensions.z;
        float pos=mod(fall+scroll,ch.y);float row=floor(pos);
        float x=clamp((st.x-.085)/.83,.009,.991);
        vec2 glyph=texture2D(atlas,vec2((ch.x+x)/slots,(row+clamp(fract(pos),.014,.986))/32.)).rg;
        float mask=glyph.r;
        mask*=step(row,ch.y-1.5)*step(.085,st.x)*step(st.x,.915);
        vec2 edge=min(st,1.-st);float pane=step(.027,edge.x)*step(.021,edge.y*dimensions.x);
        float rail=(1.-smoothstep(.012,.026,edge.x))*step(.033,edge.y);
        float cap=1.-smoothstep(.09,.155,edge.y*dimensions.x);
        float grid=.93+.07*cos(st.x*105.)*cos(fall*109.)*(1.-smoothstep(25.,100.,distanceM));
        vec3 color=mix(vec3(.021,.035,.044),light*.079+vec3(.008,.014,.024),pane);
        color+=light*(.45*rail+.42*cap)+mix(light,vec3(1.),.22)*mask*1.9*grid;
        color=mix(color,vec3(.049,.079,.11),min(.37,distanceM*.00011));
        if(dimensions.w>1.5){
          float letter=smoothstep(.048,.42,mask);
          float bezel=smoothstep(.015,.037,edge.x)*smoothstep(.06,.13,edge.y*dimensions.x);
          float route=1.-smoothstep(.012,.035,abs(st.x-.043));
          float pulse=pow(.5+.5*cos((st.y*2.4-time*.14)*6.2832),6.);
          color=mix(vec3(.22,.058,.022),vec3(.081,.021,.019),bezel);
          color+=vec3(1.65,.47,.075)*(rail*.40+cap*.22+route*(.15+.85*pulse));
          // The whole phone skyline leaves only a few pixels across the glass.
          // A broad amber band follows the text at that distance and resolves into letters up close.
          float distant=smoothstep(.095,.24,fwidth(fall));
          float band=1.-smoothstep(.07,.24,abs(fract((fall+scroll)*.36)-.5));
          color+=vec3(.70,.23,.055)*distant*band*bezel;
          color=mix(color,vec3(2.85,1.70,.69),letter*.98*grid);
        }else if(dimensions.w>.5){
          float inner=step(.10,st.x)*step(st.x,.90)*step(.10,edge.y*dimensions.x);
          float lettering=smoothstep(.065,.46,mask)*inner;
          float guide=(1.-smoothstep(.008,.023,edge.x))*.55+cap*.37;
          if(lettering+guide<.055)discard;
          float redPhrase=1.-smoothstep(.12,.7,glyph.g/max(glyph.r,.001));
          vec3 inkColor=mix(vec3(2.4,2.67,2.82),vec3(3.3,.025,.055),redPhrase);
          color=mix(vec3(.095,.41,.62),inkColor,lettering)*(.93+.07*grid);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`});
    const mesh=new T.Mesh(geometry,material);mesh.name='逐字上行 · 楼宇 LED';root.add(mesh);
    let options=null,interfacePanel=null,on=true;
    const commit=(s,value)=>{
      s.text=value;raster(signs.indexOf(s));options?.requestRender?.();
      try{if(value===s.original)localStorage.removeItem(storedKey(s.id));else localStorage.setItem(storedKey(s.id),value);return '字幕已保存';}
      catch{return '字幕已更新，本次浏览有效';}
    };
    const inspect=camera=>signs.map(s=>({id:s.id,name:s.name,text:s.text,ndc:s.center.clone().applyMatrix4(root.matrixWorld).project(camera).toArray()}));
    function open(id){if(on&&options)interfacePanel.open(id,options);}
    function install(cfg){
      if(options)return;options=cfg;interfacePanel=editor(signs,commit);
      const {canvas:surface,camera,occluders=[],priorityTargets=[]}=cfg,ray=new T.Raycaster(),uv=new T.Vector2();
      let press=null;
      function rayAt(x,y,rect){uv.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);ray.setFromCamera(uv,camera);}
      function front(hit){let o=hit.object;while(o){if(!o.visible)return false;o=o.parent;}return !hit.object.material?.transparent;}
      function clear(hit){
        const far=ray.far;ray.far=Math.max(.01,hit.distance-.35);
        const blocked=ray.intersectObjects(occluders,true).some(front);
        ray.far=far;return !blocked;
      }
      function pick(x,y,rect,radius){
        rayAt(x,y,rect);
        const hit=ray.intersectObject(mesh)[0];
        if(hit&&clear(hit))return triangleSigns[hit.faceIndex];
        if(!radius||ray.intersectObjects(priorityTargets.filter(m=>m.visible),false).length)return null;
        // Snap only to the nearest actual, visible face. The ray for the snapped point
        // is checked against opaque city geometry to avoid selecting a screen behind a tower.
        let choice=null;
        for(const {s,center,corners,n} of faces){
          const c=center.clone().applyMatrix4(root.matrixWorld);
          if(n[0]*(camera.position.x-c.x)+n[1]*(camera.position.z-c.z)<=0)continue;
          const p=corners.map(v=>v.clone().applyMatrix4(root.matrixWorld).project(camera));
          if(p.some(v=>v.z>1||v.z<-1))continue;
          const points=p.map(v=>[(v.x*.5+.5)*rect.width+rect.left,(-v.y*.5+.5)*rect.height+rect.top]);
          const cx=points.reduce((v,a)=>v+a[0],0)/4,cy=points.reduce((v,a)=>v+a[1],0)/4;
          for(let i=0;i<4;i++){
            const a=points[i],b=points[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1],k=T.MathUtils.clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
            const px=a[0]+k*dx,py=a[1]+k*dy,d=Math.hypot(px-x,py-y);
            if(d>radius||(choice&&choice.d<=d))continue;
            rayAt(px*.965+cx*.035,py*.965+cy*.035,rect);
            const near=ray.intersectObject(mesh)[0];
            if(near&&triangleSigns[near.faceIndex]===s&&clear(near))choice={s,d};
          }
        }
        return choice?.s;
      }
      surface.addEventListener('pointerdown',e=>{press=e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;});
      surface.addEventListener('pointermove',e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>7)press=null;});
      surface.addEventListener('pointercancel',()=>press=null);
      surface.addEventListener('pointerup',e=>{
        const down=press;press=null;if(!on||!down||down.id!==e.pointerId||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7||document.querySelector('dialog[open]'))return;
        const r=surface.getBoundingClientRect(),target=pick(e.clientX,e.clientY,r,e.pointerType==='touch'?8:0);
        if(target)open(target.id);
      });
      window.addEventListener('storage',e=>{
        for(const [i,s] of signs.entries())if(e.key===storedKey(s.id)||e.key===null){
          const value=clean(e.newValue||'');s.text=value&&letters(value).length<=limit?value:s.original;raster(i);cfg.requestRender?.();
        }
      });
    }
    return {count:signs.length,faceCount:faces.length,root,inspect,open,install,update(t){if(on)uniforms.time.value=t;},
      setNight(value){on=Boolean(value);root.visible=on;if(!on)interfacePanel?.close();}};
  };
})();
