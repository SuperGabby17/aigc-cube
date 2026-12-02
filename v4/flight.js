(() => {
  'use strict';
  const shots=[
    {name:'云海起飞',key:'formation',len:7,az:1.12,el:.24,r:9.3,pad:.44,copy:'悟空掌舵，机翼上的自行车也跟着出发。'},
    {name:'机长就位',key:'pilot',len:6,az:1.25,el:-.025,r:1.96,pad:.21,copy:'金箍闪了闪，悟空看向右边的机翼。'},
    {name:'机翼上的单车',key:'bike',len:6,az:1.26,el:.04,r:3.65,pad:.15,copy:'垂耳小狗蹬着踏板，把糖果题也带上了天。'},
    {name:'小狗抢答',key:'dog',len:7,az:.97,el:.10,r:2.18,pad:.42,copy:'听到糖果题，它抬起鼻尖，抢着报出答案。'},
    {name:'空中叠罗汉',key:'stack',len:7,az:1.57,el:.07,r:4.85,pad:.10,copy:'小狗托住北极熊，熊背上还坐着一位小小的秦始皇。'},
    {name:'数一圈糖果',key:'candy',len:9,az:1.02,el:.22,r:4.7,pad:.30,copy:'先取十二颗星形，再取九颗圆形，小狗算给你听。'},
    {name:'顺风返航',key:'formation',len:6,az:2.42,el:.31,r:9.45,pad:.44,copy:'螺旋桨转了一圈又一圈，下一趟飞行马上开始。'}
  ];
  const $=id=>document.getElementById(id),canvas=$('sky'),reply=$('reply'),sheet=$('sheet');
  const phrases=['二十一颗！','十二颗星形，加九颗圆形！','一共二十一颗！'];
  const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene=null,low=false;
  const voice=new Audio();voice.preload='none';
  function stopVoice(){
    voice.pause();if('speechSynthesis' in window)speechSynthesis.cancel();
  }
  function speak(i){
    stopVoice();voice.src='voices/'+(i+1)+'.mp3';
    const playing=voice.play();
    if(playing)playing.catch(()=>{
      if(!audio||phrase!==i||!('speechSynthesis' in window))return;
      const line=new SpeechSynthesisUtterance(phrases[i]);line.lang='zh-CN';line.pitch=1.25;speechSynthesis.speak(line);
    });
  }
  let index=0,time=0,clock=0,paused=noMotion,free=false,audio=false,phrase=-1,replyTime=0,nextCall=1.0;
  let orbit={az:shots[0].az,el:shots[0].el,r:shots[0].r},snap=true,oldTime=0,renderKey=null,cachedPlace=null;
  function flat(){low=true;scene=null;canvas.style.backgroundSize='cover';canvas.style.backgroundPosition='center';showStill()}
  function showStill(){if(low)canvas.style.backgroundImage='url("stills/'+(index+1)+'.webp")'}
  try{scene=buildFlight(canvas)}catch{flat()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();flat()});
  canvas.addEventListener('webglcontextrestored',()=>{try{scene=buildFlight(canvas);low=false;canvas.style.backgroundImage='';snap=true}catch{flat()}});
  $('intro').hidden=true;
  const tracks=$('tracks'),list=$('shotList');
  shots.forEach((shot,i)=>{
    const go=()=>{if(sheet.open)sheet.close();goTo(i)};
    const b=document.createElement('button');b.setAttribute('aria-label','镜头 '+(i+1)+'，'+shot.name);b.title=shot.name;b.onclick=go;tracks.append(b);
    const row=document.createElement('button');row.textContent=String(i+1).padStart(2,'0')+'　'+shot.name;row.onclick=go;list.append(row);
  });
  function labels(){
    const shot=shots[index];
    $('counter').textContent=(free?'自由环绕 · ':'镜头 ')+String(index+1).padStart(2,'0')+' / 07';
    $('shotTitle').textContent=shot.name;$('shotCopy').textContent=free?'拖动画面环绕，双指或滚轮调整距离。':shot.copy;
    $('orbit').textContent=free?'导演镜头':'自由环绕';$('orbit').setAttribute('aria-pressed',String(free));
    $('play').textContent=paused?'▶':'Ⅱ';$('play').setAttribute('aria-label',paused?'继续播放':'暂停');$('play').title=paused?'继续播放':'暂停';
    for(const nav of [tracks,list])Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===index)));
    showStill();
  }
  function goTo(i){
    index=i;time=0;free=false;replyTime=0;nextCall=(shots[i].key==='dog'||shots[i].key==='candy')?.8:4.4;
    if(noMotion||paused)snap=true;
    const sh=shots[i];orbit={az:sh.az,el:sh.el,r:sh.r};labels();
  }
  function answer(explicit=false){
    phrase=(phrase+1)%phrases.length;
    const line=phrases[phrase];$('words').textContent=line;replyTime=3.05;
    if(explicit)$('spoken').textContent='小狗说，'+line;
    if(audio)speak(phrase);
  }
  function ask(){
    if(sheet.open)sheet.close();
    goTo(3);answer(true);nextCall=4.6;
    // Explicit questions also work when the film is paused.
    if(paused)snap=true;
  }
  const togglePlay=()=>{paused=!paused;if(paused)stopVoice();labels()};
  function toggleOrbit(){free=!free;nextCall=time+1.0;labels()}
  $('ask').onclick=$('puzzleAsk').onclick=ask;$('play').onclick=togglePlay;$('orbit').onclick=toggleOrbit;
  $('sound').onclick=()=>{
    audio=!audio;$('sound').setAttribute('aria-pressed',String(audio));$('sound').setAttribute('aria-label',audio?'关闭声音':'开启声音');
    $('soundWave').setAttribute('d',audio?'M16 8q4 4 0 8m3-11q7 7 0 14':'m17 9 5 6m0-6-5 6');
    if(audio)ask();else stopVoice();
  };
  function openSheet(which){
    $('puzzle').hidden=which!=='puzzle';list.hidden=which!=='shots';$('sheetTitle').textContent=which==='shots'?'选择镜头':'机上的糖果题';
    if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','');
  }
  $('quizOpen').onclick=()=>openSheet('puzzle');$('shotsOpen').onclick=()=>openSheet('shots');$('close').onclick=()=>sheet.close();
  sheet.addEventListener('click',e=>{if(e.target!==sheet)return;const b=sheet.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)sheet.close()});
  const pointers=new Map();let moved=false,hadTwo=false;
  function gap(){const [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  function manual(){if(!free){free=true;nextCall=time+2;labels()}}
  canvas.onpointerdown=e=>{if(e.button!==0||sheet.open)return;if(!pointers.size){moved=false;hadTwo=false}canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(pointers.size>1)hadTwo=true};
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;const before=pointers.size===2?gap():0,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(!moved&&Math.hypot(p.x-p.sx,p.y-p.sy)<4&&!hadTwo)return;moved=true;manual();
    if(before){orbit.r=Math.max(1.25,Math.min(16,orbit.r*before/gap()))}else if(pointers.size===1){
      orbit.az-=dx*.008;orbit.el=Math.max(-.65,Math.min(1.25,orbit.el+dy*.007));
    }
  };
  function end(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pointers.size&&!moved&&!hadTwo&&e.type==='pointerup'&&shots[index].key==='dog')ask()}
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
  canvas.addEventListener('wheel',e=>{e.preventDefault();manual();orbit.r=Math.max(1.25,Math.min(16,orbit.r*Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0016)))},{passive:false});
  document.addEventListener('keydown',e=>{if(sheet.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay()}
    else if(e.code==='KeyF')toggleOrbit();else if(/^[1-7]$/.test(e.key))goTo(Number(e.key)-1);
  });
  document.addEventListener('visibilitychange',()=>{oldTime=0;if(document.hidden)stopVoice()});
  function frame(now){
    const dt=oldTime?Math.min(.085,(now-oldTime)/1000):0;oldTime=now;
    if(!sheet.open&&!document.hidden){
      if(!paused){
        clock+=dt;time+=dt;replyTime=Math.max(0,replyTime-dt);
        if(!free&&time>=shots[index].len)goTo((index+1)%shots.length);
        if((free||shots[index].key==='dog'||shots[index].key==='candy')&&time>=nextCall){answer();nextCall=time+5}
      }
      const shot=shots[index];
      if(!free){orbit.az=shot.az+(noMotion?0:.085*Math.sin(time*.28));orbit.el=shot.el;orbit.r=shot.r}
      const active=replyTime>0;
      const key=paused?[index,orbit.az,orbit.el,orbit.r,active,canvas.clientWidth,canvas.clientHeight].join('|'):null;
      if(!paused||key!==renderKey||snap){
        cachedPlace=scene?.render(clock,dt,shot,orbit,active?Math.min(1,replyTime*4):0,!noMotion,snap||paused);
        renderKey=key;snap=false;
      }
      const place=cachedPlace;
      if(active&&(!place||place.visible)){
        if(reply.hidden)reply.hidden=false;
        reply.style.left=Math.max(8,Math.min(canvas.clientWidth-reply.offsetWidth-8,(place?.x??canvas.clientWidth*.46)+8))+'px';
        reply.style.top=Math.max(64,Math.min(canvas.clientHeight-reply.offsetHeight-24,(place?.y??canvas.clientHeight*.44)-reply.offsetHeight))+'px';
      }else if(!reply.hidden)reply.hidden=true;
      if(low){canvas.style.backgroundSize=free?Math.max(100,Math.min(200,shot.r/orbit.r*100))+'%':'cover';canvas.style.backgroundPosition=free?(50+Math.sin(orbit.az-shot.az)*20)+'% center':'center'}
    }
    requestAnimationFrame(frame);
  }
  labels();requestAnimationFrame(frame);
})();