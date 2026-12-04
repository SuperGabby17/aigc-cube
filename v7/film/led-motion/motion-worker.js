/* The old mobile browser path decodes only the frame requested by the screen. */
importScripts('../mpeg.min.js');
let groups,renderer,decoder,group=-1,offset=-1,display=false,canvas,rgba,headless;
let nativeTrack;
async function nativePlayer(meta,buf){
  const bytes=new Uint8Array(buf),keys=new Set(meta.keys),frames=new Map(),fps=meta.fps;
  const config={codec:meta.codec,description:Uint8Array.from(atob(meta.config),c=>c.charCodeAt(0)),optimizeForLatency:true};
  if(!self.VideoDecoder||!(await VideoDecoder.isConfigSupported(config)).supported)throw Error('hardware unavailable');
  let pos=meta.start,next=-1,wanted=-1,pending=false;
  const samples=meta.samples.map(([frame,size],i)=>{const item={frame,size,pos,key:keys.has(i)};pos+=size;return item;});
  function send(){
    if(!pending)return;
    const f=frames.get(wanted);if(!f)return;
    pending=false;frames.delete(wanted);postMessage({frame:wanted,videoFrame:f},[f]);
  }
  const dec=new VideoDecoder({output(f){
    const i=Math.round(f.timestamp*fps/1e6);if(i<wanted){f.close();return;}
    frames.get(i)?.close();frames.set(i,f);send();
  },error(err){postMessage({error:err.message});}});
  return frame=>{
    if(next<0||frame<wanted||frame>next+25){
      if(dec.state==='configured')dec.reset();frames.forEach(f=>f.close());frames.clear();dec.configure(config);
      let k=meta.keys.length-1;while(k>0&&samples[meta.keys[k]].frame>frame)k--;next=meta.keys[k];
    }
    wanted=frame;pending=true;
    for(const [i,f] of frames)if(i<frame){f.close();frames.delete(i);}
    while(next<samples.length&&samples[next].frame<=frame+14){
      const s=samples[next++];dec.decode(new EncodedVideoChunk({type:s.key?'key':'delta',timestamp:Math.round(s.frame*1e6/fps),data:bytes.subarray(s.pos,s.pos+s.size)}));
      if(next===samples.length)dec.flush().catch(()=>{});
    }
    send();
  };
}
onmessage=async e=>{
  try{
    if(e.data.native){nativeTrack=await nativePlayer(e.data.meta,e.data.native);postMessage({ready:true,fps:e.data.meta.fps});return;}
    if(nativeTrack){nativeTrack(e.data.frame);return;}
    if(e.data.bytes){
      const bytes=new Uint8Array(e.data.bytes),idx=[];
      for(let i=0;i+3<bytes.length;i++)if(bytes[i]===0&&bytes[i+1]===0&&bytes[i+2]===1&&bytes[i+3]===179)idx.push(i);
      if(idx.length!==17)throw Error('incomplete clip');
      idx.push(bytes.length);groups=idx.slice(0,-1).map((x,i)=>bytes.subarray(x,idx[i+1]));
      headless=typeof OffscreenCanvas==='undefined';
      canvas=headless?null:new OffscreenCanvas(2,2);
      if(canvas)renderer=new JSMpeg.Renderer.Canvas2D({canvas});
      postMessage({ready:true});return;
    }
    const frame=Math.min(203,Math.max(0,e.data.frame)),g=Math.floor(frame/12),to=frame%12;
    if(group!==g||to<offset){
      const part=groups[g];
      decoder=new JSMpeg.Decoder.MPEG1Video({decodeFirstFrame:false,videoBufferSize:part.length+8});
      decoder.connect({resize(w,h){
        if(!headless){if(!renderer.imageData||canvas.width!==w||canvas.height!==h)renderer.resize(w,h);}
        else if(!renderer||renderer.width!==w||renderer.height!==h){
          renderer=Object.create(JSMpeg.Renderer.Canvas2D.prototype);
          Object.assign(renderer,{width:w,height:h,enabled:true});rgba=new Uint8ClampedArray(w*h*4);rgba.fill(255);
        }
      },render(y,cb,cr){if(!display)return;
        if(headless)renderer.YCbCrToRGBA(y,cb,cr,rgba);else renderer.render(y,cb,cr);
      }});
      decoder.write(0,part);group=g;offset=-1;
    }
    while(offset<to){display=offset+1===to;if(!decoder.decode())throw Error('incomplete frame');offset++;}
    if(headless){const buffer=rgba.slice().buffer;postMessage({frame,buffer,w:renderer.width,h:renderer.height},[buffer]);}
    else{const bitmap=canvas.transferToImageBitmap();postMessage({frame,bitmap},[bitmap]);}
  }catch(e){postMessage({error:String(e)});}
};
