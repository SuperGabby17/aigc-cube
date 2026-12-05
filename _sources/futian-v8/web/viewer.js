(() => {
'use strict';
const $=id=>document.getElementById(id),T=THREE,geo=MetricGeo,far=MetricSkyline,canvas=$('world');
let ready=false,night=true,walking=false,paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
let hospital,airliner,airship,renderer,scene,camera,rig,buildings,street,media,weather,sky,ground,grade,south,hemi,sun,rim,skyDay;
const layout=FutianLayout;
let cityAds,mapCamera,surveyEnvironment,nightEnvironment,garden,matrixSign,tickers,mediaDistrict,lightShow,culture,cbd,mountain,rongWindows,cyclists,landmarkDetails=[];
let q=FutianQuality.value,w=1,h=1,ratio=1,queued=0,old=0,t=1,skyTime=0,dirty=true,fps=0,total=0,n=0,wantedWalk=false,muted=false;
let refreshTarget=60,frames90=0,frames120=0,lateFrames=0;
const density=makeFutianRenderDensity();
let viewportLimit=4096,appliedQuality=-1;
let worldHorizon,cityMuseum,landmarkFloods,civicCourt,crownBeacons,controls,skyNames,targets,hold,entryTip=false;
let showOnArrival=false,skyTraffic,kiosks,plazaLife;
let rongFrontage,rongAtrium,rongWelcome,rongMirror,cabins,snapHand;
let landmarkInspector,landmarkQuery=0,labelTimer=0;

const placeLinks={bookcity:43,bookskate:44,wheels:45,rongchao:1,jintian:8,museum:6,exhibition:41,civic:3,civicgarden:40,civicentry:42,skyline:0,crown:13,hillview:21,hospital:28,summit:29,plaza:32,railing:33,streetdance:34,squaredance:35,newsstand:36,airlane:37,youthskate:38,civicskate:39,taxi:5,shuttle:5,tram:5};
const transitLinks=new Set(['taxi','shuttle','tram']);
Object.assign(placeLinks,{portraits:60,entrance:46,lobby:47,elevators:48,welcome:49,youth:2,youthlights:52,hackathon:50,hospitalgate:51,hospitalentry:30,boulevard:53,crosssection:54});
Object.assign(placeLinks,{'lobby-left':61,'lobby-right':62});
const stick=$('joystick'),stickInput=[0,0],walkSpeed=5,runSpeed=13;
let stickPointer=null,stickMovingSince=null,stickRunning=false,lastStats={},notesTimer;
const keys=new Set(),pointers=new Map(),actionReleases=new WeakSet();
let stickOrigin=null,stickTapAt=null,walkReturnShot=null;
const icon=(id,n)=>$(id).querySelector('use')?.setAttribute('href','#'+n);
function note(msg){$('hint').textContent=msg;$('hint').classList.add('visible');clearTimeout(notesTimer);notesTimer=setTimeout(()=>$('hint').classList.remove('visible'),2200);}
function queue(){if(ready&&!queued&&!document.hidden)queued=requestAnimationFrame(draw);}
function imageFor(name){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error('无法载入 '+name));im.src=window.LOCAL_TEXTURES?.[name]||name;});}
function texture(im,srgb=true){const tex=new T.Texture(im);if(srgb)tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex;}
function reuseLocalTransforms(root){
 // Three's standard traversal composes a fresh matrix for every automatic
 // node on every pass. Exact TRS comparisons let it propagate the few actual
 // changes, including moving parents, through its own updateMatrixWorld.
 const nodes=[];
 root.traverse(node=>{if(node.updateMatrixWorld===T.Object3D.prototype.updateMatrixWorld)nodes.push(node);});
 const saved=new Float64Array(nodes.length*10).fill(NaN),parents=nodes.map(node=>node.parent),unchanged=[];
 const traverse=root.updateMatrixWorld;
 root.updateMatrixWorld=function(force){
  for(let i=0;i<nodes.length;i++){
   const node=nodes[i],k=i*10;
   if(node.parent!==parents[i]){parents[i]=node.parent;node.matrixWorldNeedsUpdate=true;}
   if(!node.matrixAutoUpdate){saved[k]=NaN;continue;}
   const p=node.position,r=node.quaternion,s=node.scale;
   if(!node.matrixWorldNeedsUpdate&&saved[k]===p.x&&saved[k+1]===p.y&&saved[k+2]===p.z
     &&saved[k+3]===r.x&&saved[k+4]===r.y&&saved[k+5]===r.z&&saved[k+6]===r.w
     &&saved[k+7]===s.x&&saved[k+8]===s.y&&saved[k+9]===s.z){
    node.matrixAutoUpdate=false;unchanged.push(node);
   }else{
    saved[k]=p.x;saved[k+1]=p.y;saved[k+2]=p.z;
    saved[k+3]=r.x;saved[k+4]=r.y;saved[k+5]=r.z;saved[k+6]=r.w;
    saved[k+7]=s.x;saved[k+8]=s.y;saved[k+9]=s.z;
   }
  }
  try{traverse.call(this,force);}
  finally{for(const node of unchanged)node.matrixAutoUpdate=true;unchanged.length=0;}
 };
}
function setMode(enabled){
 night=enabled;layout.setNight(enabled);sky.visible=enabled;skyDay.visible=!enabled;scene.environment=enabled?nightEnvironment:surveyEnvironment;media.mesh.visible=enabled;south.night(enabled);ground.setNight(enabled);
 cityAds.setNight(enabled);buildings.setNight?.(enabled);street.setNight?.(enabled);cyclists.setNight(enabled);
 for(const layer of [plazaLife,skyTraffic,kiosks,crownBeacons,worldHorizon,cityMuseum,landmarkFloods,hospital,garden,matrixSign,tickers,mediaDistrict,lightShow,culture,cbd,mountain,rongWindows])layer.setNight(enabled);

 rongFrontage.setNight(enabled);
 for(const detail of landmarkDetails)detail.setNight(enabled);
 if(rig)layout.syncCamera(mapCamera,camera,rig.frame);
 scene.background.set(enabled?0x07111c:0xb6cbd4);scene.fog.color.set(enabled?0x14283b:0xc3d2d9);scene.fog.density=enabled?.00027:.00019;
 hemi.color.set(enabled?0x95afc6:0xdcecf2);hemi.groundColor.set(enabled?0x42424a:0x949c85);hemi.intensity=enabled?.26:1.5;
 sun.color.set(enabled?0xa3bbcd:0xffe4bc);sun.intensity=enabled?.235:2.2;rim.color.set(enabled?0x84b5db:0xffc1a0);rim.intensity=enabled?.28:.55;
 dirty=true;queue();
}
function showStickRun(on){
 if(on===stickRunning)return;
 stickRunning=on;stick.classList.toggle('running',on);
}
function resetStick(){
 stickTapAt=null;
 const id=stickPointer;stickPointer=null;stickMovingSince=null;
 stickOrigin=null;stick.classList.remove('at-touch');stick.style.removeProperty('left');stick.style.removeProperty('top');
 stickInput[0]=stickInput[1]=0;showStickRun(false);stick.firstElementChild.style.transform='';
 if(id!==null){
  const owner=canvas.hasPointerCapture(id)?canvas:stick;
  if(owner.hasPointerCapture(id))owner.releasePointerCapture(id);
 }
}
function cancelWalk(){
 walkReturnShot=null;
 handheld.stop();cancelCityAction();pointers.clear();walking=false;wantedWalk=false;needsStroll=false;keys.clear();resetStick();document.body.classList.remove('walking');
}
function change(id,animate=true){
 hold?.cancel();controls?.close();cancelWalk();showOnArrival=false;
 if(ready&&animate)paused=false;
 rig.go(id,animate);document.body.classList.toggle('skyline',id===0);
 controls.scene(id);controls.mode(false,null);
 if(id===0)skyNames.request();else skyNames.clear();
 entryTip=id!==0;dirty=true;queue();
}
function resumeMotion(){if(paused){paused=false;old=0;}}
function beginFollow(target,initialAzimuth,firstPerson=false){
 if(!target||!(firstPerson?rig.firstPerson(target):rig.followTarget(target,initialAzimuth)))return false;
 cancelWalk();resumeMotion();controls.close();controls.mode(false,target,firstPerson);skyNames.clear();
 document.body.classList.remove('skyline');entryTip=false;
 note(firstPerson?target.label+'视角 · 右侧轻点'+(humanActor(target)?'打响指':'鸣笛'):'跟随'+target.label);
 dirty=true;queue();return true;
}
function enterFirstPerson(target){return beginFollow(target,undefined,true);}
function followShowcaseDrone(){
 if(beginFollow(targets.drone(),.28))controls.scene(55);
}
const eyeDestinations=Object.assign(Object.create(null),{'sweeper-eye':[42,'sweeper'],'drone-eye':[37,'drone'],'rider-eye':[8,'courier']});
function startEyeLink(key){
 const [view,getTarget]=eyeDestinations[key];
 if(rig.index!==view)change(view,false);
 return enterFirstPerson(targets[getTarget]());
}
function onFollowEnd(){
 cancelCityAction();
 controls.mode(false,null);document.body.classList.toggle('skyline',rig.index===0);
 if(rig.index===0)skyNames.request();
 note('已返回观景机位');dirty=true;queue();
}
function showHoldTip(){
 if(!entryTip||rig.travelling||walking||wantedWalk||rig.following||controls.open)return;
 entryTip=false;
 try{if(sessionStorage.getItem('futian.holdTip'))return;sessionStorage.setItem('futian.holdTip','1');}catch{}
 note('长按移动物体，进入第一人称');
}
function resize(){
 if(!renderer||!rig)return;
 const width=Math.max(1,canvas.clientWidth),height=Math.max(1,canvas.clientHeight);
 const layoutChanged=width!==w||height!==h||appliedQuality<0;
 const next=density.fit(width,height,q,FutianQuality.mode,viewportLimit);
 if(!layoutChanged&&Math.abs(ratio-next)<.00005&&appliedQuality===q)return;
 w=width;h=height;ratio=next;appliedQuality=q;
 renderer.setDrawingBufferSize(w,h,ratio);
 const gl=renderer.getContext(),px=gl.drawingBufferWidth,py=gl.drawingBufferHeight;
 const reference=density.inspect().floor;
 grade.resize(px,py,q>.85,ratio/reference);ground.resize(w,h,q);
 if(layoutChanged)rig.resize(w/h);
 const detail=document.querySelector('[data-quality="extreme"] small');
 if(detail)detail.textContent=q===1?`${px} × ${py} · 逐帧雨夜倒影`:'最高分辨率 · 逐帧雨夜倒影';
 dirty=true;queue();
}
function projectMark(m){
 const b=m.key==='pingan'?far.buildings.find(b=>b.id===far.landmarks.pingan.id):geo.buildings.find(b=>b.id===geo.landmarks[m.key].id);
 const [x,z]=night?layout.localPoint(b,m.x,m.z):[m.x,m.z];return layout.world(new T.Vector3(x,m.y,z)).project(camera);
}
let lastMatteHeight;
function updateLabels(){
 const cover=(h*skylineMargin()*rig.frame).toFixed(1)+'px';
 if(cover!==lastMatteHeight){
  $('matTop').style.height=$('matBottom').style.height=cover;lastMatteHeight=cover;
 }
 skyNames.update(rig.index===0&&!rig.travelling&&!rig.following&&!walking&&!wantedWalk,w,h);
 showHoldTip();
}
function skylineMargin(){return Math.max(0,(1-w/h/(w<h?1.02:1.84))*.5);}
function roam(){
 hold?.cancel();
 if(rig.following||walking||wantedWalk){change(walkReturnShot??rig.index);return;}
 const returnShot=rig.index;
 resumeMotion();
 const elevated=[0,4,5,10,11,13,16,17,18,19,20,22,24,26];
 const fallback=rig.index===37?3:[21,32].includes(rig.index)?29:rig.index===28?30:elevated.includes(rig.index)?1:null;
 if(fallback!==null){change(fallback);wantedWalk=true;}
 else{rig.stroll();wantedWalk=rig.travelling;walking=!wantedWalk;}
 // When an elevated view requires a transfer, descend to walking height upon arrival.
 needsStroll=fallback!==null;walkReturnShot=returnShot;
 entryTip=false;skyNames.clear();controls.mode(true,null);if(walking)document.body.classList.add('walking');
 canvas.focus({preventScroll:true});
 handheld.manual();if(handheld.state==='off')note('WASD 行走 · 空格跳跃 · 拖动转身');dirty=true;queue();
}
let needsStroll=false;
const handheld=makeHandheldLook(state=>{
 const active=state==='active',manual=state==='manual'||state==='fallback';
 if(!active)clearLandmark();
 document.body.classList.toggle('motion-roam',active);
 $('immersionTools').hidden=state==='off';
 const toggle=$('switchLook'),label=manual?'开启陀螺仪沉浸模式':'切换为手动漫游';
 toggle.title=label;toggle.setAttribute('aria-label',label);
 toggle.classList.toggle('to-gyro',manual);toggle.querySelector('span').textContent=manual?'沉浸':'手动';
 $('resetLook').hidden=!active;
 toggle.disabled=manual&&(!window.isSecureContext||!window.DeviceOrientationEvent);
 if(active){
  pointers.clear();hold?.cancel();
  controls.fold();note('转动手机环顾 · 轻点打响指 · 左侧拖动行走');
 }else if(state==='fallback'){
  note('未收到手机方向数据，已使用手动环顾');
 }else if(state==='manual'){
  note('左侧拖动行走 · 右侧拖动环顾 · 点「沉浸」开启体感');
 }
});
function movement(dt,now){
 if(stickPointer!==null&&controls.open)resetStick();
 const blend=stickMovingSince===null?0:T.MathUtils.smoothstep(now-stickMovingSince,2000,2350);
 showStickRun(blend>0);
 const x=stickInput[0]+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),z= -stickInput[1]+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
 const speed=keys.has('ShiftLeft')?runSpeed:walkSpeed+(runSpeed-walkSpeed)*blend;
 const y=rig.yaw,v=speed*dt/Math.max(1,Math.hypot(x,z));
 const dx=(x*Math.cos(y)-z*Math.sin(y))*v,dz=(-x*Math.sin(y)-z*Math.cos(y))*v;
 const p=mapCamera.position,startX=p.x,startZ=p.z;
 rig.step(dx,dz,dt);
 // A solid wall ends the stride. Sliding along it still counts as moving.
 if(dt>0&&stickMovingSince!==null&&Math.hypot(p.x-startX,p.z-startZ)<1e-7){
  stickMovingSince=now;showStickRun(false);
 }
}
FutianQuality.onChange(()=>{q=FutianQuality.value;worldHorizon?.setQuality(q);resize();});
FutianQuality.onDetail(()=>{dirty=true;queue();});
function measurePacing(raw){
 if(paused||raw<=0||raw>=1)return;
 const targetHz=FutianQuality.mode==='auto'||q<.5?refreshTarget:60;
 total+=raw;n++;if(raw>1.29/targetHz)lateFrames++;
 if(raw>.004&&raw<.0125)frames90++;
 if(raw>.004&&raw<.0095)frames120++;
 if(total<1.15)return;
 // Several actual vsyncs establish the display rate; a single early callback cannot raise the target.
 if(frames120>=12)refreshTarget=120;
 else if(frames90>=12)refreshTarget=Math.max(90,refreshTarget);
 fps=Math.round(n/total);
 const lateShare=lateFrames/n;
 const retuned=density.sample(fps,lateShare,targetHz);
 if(retuned)resize();
 // Shed pixels before whole effects. Promote effects only after the current
 // tier has reached its own pixel ceiling and kept pace for several windows.
 const struggling=fps<targetHz*.87||lateShare>.20;
 if(!retuned&&(struggling?density.atFloor:density.atCeiling))FutianQuality.sample(fps,targetHz,lateShare);
 frames90=frames120=lateFrames=n=total=0;
}
function draw(now){
 queued=0;if(!ready||document.hidden)return;const raw=old?Math.max(0,(now-old)/1000):0,dt=Math.min(.12,raw);old=now;
 if(!paused){t+=dt;skyTime+=raw;}
 if(wantedWalk&&!rig.travelling){if(needsStroll){needsStroll=false;rig.stroll();}
  if(!rig.travelling){wantedWalk=false;walking=true;document.body.classList.add('walking');}}
 if(walking){
  if(handheld.active||handheld.state==='waiting'){
   handheld.update(rig,!rig.travelling&&!controls.open&&!document.querySelector('dialog[open]'));
  }
  if(!rig.travelling)movement(dt,now);
 }
 if(!paused||dirty||rig.travelling||rig.motion||walking||snapHand.active){
  airship.update(skyTime);
  let hide=null;
  if(rig.isFirstPerson){
   const target=rig.following,pose=target.read(),eye=pose?.eye;
   if(!rig.travelling||eye&&mapCamera.position.distanceTo(eye)<(target.kind==='airship'?24:Math.max(1.3,Math.max(pose.width,pose.length)*.72)))hide=target;
  }
  targets.setFirstPerson(hide);
  airliner.update(skyTime,night);skyTraffic.update(t,mapCamera,q);
  street.update(t,mapCamera,q);rig.advance(dt,walking);cyclists.update(t,mapCamera,q);mountain.update(rig,dt,mapCamera,q,t);layout.syncCamera(mapCamera,camera,rig.frame);airship.frameSkyline(camera,rig.frame);sky.position.copy(camera.position);sky.material.uniforms.wind.value=skyTime;skyDay.position.copy(camera.position);
  plazaLife.update(t,mapCamera,q);
  rongAtrium.update(t,mapCamera,q,night);rongWelcome.update(t,mapCamera,q,night);
  FutianRongRadiance.update(mapCamera,q,night,()=>{dirty=true;queue();});
  if(audioState.on){
   if(!paused)playPlazaClap();
   updateRainPerspective();
  }
  kiosks.update(mapCamera,q);crownBeacons.update(t,mapCamera,ratio,h);cityMuseum.update(t,mapCamera,q);
  hospital.update?.(mapCamera,q);for(const detail of landmarkDetails)detail.update(mapCamera,q,t);
  if(showOnArrival&&!rig.travelling){showOnArrival=false;lightShow.replay(paused?skyTime-lightShow.marquee.duration*.50:skyTime);}
  culture.update?.(mapCamera,q,t);media.update(t);cityAds.update(t);tickers.update(t);mediaDistrict.update(t);lightShow.update(skyTime);
  garden.update(t,mapCamera);
  // Street reflections and the final view use the same world pose. The hand
  // and vehicle interiors update their own small subtrees after the mirrors.
  scene.updateMatrixWorld();
  weather.mesh.visible=false;if(night){
   const room=FutianRongPlan.local(mapCamera.position,night);
   ground.render(camera,t,q,dirty,rig.frame>.98);
   rongMirror(camera,room,q,night,now/1000);
   weather.mesh.visible=true;weather.update(t,camera,q);
  }
  const margin=skylineMargin()*rig.frame,edge=Math.max(0,Math.floor(margin*h)-1);
  renderer.setScissor(0,edge,w,h-2*edge);renderer.setScissorTest(edge>0);
  cabins.show(rig.isFirstPerson&&!rig.travelling?rig.following:null,camera,night);
  drawCityAction(camera,performance.now()/1000);
  renderer.info.reset();if(night)grade.draw(scene,camera,margin,q);else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
  snapHand.hide();cabins.hide();if(edge)renderer.setScissorTest(false);
  updateLabels();lastStats={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles};dirty=false;
 }
 measurePacing(raw);
 if(!paused||rig.travelling||rig.motion||walking||snapHand.active)queue();
}
function install(){
 window.addEventListener('pageshow',()=>{refreshTarget=60;frames90=frames120=lateFrames=n=total=0;});
 window.addEventListener('resize',resize);
 window.addEventListener('hashchange',()=>{
  const link=location.hash.slice(1);
  if(eyeDestinations[link]){startEyeLink(link);return;}
  if(link==='drone'){followShowcaseDrone();return;}
  if(link==='courier'){beginFollow(targets.courier());return;}
  if(transitLinks.has(link))street.selectFollowVehicle(link);
  if(Object.hasOwn(placeLinks,link)){change(placeLinks[link]);return;}
  if(link==='show'||!link){change(0);showOnArrival=link==='show';}
 });
 const touch=e=>e.pointerType==='touch'||e.pointerType==='pen';
 const isRight=e=>{const r=canvas.getBoundingClientRect();return e.clientX>=r.left+r.width*.5;};
 const inView=()=>walking||rig.isFirstPerson&&!rig.travelling;
 const hasDialog=()=>!!document.querySelector('dialog[open]');
 function courseTap(e,gyro){
  if(controls.open||hasDialog())return false;
  const r=canvas.getBoundingClientRect();
  const x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height;
  if(!rongWelcome.pickCoursePoster(camera,x,y))return false;
  if(gyro&&rongWelcome.pickCoursePoster(camera,0,0))performCityAction();
  else openCoursePanel();
  return true;
 }
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||hasDialog())return;
  if(touch(e)&&walking&&!isRight(e)){
   // Pointer capture belongs to the canvas so both thumbs keep their independent jobs.
   if(stickPointer!==null)return;
   canvas.setPointerCapture(e.pointerId);
   const r=$('stage').getBoundingClientRect();
   stickPointer=e.pointerId;stickOrigin=[e.clientX,e.clientY];
   stickTapAt=!pointers.size?performance.now():null;
   stick.style.left=(e.clientX-r.left)+'px';stick.style.top=(e.clientY-r.top)+'px';
   document.body.classList.add('floating-stick');stick.classList.add('at-touch');return;
  }
  canvas.setPointerCapture(e.pointerId);
  stickTapAt=null;
  const gyro=walking&&handheld.active;
  const p={gyro,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,start:performance.now(),tap:gyro||touch(e)&&inView()&&isRight(e),drag:false};
  if(pointers.size){p.tap=false;p.multi=true;for(const other of pointers.values()){other.tap=false;other.multi=true;}}
  pointers.set(e.pointerId,p);
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerId===stickPointer){
   if(stickOrigin&&Math.hypot(e.clientX-stickOrigin[0],e.clientY-stickOrigin[1])>8)stickTapAt=null;
   moveStick(e);return;
  }
  const p=pointers.get(e.pointerId);if(!p)return;
  let other;
  if(pointers.size>1)for(const [id,contact] of pointers){if(id!==e.pointerId){other=contact;break;}}
  if(other){
   const a=Math.hypot(p.x-other.x,p.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y);
   if(!p.gyro&&a>2&&b>2)rig.zoom(a/b);
  }else{
   if((p.tap||touch(e))&&!p.drag&&Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<=8)return;
   p.drag=true;if(!p.gyro)rig.look(e.clientX-p.x,e.clientY-p.y,walking);
  }
  p.x=e.clientX;p.y=e.clientY;dirty=true;queue();
 });
 canvas.addEventListener('pointerup',e=>{
  if(e.pointerId===stickPointer){
   const tap=stickTapAt!==null&&performance.now()-stickTapAt<=320&&stickOrigin&&Math.hypot(e.clientX-stickOrigin[0],e.clientY-stickOrigin[1])<=8;
   resetStick();if(tap&&!courseTap(e,handheld.active)&&handheld.active)performCityAction();e.stopImmediatePropagation();return;
  }
  const p=pointers.get(e.pointerId);pointers.delete(e.pointerId);
  if(p?.gyro&&p.tap&&p.drag&&p.startY-e.clientY>55&&p.startY-e.clientY>1.5*Math.abs(e.clientX-p.startX)){
   controls.reveal();e.stopImmediatePropagation();return;
  }
  if(!p||p.multi||p.drag||Math.hypot(e.clientX-p.startX,e.clientY-p.startY)>8||performance.now()-p.start>320)return;
  if(courseTap(e,p.gyro&&handheld.active)){e.stopImmediatePropagation();return;}
  if(!p.tap)return;
  if(p.gyro&&handheld.active){performCityAction();e.stopImmediatePropagation();}
  else actionReleases.add(e);
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
  if(e.pointerId===stickPointer)resetStick();pointers.delete(e.pointerId);
 });
 canvas.addEventListener('wheel',e=>{e.preventDefault();rig.zoom(Math.exp(e.deltaY*.001));dirty=true;queue();},{passive:false});
 canvas.ondblclick=e=>{if(!(inView()&&(touch(e)||e.sourceCapabilities?.firesTouchEvents)))change(rig.index);};
 function moveStick(e){
  if(e.pointerId!==stickPointer)return;
  const b=stick.getBoundingClientRect(),radius=b.width*.36;
  const ox=stickOrigin?.[0]??(b.left+b.width*.5),oy=stickOrigin?.[1]??(b.top+b.height*.5);
  const x=(e.clientX-ox)/radius,z=(e.clientY-oy)/radius;
  const length=Math.hypot(x,z),touch=e.pointerType==='touch',dead=touch?.13:0;
  const magnitude=Math.max(0,(Math.min(length,1)-dead)/(1-dead)),factor=length?magnitude/length:0;
  stickInput[0]=x*factor;stickInput[1]=z*factor;
  if(touch&&magnitude>0)stickMovingSince??=performance.now();
  else{stickMovingSince=null;showStickRun(false);}
  stick.firstElementChild.style.transform='translate('+27*stickInput[0]+'px,'+27*stickInput[1]+'px)';queue();
 }
 stick.onpointerdown=e=>{
  if(touch(e)||stickPointer!==null||!walking||controls.open||e.button!==0)return;
  stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);
 };
 stick.onpointermove=moveStick;
 const endStick=e=>{if(e.pointerId===stickPointer)resetStick();};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(name,endStick);
 document.addEventListener('focusin',e=>{if(stickPointer!==null&&e.target.closest?.('dialog[open]'))resetStick();});
 function jump(){if(walking&&!rig.travelling&&!controls.open&&rig.jump())queue();}
 const immersionTools=$('immersionTools');
 // Mobile browsers may suppress the second thumb's click while the first is walking.
 let secondaryTap=null;
 immersionTools.addEventListener('pointerdown',()=>{secondaryTap=null;});
 immersionTools.addEventListener('pointerup',e=>{
  if(e.isPrimary||!touch(e))return;
  const b=e.target.closest('button');
  if(!b||b.disabled||document.elementFromPoint(e.clientX,e.clientY)?.closest('button')!==b)return;
  secondaryTap={button:b,id:e.pointerId};b.click();
 });
 immersionTools.addEventListener('click',e=>{
  if(!e.isTrusted||!secondaryTap||e.target.closest('button')!==secondaryTap.button)return;
  if(e.pointerId===secondaryTap.id||(!('pointerId' in e)&&e.detail>0)){
   e.preventDefault();e.stopImmediatePropagation();secondaryTap=null;
  }
 },true);
 $('resetLook').addEventListener('click',()=>{
  if(!walking||rig.travelling||!handheld.recenter(rig))return;
  note(handheld.active?'已校准当前握姿，视角回正':'视角已回正');canvas.focus({preventScroll:true});queue();
 });
 $('switchLook').addEventListener('click',()=>{
  if(!walking&&!wantedWalk)return;
  pointers.clear();hold?.cancel();
  if(walking)rig.aimWalk(rig.yaw,rig.pitch);
  if(handheld.active||handheld.state==='waiting')handheld.manual();else handheld.start();
  canvas.focus({preventScroll:true});queue();
 });
 $('exitImmersion').addEventListener('click',()=>{
  if(!walking&&!wantedWalk)return;
  change(walkReturnShot??rig.index);controls.reveal();note('已返回观景机位');
 });
 const jumpButton=$('jump');
 $('courseClose').onclick=()=>$('coursePanel').close();
 $('coursePanel').addEventListener('close',()=>{canvas.focus({preventScroll:true});dirty=true;queue();});
 // The second finger does not synthesize a click while the joystick is held.
 jumpButton.addEventListener('touchstart',e=>{e.preventDefault();jump();},{passive:false});
 jumpButton.addEventListener('click',jump);
 document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.isContentEditable||e.target.closest?.('input,textarea,select'))return;if(e.key==='Escape'){if(rig.following||walking||wantedWalk)change(walkReturnShot??rig.index);return;}if(controls.open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'&&walking&&!e.target.closest?.('button,a,summary,[role=button]')){e.preventDefault();if(!e.repeat)jump();return;}
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){e.preventDefault();if(rig.following){change(rig.index);roam();}else if(!walking&&!wantedWalk)roam();keys.add(e.code);queue();}});
 function endInput(){keys.clear();resetStick();pointers.clear();hold?.cancel();rig.land();cancelCityAction();clearLandmark();}
 window.addEventListener('resize',()=>{if(stickOrigin||pointers.size)endInput();});
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',endInput);window.addEventListener('pagehide',endInput);
 function pauseSceneAudio(){audioState.music?.pause();audioState.ctx?.suspend().catch(()=>{});}
 window.addEventListener('pagehide',pauseSceneAudio);
 window.addEventListener('pageshow',()=>{if(!document.hidden)resumeSceneAudio();});
 document.addEventListener('visibilitychange',()=>{endInput();if(document.hidden){if(queued)cancelAnimationFrame(queued);queued=0;pauseSceneAudio();}else{resumeSceneAudio();old=0;dirty=true;queue();}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;showFutianLoadError('图形上下文已中断。');});
 new ResizeObserver(resize).observe(canvas);
}
const audioState={on:false,lastBeat:-1,stopTimer:0};
const bookSpeaker=new T.Vector3(313.8,.48,-43.15);
const actionStats={snaps:0,horns:0,snapSounds:0,hornSounds:0};
let snapDue=Infinity,lastHorn=-Infinity,gestureOwner=null,explainedMute=false;
let revealLandmark=null;
function clearLandmark(){
 landmarkQuery++;revealLandmark=null;clearTimeout(labelTimer);
 const label=$('landmarkProjection');label.hidden=true;label.textContent='';
}
function openCoursePanel(){
 if(document.hidden||document.querySelector('dialog[open]'))return;
 clearLandmark();hold.cancel();resetStick();keys.clear();pointers.clear();controls.close();
 const qr=$('courseQr');
 if(!qr.hasAttribute('src'))qr.src=window.LOCAL_TEXTURES?.['opc-wechat41.png']||'opc-wechat41.png';
 $('coursePanel').showModal();
}
function captureLandmark(){
 clearLandmark();
 if(rongWelcome.pickCoursePoster(camera,0,0))return openCoursePanel;
 if(!walking||!handheld.active)return null;
 const query=landmarkQuery,name=landmarkInspector.centerNameAsync().catch(()=>'');
 return ()=>name.then(value=>{
  if(!value||query!==landmarkQuery||!walking||!handheld.active||document.hidden||controls.open||document.querySelector('dialog[open]'))return;
  const label=$('landmarkProjection');label.textContent=value;label.hidden=false;
  labelTimer=setTimeout(clearLandmark,2000);
 });
}
const humanActor=a=>!a||a.kind==='person'||a.kind==='cycle';
function cancelCityAction(){
 snapDue=Infinity;snapHand?.cancel();gestureOwner?.raiseHand?.(false);gestureOwner=null;
}
function performCityAction(){
 if(rig.travelling||!walking&&!rig.isFirstPerson||controls.open||document.hidden)return;
 const target=rig.isFirstPerson?rig.following:null,now=performance.now()/1000;
 if(audioState.on&&audioState.ctx?.state==='suspended')audioState.ctx.resume().catch(()=>{});
 if(humanActor(target)){
  if(!snapHand.start(now,target))return;
  revealLandmark=captureLandmark();
  gestureOwner=target;target?.raiseHand?.(true);actionStats.snaps++;
  snapDue=now+snapHand.impactTime;dirty=true;queue();return;
 }
 if(now-lastHorn<.36)return;
 lastHorn=now;actionStats.horns++;
 if(audioState.on){audioState.effect(target.kind);actionStats.hornSounds++;}
 else if(!explainedMute){note('点菜单中的扬声器可听到鸣笛');explainedMute=true;}
}
function drawCityAction(camera,now){
 if(!snapHand.active)return;
 snapHand.show(camera,now,night);
 if(!snapHand.active){cancelCityAction();return;}
 if(now>=snapDue){
  if(revealLandmark){revealLandmark();revealLandmark=null;}
  if(audioState.on&&now-snapDue<.14){audioState.effect('snap');actionStats.snapSounds++;}
  snapDue=Infinity;
 }
}
function bookRhythm(beat){
 const distance=mapCamera.position.distanceTo(bookSpeaker);
 if(distance>=26)return;
 const {ctx,master}=audioState,now=ctx.currentTime,node=ctx.createOscillator(),gain=ctx.createGain();
 const kick=beat%2===0,duration=kick?.15:.075;
 node.type=kick?'sine':'triangle';
 node.frequency.setValueAtTime(kick?148:610,now);
 node.frequency.exponentialRampToValueAtTime(kick?68:265,now+duration);
 const volume=(kick?.32:.105)*Math.pow(1-distance/26,1.55);
 gain.gain.setValueAtTime(.00001,now);gain.gain.linearRampToValueAtTime(volume+.00001,now+.004);
 gain.gain.exponentialRampToValueAtTime(.00001,now+duration);
 node.connect(gain);gain.connect(master);
 node.onended=()=>{node.disconnect();gain.disconnect();};node.start(now);node.stop(now+duration+.01);
}
function playPlazaClap(){
 const b=t*plazaLife.stats.beatsPerMinute.street/60,beat=Math.floor(b+.035);
 if(beat===audioState.lastBeat||b-beat>.14)return;
 audioState.lastBeat=beat;
 bookRhythm(beat);
 const anchor=plazaLife.stats.applauseAnchor;
 if(!anchor)return;
 clapOrigin.set(anchor.x,anchor.y+1.4,anchor.z);
 const distance=mapCamera.position.distanceToSquared(clapOrigin);
 const power=plazaLife.stats.applause;
 if(distance>38*38||!(power>.55))return;
 const {ctx,master,clap}=audioState;
 const src=ctx.createBufferSource(),gain=ctx.createGain();
 src.buffer=clap;src.playbackRate.value=.96+.06*Math.sin(beat);
 gain.gain.value=Math.min(.83,.13*power)*Math.max(0,1-distance/(38*38));
 src.connect(gain).connect(master);src.onended=()=>{src.disconnect();gain.disconnect();};src.start();
}
const clapOrigin=new T.Vector3(167.5,1.4,-121.8);
function updateRainPerspective(force=false){
 const now=audioState.ctx.currentTime;
 if(!force&&now<audioState.nextRainSample)return;
 audioState.nextRainSample=now+.09;
 const p=mapCamera.position;
 const depth=FutianRongPlan.inLobby(p)?FutianRongPlan.local(p).v:0;
 audioState.rain.perspective(depth,walking?0:p.y,night);
}
function resumeSceneAudio(){
 if(!audioState.on)return;
 audioState.ctx.resume().catch(()=>{});
 audioState.music.play();
}
function sound(){
 if(!audioState.ctx){
  const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
  audioState.rain=FutianRainScore.makeRain(ac,master);
  audioState.rain.ready.catch(()=>{if(audioState.on)note('环境雨声未能启动');});
  const clap=ac.createBuffer(1,Math.ceil(ac.sampleRate*.21),ac.sampleRate),wave=clap.getChannelData(0);
  let previous=0;for(let i=0;i<wave.length;i++){
   const s=i/ac.sampleRate,noise=Math.random()*2-1;
   let pulse=0;for(const delay of [0,.010,.024,.049])if(s>=delay)pulse+=Math.exp(-(s-delay)*50);
   wave[i]=(noise-.67*previous)*.36*pulse;previous=noise;
  }
  audioState.ctx=ac;audioState.master=master;audioState.clap=clap;audioState.effect=makeCityActionSounds(ac,master);
  audioState.music=FutianRainScore.makeMusic(ac,master,()=>note('配乐暂时无法播放，重新开启声音可重试'));
 }
 const {ctx,master}=audioState;audioState.on=!audioState.on;
 clearTimeout(audioState.stopTimer);
 const now=ctx.currentTime,volume=master.gain;
 if(volume.cancelAndHoldAtTime)volume.cancelAndHoldAtTime(now);
 else{const previous=volume.value;volume.cancelScheduledValues(now);volume.setValueAtTime(previous,now);}
 if(audioState.on){
  updateRainPerspective(true);
  resumeSceneAudio();
  volume.linearRampToValueAtTime(.37,now+.26);
 }else{
  volume.linearRampToValueAtTime(0,now+.22);
  audioState.stopTimer=setTimeout(()=>{if(!audioState.on){audioState.music.pause();ctx.suspend().catch(()=>{});}},245);
 }
 const label=audioState.on?'关闭声音':'开启声音';
 $('audio').setAttribute('aria-pressed',String(audioState.on));$('audio').setAttribute('aria-label',label);$('audio').title=label;icon('audio',audioState.on?'soundOn':'soundOff');
}
async function init(){
 FutianQuality.refresh();
 const handheldView=matchMedia('(pointer: coarse)').matches || Math.min(innerWidth,innerHeight)<650;
 // Let the loading animation and browser input run between city districts.
 const yieldToBrowser=()=>globalThis.scheduler?.yield?.() || new Promise(resolve=>setTimeout(resolve,0));
 renderer=new T.WebGLRenderer({canvas,antialias:Math.min(innerWidth,innerHeight)>=600,alpha:false,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.info.autoReset=false;
 const skyMaps=new Map();
 function loadSkyMaps(compact){
  if(skyMaps.has(compact))return skyMaps.get(compact);
  const clouds=compact?'weather-lite.webp':'futian-storm-clouds.webp';
  const lighting=compact?'panorama-lite.webp':'jintian-neon-reflection.webp';
  const loading=Promise.all([imageFor(clouds),imageFor(lighting)]).then(([photo,lights])=>{
   const cloud=compact?texture(photo,false):MetricAtmosphere.packWeather(photo);
   cloud.wrapS=cloud.wrapT=T.RepeatWrapping;
   const panorama=texture(lights),prefilter=new T.PMREMGenerator(renderer);
   panorama.mapping=T.EquirectangularReflectionMapping;
   try{return {cloud,reflection:prefilter.fromEquirectangular(panorama).texture};}
   finally{panorama.dispose();prefilter.dispose();}
  }).catch(error=>{skyMaps.delete(compact);throw error;});
  skyMaps.set(compact,loading);
  return loading;
 }
 const compactSky=()=>FutianQuality.level==='ultralow' ||
   (handheldView && FutianQuality.mode==='auto' && FutianQuality.level==='balanced');
 const [firstSky]=await Promise.all([loadSkyMaps(compactSky()),FutianQuality.prepare()]);
 const gl=renderer.getContext(),viewportMax=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
 viewportLimit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),viewportMax[0],viewportMax[1]);
 scene=new T.Scene();scene.background=new T.Color();camera=new T.PerspectiveCamera(50,1,.14,6000);mapCamera=camera.clone();
 const prefilter=new T.PMREMGenerator(renderer);
 sky=MetricAtmosphere.environment(scene,renderer,firstSky.cloud,prefilter);prefilter.dispose();sky.scale.setScalar(2.16);scene.fog=new T.FogExp2(0xa5b9c2,.0002);
 surveyEnvironment=scene.environment;
 nightEnvironment=firstSky.reflection;
 function syncSkyMaps(){
  const compact=compactSky();
  loadSkyMaps(compact).then(maps=>{
   if(compact!==compactSky()||sky.material.uniforms.cloudDeck.value===maps.cloud)return;
   sky.material.uniforms.cloudDeck.value=maps.cloud;
   nightEnvironment=maps.reflection;
   if(night)scene.environment=nightEnvironment;
   dirty=true;queue();
  }).catch(()=>{}); // Keep the working sky if the connection drops during a change.
 }
 FutianQuality.onChange(syncSkyMaps);syncSkyMaps();
 skyDay=new T.Mesh(new T.SphereGeometry(5250,24,12),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 ray;void main(){vec3 d=normalize(ray);float h=clamp(d.y,0.,1.);vec3 c=mix(vec3(.64,.74,.77),vec3(.16,.35,.53),pow(h,.5));c+=vec3(.13,.091,.035)*pow(max(0.,dot(d,normalize(vec3(.49,.46,.55)))),18.);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));skyDay.renderOrder=-9;scene.add(skyDay);
 hemi=new T.HemisphereLight();sun=new T.DirectionalLight();rim=new T.DirectionalLight(0xffc1a0);sun.position.set(120,165,110);rim.position.set(-120,90,-110);scene.add(hemi,sun,rim);
 const asphalt=FutianQuality.texture('asphalt',window.LOCAL_TEXTURES?.['asphalt.webp']||'asphalt.webp');asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;const kit={asphalt,renderer};
 const environmentChildren=new Set(scene.children);
 await yieldToBrowser();
 mountain=makeLianhuaPark(scene);garden=makeYouthGarden(scene,geo);
 await yieldToBrowser();
 lightShow=makeFutianLightShow(scene,geo,far,sky.userData.weather);buildings=makeMetricBuildings(scene,kit,geo);
 await yieldToBrowser();
 street=makeMetricStreets(scene,kit,geo);cyclists=makeFutianCyclists(scene,street.mobility.ground.streetWalks);
 await yieldToBrowser();
 south=makeSouthCBD(scene,far);const host=geo.buildings.find(b=>b.id===geo.landmarks.rongchao.id),board=layout.billboard(buildings.board,host);media=makeMetricAd(scene,board);
 sky.material.uniforms.showHue.value=lightShow.atmosphereHue;
 cityAds=makeCityAds(scene,geo,media.mesh,board);
 rongWindows=makeRongTowerWindows(scene,geo);matrixSign=makeMatrixSign(scene,geo);tickers=makeCityTickers(scene,geo,far);mediaDistrict=makeMediaDistrict(scene,geo,far,board);
 landmarkDetails=[window.makePriorityLandmarks,window.makeTowerYouth].filter(Boolean).map(build=>build(scene,geo,far));
 await yieldToBrowser();
 civicCourt=makeCivicCourt(scene,geo);landmarkDetails.push(civicCourt);
 cityMuseum=makeFutianMuseum(scene,geo);landmarkFloods=FutianLandmarkFloods.create(scene);
 plazaLife=makePlazaLife(scene);kiosks=makeNewsstands(scene);skyTraffic=makeFutianSkyTraffic(scene,geo,far);
 await yieldToBrowser();
 hospital=makeFutianHospital(scene,geo,far);culture=makeCivicCulture(scene,geo);cbd=makeCbdArchitecture(scene,geo,far);
 rongAtrium=makeRongAtrium(scene);rongWelcome=makeRongWelcome(scene,()=>{dirty=true;queue();},(board,x,y)=>landmarkInspector.isMeshVisibleAt(board,x,y));
 rongMirror=makeRongActorMirror(scene,renderer,rongWelcome,[hemi,sun,rim]);
 crownBeacons=makeCrownBeacons(scene,geo,far);
 worldHorizon=makeFutianHorizon(scene,q);
 rongFrontage=makeRongFrontage(scene,street);
 await yieldToBrowser();
 ground=makeMetricGround(scene,renderer,geo,street.mobility.ground.walkingPaths,asphalt,()=>{dirty=true;queue();});
 for(const o of [...scene.children])if(!environmentChildren.has(o))layout.scaleRoot.add(o);scene.add(layout.scaleRoot);
 airship=makeFutianLeviathan(layout.scaleRoot);airliner=makeFutianAirliner(scene,sky);weather=MetricAtmosphere.rain(scene,ground.lightField,renderer.capabilities.maxVertexTextures>0);grade=MetricAtmosphere.grade(renderer,media.mesh);
 cabins=makeCityCabins(scene);snapHand=makeCitySnapHand(scene);
 rig=makeMetricCamera(mapCamera,geo,street,far,sky.userData.moonDirection,(area,aspect)=>plazaLife.boardView(area,t,aspect));
 skyNames=makeSkyNames({svg:$('skyNames'),landmarks:rig.marks,geo,far,layout,camera});
 landmarkInspector=makeFutianLandmarkInspector({scene,camera,geo,far,layout,renderer,depth:()=>night?grade.depthTexture:null});
 targets=makeFollowTargets({scene,camera,canvas,street,cyclists,plazaLife,mountain,skyTraffic,airliner,airship,civicCourt,rongWelcome,rongAtrium,clock:()=>t});
 controls=makeCityControls({select:id=>id===55?followShowcaseDrone():change(id),roam,quality:FutianQuality,sound:()=>{try{sound();}catch{note('当前浏览器未能开启环境声');}},
  download:()=>URL.createObjectURL(new Blob([JSON.stringify({...geo,skyline:far})],{type:'application/json'}))});
 hold=installActorHold(canvas,{pick:(x,y,type)=>targets.pick(x,y,type),begin:enterFirstPerson,enabled:()=>ready&&!controls.open&&!document.querySelector('dialog[open]')});
 rig.onFollowEnd=onFollowEnd;install();makeAccountFollow(canvas,camera,buildings.group,media.mesh,()=>night);
 tickers.install({canvas,camera,occluders:[buildings.group,media.mesh,cbd.group,culture.group,cityMuseum.group,scene.getObjectByName('平安金融中心及周边 · OSM'),...landmarkDetails.map(d=>d.group)].filter(Boolean),priorityTargets:[media.mesh],onOpen:()=>{hold.cancel();controls.close();keys.clear();resetStick();},onClose:msg=>{if(msg)note(msg);},requestRender:()=>{dirty=true;queue();}});
 // Ad and ticker hit tests get first refusal on an otherwise valid tap.
 canvas.addEventListener('pointerup',e=>{if(actionReleases.has(e)&&!document.querySelector('dialog[open]'))performCityAction();});
 const landing=location.hash.slice(1);
 if(transitLinks.has(landing))street.selectFollowVehicle(landing);
 setMode(true);resize();change(eyeDestinations[landing]?.[0]??(landing==='drone'?37:landing==='courier'?8:(placeLinks[landing]??0)),false);
 // On phones the entrance and welcome desk build when their distance tests
 // pass, including a direct #welcome link.
 if(!handheldView){
  await yieldToBrowser();rongAtrium.prepare();
  await yieldToBrowser();rongWelcome.prepare();
 }
 await yieldToBrowser();
 await grade.warm(scene,camera);
 reuseLocalTransforms(scene);
 scene.matrixWorldAutoUpdate=false;
 if(paused&&rig.index===0)lightShow.replay(skyTime-lightShow.marquee.duration*.50);
 window.citySurvey=()=>({ready,motionLook:handheld.state,interaction:{snaps:actionStats.snaps,horns:actionStats.horns,snapSounds:actionStats.snapSounds,hornSounds:actionStats.hornSounds,handActive:snapHand.active,muted:!audioState.on},resolution:{...density.inspect(),width:renderer.getContext().drawingBufferWidth,height:renderer.getContext().drawingBufferHeight,ratio,devicePixelRatio:window.devicePixelRatio||1},rongLobby:{...rongAtrium.stats,frontage:rongFrontage.stats,local:FutianRongPlan.local(mapCamera.position),inside:FutianRongPlan.inLobby(mapCamera.position),...rongWelcome.stats,probe:FutianRongRadiance.ready,mirror:!!FutianRongRadiance.uniforms.rongActorsOn.value},roadSection:FutianRoadSections.stats,groundOptics:ground.optics,horizon:worldHorizon.stats,shot:rig.index,position:camera.position.toArray(),mapPosition:mapCamera.position.toArray(),horizontalScale:layout.scale,heading:rig.yaw,pitch:rig.pitch,fov:rig.fov,travelling:rig.travelling,frame:rig.frame,night,paused,walking,jumpHeight:rig.jumpHeight,tracking:rig.following?{mode:rig.isFirstPerson?'first-person':'chase',id:rig.following.id,kind:rig.following.kind,label:rig.following.label}:null,skylineLabels:skyNames.visible,fps,quality:q,qualityPolicy:FutianQuality.inspect(),flight:airliner.inspect(),airship:airship.inspect(),skySeconds:skyTime,marks:rig.marks.map(m=>{const p=projectMark(m);return {name:m.label,ndc:p.toArray()};}),buildings:buildings.builtIds.size,cars:street.carsCount,pedestrians:street.peopleCount+plazaLife.stats.people+mountain.stats.visitors.visitors,children:street.childrenCount+plazaLife.stats.children+mountain.stats.visitors.children,cyclists:cyclists.count,population:street.peopleCount+plazaLife.stats.people+mountain.stats.visitors.visitors+cyclists.count,cycling:cyclists.stats,refreshTarget,newsstands:kiosks.stats,plazaLife:plazaLife.stats,airTraffic:skyTraffic.inspect(),trafficFleet:street.roadStats.transit,followed:(rig.index===5||rig.index===45)?street.followCar().key:null,hospital:hospital.stats,rongCrown:rongWindows.stats,landmarkBatches:landmarkDetails.map(d=>[d.stats.activeBatches,d.stats.activeTriangles]),accountAdNdc:media.mesh.getWorldPosition(new T.Vector3()).project(camera).toArray(),adCount:cityAds.count+mediaDistrict.count+tickers.count,showTowers:lightShow.count,showCore:lightShow.coreCount,marquee:lightShow.inspect(),crownBeacons:crownBeacons.inspect(),museum:cityMuseum.stats,landmarkFloods:landmarkFloods.stats,civicCourt:civicCourt.stats,mountain:mountain.stats,tickerCount:tickers.count,tickerFaces:tickers.faceCount,tickerScreens:tickers.inspect(camera),culture:culture.stats,cbd:cbd.stats,garden:garden.stats,streetLife:street.roadStats,mainScreen:[board.width,board.height],wetRoadMeshes:ground.wetCount,...lastStats});
 ready=true;draw(performance.now());if(landing==='courier')beginFollow(targets.courier());if(landing==='drone')followShowcaseDrone();if(eyeDestinations[landing])startEyeLink(landing);$('boot').hidden=true;FutianQuality.presented();
}
init().catch(e=>{console.error(e);showFutianLoadError('街区未能启动。请使用支持 WebGL 的浏览器打开。');});
})();
