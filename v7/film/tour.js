(() => {
  'use strict';
  const scene=document.querySelector('main'), poster=document.getElementById('poster');
  const canvas=document.getElementById('frames'), target=document.getElementById('screen');
  const shade=document.getElementById('shade'), close=document.getElementById('close');
  const orientation=matchMedia('(orientation: portrait)');
  const touch=navigator.maxTouchPoints>0 || matchMedia('(pointer: coarse)').matches;
  const tracks=JSON.parse(document.getElementById('tracks').textContent);
  const duration=9.8;
  let player=null, paused=false, frameLibrary=null;
  function loadFramePlayer() {
    if(!frameLibrary)frameLibrary=new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='film/frames.js';
      script.onload=resolve;script.onerror=()=>{frameLibrary=null;reject(new Error('frame player unavailable'));};
      document.head.appendChild(script);
    });
    return frameLibrary;
  }
  function quality() {
    const net=navigator.connection;
    if(net && (net.saveData || /2g/.test(net.effectiveType)))return 'low';
    if(net && net.effectiveType==='3g' && net.downlink>0 && net.downlink<1.9)return 'low';
    // Prefer a measurement from this host over an old radio-network estimate.
    const nav=performance.getEntriesByType('navigation')[0];
    let mbps=net && net.downlink;
    if(nav && nav.transferSize>18000 && nav.responseEnd>nav.responseStart){
      mbps=8*nav.transferSize/Math.max(30,nav.responseEnd-nav.responseStart)/1000;
    }
    if(mbps>0 && mbps<1.45)return 'low';
    if((mbps>0 && mbps<4.8) || (net && net.effectiveType==='3g'))return 'mid';
    return 'hd';
  }
  function active(){return !paused && !document.hidden;}
  function createPlayer(kind,startTime) {
    const packed=Uint8Array.from(atob(tracks[kind]),c=>c.charCodeAt(0));
    const view=new DataView(packed.buffer), points=[];
    for(let i=0;i<packed.length;){
      const n=packed[i++],polygon=[];
      for(let j=0;j<n;j++,i+=4)polygon.push([view.getUint16(i,true)/100,view.getUint16(i+2,true)/100]);
      points.push(polygon);
    }
    const ratio=kind==='p'?.5:16/9;
    const requested=quality();
    let at=startTime, disposed=false, video=null, requestToken=0, controller=null, loader=null;
    let callback=0, timer=0, frameTick=0, previous=0, waitingFor=null, retry=0;
    let lastProgress=performance.now(), lastFrame=-1, lastVideoTime=-1, mode='', source='';
    let viewW,viewH,imageW,imageH,originX,originY;
    function size(){
      viewW=scene.clientWidth;viewH=scene.clientHeight;
      imageH=Math.max(viewH,viewW/ratio);imageW=imageH*ratio;
      originX=(viewW-imageW)/2;originY=(viewH-imageH)/2;
      lastFrame=-1;position(poster.hidden?at:0);
    }
    function position(time){
      const index=Math.min(points.length-1,Math.max(0,Math.round(time*50)));
      if(index===lastFrame)return;
      lastFrame=index;
      const polygon=points[index];
      if(!polygon.length){target.hidden=true;return;}
      let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
      for(const [x,y] of polygon){
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      left=originX+left*imageW/100;right=originX+right*imageW/100;
      top=originY+top*imageH/100;bottom=originY+bottom*imageH/100;
      left=Math.max(0,left);right=Math.min(viewW,right);top=Math.max(0,top);bottom=Math.min(viewH,bottom);
      if(left>=right || top>=bottom){target.hidden=true;return;}
      const w=Math.min(viewW,Math.max(touch?44:1,right-left)),h=Math.min(viewH,Math.max(touch?44:1,bottom-top));
      const x=Math.max(0,Math.min(viewW-w,(left+right-w)/2)),y=Math.max(0,Math.min(viewH-h,(top+bottom-h)/2));
      target.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)';
      target.style.width=w.toFixed(1)+'px';target.style.height=h.toFixed(1)+'px';
      // Keep partially occluded façades precise without shrinking a small touch target.
      target.style.clipPath=w>right-left+.5 || h>bottom-top+.5 ? 'none' : 'polygon('+polygon.map(p=>
        ((originX+p[0]*imageW/100-x)*100/w).toFixed(1)+'% '+((originY+p[1]*imageH/100-y)*100/h).toFixed(1)+'%').join(',')+')';
      target.hidden=false;
    }
    function cleanNative(){
      clearInterval(timer);timer=0;
      if(!video)return;
      const old=video;video=null;
      if(callback && old.cancelVideoFrameCallback)old.cancelVideoFrameCallback(callback);
      callback=0;old.pause();old.removeAttribute('src');old.load();old.remove();
    }
    function stopTicks(){cancelAnimationFrame(frameTick);frameTick=0;previous=0;}
    function switchMode(value){mode=value;scene.dataset.mode=value;}
    const usable=()=>!disposed&&active();
    function nativePaint(time) {
      if(!video || !usable() || video.seeking || video.readyState<2 || time===lastVideoTime)return;
      lastVideoTime=time;at=time%duration;lastProgress=performance.now();
      poster.hidden=true;canvas.hidden=true;position(at);
    }
    function listenFrame(){
      if(!video || !usable() || callback || !video.requestVideoFrameCallback)return;
      callback=video.requestVideoFrameCallback((_,meta)=>{callback=0;nativePaint(meta.mediaTime);listenFrame();});
    }
    function requestPlay(){
      if(!video || !usable())return;
      const ref=video;
      const promise=ref.play();
      if(promise && promise.catch)promise.catch(e=>{
        if(ref===video && usable() && e.name!=='AbortError'){
          if(e.name==='NotAllowedError')startFallback(false);
          else lowerSource();
        }
      });
      listenFrame();
    }
    function lowerSource(){
      if(disposed || !video)return;
      if(source==='auto')openNative(requested==='low'?'low':'mid');
      else if(source!=='low')openNative('low');
      else startFallback(false);
    }
    function openNative(tier){
      cleanNative();stopTicks();lastVideoTime=-1;lastProgress=performance.now();
      const node=document.createElement('video');
      node.loop=true;node.autoplay=false;node.muted=true;node.defaultMuted=true;node.playsInline=true;
      node.setAttribute('muted','');node.setAttribute('playsinline','');node.setAttribute('webkit-playsinline','');node.setAttribute('x5-playsinline','');
      node.setAttribute('aria-label','广州雨夜街口漫游');node.preload='auto';video=node;
      const hls=node.canPlayType('application/vnd.apple.mpegurl');
      source=tier==='preferred'?(requested!=='low' && hls && (kind==='p'||touch)?'auto':requested):tier;
      node.addEventListener('error',()=>{if(video===node)lowerSource();});
      const resumeAt=at;
      node.addEventListener('loadedmetadata',()=>{
        if(video===node && resumeAt>.07){try{node.currentTime=Math.min(resumeAt,duration-.04);}catch(_){}}
      },{once:true});
      node.src='film/'+kind+(source==='auto'?'.m3u8':source==='low'?'-start.mp4':'-start-'+source+'.mp4');
      scene.insertBefore(node,canvas);switchMode('video');scene.dataset.source=source;
      timer=setInterval(()=>{
        if(!usable()||video!==node)return;
        // Browsers without frame callbacks still use their native decoder.
        if(!node.requestVideoFrameCallback)nativePaint(node.currentTime);
        if(performance.now()-lastProgress>(source==='low'?7500:5200))lowerSource();
      },node.requestVideoFrameCallback?450:32);
      requestPlay();
    }
    function nextTick(){
      if(!frameTick && loader && usable())frameTick=requestAnimationFrame(tick);
    }
    function tick(now){
      frameTick=0;if(!loader || !usable())return;
      const dt=previous?Math.min((now-previous)/1000,.12):0;previous=now;
      const next=waitingFor===null?(at+dt)%duration:waitingFor;
      try{
        if(loader.paint(next)){
          at=next;waitingFor=null;lastProgress=now;
          canvas.hidden=false;poster.hidden=true;
          position(Math.floor(at*loader.fps)/loader.fps);
        }else{
          waitingFor=next;
          if(mode==='decoded'&&now-lastProgress>6000){startFallback(true);return;}
        }
      }catch(_){recover();return;}
      nextTick();
    }
    function recover(){
      if(disposed)return;
      if(mode!=='compat'){startFallback(true);return;}
      stopTicks();loader=null;clearTimeout(retry);
      retry=setTimeout(()=>{if(!disposed)startFallback(true);},1800);
    }
    async function startFallback(compat){
      const token=++requestToken;
      if(video && video.readyState>=2 && poster.hidden){
        try{
          canvas.width=video.videoWidth;canvas.height=video.videoHeight;
          canvas.getContext('2d',{alpha:false}).drawImage(video,0,0);
          canvas.hidden=false;
        }catch(_) {poster.hidden=false;position(0);}
      }
      cleanNative();stopTicks();clearTimeout(retry);
      if(controller)controller.abort();
      controller=new AbortController();const signal=controller.signal;
      loader=null;waitingFor=null;switchMode(compat?'compat':'decoded');
      const failed=()=>{if(!disposed && token===requestToken)recover();};
      try{
        await loadFramePlayer();
        if(disposed || token!==requestToken)return;
        // These frames use the same H.264 images as the native video.
        const result=compat?await compatibilityFrames(kind,canvas,signal,failed):
          await hardwareFrames(kind,requested,canvas,signal,failed);
        if(signal.aborted || disposed || token!==requestToken)return;
        loader=result;lastProgress=performance.now();nextTick();
      }catch(_){failed();}
    }
    function pause(){
      stopTicks();
      if(video){
        if(callback && video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(callback);
        callback=0;video.pause();
      }
    }
    function play(){previous=0;lastProgress=performance.now();if(video)requestPlay();else nextTick();}
    function dispose(){
      disposed=true;requestToken++;clearTimeout(retry);stopTicks();if(controller)controller.abort();
      cleanNative();loader=null;
    }
    poster.hidden=false;canvas.hidden=true;size();openNative('preferred');
    return {kind,size,play,pause,dispose,time:()=>at};
  }
  function resize() {
    const kind=orientation.matches?'p':'w';
    if(player && player.kind===kind){player.size();return;}
    const t=player?player.time():0;
    if(player)player.dispose();
    player=createPlayer(kind,t);
  }
  function dismiss(){
    if(!paused)return;
    paused=false;shade.hidden=true;target.focus({preventScroll:true});player.play();
  }
  target.onclick=()=>{paused=true;player.pause();shade.hidden=false;close.focus();};
  close.onclick=dismiss;shade.onclick=e=>{if(e.target===shade)dismiss();};
  window.addEventListener('keydown',e=>{
    if(paused&&e.key==='Escape'){e.preventDefault();dismiss();}
    if(paused&&e.key==='Tab'){e.preventDefault();close.focus();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)player.pause();else if(!paused)player.play();});
  document.addEventListener('WeixinJSBridgeReady',()=>{if(!paused)player.play();});
  window.addEventListener('pageshow',()=>{if(!paused && player)player.play();});
  window.addEventListener('resize',resize);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(scene);
  resize();
})();