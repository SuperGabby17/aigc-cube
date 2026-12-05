// Relative pose only. No compass calibration or geographical north is required.
window.makeHandheldLook=function(onMode){
 const T=THREE,rad=Math.PI/180;
 const screenZ=new T.Vector3(0,0,1),mount=new T.Quaternion(-Math.SQRT1_2,0,0,Math.SQRT1_2);
 const rotation=new T.Quaternion(),roll=new T.Quaternion(),inverse=new T.Quaternion(),euler=new T.Euler();
 const aim=new T.Vector3(),grip=new T.Vector3();
 let state='off',run=0,granted=false,calibrated=false,haveReading=false,pending=false,timer=0;
 let a=0,b=0,g=0,baseYaw=0,basePitch=0,neutralYaw=0,screenAngle=0,entryYaw=null,resetPending=false;
 const touchDevice=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
 function mode(next){
  if(state!==next){state=next;onMode(next);}
 }
 function receive(event){
  if(!Number.isFinite(event.alpha)||!Number.isFinite(event.beta)||!Number.isFinite(event.gamma))return;
  a=event.alpha*rad;b=event.beta*rad;g=event.gamma*rad;
  haveReading=pending=true;clearTimeout(timer);
 }
 function unlisten(){
  window.removeEventListener('deviceorientation',receive);
  clearTimeout(timer);haveReading=pending=calibrated=false;
 }
 function listen(){
  unlisten();
  if(document.hidden||!granted)return;
  window.addEventListener('deviceorientation',receive,{passive:true});
  timer=setTimeout(()=>{if(!haveReading){unlisten();mode('fallback');}},3500);
 }
 function stop(){
  run++;granted=false;entryYaw=null;resetPending=false;unlisten();mode('off');
 }
 function manual(){
  if(!touchDevice)return;
  ++run;unlisten();resetPending=false;mode('manual');
 }
 async function start(){
  if(!touchDevice||state==='active'||state==='waiting')return;
  const sequence=++run,api=window.DeviceOrientationEvent;
  if(!window.isSecureContext||!api){mode('fallback');return;}
  entryYaw=null;
  mode('waiting');
  try{
   if(!granted&&typeof api.requestPermission==='function'&&(await api.requestPermission())!=='granted'){
    if(sequence===run)mode('fallback');return;
   }
   if(sequence!==run)return;
   granted=true;listen();
  }catch{if(sequence===run)mode('fallback');}
 }
 function update(rig,canLook){
  if(!canLook){calibrated=false;return;}
  if(state==='off')return;
  entryYaw??=rig.yaw;
  if(!haveReading||(!pending&&calibrated))return;
  pending=false;
  const angle=window.screen.orientation?.angle??window.orientation??0;
  if(angle!==screenAngle){calibrated=false;screenAngle=angle;}
  euler.set(b,a,-g,'YXZ');
  rotation.setFromEuler(euler).multiply(mount).multiply(roll.setFromAxisAngle(screenZ,-angle*rad));
  if(!calibrated){
   // Take the direction at the initial grip as level, including a nearly flat phone.
   aim.set(0,0,-1).applyQuaternion(rotation);
   if(Math.hypot(aim.x,aim.z)<.18)aim.set(0,1,0).applyQuaternion(rotation);
   aim.y=0;aim.normalize();neutralYaw=Math.atan2(-aim.x,-aim.z);
   grip.copy(aim).applyQuaternion(inverse.copy(rotation).invert());
   baseYaw=resetPending?entryYaw:rig.yaw;basePitch=resetPending?0:rig.pitch;
   resetPending=false;calibrated=true;mode('active');
  }
  aim.copy(grip).applyQuaternion(rotation);
  const yaw=Math.atan2(-aim.x,-aim.z),pitch=Math.asin(T.MathUtils.clamp(aim.y,-1,1));
  rig.aimWalk(baseYaw+yaw-neutralYaw,basePitch+pitch);
 }
 const reorient=()=>{calibrated=false;pending=haveReading;};
 function recenter(rig){
  if(state==='off'||entryYaw===null)return false;
  if(state==='active'){
   resetPending=true;reorient();return true;
  }
  if(!rig)return false;
  rig.aimWalk(entryYaw,0);return true;
 }
 window.screen.orientation?.addEventListener?.('change',reorient);
 window.addEventListener('orientationchange',reorient);
 function resume(){
  if(granted&&(state==='active'||state==='waiting'))listen();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)unlisten();else resume();});
 window.addEventListener('blur',unlisten);
 window.addEventListener('focus',resume);
 return {start,stop,manual,update,recenter,get active(){return state==='active';},get state(){return state;}};
};
