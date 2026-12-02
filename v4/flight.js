(() => {
  'use strict';
  const shots=[
    {name:'双翼机全景',key:'formation',len:7,az:1.12,el:.24,r:9.3,pad:.44},
    {name:'机长就位',key:'pilot',len:6,az:1.25,el:-.025,r:1.96,pad:.21},
    {name:'机翼上的单车',key:'bike',len:6,az:1.26,el:.04,r:3.65,pad:.15},
    {name:'小狗的托盘',key:'dog',az:1.22,el:.16,r:4.5,pad:1.0},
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
  let voiceToken=0,voiceBusy=false;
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
  const trayShot=shots.findIndex(shot=>shot.key==='dog');
  const targets=[$('bear'),$('king')],progress=[0,0],pending=[];
  let landing=-1,landed=0;
  let index=trayShot,time=0,clock=0,paused=noMotion,free=false,audio=false,phrase=-1,replyTime=0;
  let orbit={...shots[index]},snap=true,oldTime=0,renderKey=null,cachedPlace=null;
  const sprites=targets.map(button=>{
    const img=document.createElement('img');img.alt='';img.className='flat-toy';img.hidden=true;
    $('toys').insertBefore(img,button);return img;
  });
  function flat(){low=true;scene=null;cachedPlace=null;snap=true;showStill()}
  function showStill(){
    if(!low)return;
    canvas.style.backgroundRepeat='no-repeat';canvas.style.backgroundPosition='center';
    if(index!==trayShot){
      canvas.style.backgroundSize='cover';canvas.style.backgroundImage='url("stills/'+(index+1)+'.webp?v=elbow-2")';
      sprites.forEach(img=>img.hidden=true);
    }
  }
  function flatTray(){
    const w=canvas.clientWidth,h=canvas.clientHeight,layout=trayStills[w>h?'wide':'tall'];
    const scale=Math.min(Math.max(w/layout.w,h/layout.h),1.18*Math.min(w/layout.w,h/layout.h));
    const x0=(w-layout.w*scale)/2,y0=(h-layout.h*scale)/2;
    canvas.style.backgroundImage='url("stills/tray-'+layout.name+'.webp?v=elbow-2")';
    canvas.style.backgroundSize=layout.w*scale+'px '+layout.h*scale+'px';
    const hits=layout.toys.map(({air,base,stack,image},i)=>{
      const p=progress[i],e=p*p*(3-2*p),raise=i===1?progress[0]*progress[0]*(3-2*progress[0]):0;
      const point=air.map((value,k)=>value*(1-e)+(base[k]*(1-raise)+stack[k]*raise)*e);
      const hop=Math.sin(p*Math.PI)+(i===1&&p===1?Math.sin(progress[0]*Math.PI):0);
      const x=x0+point[0]*scale,y=y0+(point[1]-.28*air[2]*hop)*scale-
        (noMotion?0:Math.sin(clock*2.4+i*2.2)*air[2]*.06*(1-e)*scale);
      const size=point[2]*scale,img=sprites[i];
      if(img.getAttribute('src')!==image)img.src=image;
      img.hidden=false;img.style.left=x+'px';img.style.top=y+'px';img.style.width=(size*1.5)+'px';
      return {x,y,size,visible:true};
    });
    return {x:x0+layout.dog[0]*scale,y:y0+layout.dog[1]*scale,visible:true,hits};
  }
  try{scene=buildFlight(canvas)}catch{flat()}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();flat()});
  canvas.addEventListener('webglcontextrestored',()=>{try{scene=buildFlight(canvas);low=false;sprites.forEach(img=>img.hidden=true);canvas.style.backgroundImage='';snap=true}catch{flat()}});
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
    stopVoice();phrase=-1;
    index=i;time=0;free=false;replyTime=0;
    if(noMotion||paused||i===trayShot)snap=true;
    const sh=shots[i];orbit={az:sh.az,el:sh.el,r:sh.r};labels();
  }
  function showLine(i){
    phrase=i;replyTime=lines[i].hold;
    $('words').textContent=lines[i].text;
    if(audio)speak(i);
  }
  function updateDialogue(dt){
    if(phrase<0)return;
    replyTime=Math.max(0,replyTime-dt);
    if(replyTime>0||voiceBusy)return;
    stopVoice();phrase=-1;
  }
  function restart(){
    pending.length=0;landing=-1;landed=0;progress.fill(0);goTo(trayShot);
    $('words').textContent='';reply.hidden=true;
  }
  targets.forEach((button,i)=>button.onclick=()=>{
    if(index!==trayShot||button.disabled||progress[i]||landing===i||pending.includes(i))return;
    pending.push(i);button.disabled=true;
  });
  function updateTray(dt){
    if(index!==trayShot)return;
    if(landing<0&&phrase<0&&pending.length)landing=pending.shift();
    if(landing<0)return;
    progress[landing]=noMotion?1:Math.min(1,progress[landing]+dt/.80);
    if(progress[landing]===1){landing=-1;showLine(landed++);}
  }
  function placeButtons(hits){
    targets.forEach((button,i)=>{
      const hit=hits?.[i];
      button.hidden=index!==trayShot||progress[i]===1||!hit?.visible;
      button.disabled=progress[i]>0||landing===i||pending.includes(i);
      if(button.hidden)return;
      button.style.left=hit.x+'px';button.style.top=hit.y+'px';
      button.style.width=button.style.height=Math.max(44,hit.size*1.1)+'px';
    });
  }
  function syncVoice(){
    if(!audio||phrase<0)return;
    if(document.hidden||sheet.open)stopVoice();
    else if(!voiceBusy&&!voice.ended)speak(phrase,true);
  }
  const togglePlay=()=>{paused=!paused;labels()};
  function toggleOrbit(){free=!free;labels()}
  $('replay').onclick=restart;$('puzzleAsk').onclick=()=>{sheet.close();goTo(trayShot)};
  $('play').onclick=()=>{togglePlay();sheet.close()};
  $('orbit').onclick=()=>{toggleOrbit();sheet.close()};
  $('sound').onclick=()=>{
    audio=!audio;$('sound').setAttribute('aria-pressed',String(audio));$('sound').setAttribute('aria-label',audio?'关闭声音':'开启声音');
    $('soundWave').setAttribute('d',audio?'M16 8q4 4 0 8m3-11q7 7 0 14':'m17 9 5 6m0-6-5 6');
    if(!audio){stopVoice();return}
    if(phrase>=0){replyTime=lines[phrase].hold;speak(phrase)}
    else{
      // Unlock this audio element on the tap before a later animated landing.
      voice.src='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgAAAAAAAAAAAAAAA==';
      voice.play().catch(()=>{});
    }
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
  function manual(){if(!free){free=true;labels()}}
  canvas.onpointerdown=e=>{if(e.button!==0||sheet.open)return;if(!pointers.size){moved=false;hadTwo=false}canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY});if(pointers.size>1)hadTwo=true};
  canvas.onpointermove=e=>{
    const p=pointers.get(e.pointerId);if(!p)return;const before=pointers.size===2?gap():0,dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(!moved&&Math.hypot(p.x-p.sx,p.y-p.sy)<4&&!hadTwo)return;moved=true;manual();
    if(before){orbit.r=Math.max(1.25,Math.min(16,orbit.r*before/gap()))}else if(pointers.size===1){
      orbit.az-=dx*.008;orbit.el=Math.max(-.65,Math.min(1.25,orbit.el+dy*.007));
    }
  };
  function end(e){pointers.delete(e.pointerId)}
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
      updateTray(elapsed);
      if(index!==trayShot&&!paused&&!free&&time>=shots[index].len)goTo((index+1)%shots.length);
      const shot=shots[index];
      if(!free){orbit.az=shot.az+(noMotion?0:.085*Math.sin(time*.28));orbit.el=shot.el;orbit.r=shot.r}
      const active=phrase>=0;
      const key=paused?[index,orbit.az,orbit.el,orbit.r,active,...progress,canvas.clientWidth,canvas.clientHeight].join('|'):null;
      if(!paused||key!==renderKey||snap){
        const speaking=voiceBusy?1:Math.min(1,replyTime*4);
        cachedPlace=scene?.render(clock,dt,shot,orbit,active?speaking:0,!noMotion,snap||paused,progress);
        renderKey=key;snap=false;
      }
      const place=low&&index===trayShot?flatTray():cachedPlace;
      placeButtons(place?.hits);
      if(active&&(!place||place.visible)){
        if(reply.hidden)reply.hidden=false;
        reply.style.left=Math.max(8,Math.min(canvas.clientWidth-reply.offsetWidth-8,(place?.x??canvas.clientWidth*.46)+8))+'px';
        reply.style.top=Math.max(64,Math.min(canvas.clientHeight-reply.offsetHeight-12,(place?.y??canvas.clientHeight*.60)+12))+'px';
      }else if(!reply.hidden)reply.hidden=true;
      if(low&&index!==trayShot){canvas.style.backgroundSize=free?Math.max(100,Math.min(200,shot.r/orbit.r*100))+'%':'cover';canvas.style.backgroundPosition=free?(50+Math.sin(orbit.az-shot.az)*20)+'% center':'center'}
    }
    requestAnimationFrame(frame);
  }
  labels();requestAnimationFrame(frame);
})();
