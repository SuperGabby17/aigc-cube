(() => {
  'use strict';
  const shots=[
    {name:'双翼机全景',key:'formation',len:7,az:1.12,el:.24,r:9.3,pad:.44},
    {name:'机长就位',key:'pilot',len:6,az:1.25,el:-.025,r:1.96,pad:.21},
    {name:'机翼上的单车',key:'bike',len:6,az:1.26,el:.04,r:3.65,pad:.15},
    {name:'小狗开讲',key:'dog',len:7,az:.97,el:.10,r:2.18,pad:.42},
    {name:'空中叠罗汉',key:'stack',len:7,az:1.57,el:.07,r:4.85,pad:.10},
    {name:'数一圈糖果',key:'candy',len:9,az:1.02,el:.22,r:4.7,pad:.30},
    {name:'顺风返航',key:'formation',len:6,az:2.42,el:.31,r:9.45,pad:.44}
  ];
  const $=id=>document.getElementById(id),canvas=$('sky'),reply=$('reply'),sheet=$('sheet');
  const lines=[
    {text:'AIGC先锋学会，把真实设计项目搬进课堂。',file:'voices/1.mp3?v=classroom',hold:5.7},
    {text:'跟着一线设计师玩转AI，让草图变身效果图，让画面动起来。',file:'voices/2.mp3?v=classroom',hold:7.4}
  ];
  const noMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene=null,low=false;
  const voice=new Audio();voice.preload='none';
  let voiceToken=0,voiceBusy=false,manualWhilePaused=false;
  function stopVoice(){
    voiceToken++;voiceBusy=false;voice.onended=voice.onerror=null;voice.pause();
    if('speechSynthesis' in window)speechSynthesis.cancel();
  }
  function speak(i,resume=false){
    stopVoice();
    const token=voiceToken;
    const finished=()=>{if(token===voiceToken)voiceBusy=false};
    voiceBusy=true;
    voice.onended=finished;
    voice.onerror=finished;
    if(!resume||voice.getAttribute('src')!==lines[i].file)voice.src=lines[i].file;
    voice.play().catch(()=>{
      if(token!==voiceToken)return;
      if(!('speechSynthesis' in window)){finished();return}
      const speech=new SpeechSynthesisUtterance(lines[i].text);
      speech.lang='zh-CN';speech.pitch=1.25;speech.onend=speech.onerror=finished;
      voiceBusy=true;speechSynthesis.speak(speech);
    });
  }
  let index=0,time=0,clock=0,paused=noMotion,free=false,audio=false,phrase=-1,replyTime=0,nextCall=Infinity;
  let orbit={az:shots[0].az,el:shots[0].el,r:shots[0].r},snap=true,oldTime=0,renderKey=null,cachedPlace=null;
  function flat(){low=true;scene=null;canvas.style.backgroundSize='cover';canvas.style.backgroundPosition='center';showStill()}
  function showStill(){if(low)canvas.style.backgroundImage='url("stills/'+(index+1)+'.webp")'}
  try{scene=buildFlight(canvas)}catch{flat()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();flat()});
  canvas.addEventListener('webglcontextrestored',()=>{try{scene=buildFlight(canvas);low=false;canvas.style.backgroundImage='';snap=true}catch{flat()}});
  $('intro').hidden=true;
  const list=$('shotList');
  shots.forEach((shot,i)=>{
    const go=()=>{if(sheet.open)sheet.close();goTo(i)};
    const row=document.createElement('button');row.textContent=String(i+1).padStart(2,'0')+'　'+shot.name;row.onclick=go;list.append(row);
  });
  function labels(){
    $('orbit').textContent=free?'导演镜头':'自由环绕';$('orbit').setAttribute('aria-pressed',String(free));
    $('play').textContent=paused?'继续播放':'暂停播放';
    Array.from(list.children).forEach((button,i)=>button.setAttribute('aria-current',String(i===index)));
    showStill();
  }
  function goTo(i){
    stopVoice();phrase=-1;manualWhilePaused=false;
    index=i;time=0;free=false;replyTime=0;nextCall=(shots[i].key==='dog'||shots[i].key==='candy')?.8:Infinity;
    if(noMotion||paused)snap=true;
    const sh=shots[i];orbit={az:sh.az,el:sh.el,r:sh.r};labels();
  }
  function showLine(i){
    phrase=i;replyTime=lines[i].hold;nextCall=Infinity;
    $('words').textContent=lines[i].text;
    if(audio)speak(i);
  }
  function updateDialogue(dt){
    if(phrase<0){
      if(!paused&&time>=nextCall)showLine(0);
      return;
    }
    if(paused&&!manualWhilePaused)return;
    replyTime=Math.max(0,replyTime-dt);
    if(replyTime>0||voiceBusy)return;
    if(phrase+1<lines.length){showLine(phrase+1);return}
    stopVoice();phrase=-1;manualWhilePaused=false;nextCall=free?time+3:Infinity;
  }
  function ask(){
    if(sheet.open)sheet.close();
    goTo(3);manualWhilePaused=paused;showLine(0);
  }
  function syncVoice(){
    if(!audio||phrase<0)return;
    if(document.hidden||sheet.open||(paused&&!manualWhilePaused))stopVoice();
    else if(!voiceBusy&&!voice.ended)speak(phrase,true);
  }
  const togglePlay=()=>{paused=!paused;manualWhilePaused=false;syncVoice();labels()};
  function toggleOrbit(){free=!free;nextCall=free?time+1:Infinity;labels()}
  $('ask').onclick=$('puzzleAsk').onclick=ask;$('play').onclick=()=>{togglePlay();sheet.close()};
  $('orbit').onclick=()=>{toggleOrbit();sheet.close()};
  $('sound').onclick=()=>{
    audio=!audio;$('sound').setAttribute('aria-pressed',String(audio));$('sound').setAttribute('aria-label',audio?'关闭声音':'开启声音');
    $('soundWave').setAttribute('d',audio?'M16 8q4 4 0 8m3-11q7 7 0 14':'m17 9 5 6m0-6-5 6');
    if(!audio){stopVoice();return}
    if(phrase<0){ask();return}
    manualWhilePaused=paused;replyTime=lines[phrase].hold;speak(phrase);
  };
  function openSheet(which){
    $('puzzle').hidden=which!=='puzzle';list.hidden=which!=='shots';$('menuActions').hidden=which!=='shots';
    $('sheetTitle').textContent=which==='shots'?'播放选项':'机上的糖果题';
    if(!sheet.open){if(typeof sheet.showModal==='function')sheet.showModal();else sheet.setAttribute('open','')}
    syncVoice();
  }
  sheet.addEventListener('close',syncVoice);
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
  document.addEventListener('visibilitychange',()=>{oldTime=0;syncVoice()});
  function frame(now){
    const elapsed=oldTime?(now-oldTime)/1000:0;oldTime=now;
    const dt=Math.min(.085,elapsed);
    if(!sheet.open&&!document.hidden){
      if(!paused){
        clock+=dt;time+=dt;
      }
      updateDialogue(elapsed);
      if(!paused&&!free&&phrase<0&&time>=shots[index].len)goTo((index+1)%shots.length);
      const shot=shots[index];
      if(!free){orbit.az=shot.az+(noMotion?0:.085*Math.sin(time*.28));orbit.el=shot.el;orbit.r=shot.r}
      const active=phrase>=0;
      const key=paused?[index,orbit.az,orbit.el,orbit.r,active,canvas.clientWidth,canvas.clientHeight].join('|'):null;
      if(!paused||key!==renderKey||snap){
        const speaking=voiceBusy?1:Math.min(1,replyTime*4);
        cachedPlace=scene?.render(clock,dt,shot,orbit,active?speaking:0,!noMotion,snap||paused);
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
