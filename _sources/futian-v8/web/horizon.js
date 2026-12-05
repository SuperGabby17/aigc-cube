// A shared, static city belt outside the surveyed district. Coordinates are map metres.
window.makeFutianHorizon = function (scene, quality) {
  const T = THREE, group = new T.Group();
  group.name = '测绘区以外 · 远城';
  let seed = 591073;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Each block of offices has its own occupancy and colour temperature. Hardware
  // mipmaps integrate the windows into quiet floor bands at a distance.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 32; row++) {
    for (let suite = 0; suite < 8; suite++) {
      const occupancy = random() ** 1.4, warm = random(), blind = random();
      for (let col = 0; col < 4; col++) {
        const x = suite * 32 + col * 8, y = row * 8;
        const lamp = random() < occupancy ? 56 + random() * 196 : 3 + random() * 10;
        ctx.fillStyle = 'rgb(' + [lamp | 0, (warm * 255) | 0, (blind * 255) | 0].join(',') + ')';
        ctx.fillRect(x + 1, y + 1, 6, 4);
      }
    }
  }
  const atlas = new T.CanvasTexture(canvas);
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping;
  atlas.minFilter = T.LinearMipmapLinearFilter;

  // Two original skyline strips. Each includes several blocks in depth, with
  // stepped crowns, roof plants and office ribbons painted once into the atlas.
  const panorama = document.createElement('canvas');
  panorama.width=1024; panorama.height=512;
  const paint=panorama.getContext('2d');
  for(let band=0;band<2;band++){
    const floor=band*256+248;
    for(let layer=0;layer<2;layer++){
      let x=-26;
      while(x<1024){
        const w=5+Math.floor(random()*16), seedX=(x+139*band)/1024;
        const hot=.5+.26*Math.sin(seedX*19.7)+.18*Math.cos(seedX*35.2);
        const h=Math.round(7+hot*(21+random()*105)+random()**5*58);
        const y=floor-h, side=Math.max(2,Math.floor(w*.25)), style=random();
        paint.fillStyle=layer?'#364955':'#526370';
        paint.fillRect(x,y,w,h);
        paint.fillStyle=layer?'#263b49':'#455866';paint.fillRect(x+w-side,y,side,h);
        if(style>.48){
          const taper=style>.85?6:3;
          paint.fillStyle=layer?'#314551':'#516472';
          paint.fillRect(x+2,y-taper,w-4,taper);
          if(h>85 && style>.82)paint.fillRect(x+w*.62,y-taper-6,1,7);
        }
        for(let yy=y+2;yy<floor-1;yy+=3){
          if(random()<.23)continue;
          const warm=random()>.65;
          paint.fillStyle=layer?(warm?'#9e9278':'#8ea8af'):(warm?'#93958b':'#9aaeb4');
          for(let xx=x+1;xx<x+w-side;xx+=3){
            if(random()<.42)paint.fillRect(xx,yy,random()>.72?3:1,1);
          }
        }
        x+=Math.max(3,w-(layer?1:4))+Math.floor(random()*(layer?6:3));
      }
    }
    paint.fillStyle='#415361';paint.fillRect(0,floor,1024,8);
  }
  const distant = new T.CanvasTexture(panorama);
  distant.flipY=false; distant.wrapS=T.RepeatWrapping;

  const positions = [], uvs = [], styles = [], indices = [];
  function quad(points, texcoords, face, exposure, tint) {
    const n = positions.length / 3;
    for (let i = 0; i < 4; i++) {
      positions.push(...points[i]); uvs.push(...texcoords[i]); styles.push(face, exposure, tint);
    }
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const zeroUV = [[0, 0], [0, 0], [0, 0], [0, 0]];
  function ground(x0, x1, z0, z1) {
    quad([[x0,-.45,z0],[x0,-.45,z1],[x1,-.45,z1],[x1,-.45,z0]], zeroUV, 2, 1, .5);
  }
  // Blend level with the finite ground tile outside the four real neighbourhoods.
  ground(-8900,-1100,-8900,8900); ground(2060,8900,-8900,8900);
  ground(-1100,2060,-8900,-2110); ground(-1100,2060,1390,8900);

  // The panorama belongs to the world, including when the viewer is high over
  // the city. Its transparent roofline reveals the original clouds between blocks.
  for(let band=0;band<2;band++){
    const radius=band===0?5260:7580, width=band===0?3:4, sections=84;
    const base=-380, top=band===0?522:648;
    function point(i,y){
      const angle=i*2*Math.PI/sections;
      return [375+radius*Math.cos(angle),y,-430+radius*Math.sin(angle)];
    }
    for(let i=0;i<sections;i++){
      const u0=i*width/sections+band*.19,u1=u0+width/sections;
      const v1=(band*256+249)/512,v0=(band*256+2)/512;
      quad([point(i,-2),point(i,top),point(i+1,top),point(i+1,-2)],
        [[u0,v1],[u0,v0],[u1,v0],[u1,v1]],3,band,0);
      quad([point(i,base),point(i,-2),point(i+1,-2),point(i+1,base)],
        [[u0,v1],[u0,v1],[u1,v1],[u1,v1]],3,band,0);
    }
  }
  let towers = 0;
  function building(x, z, width, depth, height, type, angle, tall) {
    towers++;
    const cs = Math.cos(angle), sn = Math.sin(angle), shade = .67 + random() * .55;
    const tint = random(), texS = random(), texT = random(), slope = type === 2 ? height * .16 : 0;
    const corners = [[-1,-1],[-1,1],[1,1],[1,-1]];
    function ring(y, scale, rake) {
      return corners.map(([i,j]) => {
        const dx = i * width * scale / 2, dz = j * depth * scale / 2;
        return [x + cs*dx - sn*dz, y + (i+1)*rake/2, z + sn*dx + cs*dz];
      });
    }
    function walls(low, high) {
      for (let k = 0; k < 4; k++) {
        const l = (k + 1) % 4, u = Math.hypot(low[k][0]-low[l][0], low[k][2]-low[l][2])/104;
        const vs = p => p[1] / 128 + texT;
        quad([low[l],high[l],high[k],low[k]], [[texS+u,vs(low[l])],[texS+u,vs(high[l])],[texS,vs(high[k])],[texS,vs(low[k])]],
          0, shade * [.72, 1.04, .88, 1.1][k], tint);
      }
    }
    const step = type === 1 || type === 3, firstTop = step ? .78*height : height;
    const base = ring(-.1,1,0), top = ring(firstTop,type === 4 ? .72 : 1,slope);
    walls(base,top); quad(top,zeroUV,1,shade,tint);
    if (step) {
      const crownScale = type === 1 ? .70 : .84;
      const lower = ring(firstTop,crownScale,0), upper = ring(height,type === 3 ? .51 : crownScale,0);
      walls(lower,upper); quad(upper,zeroUV,1,shade,tint);
    }
    if (tall && type === 1) {
      const base = ring(height,.075,0), tip = ring(height + 19,.032,0);
      walls(base,tip);
    }
  }

  // Cells share a street alignment but heights and densities peak in distinct
  // neighbourhoods. Keep the actual CBD, skyline camera and Lianhua Park clear.
  const belt = [], infill = [];
  const pitch = 166;
  for (let i=-34; i<=34; i++) for (let j=-34; j<=34; j++) {
    const x = 375+i*pitch, z = -430+j*pitch;
    const r = Math.hypot(i,j)*pitch;
    if (r > 3950 || (x>-1100 && x<2060 && z>-2110 && z<1470)) continue;
    const field = (Math.cos(i*.55+j*.29) + Math.sin(j*.70-i*.14) + Math.cos(i*.25-j*.56))/3;
    if (random() > .68 + .22*field) continue;
    const district = Math.max(0,((field+.84)/1.84)) ** 1.6;
    const angle = .09*Math.sin(Math.floor(i/6))+.08*Math.cos(Math.floor(j/6));
    const x0 = x+(random()-.5)*38, z0 = z+(random()-.5)*36;
    const tall = district>.56 && random()<.26;
    const h = 27 + (72+114*district)*(.19+random()*.84) + (tall ? random()*116+25 : 0);
    belt.push([x0-18,z0,25+random()*38,27+random()*31,h,Math.floor(random()*5),angle,tall]);
    if (random()<.30+.31*district) {
      infill.push([x0+45,z0+31,23+random()*29,20+random()*27,h*(.32+.54*random()),Math.floor(random()*3),angle,false]);
    }
  }
  belt.forEach(b=>building(...b));
  const baseCount=indices.length;
  infill.forEach(b=>building(...b));

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setAttribute('facade',new T.Float32BufferAttribute(styles,3));
  geometry.setIndex(indices);
  const material = new T.ShaderMaterial({
    uniforms:{atlas:{value:atlas},distant:{value:distant},night:{value:1}},
    side:T.DoubleSide, fog:false,
    vertexShader:`attribute vec3 facade;
      varying vec3 vStyle; varying vec2 vUv; varying vec3 vLocal,viewOffset;
      void main() {
        vStyle=facade; vUv=uv; vLocal=position;
        vec4 world=modelMatrix*vec4(position,1.);
        viewOffset=world.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*world;
        if(facade.x>2.5) gl_Position.z=gl_Position.w*(1.-(.0000018-facade.y*.0000012));
      }`,
    fragmentShader:`uniform sampler2D atlas,distant; uniform float night;
      varying vec3 vStyle; varying vec2 vUv; varying vec3 vLocal,viewOffset;
      void main(){
        float reach=length(viewOffset);
        float depth=smoothstep(800.,5500.,reach), wall=vStyle.y, tint=vStyle.z;
        vec3 col;
        vec3 mist=mix(vec3(.54,.65,.70),vec3(.006,.015,.025),night);
        if(vStyle.x>2.5){
          vec4 painted=texture2D(distant,vUv);
          if(painted.a<.48)discard;
          vec3 nightCity=painted.rgb*painted.rgb*.59;
          vec3 daylight=mix(vec3(.19,.27,.32),vec3(.52,.60,.61),painted.r);
          col=mix(mix(daylight,nightCity,night),mist,.34+.30*wall);
        }else if(vStyle.x<.5){
          vec3 win=texture2D(atlas,vUv).rgb;
          vec3 lamp=mix(vec3(.26,.61,.72),vec3(.92,.60,.31),clamp(win.g*.75+tint*.31,0.,1.));
          vec3 glass=mix(vec3(.003,.008,.015),vec3(.013,.025,.039),tint)*wall;
          vec3 evening=glass+lamp*win.r*(.33+.54*tint)*wall;
          vec3 day=(vec3(.20,.27,.32)+vec3(.075,.070,.053)*(win.b+tint))*wall;
          col=mix(day,evening,night);
        }else if(vStyle.x<1.5){
          col=mix(vec3(.28,.32,.34),vec3(.010,.019,.028),night)*wall;
        }else{
          vec2 grid=vLocal.xz/166.-vec2(375.,-430.)/166.+.5;
          vec2 widths=max(fwidth(grid),vec2(.001));
          vec2 streets=1.-smoothstep(vec2(.003)-widths,vec2(.012)+widths,abs(fract(grid+.5)-.5));
          float block=fract(dot(sin(floor(grid)*vec2(23.7,41.6)),vec2(18.13,15.87)));
          float lanes=max(streets.x*.73,streets.y)*(.25+.75*block);
          col=mix(mix(vec3(.21,.25,.25)+block*.032,vec3(.31,.32,.31),lanes),
                  mix(vec3(.005,.011,.016)+.004*block,vec3(.054,.049,.037),lanes),night);
        }
        float veil=mix(.13,.86,depth);
        gl_FragColor=vec4(vStyle.x>2.5?col:mix(col,mist,veil),1.);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new T.Mesh(geometry,material);
  mesh.name='远城街区与窗灯'; mesh.userData.distantBackdrop=true; mesh.frustumCulled=false;
  group.add(mesh); scene.add(group);
  const fullCount=indices.length;
  const stats={towers,mainTowers:belt.length,infill:infill.length,activeTowers:0,triangles:0,skylineBands:2};
  function setQuality(q) {
    const count = q<.65 ? baseCount : fullCount;
    geometry.setDrawRange(0,count); stats.triangles=count/3;
    stats.activeTowers=q<.65?stats.mainTowers:stats.towers;
  }
  setQuality(quality);
  return {group,stats,setQuality,setNight(enabled){material.uniforms.night.value=enabled?1:0;}};
};
