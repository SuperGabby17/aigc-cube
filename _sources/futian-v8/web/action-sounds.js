// The effects share the rain/music master, so the speaker control silences every voice.
window.makeCityActionSounds=(ctx,output)=>{
 const cache=new Map();
 const notes={car:[410,490],bus:[296,369],tram:[354,443],flyingCar:[437,541],airliner:[580,725],airship:[109,164],sweeper:[630,800],drone:[720,885]};
 function buffer(kind){
  if(cache.has(kind))return cache.get(kind);
  const snap=kind==='snap',length=snap?.112:.33,rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(length*rate),rate),wave=b.getChannelData(0);
  const tau=Math.PI*2,tones=notes[kind]||notes.car;let previous=0;
  for(let i=0;i<wave.length;i++){
   const t=i/rate;
   if(snap){
    const random=Math.random()*2-1,noise=random-.72*previous;previous=random;
    const hit=(1-Math.exp(-t*1950))*Math.exp(-t*102);
    const slap=Math.sin(tau*(770*t+1.15*(1-Math.exp(-t*170))))*Math.exp(-t*116);
    const tail=t>.012?Math.sin(tau*1720*(t-.012))*Math.exp(-(t-.012)*175):0;
    wave[i]=.85*Math.tanh(1.8*noise*hit+.65*slap+.16*tail);
   }else{
    const end=Math.max(0,t-.205),env=(1-Math.exp(-t*115))*Math.exp(-end*46)*(1-.12*t/length);
    let mix=0;for(const f of tones){
     const a=tau*f*(t-.00046*(1-Math.exp(-t*55)));
     mix+=Math.sin(a)+.30*Math.sin(2*a+.19)+.20*Math.sin(3*a)+.07*Math.sin(5*a+.43);
    }
    wave[i]=.64*Math.tanh(mix*.62)*env*Math.min(1,(length-t)*170);
   }
  }
  cache.set(kind,b);return b;
 }
 return kind=>{const src=ctx.createBufferSource();src.buffer=buffer(kind);src.connect(output);src.onended=()=>src.disconnect();src.start();};
};
