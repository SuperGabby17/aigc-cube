// A press remembers the instance under the finger at touchdown, including moving traffic.
'use strict';
window.installActorHold=function(canvas,{pick,begin,enabled=()=>true}){
 let candidate=null,timer=0,lastConsumed=-Infinity;
 const down=new Set(),consumed=new Set();
 function cancel(){clearTimeout(timer);timer=0;candidate=null;}
 function clear(){cancel();down.clear();consumed.clear();lastConsumed=-Infinity;}
 function swallow(event){if(event.cancelable)event.preventDefault();event.stopImmediatePropagation();}
 function press(event){
  if(event.target!==canvas){cancel();return;}
  down.add(event.pointerId);
  // Both contacts remain disqualified until individually released.
  cancel();
  if(down.size!==1||event.button!==0||!event.isPrimary||!enabled())return;
  lastConsumed=-Infinity;
  const hit=pick(event.clientX,event.clientY,event.pointerType);
  if(!hit)return;
  const start={id:event.pointerId,x:event.clientX,y:event.clientY,tolerance:event.pointerType==='mouse'?5:9,hit};
  candidate=start;
  timer=setTimeout(()=>{
   timer=0;
   if(candidate!==start||down.size!==1||document.hidden||!enabled())return;
   candidate=null;
   if(begin(start.hit)!==false)consumed.add(start.id);
  },460);
 }
 function move(event){
  if(consumed.has(event.pointerId)){swallow(event);return;}
  const start=candidate;
  if(!start||start.id!==event.pointerId)return;
  if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>start.tolerance){cancel();return;}
  // The normal drag handler retains its original anchor until this becomes a drag.
  event.stopImmediatePropagation();
 }
 function release(event){
  const id=event.pointerId;
  down.delete(id);
  if(candidate?.id===id)cancel();
  if(consumed.delete(id)&&event.type==='pointerup'){
   lastConsumed=performance.now();swallow(event);
  }
 }
 const noClick=event=>{
  if(performance.now()-lastConsumed<650)swallow(event);
 };
 document.addEventListener('pointerdown',press,true);
 canvas.addEventListener('pointermove',move,true);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release,true);
 canvas.addEventListener('contextmenu',event=>{
  if(candidate||consumed.size||(event.pointerType&&event.pointerType!=='mouse'))event.preventDefault();
 },true);
 canvas.addEventListener('click',noClick,true);
 canvas.addEventListener('dblclick',noClick,true);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 canvas.style.webkitTouchCallout='none';
 return {cancel,blocked:id=>consumed.has(id)};
};
