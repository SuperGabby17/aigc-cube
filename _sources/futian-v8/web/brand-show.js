/* One skyline-wide performance. Both the facade projection and the physical
   beam fixtures consume the same cue, including pause, daylight and replay. */
(() => {
 'use strict';
 const T=THREE,W=1536,H=208,duration=24,period=40;
 const smooth=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u);};
 const cobalt=[.018,.16,1.0],lagoon=[.014,.93,.81],ice=[.048,.69,1.0];
 const iris=[.29,.12,1.0],ultramarine=[.075,.19,.98];
 const opening=[[0,cobalt],[3.5,ultramarine],[6.6,lagoon],[10.4,ice],[15.4,ice],[18.5,iris],[21.2,ultramarine],[24,cobalt]];
 const afterglow=[[0,cobalt],[7,lagoon],[11,ice],[period-duration,cobalt]];
 function setCurtainHue(seconds,out){
  const inTitle=seconds<duration,keys=inTitle?opening:afterglow;
  const t=inTitle?Math.max(0,seconds):Math.min(period-duration,seconds-duration);
  let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
  const [t0,a]=keys[i-1],[t1,b]=keys[i],f=smooth(t0,t1,t);
  const r=a[0]+(b[0]-a[0])*f,g=a[1]+(b[1]-a[1])*f,bl=a[2]+(b[2]-a[2])*f;
  const peak=Math.max(r,g,bl);return out.setRGB(r/peak,g/peak,bl/peak);
 }
 function cueAt(seconds){
  const s=Math.max(0,seconds),p=Math.min(1,s/duration);
  const macro=1-smooth(2.25,8.65,s);
  const pleat=smooth(2.7,5.65,s)*(1-smooth(6.05,10.3,s));
  const invert=smooth(15.0,18.25,s)*(1-smooth(19.25,21.0,s));
  const collapse=smooth(19.1,22.9,s);
  const center=-74*(1-smooth(0,8.5,s))+1050*smooth(20.4,24,s);
  const live=(.68+.32*smooth(0,1.15,s))*(1-smooth(21.6,24,s));
  const fill=smooth(.7,3.75,s)*(1-smooth(19.3,22.35,s));
  const aperture=.20+.76*smooth(3.5,11,s)*(1-smooth(19,23,s))+.20*smooth(22,26,s);
  const act=s>=24?'余光':s<3.6?'字形特写':s<9.6?'折页':s<15.25?'合版':s<19.8?'反相':s<22.0?'收线':'落幕';
  return {p,live,fill,violet:invert,aperture,center,macro,pleat,invert,collapse,act};
 }
 function relax(d){
  const diag=Math.SQRT2;
  for(let y=1;y<H-1;y++)for(let x=1,i=y*W+1;x<W-1;x++,i++){
   d[i]=Math.min(d[i],d[i-1]+1,d[i-W]+1,d[i-W-1]+diag,d[i-W+1]+diag);
  }
  for(let y=H-2;y>0;y--)for(let x=W-2,i=y*W+x;x>0;x--,i--){
   d[i]=Math.min(d[i],d[i+1]+1,d[i+W]+1,d[i+W+1]+diag,d[i+W-1]+diag);
  }
 }
 function makePlate(){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  FutianBrand.draw(ctx,'horizontal',12,7,W-24,H-14);
  const im=ctx.getImageData(0,0,W,H),rgba=im.data;
  const inDist=new Float32Array(W*H),outDist=new Float32Array(W*H);
  for(let i=0;i<inDist.length;i++){
   const ink=rgba[4*i+3]/255;
   inDist[i]=ink>=.5?0:ink>0?.5-ink:64;
   outDist[i]=ink<=.5?0:ink<1?ink-.5:64;
  }
  relax(inDist);relax(outDist);
  for(let i=0;i<inDist.length;i++){
   const j=i*4;
   rgba[j]=rgba[j+3];rgba[j+1]=Math.round(127.5+Math.max(-16,Math.min(16,outDist[i]-inDist[i]))*7.96);
   rgba[j+2]=0;rgba[j+3]=255;
  }
  ctx.putImageData(im,0,0);
  const tex=new T.CanvasTexture(c);tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=2;return tex;
 }
 const film=`
  vec3 displayFilm(vec3 p,vec2 show){
   float t=cityBeat;
   float projection=1900./max(700.,1370.-p.z);
   vec2 xy=vec2((p.x-341.115)*projection,(p.y-64.)*projection+64.);
   float x=xy.x,h=xy.y;
   float cols=lineFill((p.x+p.z)*.50,.11),rows=lineFill(p.y*.257,.091);
   float pixels=.32+.68*(.31+.69*cols)*(.41+.59*rows);
   float mount=smoothstep(7.,19.,p.y)*(.39+.61*smoothstep(0.,.30,p.y/max(show.y,1.)));
   // The permanent facade show resumes as the final filament leaves the city.
   float bend=(h-94.-13.*sin(x*.006-t*.235)-8.*sin(x*.011+t*.14))*.034+x*.00165-t*.28;
   float folds=pow(.5+.5*cos(bend),4.),thread=pow(.5+.5*cos(bend*2.+.58),15.);
   float deck=.5+.5*sin(x*.0021+t*.10);
   vec3 pearl=mix(curtainHue,vec3(1.),.15);
   vec2 fuv=vec2(.50+x/1310.-.10*sin(t*.13),.12+(h-40.)/164.+.026*cos(x*.006+t*.10));
   float wing=texture2D(wingPlate,clamp(fuv,.001,.999)).r*
      step(0.,fuv.x)*step(fuv.x,1.)*step(0.,fuv.y)*step(fuv.y,1.);
   vec3 ambient=(curtainHue*(.055+.056*deck+(1.12-.19*deck)*folds*.89)+pearl*thread*.62)*pixels;
   ambient+=pearl*wing*.22;
   if(inscriptionPower<.001)return mount*show.x*ambient;

   // The permanent facade pattern has a continuous clock. Type choreography
   // uses the current performance so the silver highlight returns on every pass.
   t=cue.w*${duration.toFixed(1)};
   float macro=typeMotion.x,pleat=typeMotion.y,inverse=typeMotion.z,close=typeMotion.w;
   float localX=x-inscriptionX;
   bool roman=localX<0.;
   float side=roman?-1.:1.;
   float width=roman?460.:520.;
   float anchor=roman?-300.:448.;
   float baseY=roman?85.:99.;
   float layerHeight=roman?112.:117.;
   // Each half has one printed face. The two physical banks of buildings are the
   // left and right pages, with the unbuilt space above the civic roof as gutter.
   vec2 board=vec2(.5+(localX-anchor)/width,.5+(h-baseY)/layerHeight);
   float leafCoord=(board.x+.20*board.y)*5.;
   float leafNo=floor(leafCoord),edge=fract(leafCoord)-.5;
   float fan=clamp(.69+.23*cos((leafNo+side)*.89-t*.48),.35,.96)*pleat;
   float foldWidth=1.-.76*fan;
   vec2 printed=board;
   printed.x+=edge*(1./foldWidth-1.)*.2;
   printed.y+=side*.22*fan*(leafNo-2.)+.105*fan*edge;
   float reverseFace=smoothstep(foldWidth*.5-.03,foldWidth*.5+.02,abs(edge))*pleat;
   // Open on a macro crop of the supplied A on one wing and 會 on the other.
   // Pulling back and relaxing the folds reveals their original neighbours.
   vec2 detail=roman?vec2(.115,.52):vec2(.86,.57);
   printed=mix(printed,detail+(printed-vec2(.50,.51))*.31,macro);
   printed.y+=macro*.19*(board.x-.5)*side;
   float axisY=.50+.18*(board.x-.5)*side;
   printed.y=axisY+(printed.y-axisY)/max(.018,1.-.982*close);
   printed.x+=close*(board.y-.5)*.48;
   vec2 uv=vec2(mix(roman?.0078:.4808,roman?.4422:.9922,printed.x),mix(.068,.932,printed.y));
   float inArt=step(.0005,printed.x)*step(printed.x,.9995)*step(.0005,printed.y)*step(printed.y,.9995);
   float withinWing=smoothstep(-.095,-.025,board.x)*(1.-smoothstep(1.025,1.115,board.x));
   vec2 rg=texture2D(wordPlate,clamp(uv,.001,.999)).rg;
   vec2 footprint=fwidth(uv)*vec2(1536.,208.);
   float aa=clamp(max(footprint.x,footprint.y)*.55,.65,3.75);
   float dist=(rg.g-.5)*32.;
   float body=max(rg.r,smoothstep(-aa,aa,dist+min(aa*.46,.95)))*inArt*withinWing;
   float rim=(1.-smoothstep(.35,1.8+aa,abs(dist)))*inArt*withinWing;
   float aura=exp(-max(0.,-dist)*.40)*(1.-body)*inArt*withinWing;

   // A broad curved die line, a turning silver leaf and its midnight-blue back.
   // They stay in projected metres and continue across adjoining buildings.
   vec2 oval=vec2((x+40.-inscriptionX)/675.,(h-30.)/166.);
   float radius=length(oval);
   float arc=1.-smoothstep(.006,.023,abs(radius-(.90+.10*macro)));
   float creased=.5+.5*cos(6.28318*edge);
   float paper=pleat*(.095+.45*reverseFace+.11*creased);
   float edgeInk=pleat*(1.-smoothstep(.008,.055,abs(abs(edge)-foldWidth*.50)));
   vec3 midnight=vec3(.006,.020,.053);
   float well=smoothstep(0.,.16,board.y+.12)*(1.-smoothstep(1.02,1.24,board.y));
   float flood=inverse*smoothstep(-.70,.00,board.x+.32*board.y+(inverse-.84)*4.)*withinWing*well;
   vec3 page=midnight+curtainHue*(.025+.051*folds)+pearl*arc*(.28*macro+.21*pleat+.12*close);
   page+=curtainHue*paper+pearl*edgeInk*.47;
   page=mix(page,curtainHue*(.56+.16*board.y)+vec3(.11,.095,.17),flood);
   vec3 field=mix(ambient,page*(.40+.60*pixels),cue.x);

   float highlightCenter=clamp((t-10.55)/3.7,0.,1.)*2.2-.6;
   float polish=(1.-smoothstep(.02,.25,abs(board.x-.25*board.y-highlightCenter)))*
       smoothstep(9.9,11.,t)*(1.-smoothstep(14.2,15.2,t));
   float brushed=.5+.5*cos(board.y*5.4+board.x*2.1-.40*t);
   vec3 silver=mix(vec3(.47,.77,1.),vec3(.98,1.09,1.14),.46*brushed+.49*polish);
   float keyLine=(1.-smoothstep(.12,.45,abs(board.y+side*.35*board.x-.68)))*macro;
   vec3 ink=mix(silver,pearl,.45*macro)*mix(.91,1.36,polish)*(1.-.70*reverseFace);
   ink=mix(ink,vec3(.012,.022,.068),flood*.99);
   float inside=body*(.94-.50*macro)+rim*(.35+.45*macro);
   float envelope=cue.x*(1.-smoothstep(.94,1.,close));
   vec3 image=field*(1.-.91*body*envelope)+
     (ink*inside+pearl*(aura*.18+rim*(.10+.62*keyLine+.39*flood)))*envelope;
   // A final silk filament inherits the letter baseline and travels out once.
   float stroke=1.-smoothstep(1.3,4.8,abs(h-baseY-(board.x-.5)*side*20.));
   image+=pearl*stroke*withinWing*close*cue.x*.74;
   return mount*show.x*image;
  }
 `;
 const beamsVertex=`
  attribute vec2 beamUv,fixture;
  attribute float kind;
  uniform float cityBeat,fanWidth,prelude;
  uniform vec4 cue;
  uniform vec3 curtainHue;
  varying vec2 uvBeam;
  varying vec3 col;
  varying float beamType,level,cloudEntry;
  #ifdef CLOUD_FOOTPRINT
  varying vec3 cloudRay;
  varying vec2 cloudField;
  #endif
  void main(){
    float t=cityBeat,p=cue.w,u=beamUv.y,slot=fixture.y,seed=fixture.x;
    // Angles, rather than endpoints, are interpolated at the physical fixtures.
    // A short continuous handover returns all three banks to the ambient show.
    float pleat=smoothstep(.16,.32,p)*(1.-smoothstep(.32,.435,p));
    float lock=smoothstep(.335,.45,p)*(1.-smoothstep(.662,.795,p));
    float reveal=smoothstep(.636,.765,p)*(1.-smoothstep(.794,.89,p));
    float trail=smoothstep(.785,.895,p);
    float ambient=smoothstep(.915,1.,p);
    // cue.w is the facade's local 24-second score, held at 1 throughout its
    // intermission. Scissor the two banks past each other, then settle back
    // into the authored fan as the full wordmark locks onto the buildings.
    float beatSeconds=p*${duration.toFixed(1)};
    float accent=smoothstep(0.,.9,beatSeconds)*(1.-smoothstep(7.4,10.4,beatSeconds));
    float phase=beatSeconds*1.96+.28*sin(beatSeconds*.93);
    float pan=accent*sin(phase+slot*.72);
    float tilt=accent*cos(phase+slot*.72);
    float spread=accent*sin(.5*phase);
    float breathe=sin(t*.127),reach,width,brightness;
    vec3 axis;
    if(kind<.5){
      // Rooftop triplets stay quiet while the civic banks draw the main figure.
      float side=sign(position.x-341.115);
      vec2 needle=vec2(.075*slot+.09*side,1.);
      needle=mix(needle,vec2(-.33*side+.13*slot,.86),pleat);
      needle=mix(needle,vec2(side*(.26+.075*slot),1.12),lock);
      needle=mix(needle,vec2(.17*side+.23*slot,.83),reveal);
      needle=mix(needle,vec2(.34+.055*slot,1.),trail);
      vec3 calm=vec3(.22*sin(seed+t*.079)+slot*.17,1.,.17*cos(seed+t*.062));
      axis=mix(vec3(needle,.16+.06*cos(seed)),calm,ambient);
      axis=mix(axis,vec3(.075*slot+.09*side,1.,.16+.06*cos(seed)),prelude);
      axis.x+=side*.31*pan+slot*.15*spread;
      axis.z+=.095*tilt;
      reach=124.+31.*cos(seed);
      width=.23+u*mix(3.4,4.4,ambient*(1.-prelude));
      brightness=mix(mix(.105+.115*pleat+.055*lock+.23*reveal,.135,ambient),.105,prelude)+.08*accent;
    }else if(kind<1.5){
      // The two civic banks first cross the axis, then turn outwards. At the
      // wordmark hold even the innermost ray points away from the lettering.
      float side=seed,rank=.5+.5*side*slot;
      vec2 needle=vec2(side*(.052+.155*rank),.27+.14*rank);
      vec2 crease=vec2(-side*(.30+.70*rank),.57-.22*rank);
      vec2 wings=vec2(side*(.45+.83*rank),.84-.43*rank);
      vec2 open=vec2(side*(.59+1.21*rank),.79-.49*rank);
      vec2 exitLine=vec2(.29+.11*side+.27*slot,.48+.072*rank);
      vec2 swing=mix(needle,crease,pleat);
      swing=mix(swing,wings,lock);
      swing=mix(swing,open,reveal);
      swing=mix(swing,exitLine,trail);
      vec2 rest=vec2(side*.32+slot*(.31+.075*breathe)+.11*sin(t*.105),.51+.052*cos(slot*2.+t*.085));
      axis=vec3(mix(mix(swing,rest,ambient),needle,prelude),.94);
      axis.x+=side*.42*pan+slot*.21*spread;
      axis.y+=accent*.10+.105*tilt;
      reach=1085.;
      width=.25+u*(2.3+.28*mix(clamp(fanWidth,0.,1.35),.20,prelude)+.51*reveal);
      // A single soft ripple moves through the fan at the opening of the wings.
      float cursor=(p-.64)/.17;
      float ripple=(1.-smoothstep(.04,.28,abs(cursor-rank)))*reveal;
      brightness=mix(mix(.24+.22*pleat+.14*lock+.30*reveal+.23*ripple,.42,ambient),.24,prelude)+.16*accent;
    }else{
      vec2 needle=vec2(-.43+slot*.095,-.035+slot*.026);
      needle=mix(needle,vec2(-.71+slot*.26,-.065+slot*.095),pleat);
      needle=mix(needle,vec2(-.32+slot*.23,.17+slot*.08),lock);
      needle=mix(needle,vec2(-.46+slot*.56,.16+slot*.12),reveal);
      needle=mix(needle,vec2(-.22+slot*.095,.072),trail);
      vec2 rest=vec2(-.50+slot*.31+.087*sin(t*.099),-.083+slot*.083);
      axis=vec3(mix(mix(needle,rest,ambient),vec2(-.43+slot*.095,-.035+slot*.026),prelude),.91);
      axis.x+=.24*pan+.10*slot*spread;
      axis.y+=accent*.085+.095*tilt;
      reach=790.;width=.25+u*(1.97+.55*reveal);
      brightness=mix(mix(.18+.12*pleat+.055*lock+.31*reveal,.34,ambient),.18,prelude)+.095*accent;
    }
    vec3 origin=(modelMatrix*vec4(position,1.)).xyz,dir=normalize(axis);
    col=mix(curtainHue,vec3(1.),.027+.092*reveal+.024*lock);
    level=brightness*(.94+.06*cos(seed+slot));
    uvBeam=beamUv;beamType=kind;
    // A bank under the high cloud has a gently varying base. Both the attenuation along the
    // beam and the light on the cloud refer to this same intersection in world space.
    float base=origin.y<286.?299.:507.;
    float rise=max(.035,dir.y),travel=(base-origin.y)/rise;
    vec2 first=origin.xz+dir.xz*travel;
    base+=13.*sin(first.x*.010+first.y*.004)+7.*cos(first.y*.017-first.x*.003);
    travel=(base-origin.y)/rise;
    cloudEntry=dir.y>=.035&&travel>0.?travel/reach:2.;
    #ifdef CLOUD_FOOTPRINT
    if(dir.y<.035||travel<=0.||travel>=reach){
      gl_Position=vec4(2.,2.,2.,1.);cloudRay=vec3(0.,1.,0.);cloudField=vec2(0.);return;
    }
    vec3 hit=origin+dir*travel,look=normalize(hit-cameraPosition);
    vec3 right=normalize(vec3(-look.z,0.,look.x)+vec3(.000001,0.,0.));
    vec3 up=normalize(cross(right,look));
    float r=kind<.5?29.:56.;
    float stretch=1.+.40*abs(dot(right,dir));
    vec3 at=hit+right*beamUv.x*r*stretch+up*(2.*u-1.)*r*(.48+.38*abs(look.y));
    cloudRay=at-cameraPosition;
    cloudField=vec2(at.x+at.z*.37,at.y+at.z*.72);
    level*=smoothstep(.02,.15,travel/reach)*(1.-smoothstep(.63,1.,travel/reach));
    #else
    vec3 across=cross(dir,normalize(cameraPosition-origin));
    across*=inversesqrt(max(dot(across,across),.000001));
    vec3 at=origin+dir*u*reach+across*beamUv.x*width;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  }
 `;
 const beamsFragment=`
  varying vec2 uvBeam;
  varying vec3 col;
  varying float beamType,level,cloudEntry;
  void main(){
    float d=abs(uvBeam.x),u=uvBeam.y;
    float core=exp(-d*d*19.),mist=exp(-d*d*3.6)*(1.-smoothstep(.72,1.,d));
    float fade=beamType>.5?1.-smoothstep(.30,1.,u):pow(1.-u,1.65);
    fade*=1.-.86*smoothstep(cloudEntry-.026,cloudEntry+.084,u);
    gl_FragColor=vec4(col,level*fade*(.59*core+.34*mist));
    #include <colorspace_fragment>
  }
 `;
 window.FutianBrandShow={duration,period,makePlate,cueAt,setCurtainHue,film,beamsVertex,beamsFragment};
})();
