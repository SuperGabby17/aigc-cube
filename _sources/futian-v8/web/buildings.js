/* Metric building envelopes. All horizontal geometry derives from closed OSM rings. */
(() => {
  'use strict';
  window.makeMetricBuildings = function(scene, kit, geo) {
    const T=THREE, group=new T.Group(), batches=new Map(), obstacles=[], builtIds=new Set(), colors=new Map();
    const photos=window.MetricFacadeTextures||{}, lm=geo.landmarks, records=window.MetricFacadeRecords||{};
    const v3=(p,y)=>[p[0],y,p[1]], lerp=(a,b,t)=>a+(b-a)*t;
    const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
    const clean=r=>r?.length>1 && r[0][0]===r.at(-1)[0] && r[0][1]===r.at(-1)[1]?r.slice(0,-1):r||[];
    const box=r=>({minX:Math.min(...r.map(p=>p[0])),maxX:Math.max(...r.map(p=>p[0])),minZ:Math.min(...r.map(p=>p[1])),maxZ:Math.max(...r.map(p=>p[1]))});
    const color=c=>{if(!colors.has(c))colors.set(c,new T.Color(c));return colors.get(c)};
    const scalar=(h,p)=>typeof h==='function'?h(p):h;
    const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
    let board=null,rongEnvelope=null;
    group.name='福田实地建筑 · OSM米制轮廓';scene.add(group);
    const surfaceTextures=[],officeTiles=[],fineFacade={value:FutianQuality.value>.85?1:0};
    const maxAniso=kit.renderer.capabilities.getMaxAnisotropy();
    function updateFinish(){
      const q=FutianQuality.value,high=q>.85,aniso=Math.min(maxAniso,high?8:q>.65?2:1);
      fineFacade.value=high?1:0;
      for(const {map,kind,base,variants} of officeTiles){
        if(high&&!variants.high)variants.high=paintPattern(kind,2);
        const image=high?variants.high:base;
        if(map.image!==image){map.dispose();map.image=image;map.needsUpdate=true;}
      }
      for(const map of surfaceTextures)if(map.anisotropy!==aniso){map.anisotropy=aniso;map.needsUpdate=true;}
    }
    FutianQuality.onChange(updateFinish);
    function texture(img,detailKey){
      const map=detailKey?FutianQuality.texture(detailKey,img):typeof img==='string'?new T.TextureLoader().load(img):new T.CanvasTexture(img);
      map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=Math.min(maxAniso,FutianQuality.value>.85?8:FutianQuality.value>.65?2:1);
      if(['north','northBay','west','trade'].includes(detailKey))map.userData.surveyGlass=true;
      surfaceTextures.push(map);
      return map;
    }
    function paintPattern(kind,scale){
      const c=document.createElement('canvas');c.width=c.height=256*scale;const g=c.getContext('2d');g.scale(scale,scale);
      if(kind==='fold'){
        g.fillStyle='#e3e5e3';g.fillRect(0,0,256,256);g.lineWidth=1.1;
        for(let row=-1;row<5;row++)for(let col=-1;col<5;col++){
          const x=col*64+(row%2)*32,y=row*64;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+64,y);g.lineTo(x+32,y+64);g.closePath();
          g.fillStyle=(col+row)%2?'#e6e6e2':'#dcdfde';g.fill();g.strokeStyle='#979f9e';g.stroke();
        }
      }else if(kind==='panel'){
        g.fillStyle='#eeeeeb';g.fillRect(0,0,256,256);g.strokeStyle='#b9b7b1';g.lineWidth=1.2;
        for(let i=0;i<=256;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,256);g.moveTo(0,i);g.lineTo(256,i);g.stroke();}
      }else if(kind==='residential'){
        g.fillStyle='#a6a49a';g.fillRect(0,0,256,256);
        let seed=1649;const noise=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
        for(let j=0;j<4;j++)for(let i=0;i<4;i++){
          const x=i*64,y=j*64,blinds=noise(),warm=noise();
          g.fillStyle=['#aaa9a0','#b2afa2','#a0a298'][Math.floor(noise()*3)];
          g.fillRect(x,y,64,64);g.fillStyle='#787d78';g.fillRect(x,y+59,64,4);
          g.fillStyle='#5c6668';g.fillRect(x+7,y+10,39,35);
          const inside=g.createLinearGradient(0,y+12,0,y+41);
          inside.addColorStop(0,warm>.70?'#ada084':'#56696d');inside.addColorStop(.6,warm>.70?'#8b816b':'#43575e');inside.addColorStop(1,'#37484c');
          g.fillStyle=inside;g.fillRect(x+9,y+12,35,30);
          g.fillStyle='#aab5af';g.fillRect(x+24,y+11,2,31);g.fillRect(x+8,y+27,36,1.5);
          if(blinds>.38){g.fillStyle='#b1ae9b';g.fillRect(x+9,y+12,13,5+blinds*18);}
          if(blinds>.65){g.fillStyle='#8a9490';g.fillRect(x+46,y+34,15,11);g.fillStyle='#68716e';for(let k=0;k<5;k++)g.fillRect(x+48,y+36+k*1.5,10,.6);}
          g.fillStyle='#b7b7ae';g.fillRect(x+5,y+45,43,3);
        }
      } else {
        let state=81;const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
        const glass=kind==='glass';
        for(let j=0;j<8;j++)for(let i=0;i<8;i++){
          const x=i*32,y=j*32,level=.5+rnd()*.5,t=(j*.07+i*.04+Math.sin(i*.65+j*.6)*.9)*.7;
          g.fillStyle=glass?`rgb(${70+level*45|0},${103+level*38|0},${117+level*40|0})`:`rgb(${131+level*32+t*15|0},${144+level*27+t*11|0},${148+level*32+t*9|0})`;
          g.fillRect(x,y,32,32);g.fillStyle='rgba(29,42,48,.47)';g.fillRect(x,y+24,32,7);g.fillRect(x,y,1.8,32);
          g.fillStyle='rgba(201,210,210,.53)';g.fillRect(x+1.8,y,.9,32);g.fillRect(x,y+24,32,1);
          if(rnd()>.68){g.fillStyle='rgba(199,194,170,.34)';g.fillRect(x+4,y+5,20,12);}
          if(rnd()>.7){g.fillStyle='rgba(31,46,60,.28)';for(let n=0;n<4;n++)g.fillRect(x+2,y+2+n*2.3,29,.9);}
          if(scale>1){
            // Glazing is set behind a pressure cap; the spandrel has an opaque backing.
            const face=g.createLinearGradient(x+2,y,x+21,y+23);
            face.addColorStop(0,'rgba(13,27,39,.31)');face.addColorStop(.29,'rgba(81,104,115,.02)');face.addColorStop(1,'rgba(151,181,191,.12)');
            g.fillStyle=face;g.fillRect(x+2.5,y+1,29,22.5);
            g.fillStyle='rgba(18,28,31,.74)';g.fillRect(x+.1,y,.7,32);g.fillRect(x+2.4,y,.62,32);g.fillRect(x+2.5,y+.25,29,.7);
            g.fillStyle='rgba(207,221,218,.50)';g.fillRect(x+1.05,y,.50,32);g.fillRect(x+2.5,y+24.1,29,.46);
            g.fillStyle='rgba(33,47,53,.53)';g.fillRect(x+2.7,y+25.1,29,.8);g.fillRect(x+2.6,y+29.7,29,.6);
          }
        }
      }
      return c;
    }
    function patterned(kind){
      const base=paintPattern(kind,1),map=texture(base);
      if(kind==='office'||kind==='glass'){
        map.userData.paneGrid=true;officeTiles.push({map,kind,base,variants:{}});
        if(fineFacade.value)updateFinish();
      }
      return map;
    }
    const night={value:0}, unlit=[0,0,0];
    // One finite panel lights its neighbours. Keep its frame in the same
    // compact night-world coordinates as the material's fragment position.
    let screenSource;
    function attachScreenLight(shader,positionName,nightName){
      if(!screenSource)return;
      const source=screenSource,center=source.center,basis=source.basis;
      shader.uniforms.rongPanelCenter={value:center};
      shader.uniforms.rongPanelAxes={value:basis};
      shader.fragmentShader='uniform vec3 rongPanelCenter;uniform vec4 rongPanelAxes;\n'+shader.fragmentShader
        .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          vec3 screenOffset=${positionName}-rongPanelCenter;
          // A coherent cheap reject keeps the remote CBD out of this shader's light volume.
          if(${nightName}>.5&&dot(screenOffset,screenOffset)<10000.){
            vec2 forward=rongPanelAxes.xy,side=vec2(forward.y,-forward.x);
            float depth=dot(screenOffset.xz,forward);
            if(depth>0.){
              float across=dot(screenOffset.xz,side);
              vec2 span=rongPanelAxes.zw;
              vec2 sourceXY=clamp(vec2(across,screenOffset.y),-span*.78,span*.78);
              vec3 toLight=vec3(sourceXY.x*side.x,sourceXY.y,sourceXY.x*side.y)-screenOffset;
              float range2=max(dot(toLight,toLight),2.0);
              vec3 L=toLight*inversesqrt(range2);
              vec3 N=inverseTransformDirection(normal,viewMatrix);
              float incidence=max(dot(N,L),0.);
              float distance2=dot(screenOffset,screenOffset),area=span.x*span.y*4.;
              float flux=depth*inversesqrt(range2)*area/(area+distance2)*
                (1.-smoothstep(3900.,10000.,distance2));
              vec3 led=vec3(.17,.49,1.14)*flux*incidence;
              reflectedLight.directDiffuse+=diffuseColor.rgb*led*(1.-metalnessFactor);
              // A wide screen produces a broad highlight in clear glazing,
              // while rough concrete receives the diffuse component.
              vec3 V=normalize(cameraPosition-${positionName});
              float highlight=pow(max(0.,dot(N,normalize(V+L))),mix(25.,7.,roughnessFactor));
              reflectedLight.directSpecular+=led*highlight*(.055+.62*(1.-roughnessFactor));
            }
          }`);
    }
    scene.userData.attachRongPanelLight=attachScreenLight;
    // Author detail in cadastral coordinates. The night plan preserves part of
    // each building's width while drawing its neighbours closer together.
    let footprintCenter=[0,0],nightWidth=1;
    // Baked night illumination travels with the existing surfaces, without lights
    // or additional draw calls. Components below are linear radiance.
    let facadeWash=null,showGain=0,showRoof=1;
    function mat(map,roughness,metalness,windows=false,interior=false){
      const m=new T.MeshStandardMaterial({map:map||null,roughness,metalness,vertexColors:true,side:T.DoubleSide,envMapIntensity:windows?.82:.52});
      m.onBeforeCompile=s=>{
        s.uniforms.surveyNight=night;s.uniforms.fineFacade=fineFacade;
        s.vertexShader='attribute vec3 nightWash; varying vec3 wash; varying vec3 facadeWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwash=nightWash;facadeWorld=(modelMatrix*vec4(position,1.)).xyz;');
        const tenancy=windows?`
          vec2 grid=${windows==='home'?'vMapUv*4.':map?.userData.paneGrid?'mix(vec2((facadeWorld.x+facadeWorld.z)*.38,facadeWorld.y*.254),vMapUv*8.,fineFacade)':'vec2((facadeWorld.x+facadeWorld.z)*.38,facadeWorld.y*.254)'};
          vec2 cell=floor(grid),f=fract(grid);
          float floorBand=fract(sin(dot(vec2(floor(cell.y/2.),floor(cell.x/21.)),vec2(17.17,37.1)))*2849.53);
          float tenant=fract(sin(dot(vec2(floor((cell.x+floorBand*4.)/6.),cell.y),vec2(43.37,17.81)))*3194.127);
          float blinds=fract(sin(dot(cell,vec2(12.76,63.27)))*2247.6);
          float mask=${windows==='home'?'smoothstep(.13,.18,f.x)*(1.-smoothstep(.65,.70,f.x))*smoothstep(.32,.36,f.y)*(1.-smoothstep(.78,.83,f.y))':'smoothstep(.08,.15,f.x)*(1.-smoothstep(.89,.95,f.x))*smoothstep(.12,.22,f.y)*(1.-smoothstep(.72,.82,f.y))'};
          ${map?.userData.paneGrid?`mask=mix(mask,smoothstep(.09,.13,f.x)*(1.-smoothstep(.95,.99,f.x))*smoothstep(.26,.30,f.y)*(1.-smoothstep(.94,.98,f.y)),fineFacade);`:''}
          float activity=smoothstep(.50,.79,floorBand)*smoothstep(.39,.77,tenant)*mix(.32,1.,smoothstep(.13,.45,blinds));
          vec3 glow=mix(vec3(.12,.19,.22),vec3(.56,.385,.204),tenant);
          float blindStep=smoothstep(.05,.27,fract(f.y*7.6+blinds*3.1));
          float ceiling=smoothstep(.57,.62,f.y)*(1.-smoothstep(.65,.69,f.y));
          totalEmissiveRadiance+=surveyNight*glow*activity*mask*(.38+.47*smoothstep(.28,.69,f.y)+ceiling*.38)*mix(1.,.52+.48*blindStep,step(.79,blinds));
          // Shallow grazing reflections across the outer sheet remain coherent
          // across multiple panes. Near windows still reveal the occupied rooms.
          vec3 viewNormal=inverseTransformDirection(normal,viewMatrix);
          vec3 viewRay=normalize(cameraPosition-facadeWorld),ray=reflect(-viewRay,viewNormal);
          float fresnel=pow(1.-clamp(dot(viewRay,viewNormal),0.,1.),2.3);
          float az=ray.x*.73+ray.z*.68, horizon=1.-smoothstep(.03,.78,abs(ray.y));
          float broad=.5+.5*sin(az*14.+facadeWorld.y*.017+sin(az*5.)*1.4);
          float heel=1.-smoothstep(-.12,.06,ray.y);
          vec3 reflected=mix(vec3(.007,.015,.023),vec3(.036,.068,.089),broad);
          reflected+=vec3(.068,.027,.014)*heel*pow(broad,5.);
          totalEmissiveRadiance+=surveyNight*reflected*horizon*(.12+.84*fresnel)*(.46+.54*mask);`:'';
        const interiorLight=interior?`float pane=clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),.0,1.);
          totalEmissiveRadiance+=diffuseColor.rgb*(.15+surveyNight*(.48+2.02*smoothstep(.040,.52,pane)));`:'';
        s.fragmentShader='varying vec3 wash;varying vec3 facadeWorld;uniform float surveyNight,fineFacade;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=surveyNight*wash;\n'+tenancy+interiorLight);
        if(!interior)attachScreenLight(s,'facadeWorld','surveyNight');
        if(map?.userData.paneGrid){
          s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            if(fineFacade>.5){
            vec2 panelUv=vMapUv*8.,pane=fract(panelUv),aa=min(vec2(.17),max(fwidth(panelUv),vec2(.001)));
            float clearFace=smoothstep(.095-aa.x,.095+aa.x,pane.x)*smoothstep(.26-aa.y,.26+aa.y,pane.y)*(1.-smoothstep(.98-aa.y,.98+aa.y,pane.y));
            float resolved=1.-smoothstep(.12,.48,max(fwidth(panelUv.x),fwidth(panelUv.y)));
            roughnessFactor=mix(roughnessFactor,mix(.49,.205,clearFace),resolved);}`);
        }else if(map?.userData.surveyGlass){
          s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            if(fineFacade>.5){
              // Neutral, light aluminium beside the glass is visible in the rectified survey image itself.
              float luminance=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
              float lowChroma=1.-smoothstep(.03,.17,max(diffuseColor.b,diffuseColor.g)-diffuseColor.r);
              float metalCap=smoothstep(.16,.52,luminance)*lowChroma;
              float local=1.-smoothstep(70.,165.,length(cameraPosition-facadeWorld));
              roughnessFactor=mix(roughnessFactor,mix(.225,.47,metalCap),.84*local);
            }`);
        }
      };
      m.customProgramCacheKey=()=>interior?'survey-lit-lobby-v4':map?.userData.paneGrid?'survey-pressure-cap-glazing-v20':map?.userData.surveyGlass?'survey-photo-glazing-v20':windows==='home'?'survey-apartments-v4':windows?'survey-glazed-offices-v4':'survey-night-wash';
      return m;
    }
    const glass=mat(patterned('glass'),.35,.24,true), generic=mat(patterned('office'),.53,.10,true);
    const home=mat(patterned('residential'),.69,.035,'home');
    const trim=mat(null,.42,.28), stone=mat(patterned('panel'),.7,.06);
    const mirror=mat(null,.27,.39),fold=mat(patterned('fold'),.48,.23), photo={};
    finishFutianStreetMaterials({glass,generic,stone,trim});
    const lobbyAtlas=texture(window.LOCAL_TEXTURES?.['lobbies.webp']||'lobbies.webp','lobby');
    lobbyAtlas.wrapS=lobbyAtlas.wrapT=T.ClampToEdgeWrapping;
    const interior=mat(lobbyAtlas,.48,.06,false,true);
    const shopfronts={
      'way/269895567':{name:'入夜书局',sub:'书籍　　夜读　　阅读空间',tile:0,tiles:[6,1,6,0,6],paint:'#2d4844',metal:'#7e9585',light:'#c4d8ae'},
      'way/269895572':{name:'晚场电影',sub:'影厅　　放映场次　　票务',tile:1,tiles:[1,0,1,5,0],paint:'#5b343a',metal:'#907773',light:'#f7c7a9'},
      'way/270044907':{name:'南街咖啡',sub:'手冲　　咖啡豆　　烘焙',tile:2,tiles:[2,2,0,2,3],paint:'#584b39',metal:'#ab9775',light:'#edddad'}
    };
    const signCanvas=document.createElement('canvas');signCanvas.width=768;signCanvas.height=384;
    const signCtx=signCanvas.getContext('2d');
    for(const style of Object.values(shopfronts)){
      const y=style.tile*128,grad=signCtx.createLinearGradient(0,y,0,y+128);grad.addColorStop(0,style.paint);grad.addColorStop(1,'#1d2827');
      signCtx.fillStyle=grad;signCtx.fillRect(0,y,768,128);signCtx.fillStyle=style.light;
      signCtx.font='600 70px "PingFang SC","Microsoft YaHei",sans-serif';signCtx.fillText(style.name,24,y+86);
      signCtx.fillRect(340,y+30,2,63);signCtx.font='500 22px "PingFang SC","Microsoft YaHei",sans-serif';signCtx.fillText(style.sub,371,y+77);
    }
    const lettering=mat(texture(signCanvas),.43,.15,false,true);
    const booksCanvas=document.createElement('canvas');booksCanvas.width=512;booksCanvas.height=384;
    {
      const ctx=booksCanvas.getContext('2d');let seed=21;
      const rnd=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
      const tones=['#c3b59a','#a18465','#85524b','#c4a990','#46565a','#66544c','#a7a997','#7a8e80','#d5c6ad','#b69563'];
      const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
      const wall=ctx.createLinearGradient(0,0,0,384);wall.addColorStop(0,'#272523');wall.addColorStop(.19,'#ab9275');wall.addColorStop(.7,'#78614c');wall.addColorStop(1,'#352b24');rect(0,0,512,384,wall);
      for(let k=0;k<3;k++){
        const x=26+k*154;
        rect(x-3,49,150,232,'#483a2e');
        for(let shelf=0;shelf<4;shelf++){
          const by=103+shelf*55,g=ctx.createLinearGradient(0,by-47,0,by);
          g.addColorStop(0,'#ba9c73');g.addColorStop(.21,'#79644e');g.addColorStop(1,'#42372f');rect(x,by-48,144,48,g);
          let u=x+4;while(u<x+137){
            const w=4+Math.floor(rnd()*7),h=24+rnd()*20;
            ctx.save();ctx.translate(u,by);if(rnd()<.09)ctx.rotate(-.07-rnd()*.09);
            rect(0,-h,w-1,h,tones[Math.floor(rnd()*tones.length)]);rect(.4,-h+.7,.8,h-1,'#e5dcc052');
            rect(w-1.8,-h+.7,1.2,h-1,'#1b191d65');
            for(let n=0;n<4;n++)rect(w*.34,-h*.79+n*2.6,Math.max(1,w*.32),.85,n%2?'#e1d5bdad':'#443c39a1');
            rect(1, -4.7,w-3,.9,'#d8caafaa');ctx.restore();u+=w+.35;
          }
          rect(x-1,by,146,4.4,'#60462e');rect(x-1,by+.4,146,1.4,'#c3a47c');rect(x,by-47,144,1.5,'#f6d2a0');
        }
        rect(x-3,47,3.6,228,'#947556');rect(x+144,47,4,228,'#5c4937');
      }
      for(const x of [72,256,441]){rect(x,0,1.5,20,'#332e2d');ctx.beginPath();ctx.ellipse(x,25,17,7,0,Math.PI,2*Math.PI);ctx.fillStyle='#383a34';ctx.fill();rect(x-15,24.4,30,1.4,'#fff3cc');}
      rect(51,332,354,8,'#5a4837');rect(59,339,6,45,'#49382c');rect(391,339,6,45,'#49382c');
      for(let n=0;n<7;n++){const x=65+n*47,stack=1+Math.floor(rnd()*4);for(let k=0;k<stack;k++){rect(x+k%2,329-k*4.3,38,4.1,tones[(n+k)%10]);rect(x+2,330-k*4.3,34,1.5,'#d4c4a8');}}
    }
    const books=mat(texture(booksCanvas),.5,.05,false,true);
    const spillCanvas=document.createElement('canvas');spillCanvas.width=128;spillCanvas.height=96;
    {
      const ctx=spillCanvas.getContext('2d'),im=ctx.createImageData(128,96);
      for(let y=0;y<96;y++)for(let x=0;x<128;x++){
        const u=(x+.5)/128,v=(y+.5)/96,edge=Math.max(0,1-Math.abs(u-.5)*2.12);
        const gate=(1-Math.exp(-edge*8))*Math.pow(1-v,2.9);
        const post=Math.pow(Math.abs(Math.sin(Math.PI*(u*4.7-.5))),.32);
        const off=(y*128+x)*4;im.data[off]=255;im.data[off+1]=250;im.data[off+2]=238;
        im.data[off+3]=Math.round(230*gate*(.63+.37*post));
      }
      ctx.putImageData(im,0,0);
    }
    const spill=new T.MeshBasicMaterial({map:texture(spillCanvas),vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,opacity:.49});
    spill.visible=false;
    for(const [name,url] of Object.entries(photos)){
      const useSurvey=['north','west','entry','trade'].includes(name),file='curtain-hi-'+name+'.webp';
      const source=useSurvey?(window.LOCAL_TEXTURES?.[file]||file):url;
      photo[name]=mat(texture(source,name),name==='entry'?.5:.41,.13,name!=='entry');
    }
    const bucket=m=>{if(!batches.has(m))batches.set(m,{p:[],nightP:[],uv:[],c:[],wash:[],show:[],idx:[]});return batches.get(m)};
    const defaultUV=[[0,0],[1,0],[1,1],[0,1]];
    function face(m,pts,c='#ffffff',uv=defaultUV){
      const b=bucket(m),start=b.p.length/3,rgb=color(c);
      for(let i=0;i<pts.length;i++){
        b.show.push(showGain,showRoof);b.p.push(...pts[i]);b.c.push(rgb.r,rgb.g,rgb.b);b.uv.push(...uv[i]);
        b.nightP.push(footprintCenter[0]+(pts[i][0]-footprintCenter[0])*nightWidth,pts[i][1],footprintCenter[1]+(pts[i][2]-footprintCenter[1])*nightWidth);
        const w=facadeWash?facadeWash(pts[i]):unlit;
        b.wash.push(Math.round(w[0]*255),Math.round(w[1]*255),Math.round(w[2]*255));
      }
      b.idx.push(start,start+1,start+2);if(pts.length===4)b.idx.push(start,start+2,start+3);
    }
    function wall(a,b,low,hi,m,c='#ffffff',reps,inside=false){
      const a0=scalar(low,a),b0=scalar(low,b),a1=scalar(hi,a),b1=scalar(hi,b);
      const u=reps?.[0]??len(a,b)/18, v=reps?.[1]??((a1+b1-a0-b0)/2/26);
      const pts=[v3(a,a0),v3(b,b0),v3(b,b1),v3(a,a1)],uv=[[0,0],[u,0],[u,v],[0,v]];
      if(inside){pts.reverse();uv.reverse();}face(m,pts,c,uv);
    }
    function edges(r,callback){r.forEach((a,i)=>callback(a,r[(i+1)%r.length],i));}
    function cap(r,holes,y,m,c,detail=0){
      const rings=[r,...holes.map(clean).filter(h=>h.length>2)],flat=rings.flat();
      const vec=ring=>ring.map(p=>new T.Vector2(p[0],p[1]));
      function tri(a,b,d){
        if(detail && Math.max(len(a,b),len(b,d),len(d,a))>detail){
          const ab=mix(a,b,.5),bd=mix(b,d,.5),da=mix(d,a,.5);
          tri(a,ab,da);tri(ab,b,bd);tri(da,bd,d);tri(ab,bd,da);return;
        }
        let pts=[a,d,b];
        if((pts[1][0]-a[0])*(pts[2][1]-a[1])-(pts[2][0]-a[0])*(pts[1][1]-a[1])>0)pts=[a,b,d];
        face(m,pts.map(p=>v3(p,scalar(y,p))),c,pts.map(p=>[p[0]/18,p[1]/18]));
      }
      for(const [i,j,k] of T.ShapeUtils.triangulateShape(vec(r),rings.slice(1).map(vec)))tri(flat[i],flat[j],flat[k]);
    }
    function prism(r,holes,lo,hi,m,c,roofColor='#68787a',roofMat=trim){
      [r,...holes.map(clean)].forEach((ring,j)=>edges(ring,(a,b)=>wall(a,b,lo,hi,m,c,undefined,j>0)));
      cap(r,holes,hi,roofMat,roofColor);
    }
    function rod(a,b,width,c='#a2aeb1'){
      const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);
      if(d.lengthSq()<.0001)return;d.normalize();
      const u=new T.Vector3().crossVectors(d,Math.abs(d.y)>.94?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(width*.5);
      const v=new T.Vector3().crossVectors(d,u).normalize().multiplyScalar(width*.5);
      const corners=[u.clone().add(v),u.clone().sub(v),u.clone().multiplyScalar(-1).sub(v),v.clone().sub(u)];
      corners.forEach((k,i)=>{const l=corners[(i+1)%4];face(trim,[A.clone().add(k).toArray(),B.clone().add(k).toArray(),B.clone().add(l).toArray(),A.clone().add(l).toArray()],c);});
    }
    function obstacle(b,r,hi=b.height){
      obstacles.push({id:b.id,outer:r,holes:b.holes||[],height:hi,...box(r)});
    }
    function inset(r,c,ratio){return r.map(p=>mix(c,p,ratio));}
    function identity(b,p) {return lm[b]?.footprintId===p.id;}
    function apartments(b,ring,C){
      const base=b.minHeight||0,top=b.height,levels=Math.max(2,Math.round(b.levels||top/3.1)),rise=(top-base)/levels;
      edges(ring,(a,q)=>{
        const width=len(a,q),out=p=>{const d=len(p,C)||1;return [p[0]+(p[0]-C[0])*.72/d,p[1]+(p[1]-C[1])*.72/d];};
        wall(a,q,base,top,home,'#ccd0c9',[width/15,levels/4]);
        const mid=mix(a,q,.5);
        if(width<12||width>56||C[0]<-258||C[0]>20||C[1]<-510||C[1]>20||(mid[0]<C[0]&&mid[1]<C[1]))return;
        for(let i=1;i<levels;i++){
          const y=base+i*rise;
          const first=.1+((i%6===0)?.07:0),last=width>26?.57:.89,A=mix(a,q,first),B=mix(a,q,last),D=out(A),E=out(B);
          face(stone,[v3(A,y),v3(B,y),v3(E,y-.04),v3(D,y-.04)],'#b6b4a8');
          wall(D,E,y-.17,y+.27,trim,'#a3a9a2');
          wall(D,E,y+.86,y+.94,trim,'#a3b4ae');
          const n=Math.max(2,Math.ceil(len(D,E)/2.9));
          for(let s=0;s<=n;s++){const a=mix(D,E,s/n-.002),b=mix(D,E,s/n+.002);wall(a,b,y+.22,y+.91,trim,'#67736f');}
        }
      });
      cap(ring,b.holes||[],top,stone,'#8b9491');obstacle(b,ring);
    }
    // Photo-based interiors sit behind real three-dimensional jambs, soffits and
    // frames. This separates the glass line from the dry, sheltered setback.
    function gallery(a,b,center,{start=0,end=1,height=4.5,tiles=[0,1],eave=1.25,lights=true,sill=0}={}){
      const L=len(a,b),length=L*(end-start);if(length<4)return;
      const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L,mid=mix(a,b,.5);
      const handed=(mid[0]-center[0])*tz-(mid[1]-center[1])*tx>0?1:-1;
      const nx=handed*tz,nz=-handed*tx,p=(u,offset)=>[a[0]+tx*(start*L+u)+nx*offset,a[1]+tz*(start*L+u)+nz*offset];
      const bayCount=Math.max(1,Math.round(length/(height*1.17))),bay=length/bayCount;
      const v=(point,y)=>v3(point,sill+y);
      const beam=(u0,u1,base,top,offset,c)=>wall(p(u0,offset),p(u1,offset),sill+base,sill+top,trim,c);
      for(let j=0;j<bayCount;j++){
        const u=j*bay,finish=(j+1)*bay,tile=tiles[j%tiles.length],col=tile%3,row=Math.floor(tile/3);
        const u0=(col+.013)/3,u1=(col+.987)/3,v0=1-(row+.99)/2,v1=1-(row+.01)/2;
        face(tile===6?books:interior,[v(p(u+.10,.05),.22),v(p(finish-.10,.05),.22),v(p(finish-.10,.05),height-.32),v(p(u+.10,.05),height-.32)],
          '#fff7e9',tile===6?defaultUV:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
        // Recess the photographed interior behind opaque side returns. Slender
        // transoms, stiles and door pulls catch the uplight when passing close.
        for(const [along,offset] of [[u+.10,.17],[finish-.10,-.17]]){
          face(trim,[v(p(along,.05),.22),v(p(along+offset,.46),.22),v(p(along+offset,.46),height-.25),v(p(along,.05),height-.25)],'#7f7567');
        }
        rod(v(p(u,.49),.18),v(p(u,.49),height-.18),.13,'#455452');
        const dual=j%3===1,split=u+bay*.52;
        rod(v(p(split,.47),.2),v(p(split,.47),height-.24),dual?.11:.065,'#66716d');
        if(dual)for(const pos of [split-.23,split+.23])rod(v(p(pos,.59),.89),v(p(pos,.59),1.53),.046,'#a7a18c');
        if(lights){
          facadeWash=()=>[.9,.66,.36];
          beam(u+.14,finish-.14,height-.37,height-.29,eave-.14,'#f6dca3');
          facadeWash=null;
        }
      }
      rod(v(p(length,.49),.18),v(p(length,.49),height-.18),.13,'#455452');
      beam(0,length,.04,.22,.49,'#797d74');
      beam(0,length,height*.71,height*.71+.065,.48,'#73837f');
      face(mirror,[v(p(0,.04),height),v(p(length,.04),height),v(p(length,eave),height-.1),v(p(0,eave),height-.1)],'#94a19d');
      beam(0,length,height-.29,height-.1,eave,'#747f7c');
      for(let u=0;u<=length;u+=bay*2){
        rod(v(p(u,.12),height+.35),v(p(u,eave-.16),height-.12),.07,'#7a8888');
      }
      if(lights)face(spill,[v(p(-.8,.42),.206),v(p(length+.8,.42),.206),v(p(length+1.4,eave+5.4),.206),v(p(-1.4,eave+5.4),.206)],'#e2a069',[[0,1],[1,1],[1,0],[0,0]]);
    }
    function cornerShop(b,ring,C,style){
      const east=Math.max(...ring.map(p=>p[0]));
      edges(ring,(a,q)=>{
        const d=len(a,q),mid=mix(a,q,.5),front=Math.min(a[0],q[0])>east-1;
        const side=!front&&Math.max(a[0],q[0])>east-1&&d>11;
        if(!front&&!side)return;
        const corner=12.8/d,atStart=a[0]>q[0];
        const start=front?.012:atStart?.008:Math.max(.008,1-corner);
        const end=front?.988:atStart?Math.min(.992,corner):.992;
        gallery(a,q,C,{start,end,height:3.92,eave:4.55,tiles:style.tiles});
        const tx=(q[0]-a[0])/d,tz=(q[1]-a[1])/d,s=(mid[0]-C[0])*tz-(mid[1]-C[1])*tx>0?1:-1;
        const point=(u,n)=>[a[0]+tx*u+s*tz*n,a[1]+tz*u-s*tx*n];
        const lo=start*d,hi=end*d,available=hi-lo;
        // Stepped sill at either side leaves the central entrance flush with the pavement.
        for(const [l,r] of [[lo,lo+available*.39],[lo+available*.61,hi]]){
          for(const [edge,width,y] of [[.49,.40,.36],[.89,.40,.265]]){
            face(stone,[v3(point(l,edge),y),v3(point(r,edge),y),v3(point(r,edge+width),y),v3(point(l,edge+width),y)],'#a8a294');
            wall(point(l,edge+width),point(r,edge+width),.14,y,trim,style.metal);
          }
        }
        const stripLo=4.03,stripHi=5.12,edge=1.43;
        wall(point(lo,edge),point(hi,edge),stripLo,stripHi,trim,style.paint);
        rod(v3(point(lo,edge+.015),stripHi),v3(point(hi,edge+.015),stripHi),.09,style.metal);
        facadeWash=()=>[.61,.49,.26];wall(point(lo,edge+.024),point(hi,edge+.024),4.03,4.105,trim,style.light);facadeWash=null;
        const center=(lo+hi)*.5,half=Math.min(4.6,available*.43),v0=1-(style.tile+.985)/3,v1=1-(style.tile+.015)/3;
        const left=point(s<0?center-half:center+half,edge+.041),right=point(s<0?center+half:center-half,edge+.041);
        face(lettering,[v3(left,4.15),v3(right,4.15),v3(right,5.04),v3(left,5.04)],'#ffffff',[[0,v0],[1,v0],[1,v1],[0,v1]]);
        // Spandrels and shadow reveals form a layered second storey under the LED.
        wall(point(lo,.035),point(hi,.035),5.20,5.45,trim,'#4d5c5f');
        for(let u=lo+.20;u<hi;u+=3.3){
          const stop=Math.min(hi,u+.14);
          wall(point(u,.14),point(stop,.14),5.45,Math.min(13.9,b.height-.8),trim,style.metal);
        }
      });
    }
    function mansion(b,r){
      const {x,z}=lm.rongchao,C=[x,z],h=b.height,base=9.94;
      rongEnvelope=makeRongEnvelope(group,b);
      edges(r,(a,b)=>{
        const d=len(a,b),v=mix(a,b,.5),north=v[1]>z+10,west=v[0]>x+21;
        if(north){wall(a,b,base,h*.485,photo.northBay||glass,'#ffffff',[4.6,1.57]);wall(a,b,h*.49,h-.48,photo.north||glass,'#ffffff',[1,1]);}
        else if(west){wall(a,b,base,h*.49,photo.west||glass,'#eaedf1',[1.6,.81]);wall(a,b,h*.49,h-.48,photo.west||glass,'#ffffff',[1.35,1]);}
        else wall(a,b,base,h-.48,glass,d>40?'#c4d1d5':'#c1cbd0');
        // The exported three street-facing skins already carry capped aluminium
        // pressure profiles. Give only the unexported rear face a second frame.
        if(!north&&d>40){
          const n=Math.round(d/2.68);
          for(let j=0;j<n;j++){
            const p=mix(a,b,j/n),inP=mix(C,p,1.005);
            rod(v3(inP,base),v3(inP,h-.5),.14,'#899ca5');
          }
        }
        wall(a,b,h*.485,h*.49,trim,'#687d8c');wall(a,b,h-.48,h,trim,'#c0cbd0');
        if(north){
          const angle=Math.atan2(a[1]-b[1],b[0]-a[0]),nx=Math.sin(angle),nz=Math.cos(angle);
          board={position:[v[0]+nx*.51,h*.53,v[1]+nz*.51],rotationY:angle,normal:[nx,0,nz],width:d*.79,height:27,buildingId:lm.rongchao.id};
        }
      });
      cap(r,[],h,stone,'#8b9497');
    }
    function trade(b,r,parts){
      const h=b.height;prism(r,[],0,13,stone,'#b5bab7','#7c8d91');
      edges(r,(a,q)=>{const mid=mix(a,q,.5),C=[lm.trade.x,lm.trade.z];
        if(len(a,q)>13&&(mid[0]>C[0]+16||mid[1]>C[1]+22))gallery(a,q,C,{start:.035,end:.965,height:5.15,tiles:[0,1,0,2],eave:1.35});});
      // OSM maps the near-square 206 m shaft separately inside its L-shaped base.
      const footprint=parts.find(p=>p.id==='way/269895563');
      const shaft=footprint?clean(footprint.outer):[r[0],r[4],r[5],r[6]];
      const center=shaft.reduce((v,a)=>[v[0]+a[0]/shaft.length,v[1]+a[1]/shaft.length],[0,0]);
      const inner=inset(shaft,center,.83);
      const crown=h-20;
      prism(shaft,[],13,crown,glass,'#afbec6','#53676c');
      edges(shaft,(a,b)=>{
        const mid=mix(a,b,.5),d=len(a,b),west=mid[0]>center[0]+10;
        const off=p=>[p[0]+(p[0]-center[0])*.005,p[1]+(p[1]-center[1])*.005];
        if(west)wall(off(a),off(b),15,crown,photo.trade||glass,'#ffffff',[1,2.85]);
        for(const y of [h*.39,h*.68])wall(off(mix(a,b,.12)),off(mix(a,b,.85)),y,y+2.7,trim,'#58636c');
        for(let j=0;j<=Math.round(d/4);j++){const q=mix(a,b,j/Math.round(d/4));rod(v3(off(q),13),v3(off(q),crown),.27,'#92aab0');}
      });
      prism(inner,[],crown,h-1.4,glass,'#759192','#748b8d');
      edges(shaft,(a,b)=>{
        const n=Math.max(4,Math.round(len(a,b)/9));
        for(let j=0;j<=n;j++){
          const v=mix(a,b,j/n),v0=mix(v,center,.12);
          rod(v3(v,crown-.35),v3(v,h-1.2),1,'#a6bebd');
          face(mirror,[v3(v,crown),v3(v0,crown),v3(v0,h-1.2),v3(v,h-1.2)],'#809c9b');
        }
        wall(a,b,h-1.2,h,trim,'#bec9c4');
      });cap(shaft,[],h,trim,'#8c9d9b');obstacle(b,r);
    }
    function slope(part,r,max=part.height){
      const a=Number(part.roofDirection||0)*Math.PI/180;
      const project=p=>-p[0]*Math.sin(a)+p[1]*Math.cos(a);
      const ps=r.map(project),lo=Math.min(...ps),hi=Math.max(...ps);
      return p=>max-(part.roofHeight||0)*(project(p)-lo)/Math.max(.01,hi-lo);
    }
    function civic(b,r,parts){
      const ext=box(r),cx=(ext.maxX+ext.minX)*.5;
      const roofY=window.FutianCulturePlan.civicProfile(ext.minX,ext.maxX);
      // The map separates the 3.4 m public deck, sloping side galleries, the
      // 17 m tower podiums and the circular / rectangular tower shafts.
      const walkSolids=window.FutianCivicWalkSolids=[];
      const towerIds=['way/616988599','way/616988601'];
      const podiumIds=['way/781536976','way/781536978'];
      const slopeIds=['way/781536977','way/781536979'];
      const centreOf=ring=>{const e=box(ring);return [(e.minX+e.maxX)*.5,(e.minZ+e.maxZ)*.5];};
      // Four deep public interiors in one mipmapped atlas: a timber meeting
      // suite, civic lobby, unoccupied offices and a glazed circulation hall.
      const rooms=document.createElement('canvas');rooms.width=1024;rooms.height=256;
      const ctx=rooms.getContext('2d');
      const roomTones=[
        ['#282426','#a18c70','#dfb97f','#765139','#ffecb9'],
        ['#263234','#92958a','#d3d5bf','#566b66','#fff0ca'],
        ['#18272d','#536774','#657880','#354c55','#92b4b9'],
        ['#2a3435','#b7b5a2','#d7c6a5','#7d8173','#fff1cd']
      ];
      for(let j=0;j<4;j++){
        const [dark,wallColor,warm,wood,lamp]=roomTones[j];ctx.save();ctx.translate(j*256,0);
        const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
        const poly=(p,c)=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();};
        const line=(x,y,xx,yy,w,c)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();};
        fill(0,0,256,256,dark);
        const back=ctx.createLinearGradient(0,51,0,190);back.addColorStop(0,warm);back.addColorStop(.35,wallColor);back.addColorStop(1,wood);
        fill(13,60,230,130,back);
        const ceiling=ctx.createLinearGradient(0,0,0,69);ceiling.addColorStop(0,dark);ceiling.addColorStop(1,wallColor);
        poly([[0,0],[256,0],[242,65],[14,65]],ceiling);
        for(let k=0;k<4;k++){
          const a=20+k*61;line(a,0,59+k*39,65,1,'#323c3b');
          line(a+3,6,58+k*39,52,2.8,j===2?'#687f83':lamp);
        }
        line(10,66,246,66,2.6,lamp);line(14,69,242,69,1,wood);
        poly([[0,27],[14,64],[14,188],[0,242]],wood);
        poly([[256,29],[242,65],[242,188],[256,242]],wallColor);
        const floor=ctx.createLinearGradient(0,182,0,255);floor.addColorStop(0,wood);floor.addColorStop(1,dark);
        poly([[14,183],[242,183],[256,224],[256,256],[0,256],[0,224]],floor);
        for(let k=0;k<3;k++)line(0,190+k*k*7,256,190+k*k*7,1.1,wood);
        if(j===0){
          for(let x=20;x<241;x+=5)fill(x,75,1.2,107,'#755d44');
          fill(47,89,50,45,'#413f37');fill(50,92,44,39,'#929581');
          for(let k=0;k<3;k++){fill(47+70*k,141,39,31,'#594b3c');fill(51+70*k,143,31,20,'#8b7256');}
          fill(28,165,195,5,'#c3ae87');fill(36,169,7,29,'#393732');fill(213,169,7,29,'#393732');
        }else if(j===1){
          for(let k=0;k<3;k++){const x=27+k*69;
            fill(x,91,53,90,'#4a5755');fill(x+3,94,47,85,'#89958e');
            fill(x+26,95,1.2,84,'#4f5e5b');fill(x+59,131,4,12,'#656f68');
          }
          poly([[85,161],[165,161],[182,177],[76,177]],'#d8c9ad');fill(76,177,106,16,'#857a60');
        }else if(j===2){
          for(let x=16;x<239;x+=41){fill(x,87,37,76,'#40525b');for(let y=89;y<149;y+=5)fill(x,y,37,2,'#63787c');}
          fill(34,165,170,5,'#546268');for(const x of [42,101,176]){fill(x,146,21,13,'#23323b');fill(x+10,158,2,7,'#69767b');}
        }else{
          for(const x of [39,103,169,221]){fill(x,73,9,112,'#596968');fill(x+2,73,4,112,'#c0c6b9');}
          fill(24,118,201,2,'#9daaa1');fill(24,158,201,2,'#8b9992');
          for(const x of [47,143]){fill(x,169,54,7,'#a38a68');fill(x+5,175,4,13,'#4c514a');fill(x+45,175,4,13,'#4c514a');}
        }
        ctx.restore();
      }
      const roomMap={value:texture(rooms)};
      roomMap.value.wrapS=roomMap.value.wrapT=T.ClampToEdgeWrapping;
      const glazing=mat(null,.31,.28),compileGlass=glazing.onBeforeCompile;
      glazing.name='市民中心裙楼 · 中空玻璃与门厅';
      glazing.onBeforeCompile=(shader,renderer)=>{
        compileGlass(shader,renderer);shader.uniforms.civicRoomAtlas=roomMap;
        shader.vertexShader='varying vec2 civicPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncivicPane=uv;');
        shader.fragmentShader='varying vec2 civicPane;uniform sampler2D civicRoomAtlas;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec2 coord=civicPane,cell=floor(coord),p=fract(coord);
          vec2 width=max(fwidth(coord),vec2(.005)),edge=min(p,1.-p);
          vec2 open=smoothstep(vec2(.012)-width*.5,vec2(.021)+width*.5,edge);
          float clarity=open.x*open.y;
          vec3 N=inverseTransformDirection(normal,viewMatrix),V=normalize(cameraPosition-facadeWorld);
          float facing=max(.15,abs(dot(V,N))),grazing=pow(1.-facing,2.2);
          float lateral=dot(V,vec3(N.z,0.,-N.x));
          vec2 inner=vec2(coord.x-lateral/facing*.48, p.y-V.y/facing*.11);
          vec2 roomId=vec2(floor(inner.x*.19),cell.y);
          float tenant=fract(sin(dot(roomId,vec2(17.27,61.33)))*1914.12);
          float tone=fract(sin(dot(roomId,vec2(63.17,23.27)))*5792.3);
          float style=mod(roomId.x+cell.y*3.,4.);
          vec2 atlasUV=vec2((style+clamp(fract(inner.x*.19),.005,.995))*.25,clamp(inner.y,.008,.992));
          vec3 hall=texture2D(civicRoomAtlas,atlasUV).rgb;
          float pier=smoothstep(.022,.10,abs(fract(inner.x*.37+.1)-.5));
          float recess=smoothstep(-.10,.16,inner.y)*(1.-.46*smoothstep(.78,1.08,inner.y));
          float ceiling=1.-smoothstep(.008,.035+width.y,abs(inner.y-.80-.10*fract(inner.x*.5)));
          float fin=1.-smoothstep(.013,.056+width.x,abs(fract(inner.x*.48)-.3));
          float occupancy=.27+.63*smoothstep(.2,.82,tenant);
          vec3 room=mix(vec3(.12,.19,.20),vec3(.44,.30,.17),tone);
          vec3 reflection=reflect(-V,N);
          float skyBand=.40+.60*smoothstep(-.50,.48,reflection.y);
          diffuseColor.rgb*=mix(.70,1.02,clarity)*mix(.85,1.,pier)*mix(.89,.54,surveyNight);
          totalEmissiveRadiance+=clarity*hall*(.11+surveyNight*(.32+occupancy*.78))*(1.-grazing*.70);
          totalEmissiveRadiance+=surveyNight*clarity*(room*occupancy*recess*pier*(.12+.07*fin+.35*ceiling)*(1.-.66*grazing)+
            (.25+.75*grazing)*skyBand*vec3(.025,.064,.085));
        `);
      };
      glazing.customProgramCacheKey=()=>'civic-recessed-curtain-rooms-v11';
      const rectangle=(x0,x1,z0,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
      const sheet=(a,q,lo,hi,bay=2.65)=>{
        const u=Math.floor((a[0]+a[1])*.19),v=Math.round(lo/3.5),end=u+len(a,q)/bay;
        face(glazing,[v3(a,lo),v3(q,lo),v3(q,hi),v3(a,hi)],'#77969d',[[u,v],[end,v],[end,v+1],[u,v+1]]);
      };
      const wallTone=()=>[.056,.065,.069],sillTone=()=>[.078,.069,.054];
      function frame(a,q,C,lo,hi,width,pitch){
        const n=Math.max(1,Math.round(len(a,q)/pitch));
        const offset=p=>{const dx=q[0]-a[0],dz=q[1]-a[1],m=mix(a,q,.5);
          const sign=(m[0]-C[0])*dz-(m[1]-C[1])*dx>0?1:-1,d=len(a,q);return [p[0]+sign*dz*.10/d,p[1]-sign*dx*.10/d];};
        for(let i=0;i<n;i++){
          const P=offset(mix(a,q,i/n));rod(v3(P,lo),v3(P,hi),width,'#85949a');
        }
      }
      function register(r,lo,hi){walkSolids.push({outer:r,lo,hi});}
      function podiumEntrance(a,q,C){
        const L=len(a,q),mid=mix(a,q,.5),dx=(q[0]-a[0])/L,dz=(q[1]-a[1])/L;
        const sign=(mid[0]-C[0])*dz-(mid[1]-C[1])*dx>0?1:-1;
        const point=(s,depth)=>[mid[0]+dx*s+sign*dz*depth,mid[1]+dz*s-sign*dx*depth];
        const w=Math.min(4.85,L*.25),top=8.50,threshold=3.4,door=6.52;
        const left=point(-w,0),right=point(w,0),insideL=point(-w,-.86),insideR=point(w,-.86);
        for(const [A,B] of [[a,left],[right,q]]){
          wall(A,B,3.3,3.84,stone,'#bdb9a9');sheet(A,B,3.84,top,2.7);
        }
        for(const [A,B] of [[left,insideL],[insideR,right]])wall(A,B,threshold,top,stone,'#777f7d');
        face(stone,[v3(left,threshold),v3(right,threshold),v3(insideR,threshold),v3(insideL,threshold)],'#ada99b');
        face(trim,[v3(insideL,top),v3(insideR,top),v3(right,top),v3(left,top)],'#7b817c');
        sheet(insideL,insideR,threshold,door,1.18);wall(insideL,insideR,door,door+.14,trim,'#687b80');
        sheet(insideL,insideR,door+.14,top,2.35);
        for(let i=0;i<=6;i++){
          const pos=-w+2*w*i/6,stile=point(pos,-.74);
          rod(v3(stile,threshold),v3(stile,door),i===0||i===6?.145:.082,'#93a2a0');
          if(i===2||i===4)for(const offset of [-.23,.23]){
            const grip=point(pos+offset,-.64);rod(v3(grip,4.24),v3(grip,5.03),.054,'#b6b3a2');
          }
        }
        facadeWash=()=>[.78,.52,.27];
        wall(point(-w+.12,-.18),point(w-.12,-.18),top-.18,top-.076,trim,'#eed9b0');facadeWash=null;
      }
      function podium(p,r,tower){
        const C=centreOf(r),shaft=clean(tower.outer),T0=centreOf(shaft);
        const skirt=inset(r,C,.934),collar=inset(shaft,T0,1.048);
        // A recessed, closed ground floor carries the distributed loads.
        // Its soffit follows the actual exterior footprint, including the long sides.
        register(skirt,0,3.31);
        edges(skirt,(a,q,i)=>{
          wall(a,q,0,.47,stone,'#9b9890');sheet(a,q,.47,3.06,2.05);
          wall(a,q,3.06,3.30,trim,'#646f73');
          const j=(i+1)%r.length;face(trim,[v3(a,3.3),v3(q,3.3),v3(r[j],3.3),v3(r[i],3.3)],'#747f82');
        });
        edges(r,(a,q)=>{
          const d=len(a,q),ends=Math.abs(q[0]-a[0])>Math.abs(q[1]-a[1]);
          if(ends&&d>21)podiumEntrance(a,q,C);
          else{facadeWash=sillTone;wall(a,q,3.3,3.84,stone,'#bdb9a9');
            facadeWash=null;sheet(a,q,3.84,8.50,2.7);}
          facadeWash=wallTone;wall(a,q,8.5,9.15,trim,'#a6aeae');
          facadeWash=null;sheet(a,q,9.15,12.50);
          wall(a,q,12.50,12.91,trim,'#909da1');sheet(a,q,12.91,16.35);
          facadeWash=wallTone;wall(a,q,16.35,17,stone,'#b8b8ae');
          if(d>10)frame(a,q,C,ends?8.52:3.54,16.48,ends?.33:.22,ends?5.4:7.8);
          facadeWash=null;
        });
        // Cut a true socket in the podium roof and seat the metal shaft into its flashing.
        cap(r,[collar],17,stone,'#9d9f97');
        edges(collar,(a,q,i)=>{const j=(i+1)%collar.length;
          face(trim,[v3(a,17),v3(q,17),v3(shaft[j],17.57),v3(shaft[i],17.57)],'#859394');
        });
      }
      function inclinedGallery(p,r){
        // The short cross-section is orthogonal to the measured, slightly
        // rotated 77 m sides. Both upper corners meet precisely at level 17.
        const east=p.id===slopeIds[0],side=r.map((a,i)=>[a,r[(i+1)%r.length]]).filter(([a,b])=>len(a,b)>35);
        side.sort(([a,b],[c,d])=>(a[0]+b[0])-(c[0]+d[0]));
        const [near,far]=east?side:[side[1],side[0]];
        const line=[...near].sort((a,b)=>a[1]-b[1]),opposite=[...far].sort((a,b)=>a[1]-b[1]);
        const at=(s,t)=>mix(mix(line[0],line[1],t),mix(opposite[0],opposite[1],t),s);
        const rows=7;
        // Sealed headwalls support a pitched glass lantern; each strip has a
        // single owner. The lowest glass starts above a continuous stone curb.
        for(const t of [0,1])for(let j=0;j<rows;j++){
          const s=j/rows,e=(j+1)/rows,a=at(s,t),q=at(e,t),h=3.4+13.6*s,k=3.4+13.6*e;
          if(adjacent(p,r,a,q)<3.39)wall(a,q,0,3.4,stone,'#aca99e');
          if(j===0){face(trim,[v3(a,h),v3(q,h),v3(q,k)],'#87979b');continue;}
          face(glazing,[v3(a,3.4),v3(q,3.4),v3(q,k),v3(a,h)],'#92abb1',[[0,0],[1,0],[1,(k-3.4)/4],[0,(h-3.4)/4]]);
        }
        for(let j=0;j<rows;j++){
          const s=j/rows,e=(j+1)/rows,h=3.4+13.6*s,k=3.4+13.6*e;
          const a=at(s,0),b=at(s,1),c=at(e,1),d=at(e,0);
          face(mirror,[v3(a,h),v3(b,h),v3(c,k),v3(d,k)],j%2?'#718b96':'#81999f');
          rod(v3(a,h+.05),v3(b,h+.05),.12,'#a2afb0');
        }
        for(let j=0;j<=12;j++){const t=j/12,a=at(0,t),b=at(1,t);rod(v3(a,3.46),v3(b,17.06),.15,'#a0aaad');}
        // The adjacent public deck owns the vertical 3.4 m curb at this joint.
        // On the high side the neighbouring podium recess exposes its first 3.3 m.
        wall(opposite[0],opposite[1],0,3.30,stone,'#93958d');
      }
      function portal(){
        // A short transverse foyer has a real, bounded pedestrian opening on
        // the measured north–south public deck. The longitudinal vista stays open.
        const z0=-540,z1=-531,lo=3.40,lid=10.40,hi=16.20;
        const span=rectangle(317.2,368.4,z0,z1);
        const left=rectangle(317.2,334.20,z0,z1),right=rectangle(352.80,368.4,z0,z1);
        for(const block of [left,right]){
          register(block,lo,lid);
          edges(block,(a,q)=>{
            facadeWash=sillTone;wall(a,q,lo,lo+.51,stone,'#aaa99d');facadeWash=null;
            sheet(a,q,lo+.51,lid-.4,2.35);wall(a,q,lid-.4,lid,stone,'#b2b3a8');
          });
        }
        register(span,lid,hi);
        face(trim,[v3(span[3],lid),v3(span[2],lid),v3(span[1],lid),v3(span[0],lid)],'#7e8988');
        edges(span,(a,q)=>{
          facadeWash=wallTone;wall(a,q,lid,lid+.49,trim,'#a5aca9');facadeWash=null;
          sheet(a,q,lid+.49,hi-.66,2.35);wall(a,q,hi-.66,hi,stone,'#bcc0b8');
          frame(a,q,centreOf(span),lid+.49,hi-.66,.14,4.6);
        });
        cap(span,[],hi,stone,'#9b9d95');
        const plaque=document.createElement('canvas');plaque.width=512;plaque.height=88;
        const ink=plaque.getContext('2d'),back=ink.createLinearGradient(0,0,0,88);
        back.addColorStop(0,'#485454');back.addColorStop(1,'#293735');
        ink.fillStyle=back;ink.fillRect(0,0,512,88);ink.fillStyle='#e6deca';
        ink.textAlign='center';ink.textBaseline='middle';ink.font='500 48px "PingFang SC","Microsoft YaHei",sans-serif';
        ink.fillText('市 民 中 心',256,36);ink.font='500 12px sans-serif';ink.fillText('S H E N Z H E N    C I V I C    C E N T E R',256,73);
        const nameplate=mat(texture(plaque),.51,.13,false,true);nameplate.name='市民中心 · 公共通廊铭牌';
        const xl=336.2,xr=350.8;
        for(const [a,q] of [[[xr,z0-.16],[xl,z0-.16]],[[xl,z1+.16],[xr,z1+.16]]])
          face(nameplate,[v3(a,10.58),v3(q,10.58),v3(q,13.10),v3(a,13.10)],'#c5c7ba');
        // Warm recessed downlights make the rear jambs and the centre passage legible.
        for(const z of [z0+.48,z1-.48]){
          facadeWash=()=>[.46,.32,.17];
          face(trim,[[334.45,lid-.034,z],[352.55,lid-.034,z],[352.55,lid-.034,z+.12],[334.45,lid-.034,z+.12]],'#d9c8a6');
        }facadeWash=null;
      }
      // Aim four shielded architectural floodlights from the wing deck onto the painted metal.
      // Use the same world-space origins for the fixture housings and their finite light cones.
      const heads=[[282,-513,288,-525],[301,-580,294,-569],[385,-511,391,-526],[407,-582,399,-569]];
      const lamps=[],aims=[];
      const nightPoint=(x,y,z)=>{
        const q=FutianLayout.localPoint(b,x,z),s=FutianLayout.horizontal;
        return new T.Vector3(q[0]*s,y,q[1]*s);
      };
      for(const [x,z,tx,tz] of heads){
        const base=roofY([x,z])+.42,source=nightPoint(x,base+.66,z);
        lamps.push(source);aims.push(nightPoint(tx,76,tz).sub(source).normalize());
        rod([x,base,z],[x,base+.63,z],.29,'#555b5c');
        const d=len([x,z],[tx,tz]),dx=(tx-x)/d,dz=(tz-z)/d;
        rod([x-.24*dx,base+.46,z-.24*dz],[x+.23*dx,base+.75,z+.23*dz],.62,'#656965');
      }
      const paint=mat(stone.map,.7,.06),compilePaint=paint.onBeforeCompile;
      paint.name='市民中心双塔 · 涂装金属板';paint.customProgramCacheKey=()=>'civic-powdercoat-wet-v8';
      paint.onBeforeCompile=(s,renderer)=>{
        compilePaint(s,renderer);s.uniforms.civicLamp={value:lamps};s.uniforms.civicAim={value:aims};
        s.fragmentShader='uniform vec3 civicLamp[4],civicAim[4];\n'+s.fragmentShader
          .replace('#include <color_fragment>',`#include <color_fragment>
            // Overcast skylight is visible in the semi-gloss clearcoat above the red and yellow pigment.
            float pigmentLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(pigmentLuma),surveyNight*.25);`)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=mix(roughnessFactor,.43,surveyNight);`)
          .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
            if(surveyNight>.5){
              vec3 surfaceNormal=inverseTransformDirection(normal,viewMatrix);
              float flood=0.;
              for(int i=0;i<4;i++){
                vec3 toLamp=civicLamp[i]-facadeWorld;
                float d2=max(dot(toLamp,toLamp),.01);
                vec3 L=toLamp*inversesqrt(d2);
                float cone=smoothstep(.49,.91,dot(-L,civicAim[i]));
                flood+=cone*max(dot(surfaceNormal,L),0.)*490./(d2+90.);
              }
              // Reflected floodlight is modulated by the coating. The painted walls emit no light.
              reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.83,.66)*flood;
            }`);
      };
      const lowParts=parts.filter(p=>!towerIds.includes(p.id)&&p.roofColor?.toLowerCase()!=='#1860af').map(p=>{
        const outer=clean(p.outer),holes=(p.holes||[]).map(clean);
        return {p,outer,holes,...box(outer)};
      });
      function within(p,r){
        let inside=false;
        for(let i=0,j=r.length-1;i<r.length;j=i++){
          const a=r[i],q=r[j];if((a[1]>p[1])!==(q[1]>p[1])&&p[0]<(q[0]-a[0])*(p[1]-a[1])/(q[1]-a[1])+a[0])inside=!inside;
        }return inside;
      }
      function adjacent(p,ring,a,q){
        const d=len(a,q),middle=mix(a,q,.5),nx=(q[1]-a[1])*.18/d,nz=(a[0]-q[0])*.18/d;
        const P=[middle[0]+nx,middle[1]+nz],outside=within(P,ring)?[middle[0]-nx,middle[1]-nz]:P;
        let h=0;
        for(const part of lowParts){
          if(p.id===part.p.id||outside[0]<part.minX||outside[0]>part.maxX||outside[1]<part.minZ||outside[1]>part.maxZ)continue;
          if(within(outside,part.outer)&&!part.holes.some(r=>within(outside,r)))h=Math.max(h,part.p.height);
        }return h;
      }
      function lowWing(p,outline,holes){
        const top=p.height,levels=p.levels||Math.round(top/3.8),floor=top/levels,concrete=p.material==='concrete';
        for(const [j,ring] of [outline,...holes.map(clean)].entries())edges(ring,(a,q)=>{
          const d=len(a,q);if(d<.08)return;
          // Party faces were formerly drawn twice. Skip their buried courses
          // and use separate sill, glass and spandrel surfaces on exposed faces.
          const buried=j===0?adjacent(p,outline,a,q):0;
          for(let n=0;n<levels;n++){
            const y=n*floor,sill=y+(concrete?.95:.50),head=y+floor-.36;
            if(sill>buried+.015){facadeWash=sillTone;wall(a,q,Math.max(y,buried),sill,stone,concrete?'#b6b3a6':'#a3aeab');}
            facadeWash=null;if(head>Math.max(sill,buried)+.015)sheet(a,q,Math.max(sill,buried),head,concrete?2.35:2.65);
            if(y+floor>Math.max(buried,head)+.015){facadeWash=wallTone;wall(a,q,Math.max(head,buried),y+floor,trim,'#a2acaa');}
          }
          facadeWash=null;
        });
        cap(outline,holes,top,stone,'#a0a49a');obstacle(p,outline);
      }
      for(const p of parts){
        const outline=clean(p.outer),holes=p.holes||[];
        if(towerIds.includes(p.id)){
          const top=slope(p,outline,b.height),coat=p.color||'#e2b95b';
          const e=box(outline),gold=p.id==='way/616988599';
          prism(outline,holes,p.minHeight,top,paint,coat,'#9e9a91');
          edges(outline,(a,q)=>{
            rod(v3(a,top(a)),v3(q,top(q)),.24,'#d4c2ab');
            const C=[(e.minX+e.maxX)*.5,(e.minZ+e.maxZ)*.5];
            const A=mix(C,a,1.0012),B=mix(C,q,1.0012),up=Math.min(top(a),top(q));
            // Shallow joint shadows divide the coloured cladding into courses.
            for(let y=20.2;y<up-.8;y+=3.7)wall(A,B,y,y+.09,trim,gold?'#a98b45':'#a55044');
          });
        }else if(p.roofColor?.toLowerCase()==='#1860af'){
          facadeWash=([x,y,z])=>{const t=.48+.42*Math.cos((z+565)*.019)+.10*Math.cos((x-cx)*.033);return [.031*t,.092*t,.21*t];};
          if(!window.makePriorityLandmarks){
            cap(outline,holes,roofY,stone,'#688ba7',24);
            cap(outline,holes,q=>roofY(q)-1.32,trim,'#939c9e',26);
          }
          [outline,...holes.map(clean)].forEach(ring=>edges(ring,(a,q)=>{
            const count=Math.max(1,Math.ceil(len(a,q)/8));
            for(let j=0;j<count;j++){
              const s=mix(a,q,j/count),e=mix(a,q,(j+1)/count);
              const mid=mix(s,e,.5),length=len(s,e);if(length<.02)continue;
              const dx=(e[1]-s[1])*.18/length,dz=(s[0]-e[0])*.18/length;
              const sheetAt=pt=>parts.some(sheet=>sheet.roofColor==='#1860af'&&within(pt,sheet.outer)&&!sheet.holes?.some(h=>within(pt,h)));
              if(sheetAt([mid[0]+dx,mid[1]+dz])&&sheetAt([mid[0]-dx,mid[1]-dz]))continue;
              // The Blender eave already supplies the continuous girder and bracing.
              // Only the exposed cut edge of a roof sheet needs a closing face.
              facadeWash=()=>[.055,.065,.072];
              wall(s,e,v=>roofY(v)-1.32,roofY,trim,'#9ca7a8');
            }
          }));
          facadeWash=null;
        }else if(podiumIds.includes(p.id)){
          podium(p,outline,parts.find(v=>v.id===towerIds[podiumIds.indexOf(p.id)]));
        }else if(slopeIds.includes(p.id)){
          inclinedGallery(p,outline);obstacle(p,outline);
        }else if(p.id==='relation/10837978'){
          edges(outline,(a,q)=>{
            facadeWash=sillTone;wall(a,q,0,.36,stone,'#817f77');
            facadeWash=wallTone;wall(a,q,.36,3.15,stone,'#b5b0a3');
            facadeWash=null;wall(a,q,3.15,3.4,trim,'#b9b8ad');
          });cap(outline,holes,3.4,FutianCivicCourt.paving(),'#ffffff');obstacle(p,outline);
        }else lowWing(p,outline,holes);
      }
      portal();
    }
    function museum(b,r){
      const C=[lm.museum.x,lm.museum.z],h=b.height, ext=box(r);
      const depth=ext.maxZ-ext.minZ, width=ext.maxX-ext.minX;
      // Divide long facade edges into shorter panels to curve the raised northern
      // lip. The underlying plan keeps every original mapped corner and indentation.
      const points=[];
      edges(r,(a,q)=>{const n=Math.ceil(len(a,q)/7);for(let j=0;j<n;j++)points.push(mix(a,q,j/n));});
      const coords=p=>[(p[0]-ext.minX)/width,(p[1]-ext.minZ)/depth];
      const lift=p=>{let [x,z]=coords(p);return 1.15+20.5*Math.exp(-((x-.55)**2)/.053-((z-1)**2)/.014)};
      const shoulder=p=>{let [x,z]=coords(p);return h*(.68+.18*Math.cos((x+.42*z)*Math.PI)+.09*Math.sin(2*Math.PI*z))};
      const roof=p=>{let [x,z]=coords(p);return h*(.82+.12*Math.sin(Math.PI*z)**2+.06*Math.cos(Math.PI*(x+.5*z))**2)};
      prism(points,[],0,.6,stone,'#a8aaa5','#adb1ac');
      const top=points.map(p=>mix(C,p,.83)),ridge=points.map(p=>mix(C,p,.96));
      const rim=points.map(p=>mix(C,p,.90)),back=points.map(p=>mix(C,p,.78));
      const facets=['#bec3c2','#d2d1cb','#c8cbc8','#d7d8d0','#b9c1c0'];
      let edgeU=0;
      for(let i=0;i<points.length;i++){
        const j=(i+1)%points.length,a=points[i],e=points[j],A=rim[i],B=rim[j],D=ridge[i],E=ridge[j];
        const heightA=lift(a),heightB=lift(e),sA=shoulder(D),sB=shoulder(E);
        const ua=edgeU,ub=ua+len(a,e)/15;edgeU=ub;
        const south=coords(mix(a,e,.5))[1]<.11,west=coords(mix(a,e,.5))[0]>.91;
        const silver=facets[(i*17%13)%facets.length],Silver=facets[(i*3+1)%facets.length];
        // Recess the entrance glazing under the cutout; keep the soffit separate.
        wall(back[i],back[j],.65,p=>14+2*Math.sin(p[0]*.033),glass,'#9badb2');
        face(fold,[v3(A,heightA),v3(B,heightB),v3(back[j],Math.max(.72,heightB-6)),v3(back[i],Math.max(.72,heightA-6))],'#d4d6ce',[[ua,0],[ub,0],[ub,.75],[ua,.75]]);
        face(fold,[v3(A,heightA),v3(E,sB),v3(B,heightB)],silver,[[ua,heightA/14],[ub,sB/14],[ub,heightB/14]]);
        face(fold,[v3(A,heightA),v3(D,sA),v3(E,sB)],Silver,[[ua,heightA/14],[ua,sA/14],[ub,sB/14]]);
        const glassBay=(west||south)&&sA>22;
        face(glassBay?glass:stone,[v3(D,sA),v3(E,sB),v3(top[j],roof(top[j])),v3(top[i],roof(top[i]))],glassBay?'#cedbdc':silver);
        rod(v3(A,heightA+.05),v3(E,sB+.05),.115,'#8b9396');
        rod(v3(D,sA+.04),v3(E,sB+.04),.13,'#9aa1a2');
      }
      cap(top,[],roof,stone,'#d0d1cd',15);
      // A bent rooflight separates the two white roof masses in the aerial view.
      const roofPath=[[-.25,.32],[-.08,.31],[.09,.26],[.16,.17],[.17,.08],[.11,0],[-.01,-.035],[-.12,-.11],[-.19,-.23],[-.23,-.35]];
      const ridgePath=roofPath.map(([x,z])=>[C[0]+x*width,C[1]+z*depth]);
      const rail=ridgePath.map((p,i)=>{
        const a=ridgePath[Math.max(i-1,0)],q=ridgePath[Math.min(i+1,ridgePath.length-1)],dist=len(a,q),w=5.6;
        const dx=(q[1]-a[1])/dist*w,dz=(a[0]-q[0])/dist*w;return [[p[0]+dx,p[1]+dz],[p[0]-dx,p[1]-dz]];
      });
      for(let i=1;i<rail.length;i++){
        const [a,z]=rail[i-1],[d,e]=rail[i],rr=p=>v3(p,roof(p)+.5);
        face(mirror,[rr(a),rr(d),rr(e),rr(z)],'#839697');
        rod(rr(a),rr(d),.24,'#ced2cc');rod(rr(z),rr(e),.24,'#cdd2cb');
        rod(rr(d),rr(e),.20,'#c4c9c5');
      }
      // The photographed northern entrance has a broad stair under the lifted lip.
      const cx=ext.minX+.54*width,north=ext.maxZ-1;
      for(let i=0;i<19;i++){
        const z=north-1.06*i,y=.63+.36*i,len=11.5+i*.13;
        const a=[cx-len,z],q=[cx+len,z],d=[cx+len,z-1.06],e=[cx-len,z-1.06];
        face(stone,[v3(a,y),v3(q,y),v3(d,y),v3(e,y)],'#c4c6bf');
        wall(a,q,Math.max(.6,y-.36),y,stone,'#969e9c');
      }
      obstacle(b,r);
    }
    function dome(part,r){
      const e=box(r),cx=(e.minX+e.maxX)/2,cz=(e.minZ+e.maxZ)/2;
      // The venue publishes the outer shell's diameter as 25.6 m. The OSM shell
      // ring supplies the centre and occupied ground footprint.
      const radius=12.8,levels=13,sectors=40;
      facadeWash=([x,y,z])=>{
        const dx=(x-cx)/radius,dz=(z-cz)/radius,ny=y/part.height;
        const cool=.046+.32*Math.pow(Math.max(0,dx*.63+dz*.46+ny*.64),2.8);
        const warm=.20*Math.pow(Math.max(0,-dx*.67+dz*.55+ny*.27),4);
        return [cool*.72+warm,cool*.91+warm*.54,cool+warm*.25];
      };
      const vertex=(i,j)=>{
        const el=Math.min(Math.PI/2,j/levels*Math.PI/2),az=(i+(j%2)*.5)/sectors*2*Math.PI;
        return [cx+Math.cos(az)*Math.cos(el)*radius,Math.sin(el)*part.height,cz+Math.sin(az)*Math.cos(el)*radius];
      };
      const skin=(a,b,c,tint)=>{
        const center=a.map((v,i)=>(v+b[i]+c[i])/3);
        const panel=[a,b,c].map(p=>{
          const v=p.map((x,i)=>lerp(center[i],x,.978));
          const normal=new T.Vector3(v[0]-cx,v[1]*radius/part.height,v[2]-cz).normalize().multiplyScalar(.024);
          return [v[0]+normal.x,v[1]+normal.y,v[2]+normal.z];
        });
        face(mirror,[a,b,c],'#3b4a50');face(mirror,panel,tint);
      };
      const bimetal=['#aab4b4','#adb8bc','#bcc3c1','#afb8b5','#b8c0c2','#bdc3bf'];
      for(let j=0;j<levels;j++)for(let i=0;i<sectors;i++){
        const a=vertex(i,j),b=vertex(i+1,j),c=vertex(i+1,j+1),d=vertex(i,j+1);
        skin(a,b,c,bimetal[(i*7+j*3)%6]);if(j<levels-1)skin(a,c,d,bimetal[(i*5+j*2+2)%6]);
      }
      facadeWash=null;
      obstacle(part,r);
    }
    function youth(b,r,parts){
      const youthStone=window.FutianYouthFinish?.(mat(null,.76,.035),7,night)||stone;
      const youthGlass=window.FutianYouthFinish?.(mat(null,.22,.17),16,night)||glass;
      for(const p of parts){
        const ring=clean(p.outer),holes=p.holes||[];
        if(p.roofShape==='dome'){
          if(window.TowerYouthMesh)obstacle(p,ring);
          else dome(p,ring);
          continue;
        }
        const glassPart=p.material==='glass',coat=glassPart?'#507578':p.color||'#c9bdad';
        const hi=p.roofShape==='skillion'?slope(p,ring):p.height;
        facadeWash=([x,y,z])=>{
          const east=Math.exp(-((x-61)**2+(z+78)**2)/1200),lobby=Math.exp(-((x-123)**2+(z+114)**2)/1150);
          const t=(glassPart?.18+.72*lobby:.15+.70*east+.37*lobby)*(.37+.63*Math.exp(-y*.064));
          return glassPart?[.156*t,.126*t,.083*t]:[.20*t,.157*t,.109*t];
        };
        prism(ring,holes,p.minHeight||0,hi,glassPart?youthGlass:youthStone,coat,glassPart?'#789399':p.roofColor||'#b4ac9f',glassPart?youthGlass:youthStone);
        facadeWash=null;
        if(!glassPart && p.roofShape==='skillion'){
          edges(ring,(a,q)=>{
            const d=len(a,q);if(d<23)return;
            for(let j=1;j<Math.floor(d/6);j++){
              if((j*7)%5===0)continue;
              let u=(j+.23*Math.sin(j*2.1))*6/d;
              const v=mix(a,q,u),w=mix(a,q,Math.min(.99,u+(j%5===2?4.8:1.16)/d));
              const center=[104,-110],out=p=>[p[0]+(p[0]-center[0])*.002,p[1]+(p[1]-center[1])*.002];
              const y=Math.min(scalar(hi,v),scalar(hi,w))*(.35+((j*3)%7)*.061);
              if(y>4.5)wall(out(v),out(w),y,y+(j%5===2?.75:2.45),mirror,'#4b6061');
            }
          });
        }else if(glassPart){
          edges(ring,(a,q)=>{const n=Math.ceil(len(a,q)/3);for(let i=0;i<n;i++){
            const v=mix(a,q,i/n);rod(v3(v,0),v3(v,scalar(hi,v)),.15,'#92a4a5');
          }});
          if(p.id==='way/776182780'){
            const e=box(ring),center=[(e.minX+e.maxX)*.5,(e.minZ+e.maxZ)*.5];
            edges(ring,(a,q,i)=>{
              const A=mix(center,a,1.007),B=mix(center,q,1.007);
              for(let y=3.95;y<30;y+=4.1){
                rod(v3(A,y),v3(B,y),.135,'#aab6b4');
                if((i%7)<4&&y<9){
                  facadeWash=()=>[.44,.32,.18];wall(A,B,y-.19,y-.11,trim,'#e0caaa');facadeWash=null;
                }
              }
            });
          }
        }
        obstacle(p,ring);
      }
    }
    const byParent=new Map();
    for(const p of geo.parts||[]){if(!byParent.has(p.parentId))byParent.set(p.parentId,[]);byParent.get(p.parentId).push(p);}
    for(const b of geo.buildings){
      const ring=clean(b.outer);if(ring.length<3 || builtIds.has(b.id))continue;
      const ext=box(ring),C=[(ext.minX+ext.maxX)*.5,(ext.minZ+ext.maxZ)*.5];
      footprintCenter=window.FutianLayout?.center(b)||C;nightWidth=window.FutianLayout?.buildingFactor(b)||1;
      showGain=FutianShow.host(b);showRoof=b.height;const parts=byParent.get(b.id)||[];builtIds.add(b.id);
      if(window.FutianCbdHosts?.has(b.id)){obstacle(b,ring);continue;}
      if(identity('rongchao',b)){mansion(b,ring);continue;}
      if(identity('trade',b)){trade(b,ring,parts);continue;}
      if(identity('civic',b)&&parts.length){civic(b,ring,parts);continue;}
      if(identity('museum',b)){obstacle(b,ring);continue;}
      if(identity('youth',b)&&parts.length){youth(b,ring,parts);continue;}
      if(window.FutianCulturePlan.plazaTower(b)){
        // Six glass light towers are separately mapped. The city park inventory
        // gives 25 m including the luminous crown above the mapped 20 m body.
        prism(ring,[],0,.7,stone,'#868b87','#a5aaa3');
        for(const [i,p] of ring.entries()){
          const q=ring[(i+1)%ring.length],length=len(p,q),n=Math.max(2,Math.round(length/1.65));
          for(let j=0;j<n;j++){
            const a=mix(p,q,j/n),z=mix(p,q,(j+1)/n),m=mix(a,z,.5);
            const gain=.68+.17*Math.cos(j*2.43+i*.7);
            facadeWash=(v)=>{const t=(.39+.55*(v[1]/25)**1.9)*gain;return [t*.70,t*.85,t];};
            wall(a,z,.72,24.68,glass,'#abbcb8');
            facadeWash=()=>[.048,.088,.12];
            rod(v3(a,.7),v3(a,24.78),.115,'#81918e');
            facadeWash=()=>[.38,.49,.58];
            rod(v3(m,1.0),v3(m,24.45),.09,'#bbc7c1');
          }
          facadeWash=()=>[.052,.084,.096];
          for(let y=3.8;y<24.5;y+=3.45)wall(mix(C,p,1.009),mix(C,q,1.009),y,y+.11,trim,'#87938e');
          facadeWash=()=>[.67,.75,.78];wall(p,q,24.69,25,trim,'#c6c8b9');
        }
        cap(ring,[],25,trim,'#b0b4aa');facadeWash=null;obstacle(b,ring,25);continue;
      }
      if(window.FutianCulturePlan.bookBuilding(b)){
        const court=window.FutianCulturePlan.court(b);
        const holes=court?[court]:[];
        prism(ring,holes,b.minHeight||0,b.height,stone,'#aaa99e','#888c83');
        if(court){
          cap(court,[],.25,stone,'#869077');
          edges(ring,(a,q)=>{
            if(b.id==='way/183019559'&&Math.min(a[1],q[1])>-51&&Math.max(a[0],q[0])<352)return;
            if(len(a,q)>22)gallery(a,q,C,{start:.055,end:.945,sill:.18,height:5.6,tiles:[6,6,0,6,1],eave:1.38});
          });
          obstacle({...b,holes},ring);
        }
        continue;
      }
      if(b.kind==='apartments'&&!parts.length){apartments(b,ring,C);continue;}
      if(shopfronts[b.id])cornerShop(b,ring,C,shopfronts[b.id]);
      if(['commercial','retail','office'].includes(b.kind)&&C[0]>-260&&C[0]<25&&C[1]>-800&&C[1]<15){
        edges(ring,(a,q)=>{
          const d=len(a,q),mid=mix(a,q,.5);
          if(d<20||mid[0]<C[0]+7||Math.abs(a[1]-q[1])<Math.abs(a[0]-q[0])*.68)return;
          gallery(a,q,C,{start:.055,end:.945,height:4.25,tiles:b.kind==='retail'?[2,3,4,2]:[0,1,0,5,2],eave:.96});
        });
      }
      if(parts.length && Math.max(...parts.map(p=>p.height))>=b.height-.1){
        // Mapped podiums, bridges, sloping library roofs and tower sections retain
        // their own heights. A low plinth fills unpartitioned bits of the footprint.
        prism(ring,b.holes||[],0,.45,stone,'#a8ada5','#aeb2aa');
        for(const part of parts){
          const q=clean(part.outer),holes=part.holes||[];if(q.length<3)continue;
          const gl=part.material==='glass'||part.material==='mirror'||part.height>45;
          const hi=part.roofShape==='skillion'?slope(part,q):part.height;
          prism(q,holes,part.minHeight||0,hi,gl?generic:stone,part.color||(gl?'#b9cace':'#b8b6ad'),part.roofColor||'#8b9593');
          if((part.minHeight||0)<2)obstacle(part,q);
        }
        continue;
      }
      // Keep the ordinary building's complete mapped outline, existing courtyards,
      // and supplied height. The material for unphotographed buildings is illustrative.
      const ground=b.minHeight||0,height=b.height||7,holes=b.holes||[];
      const office=height>15;
      const tone=office?(b.material==='glass'?'#a6bdc4':'#ccd0ca'):'#bdc0b6';
      prism(ring,holes,ground,height,office?generic:stone,b.color||tone,b.roofColor||'#85908c');
      if(ground<2)obstacle(b,ring);
    }
    if(board){
      const host=geo.buildings.find(b=>b.id===board.buildingId),layout=window.FutianLayout;
      const panel=layout.billboard(board,host),scale=layout.horizontal;
      const [x,y,z]=panel.position,[nx,,nz]=panel.normal;
      screenSource={center:new T.Vector3(x*scale,y,z*scale),basis:new T.Vector4(nx,nz,panel.width*scale*.5,panel.height*.5)};
    }
    const states=[];for(const [m,data] of batches){
      const g=new T.BufferGeometry();
      FutianShow.attach(m);g.setAttribute('facadeShow',new T.Float32BufferAttribute(data.show,2));g.setAttribute('position',new T.Float32BufferAttribute(data.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(data.c,3));g.setAttribute('nightWash',new T.Uint8BufferAttribute(data.wash,3,true));g.setIndex(data.idx);g.computeVertexNormals();g.computeBoundingSphere();
      states.push({geometry:g,day:g.getAttribute('position'),night:new T.Float32BufferAttribute(data.nightP,3)});
      const mesh=new T.Mesh(g,m);mesh.name='建筑合批';group.add(mesh);
    }
    return {group,obstacles,board,builtIds,verified:Object.values(records),setNight(on){
      night.value=on?1:0;spill.visible=on;rongEnvelope?.setNight(on);
      for(const state of states){state.geometry.setAttribute('position',on?state.night:state.day);state.geometry.computeBoundingSphere();}
    }};
  };
})();
