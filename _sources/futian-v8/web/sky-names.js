// Use the four tour landmarks first. Wider views have room for nearby cultural and commercial landmarks.
window.makeSkyNames=({svg,landmarks,geo,far,layout,camera})=>{
 const ns='http://www.w3.org/2000/svg',vec=new THREE.Vector3(),all=[...geo.buildings,...far.buildings];
 const byId=new Map(all.map(b=>[b.id,b]));
 const byKey=new Map(landmarks.map(m=>[m.key,m]));
 const featured=['civic','pingan','rongchao','youth'].map(key=>{
  const a=byKey.get(key),id=(geo.landmarks[key]||far.landmarks[key]).id;
  const [x,z]=layout.localPoint(byId.get(id),a.x,a.z);
  return {id,name:a.label,x,z,y:a.y};
 });
 const secondary=[
  [geo.landmarks.museum.id,'当代艺术与城市规划馆'],
  ['way/183019558','中心书城'],
  ...FutianTowerGuide.filter(t=>t.key==='great'||t.key==='dabaihui').map(t=>[t.id,t.label])
 ];
 for(const [id,name] of secondary){
  const b=byId.get(id);if(!b)continue;
  const [x,z]=layout.center(b);featured.push({id,name,x,z,y:b.height});
 }
 let pending=false,visible=false,hideTimer=0,lastWidth=0,lastHeight=0;
 const make=(tag,attrs,parent=svg)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));parent.append(el);return el;};
 const project=(x,y,z,w,h)=>{layout.world(vec.set(x,y,z)).project(camera);return {x:(vec.x+1)*w/2,y:(1-vec.y)*h/2,depth:vec.z};};
 function rebuild(w,h){
  svg.replaceChildren();svg.setAttribute('viewBox','0 0 '+w+' '+h);
  const compact=w<630,font=compact?11:12,margin=6,gap=4,rowH=compact?21:24;
  const limit=compact?4:w<900?6:8;
  const ordered=featured.slice(0,limit).map(a=>({...a,...project(a.x,a.y,a.z,w,h)}))
   .filter(p=>p.depth>-1&&p.depth<1&&p.x>0&&p.x<w&&p.y>=0&&p.y<h).sort((a,b)=>a.x-b.x);
  const used=[],labels=[];const measure=document.createElement('canvas').getContext('2d');
  measure.font='550 '+font+'px "PingFang SC","Microsoft YaHei",sans-serif';
  // Keep names in staggered horizontal rows immediately above their roofs; favor nearby rows.
  const matte=compact?Math.max(0,(h-w/1.02)*.5):0;
  let order=0;
  for(const p of ordered){
   const name=p.name,width=Math.ceil(measure.measureText(name).width)+12;
   const start=Math.max(20,Math.min(h-84,p.y-23));
   const left=Math.max(margin,Math.min(w-margin-width,p.x-width/2));
   let box=null;
   const preferAbove=order++%2===0;
   for(let row=0;row<Math.ceil(h/rowH)&&!box;row++){
    const above=matte-24-row*rowH,below=h-matte+7+row*rowH;
    const choices=matte>=100?(preferAbove?[above,below]:[below,above]):row===0?[start]:[start-row*rowH,start+row*rowH];
    for(const top of choices){
     if(top<5||top>h-80)continue;
     if(!used.some(o=>left<o.x+o.w+gap&&left+width+gap>o.x&&top<o.y+o.h+3&&top+17+3>o.y)) {box={x:left,y:top,w:width,h:17};break;}
    }
   }
   if(!box)continue;
   used.push(box);labels.push({p,box,name});
  }
  for(const {p,box} of labels){
   const tx=Math.max(box.x+5,Math.min(box.x+box.w-5,p.x)),ty=box.y>p.y?box.y:box.y+box.h;
   make('path',{d:'M'+p.x+','+p.y+' L'+tx+','+ty});make('circle',{cx:p.x,cy:p.y,r:1.55});
  }
  for(const {p,box,name} of labels){
   const g=make('g',{'data-building':p.id,'aria-label':p.name});
   make('rect',{x:box.x,y:box.y,width:box.w,height:box.h,rx:3},g);
   const label=make('text',{x:box.x+box.w/2,y:box.y+12.3,'text-anchor':'middle'},g);label.style.fontSize=font+'px';label.textContent=name;
  }
  lastWidth=w;lastHeight=h;
 }
 function clear(){clearTimeout(hideTimer);pending=visible=false;svg.classList.remove('shown');svg.setAttribute('aria-hidden','true');}
 function request(){clear();pending=true;}
 function update(landed,w,h){
  if(!landed)return;
  if(!pending){if(visible&&(w!==lastWidth||h!==lastHeight))rebuild(w,h);return;}
  pending=false;visible=true;rebuild(w,h);svg.setAttribute('aria-hidden','false');svg.classList.add('shown');
  hideTimer=setTimeout(()=>{visible=false;svg.classList.remove('shown');svg.setAttribute('aria-hidden','true');},2000);
 }
 return {request,clear,update,get visible(){return visible;}};
};
