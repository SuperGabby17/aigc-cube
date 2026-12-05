(() => {
window.makeAccountFollow=(canvas,camera,scene,mesh,isOn)=>{
 const panel=document.getElementById('followPanel'),copy=document.getElementById('copyAccount'),status=document.getElementById('copyState'),hit=new THREE.Raycaster();
 const qr=panel.querySelector('#officialQr'),save=panel.querySelector('#saveQr'),name=panel.querySelector('#accountName');
 const filename=name.textContent+'-公众号二维码.png';
 const appleMobile=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const wechat=/MicroMessenger/i.test(navigator.userAgent);
 const holdHint='长按上方二维码，选择「保存图片」存入手机相册。';
 let shareFile;
 const show=()=>{
   if(!isOn()||panel.open)return;
   if(!qr.hasAttribute('src')){
     qr.src=window.LOCAL_TEXTURES?.['account.png']||'account.png';
     // Prepare the original file before the tap so iOS retains user activation.
     if(appleMobile&&!wechat&&navigator.canShare&&navigator.share){
       fetch(qr.src,{cache:'force-cache'}).then(async response=>{
         if(response.ok)shareFile=new File([await response.blob()],filename,{type:'image/png'});
       }).catch(()=>{ /* The image remains available for a native long press. */ });
     }
   }
   status.textContent='';
   panel.showModal();
 };
 document.getElementById('followClose').onclick=()=>panel.close();
 copy.onclick=async()=>{
   try{
     await navigator.clipboard.writeText(name.textContent);
   }catch{
     const range=document.createRange(),selection=window.getSelection();
     range.selectNodeContents(name);
     selection.removeAllRanges();
     selection.addRange(range);
     let copied=false;
     try{copied=document.execCommand('copy');}catch{}
     if(!copied){status.textContent='请长按上方已选中的公众号名称，选择「复制」。';return;}
     selection.removeAllRanges();
   }
   status.textContent='已复制「'+name.textContent+'」。';
 };
 save.onclick=async()=>{
   if(wechat){status.textContent=holdHint;return;}
   if(appleMobile){
     try{
       if(shareFile&&navigator.canShare({files:[shareFile]})){
         status.textContent='在系统菜单中选择「存储图像」。';
         await navigator.share({files:[shareFile]});
         return;
       }
     }catch(error){
       if(error.name==='AbortError'){status.textContent='已取消保存。';return;}
     }
     status.textContent=holdHint;
     return;
   }
   const download=document.createElement('a');
   if(!('download' in download)){status.textContent=holdHint;return;}
   download.href=qr.src;
   download.download=filename;
   download.hidden=true;
   panel.append(download);
   download.click();
   download.remove();
   status.textContent='已请求下载 PNG 原图，可在下载列表中查看。';
 };
 let start=null;canvas.addEventListener('pointerdown',e=>{if(e.isPrimary)start=[e.clientX,e.clientY];else start=null;});
 canvas.addEventListener('pointerup',e=>{if(!start)return;const [x,y]=start;start=null;if(!isOn()||!mesh.visible||Math.hypot(e.clientX-x,e.clientY-y)>7)return;
 const b=canvas.getBoundingClientRect();hit.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
 const first=hit.intersectObject(mesh)[0];if(!first)return;
 const solids=scene;const occ=hit.intersectObjects(solids.children,true).find(a=>a.object!==mesh&&a.object.isMesh&&a.object.visible&&!a.object.material?.transparent&&a.distance<first.distance-.8);
 if(!occ)show();});
 canvas.addEventListener('pointercancel',()=>start=null);
};
})();
