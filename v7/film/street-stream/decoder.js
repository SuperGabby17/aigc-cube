const clips=[],decoded=new Map();
let soft=false,current=-1,decoder,renderer,canvas,rgba,display=false,cursor=0,wanted=-1,epoch=0;
function clearFrames(){for(const f of decoded.values())f.close();decoded.clear();}
function hardware(index,frame){
  const {track,data}=clips[index], group=track.fragment, fps=track.fps;
  if(current!==index||frame<wanted){
    const generation=++epoch;
    if(decoder)decoder.close();clearFrames();cursor=0;current=index;
    decoder=new VideoDecoder({output(f){
      if(generation!==epoch){f.close();return;}
      const pos=Math.round(f.timestamp*fps/1e6);
      if(pos<wanted)f.close();
      else if(pos===wanted){postMessage({frame:pos,image:f},[f]);}
      else decoded.set(pos,f);
    },error(e){if(generation===epoch)postMessage({error:String(e)});}});
    decoder.configure({codec:track.codec,description:Uint8Array.from(atob(track.config),s=>s.charCodeAt(0)),optimizeForLatency:true});
  }
  wanted=frame;
  for(const [n,f] of decoded)if(n<frame){f.close();decoded.delete(n);}
  if(decoded.has(frame)){const f=decoded.get(frame);decoded.delete(frame);postMessage({frame,image:f},[f]);}
  const [start,sizes]=group;
  let pos=clips[index].offsets;
  if(!pos){let next=start;pos=sizes.map(size=>{const at=next;next+=size;return at;});clips[index].offsets=pos;}
  while(cursor<sizes.length&&cursor<=frame+9){
    const n=cursor++;decoder.decode(new EncodedVideoChunk({type:n===0?'key':'delta',timestamp:Math.round(n*1e6/fps),
      data:data.subarray(pos[n],pos[n]+sizes[n])}));
    if(cursor===sizes.length)decoder.flush().catch(()=>{});
  }
}
function portable(index,frame){
  if(current!==index||frame<cursor-1){
    const bytes=clips[index].data;decoder=new JSMpeg.Decoder.MPEG1Video({decodeFirstFrame:false,videoBufferSize:bytes.length+8});
    decoder.connect({resize(w,h){
      if(canvas){if(!renderer.imageData||canvas.width!==w||canvas.height!==h)renderer.resize(w,h);}
      else if(!renderer||renderer.width!==w||renderer.height!==h){
        renderer=Object.create(JSMpeg.Renderer.Canvas2D.prototype);Object.assign(renderer,{width:w,height:h,enabled:true});
        rgba=new Uint8ClampedArray(w*h*4);rgba.fill(255);
      }
    },render(y,cb,cr){if(display){if(canvas)renderer.render(y,cb,cr);else renderer.YCbCrToRGBA(y,cb,cr,rgba);}}});
    decoder.write(0,bytes);cursor=0;current=index;
  }
  while(cursor<=frame){display=cursor===frame;if(!decoder.decode())throw Error('missing frame');cursor++;}
  if(canvas){const image=canvas.transferToImageBitmap();postMessage({frame,image},[image]);}
  else{const buffer=rgba.slice().buffer;postMessage({frame,buffer,w:renderer.width,h:renderer.height},[buffer]);}
}
onmessage=({data:m})=>{
  try{
    if(m.legacy){
      soft=true;importScripts('../mpeg.min.js');
      if(typeof OffscreenCanvas!=='undefined'){canvas=new OffscreenCanvas(2,2);renderer=new JSMpeg.Renderer.Canvas2D({canvas});}
    }else if(m.data)clips[m.index]=m;
    else if(soft)portable(m.index,m.frame);else hardware(m.index,m.frame);
  }catch(e){postMessage({error:String(e)});}
};
