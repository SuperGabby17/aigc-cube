// The frame player only loads when the browser prevents ordinary inline playback.

let mpegLibrary;
function loadMpegLibrary() {
  if (!mpegLibrary) mpegLibrary = new Promise((resolve,reject) => {
    const node = document.createElement('script');
    node.src = 'film/mpeg.min.js';
    node.onload = resolve;
    node.onerror = () => { mpegLibrary = null; reject(new Error('decoder unavailable')); };
    document.head.appendChild(node);
  });
  return mpegLibrary;
}
async function description(name, signal) {
  const response = await fetch('film/'+name+'.json', {signal});
  if (!response.ok) throw new Error('frame index unavailable');
  return response.json();
}
function getBytes(meta, signal, onError) {
  const bytes = new Uint8Array(meta.length);
  const stream = {bytes, received:0};
  (async () => {
    const response = await fetch('film/'+meta.url, {signal});
    if (!response.ok) throw new Error('media unavailable');
    if (!response.body || !response.body.getReader) {
      bytes.set(new Uint8Array(await response.arrayBuffer()));
      stream.received = bytes.length;
      return;
    }
    const reader=response.body.getReader();
    for (;;) {
      const part=await reader.read();
      if (part.done) break;
      bytes.set(part.value,stream.received);
      stream.received+=part.value.byteLength;
    }
    if (stream.received!==meta.length) throw new Error('incomplete media');
  })().catch(e=>{ if(!signal.aborted) onError(e); });
  return stream;
}
async function hardwareFrames(kind, tier, canvas, signal, onError) {
  if (!window.VideoDecoder || !window.EncodedVideoChunk) throw new Error('no native frame decoder');
  const meta=await description(kind+'-'+tier,signal);
  const config={codec:meta.codec,codedWidth:meta.width,codedHeight:meta.height,
    description:Uint8Array.from(atob(meta.description),c=>c.charCodeAt(0)),optimizeForLatency:true};
  if (!(await VideoDecoder.isConfigSupported(config)).supported) throw new Error('codec unavailable');
  if (signal.aborted) throw new Error('source changed');
  const samples=[];
  for (const [start,sizes] of meta.groups) {
    let pos=start;
    sizes.forEach((size,i)=>{samples.push([pos,size,i===0]);pos+=size;});
  }
  const context=canvas.getContext('2d',{alpha:false});
  if (!context) throw new Error('no drawing context');
  canvas.width=meta.width;canvas.height=meta.height;
  const stream=getBytes(meta,signal,onError), pending=new Map();
  let next=-1, wanted=0, shown=-1;
  const decoder=new VideoDecoder({output(frame){
    const index=Math.round(frame.timestamp*meta.fps/1e6);
    if (index<wanted || signal.aborted) frame.close();
    else {const old=pending.get(index);if(old) old.close();pending.set(index,frame);}
  },error(e){if(!signal.aborted)onError(e);}});
  const clear=()=>{pending.forEach(f=>f.close());pending.clear();};
  const dispose=()=>{clear();if(decoder.state!=='closed')decoder.close();};
  signal.addEventListener('abort',dispose,{once:true});
  return {mode:'decoded',fps:meta.fps,paint(t) {
    const frame=Math.min(samples.length-1,Math.floor(t*meta.fps));
    if(next<0 || frame<wanted || frame>next+meta.fps){
      if(decoder.state==='configured')decoder.reset();
      clear();decoder.configure(config);
      next=Math.floor(frame/meta.fps)*meta.fps;shown=-1;
    }
    wanted=frame;
    for(const [index,f] of pending) if(index<frame){f.close();pending.delete(index);}
    while(next<samples.length && next<=frame+8 && decoder.decodeQueueSize<9){
      const [offset,size,key]=samples[next];
      if(offset+size>stream.received)break;
      decoder.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(next*1e6/meta.fps),
        duration:Math.round(1e6/meta.fps),data:stream.bytes.subarray(offset,offset+size)}));
      next++;
      if(next===samples.length)decoder.flush().catch(e=>{if(e.name!=='AbortError'&&!signal.aborted)onError(e);});
    }
    if(shown===frame)return true;
    const found=pending.get(frame);
    if(!found)return false;
    context.drawImage(found,0,0);found.close();pending.delete(frame);shown=frame;
    return true;
  }};
}
async function compatibilityFrames(kind, canvas, signal, onError) {
  const [meta]=await Promise.all([description(kind+'-compat',signal),loadMpegLibrary()]);
  if(signal.aborted)throw new Error('source changed');
  const stream=getBytes(meta,signal,onError), renderer=new JSMpeg.Renderer.Canvas2D({canvas});
  let group=-1, offset=-1, decoder, present=false;
  return {mode:'compat',fps:meta.fps,paint(t){
    const frame=Math.min(Math.round(9.8*meta.fps)-1,Math.floor(t*meta.fps));
    const id=Math.floor(frame/meta.fps), sub=frame%meta.fps;
    const [start,length]=meta.groups[id];
    if(start+length>stream.received)return false;
    if(group!==id||sub<offset){
      decoder=new JSMpeg.Decoder.MPEG1Video({decodeFirstFrame:false,videoBufferSize:length+8});
      decoder.connect({resize(w,h){if(!renderer.imageData||canvas.width!==w||canvas.height!==h)renderer.resize(w,h);},
        render(y,cb,cr){if(present)renderer.render(y,cb,cr);}});
      decoder.write(0,stream.bytes.subarray(start,start+length));group=id;offset=-1;
    }
    while(offset<sub){present=offset+1===sub;if(!decoder.decode())throw new Error('incomplete frame');offset++;}
    return true;
  }};
}