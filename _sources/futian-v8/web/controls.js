window.makeCityControls=({select,roam,sound,quality,download})=>{
 const $=id=>document.getElementById(id);
 const dock=$('dock'),panels={sceneButton:$('sceneSheet'),qualityButton:$('qualitySheet')};
 const sceneButtons=[...document.querySelectorAll('[data-shot]')],levels=[...document.querySelectorAll('[data-quality]')];
 const detailViews=new Map([[43,[[43,'中心书城'],[44,'看书城滑板']]],[8,[[8,'金田街廊'],[53,'到荣超楼前街口'],[54,'看中央花槽'],[45,'看车轮近景']]],[4,[[4,'平安金融中心'],[13,'看塔冠远景']]],[3,[[3,'市民中心'],[40,'看雨水花园'],[42,'看南侧入口'],[60,'看肖像画摊']]],[6,[[6,'当代艺术馆'],[50,'看黑客松邀请'],[41,'看展览画幅']]]]);
 detailViews.set(1,[[1,'荣超大厦'],[46,'到荣超正门'],[47,'进入双层大堂'],[61,'看左侧访客服务台'],[62,'看右侧瑞幸与建行'],[49,'看课程立牌'],[48,'到六部客梯']]);
 detailViews.set(2,[[2,'少年宫'],[52,'看少年宫夜灯']]);
 detailViews.set(28,[[28,'儿童医院'],[51,'看院区围栏'],[30,'到门诊入口']]);
 detailViews.set(37,[[37,'低空航线'],[55,'跟随无人机']]);
 let currentScene=0;
 function destination(id){
  const stops=detailViews.get(id);if(!stops)return [id];
  const active=stops.findIndex(([shot])=>shot===currentScene);return stops[(active+1)%stops.length];
 }
 let opened=null,hasData=false;
 function close(focus=false){
  if(!opened)return;
  const trigger=$(opened);
  panels[opened].hidden=true;trigger.setAttribute('aria-expanded','false');opened=null;
  if(focus)trigger.focus({preventScroll:true});
 }
 const stage=$('stage'),reveal=$('dockReveal'),idleMs=10000;
 const menuSurfaces=[dock,...Object.values(panels)];
 let idleTimer=0,returnButton=$('sceneButton');
 const pressed=new Set();
 function armIdle(){
  clearTimeout(idleTimer);
  if(!reveal.hidden||document.hidden||pressed.size)return;
  idleTimer=setTimeout(foldDock,idleMs);
 }
 function foldDock(){
  const active=document.activeElement,wasInMenu=menuSurfaces.some(el=>el.contains(active));
  if(wasInMenu)returnButton=opened?$(opened):(active.closest('button')||$('sceneButton'));
  close();
  reveal.hidden=false;reveal.setAttribute('aria-expanded','false');
  stage.classList.add('dock-folded');
  if(wasInMenu)reveal.focus({preventScroll:true});
  dock.inert=true;dock.setAttribute('aria-hidden','true');
 }
 function unfoldDock(){
  stage.classList.remove('dock-folded');dock.inert=false;dock.removeAttribute('aria-hidden');
  reveal.setAttribute('aria-expanded','true');returnButton.focus({preventScroll:true});reveal.hidden=true;
  armIdle();
 }
 reveal.addEventListener('click',unfoldDock);
 for(const el of menuSurfaces){
  el.addEventListener('pointerdown',e=>{pressed.add(e.pointerId);clearTimeout(idleTimer);},true);
  for(const event of ['click','keydown','focusin','scroll'])el.addEventListener(event,armIdle,true);
 }
 function release(e){if(pressed.delete(e.pointerId))armIdle();}
 window.addEventListener('pointerup',release,true);window.addEventListener('pointercancel',release,true);
 window.addEventListener('blur',()=>{pressed.clear();armIdle();});
 document.addEventListener('visibilitychange',()=>{pressed.clear();armIdle();});
 requestAnimationFrame(armIdle);
 function toggle(id){
  const again=opened===id;close();
  if(again)return;
  const panel=panels[id];opened=id;panel.hidden=false;$(id).setAttribute('aria-expanded','true');
  if(id==='sceneButton'&&!hasData){hasData=true;$('mapdata').href=download();}
  (panel.querySelector('[aria-pressed="true"]')||panel.querySelector('button')).focus({preventScroll:true});
 }
 function setQuality(){
  for(const b of levels){
   const active=b.dataset.quality===quality.mode;
   b.setAttribute('aria-pressed',String(active));
   if(b.dataset.quality==='auto')b.querySelector('small').textContent='当前采用'+({ultralow:'超低',balanced:'适中',ultra:'超高',extreme:'极致'}[quality.level])+' · 随设备和网络调整';
  }
 }
 quality.onChange(setQuality);setQuality();
 installCityFullscreen(close);
 $('credits').addEventListener('toggle',()=>{
  const block=$('assetCredits');
  if(!$('credits').open||block.childElementCount)return;
  const link=(p,label,url)=>{if(!url)return;const a=document.createElement('a');a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener';p.append(a);};
  for(const r of Object.values(window.MetricFacadeRecords||{})){
   const p=document.createElement('p');p.append(r.name+' · '+(r.credit||'')+' ');
   link(p,r.license,r.licenseUrl);for(const photo of r.photos||[])link(p,photo.credit||photo.caption,photo.url);
   if(!r.photos?.length)for(const src of r.sources||[])if(src.url?.includes('commons.wikimedia.org'))link(p,src.label,src.url);
   block.append(p);
  }
  const p=document.createElement('p');
  link(p,'Three.js（MIT）','https://github.com/mrdoob/three.js/blob/dev/LICENSE');
  link(p,'天空与路面 · Poly Haven（CC0）','https://polyhaven.com/');
  link(p,'车壳 · Darmstadt Graphics Group（CC BY 4.0，简化与改色）','https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept');
  link(p,'地形 · Mapzen','https://registry.opendata.aws/terrain-tiles/');
  link(p,'铜像参考 · Brücke-Osteuropa（公有领域）','https://commons.wikimedia.org/wiki/File:Deng_Xiaoping_statue_in_Shenzhen.JPG');
  block.append(p);
  const refs=document.createElement('p');
  link(refs,'两馆建筑 · 蓝天组','https://coop-himmelblau.cn/projects/museum-of-contemporary-art-planning-exhibition-mocape/');
  link(refs,'两馆视觉设计 · LOOF','https://loof.design/work/MOCAUP/');
  link(refs,'《建筑无垠》历史展览 · ZHA','https://www.zaha-hadid.com/2025/12/17/architecture-of-possibility-zaha-hadid-architects/');
  link(refs,'市民中心中轴景观 · 深圳市城管局','https://cgj.sz.gov.cn/xsmh/gysz/csgy/content/post_10774700.html');
  link(refs,'金田路道路横断面 · 深圳市交通运输局','https://jtys.sz.gov.cn/attachment/0/295/295769/5564061.pdf#page=90');
  refs.append('馆外展览画幅为原创设计。');block.append(refs);
 });
 for(const id of Object.keys(panels))$(id).onclick=()=>toggle(id);
 for(const b of sceneButtons)b.onclick=()=>{const [shot]=destination(Number(b.dataset.shot));close(true);select(shot);};
 for(const b of levels)b.onclick=()=>{quality.setMode(b.dataset.quality);setQuality();close(true);};
 $('roam').onclick=()=>{close();roam();};$('audio').onclick=()=>{close();sound();};
 for(const b of document.querySelectorAll('[data-dismiss]'))b.onclick=()=>close(true);
 document.addEventListener('pointerdown',e=>{if(opened&&!panels[opened].contains(e.target)&&!dock.contains(e.target))close();},true);
 document.addEventListener('focusin',e=>{if(opened&&!panels[opened].contains(e.target)&&!dock.contains(e.target))close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();e.stopImmediatePropagation();close(true);}},true);
 return {close,fold:foldDock,reveal:unfoldDock,get open(){return Boolean(opened);},
  scene(id){currentScene=id;for(const b of sceneButtons){const base=Number(b.dataset.shot),detail=detailViews.get(base);
   b.setAttribute('aria-pressed',String(base===id||Boolean(detail?.some(([shot])=>shot===id))));
   if(detail)b.querySelector('span').textContent=destination(base)[1];
  }},
  mode(walking,target,firstPerson=false){
   const b=$('roam'),label=firstPerson?'退出第一人称':target?'退出跟随':walking?'返回观景机位':'开启步行漫游';
   b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(Boolean(walking||target)));
   b.querySelector('use').setAttribute('href',target?'#lens':'#walk');
  }
 };
};
