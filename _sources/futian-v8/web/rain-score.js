// Stream the supplied recording through the same master as the rain and city effects.
(() => {
 'use strict';
 const yieldTask=()=>globalThis.scheduler?.yield?.()||new Promise(done=>setTimeout(done,0));
 function makeMusic(ctx,master,onError){
  const player=new Audio();
  player.preload='none';player.loop=true;player.setAttribute('playsinline','');
  ctx.createMediaElementSource(player).connect(master);
  let wanted=false,attempt=0,reported=false,resumeAt=0;
  function report(){
   if(wanted&&!reported){reported=true;onError();}
  }
  player.addEventListener('error',report);
  player.addEventListener('loadedmetadata',()=>{
   if(resumeAt>0&&resumeAt<player.duration)player.currentTime=resumeAt;
   resumeAt=0;
  });
  function play(){
   if(document.hidden||wanted&&!player.paused&&!player.error)return;
   wanted=true;reported=false;
   const token=++attempt;
   if(!player.getAttribute('src')){
    const offline=window.FUTIAN_SCORE_SRC;
    player.src=(typeof offline==='function'?offline():offline)||'rain-on-the-roof.mp3';
   }else if(player.error){
    resumeAt=player.currentTime||0;player.load();
   }
   player.play()?.catch(error=>{
    if(token===attempt&&error.name!=='AbortError')report();
   });
  }
  function pause(){
   wanted=false;++attempt;player.pause();
  }
  return {play,pause};
 }
 // The diffuse street wash and the two curbside surfaces have independent
 // loop lengths. All three run on the audio clock, including at low frame rates.
 function makeRain(ctx,master){
  const rate=18000,air=ctx.createBiquadFilter(),field=ctx.createGain(),near=ctx.createGain();
  field.gain.value=.6;air.type='lowpass';air.Q.value=.66;air.frequency.value=6900;
  near.connect(air);air.connect(field).connect(master);
  let seed=0x32b9f1;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function loop(buffer,output,start=0){
   const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;
   src.loopStart=start;src.loopEnd=buffer.duration;
   src.connect(output);src.start(ctx.currentTime,start);
  }
  async function prepare(){
   const bed=ctx.createBuffer(2,Math.round(5.781*rate),rate),join=384;
   for(let ch=0;ch<2;ch++){
    const wave=bed.getChannelData(ch);let low=0,mid=0,rumble=0;
    for(let first=0;first<wave.length;first+=4096){
     const end=Math.min(wave.length,first+4096),phase=2*Math.PI*first/(wave.length-join);
     const breeze=.93+.1*Math.sin(phase+ch*.34)+.06*Math.sin(phase*3+.7+ch*.42);
     for(let i=first;i<end;i++){
      const grain=random()*2-1;
      low+=.077*(grain-low);mid+=.45*(grain-mid);rumble+=.019*(low-rumble);
      wave[i]=breeze*(.058*(mid-low)+.042*(low-rumble));
     }
     await yieldTask();
    }
    for(let i=0;i<join;i++){
     const end=wave.length-join+i,mix=i/(join-1);
     wave[end]+=(wave[i]-wave[end])*mix;
    }
   }
   loop(bed,air,join/rate);
   for(const [seconds,pan] of [[13.671,-.64],[19.293,.55]]){
    const buffer=ctx.createBuffer(1,Math.round(seconds*rate),rate),wave=buffer.getChannelData(0);
    let strikes=0;
    for(let t=random()*.4;t<seconds;t+=.035-.23*Math.log(Math.max(.001,random()))){
     // Most impacts are short, dark splashes; pooled water occasionally rings.
     const puddle=random()<.22, pitch=(puddle?630:1160)*(1+random()*.75);
     const release=(puddle?.016:.0045)*(1+random()*.9),fall=Math.exp(-1/(rate*release));
     const decay=Math.exp(-1/(rate*(puddle?.006:.009))),attack=1-Math.exp(-1/(rate*.0014));
     const gain=.038+.11*random()**2,steps=Math.ceil(6*release*rate),start=Math.round(t*rate);
     const echo=135+Math.floor(190*random()),step=2*Math.PI*pitch/rate;
     let ring=1,spray=1,on=0,phase=0,grain=0,last=0;
     for(let i=0;i<steps;i++){
      const white=random()*2-1;grain+=.56*(white-grain);last+=.16*(grain-last);
      on+=attack*(1-on);phase+=step*(1+.23*(1-ring));
      const hit=on*gain*((grain-last)*spray*(puddle?.53:1.85)+Math.sin(phase)*ring*(puddle?.64:.10));
      wave[(start+i)%wave.length]+=hit;
      wave[(start+i+echo)%wave.length]+=.115*hit;
      ring*=fall;spray*=decay;
     }
     if(++strikes%7===0)await yieldTask();
    }
    const side=ctx.createStereoPanner?.()||ctx.createGain();if(side.pan)side.pan.value=pan;
    side.connect(near);loop(buffer,side);
   }
  }
  // Keep gain and filter changes continuous, even when crossing the door quickly.
  let prevShield=-1,prevHeight=-1,prevNight=null;
  function perspective(depth,height,night){
   const x=Math.min(1,Math.max(0,depth/12)),shield=x*x*(3-2*x);
   const distance=Math.min(1,Math.max(0,(height-5)/67));
   if(Math.abs(shield-prevShield)<.015&&Math.abs(distance-prevHeight)<.025&&prevNight===night)return;
   const now=ctx.currentTime;
   field.gain.setTargetAtTime(night?.6*(1-.87*shield):0,now,.25);
   near.gain.setTargetAtTime((1-.95*shield)*(1-.95*distance),now,.17);
   air.frequency.setTargetAtTime(6900-5550*shield-700*distance,now,.21);
   prevShield=shield;prevHeight=distance;prevNight=night;
  }
  return {ready:prepare(),perspective};
 }
 window.FutianRainScore={makeMusic,makeRain};
})();
