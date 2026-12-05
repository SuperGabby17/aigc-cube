// Keep document fullscreen and launching from a home-screen icon distinct.
window.installCityFullscreen=(closePanels)=>{
 const button=document.getElementById('fullButton'),root=document.documentElement;
 const help=document.getElementById('screenHelp'),copy=document.getElementById('screenInstructions');
 const installed=matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
 const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const active=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
 const home=()=>installed.matches||navigator.standalone===true;
 function sync(){
  const pressed=active()||home(),label=active()?'退出全屏':home()?'已全屏观看':'全屏观看';
  button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(pressed));
  button.querySelector('use').setAttribute('href',pressed?'#shrink':'#full');
 }
 function explain(message){
  const inApp=/MicroMessenger|QQ\/|Weibo|BytedanceWebview|Aweme/i.test(navigator.userAgent);
  copy.textContent=message||(apple
   ?(inApp?'先用右上角菜单在 Safari 打开。':'')+'在 Safari 的分享菜单里选择「添加到主屏幕」。如果出现「作为网页 App 打开」，请开启它。以后从主屏幕图标进入，就能隐藏浏览器工具栏。'
   :(inApp?'先在手机浏览器中打开此页，再点全屏按钮。':'当前窗口限制了网页全屏。请在独立浏览器标签页中打开，再点全屏按钮。'));
  if(!help.open)help.showModal();
 }
 button.addEventListener('click',async()=>{
  closePanels();
  try{
   if(active()){
    const exit=document.exitFullscreen||document.webkitExitFullscreen;
    await exit.call(document);
   }else if(home()){
    explain('已从主屏幕以无浏览器工具栏的方式打开。使用系统的主屏幕手势即可离开。');
   }else if(typeof root.requestFullscreen==='function'&&document.fullscreenEnabled!==false){
    await root.requestFullscreen({navigationUI:'hide'});
   }else if(typeof root.webkitRequestFullscreen==='function'&&document.webkitFullscreenEnabled!==false){
    root.webkitRequestFullscreen();
   }else{
    explain();
   }
  }catch{explain();}
  sync();
 });
 document.getElementById('screenClose').onclick=()=>help.close();
 help.addEventListener('click',e=>{if(e.target===help){const r=help.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)help.close();}});
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync);
 document.addEventListener('webkitfullscreenerror',()=>explain());
 if(installed.addEventListener)installed.addEventListener('change',sync);
 else installed.addListener(sync);
 sync();
};
