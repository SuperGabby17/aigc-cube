// A printed exhibition invitation suspended from the west bay of the two museums.
'use strict';
window.makeMocapeInvitation = function ({ T, group, rod, cuboid, steel, lit, night, wind }) {
  const canvas = document.createElement('canvas');
  const width = canvas.width = 1024, height = canvas.height = 1420;
  const g = canvas.getContext('2d', { alpha: false });
  const ink = '#141c20', paper = '#edeedf', lime = '#e4fa6a';
  const chinese = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  function type(text, x, y, size, weight, color, family = chinese) {
    g.font = weight + ' ' + size + 'px ' + family;
    g.fillStyle = color;
    g.fillText(text, x, y);
  }
  function line(x, y, X, Y, color, thickness) {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(X, Y);
    g.strokeStyle = color; g.lineWidth = thickness; g.stroke();
  }
  g.fillStyle = paper;
  g.fillRect(0, 0, width, height);
  type('暗壳', 38, 144, 111, '800', ink);
  type('AI', 271, 143, 119, 'italic 500', ink, 'Georgia,serif');
  type('&', 432, 137, 78, 'italic 500', ink, 'Georgia,serif');
  g.textAlign = 'right';
  type('光域奖', 981, 144, 111, '800', ink);
  g.textAlign = 'left';
  // Two fractured sections of a folded annulus, rendered once in print space.
  // The cut faces glow on paper while the graphite shell catches a narrow grazing light.
  g.save();
  g.beginPath(); g.rect(0, 187, width, 782); g.clip();
  const field = g.createLinearGradient(0, 930, 1000, 180);
  field.addColorStop(0, '#09181c');
  field.addColorStop(.70, '#14272b');
  field.addColorStop(1, '#243336');
  g.fillStyle = field; g.fillRect(0, 187, width, 782);
  const aura = g.createRadialGradient(621, 486, 0, 621, 486, 510);
  aura.addColorStop(0, 'rgba(207,247,106,.24)');
  aura.addColorStop(.46, 'rgba(150,192,125,.085)');
  aura.addColorStop(1, 'rgba(115,155,120,0)');
  g.fillStyle = aura; g.fillRect(0, 187, width, 782);
  const tau = Math.PI * 2;
  const norm = a => { const n = Math.hypot(...a); return a.map(v => v / n); };
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const delta = (a,b) => a.map((v,i) => v-b[i]);
  function point(u, v, half, core = 1) {
    const rib = .95 + .05*Math.cos(33*u);
    const section = v + .84*Math.sin(u+.3);
    const tube = core * (106 + 27*Math.cos(u-.55)) * rib;
    // Four softened arrises pick up the deck's raking light like bent sheet metal.
    const sx=Math.cos(section),sz=Math.sin(section);
    const radial = 249 + 35*Math.cos(3*u-.7) + tube*Math.sign(sx)*Math.pow(Math.abs(sx),.62);
    const x = radial*Math.cos(u) + half*34;
    const y = radial*Math.sin(u) + half*12;
    const z = .88*tube*Math.sign(sz)*Math.pow(Math.abs(sz),.62) + 65*Math.sin(2*u+.7) - half*13;
    // Tilt the sculpture towards the spectator, then tip it across the printed sheet.
    const fy = y*.76 - z*.65, fz = y*.65 + z*.76;
    return [x*.88 - fy*.475, x*.475 + fy*.88, fz];
  }
  const faces = [], key = norm([-.69,.60,.74]), rim = norm([.83,.23,.39]);
  function polygon(points, cut, band) {
    const normal = norm(cross(delta(points[1],points[0]),delta(points[2],points[0])));
    const s = Math.max(0,dot(normal,key)), e = Math.max(0,dot(normal,rim));
    const stripe = .5 + .5*Math.cos(band);
    let rgb;
    if (cut) {
      rgb = [196+43*stripe, 217+31*stripe, 102+45*stripe];
    } else {
      const gloss = 62*Math.pow(s,5) + 74*Math.pow(e,11);
      rgb = [22+91*s+gloss,31+100*s+gloss,36+94*s+gloss];
    }
    faces.push({ points, depth: points.reduce((v,p)=>v+p[2],0)/points.length, color:'rgb('+rgb.map(Math.round).join(',')+')' });
  }
  for (const half of [-1,1]) {
    const start = (half < 0 ? .53 : .03)*tau + .32, end = start+.44*tau;
    const slices = 116, sides = 24;
    const rings = [];
    for (let i=0;i<=slices;i++) {
      const u = start + (end-start)*i/slices;
      rings.push(Array.from({length:sides},(_,j)=>point(u, j*tau/sides, half)));
    }
    for (let i=0;i<slices;i++) {
      for (let j=0;j<sides;j++) {
        const k = (j+1)%sides;
        polygon([rings[i][j],rings[i+1][j],rings[i+1][k],rings[i][k]],false,0);
      }
    }
    for (const i of [0,slices]) {
      const u = i===0 ? start : end;
      for (let j=0;j<sides;j++) {
        const k=(j+1)%sides;
        polygon([rings[i][j],rings[i][k],point(u,0,half,0)],true,j*.67);
      }
    }
  }
  // Fine registration lines continue the luminous incision through the field.
  for (let i=0;i<15;i++) {
    line(-20,954+i*1.7,1044,201+i*1.7,'rgba(213,239,115,'+(i===4?.7:.11)+')',i===4?1.8:.7);
  }
  faces.sort((a,b)=>a.depth-b.depth);
  const drawPoint = p => [518+1.35*p[0], 579-1.26*p[1]];
  g.lineJoin = 'round';
  for (const face of faces) {
    g.beginPath();
    face.points.forEach((v,i)=>{const [x,y]=drawPoint(v); if(i)g.lineTo(x,y);else g.moveTo(x,y);});
    g.closePath();
    g.fillStyle=face.color; g.strokeStyle=face.color; g.lineWidth=.80; g.fill(); g.stroke();
  }
  g.restore();
  g.fillStyle = lime; g.fillRect(0,969,width,12);
  const title='设计黑客松';
  g.save();
  g.translate(35,1186);
  g.font = '900 202px '+chinese;
  g.scale(953/g.measureText(title).width,1);
  g.fillStyle=ink; g.fillText(title,0,0);
  g.restore();
  line(42,1234,982,1234,'#59605a',2.8);
  type('邀请您来参加',40,1362,99,'650',ink);
  // Screen-printed directional arrow accompanies the invitation, under a layer of fabric.
  g.save(); g.translate(918,1314);
  g.strokeStyle=ink; g.lineWidth=15; g.lineCap='square';
  g.beginPath(); g.moveTo(-43,41); g.lineTo(38,-40); g.lineTo(-33,-40);
  g.moveTo(38,-40); g.lineTo(38,31); g.stroke(); g.restore();
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new T.MeshStandardMaterial({map:texture, roughness:.88, metalness:.015, side:T.DoubleSide});
  material.customProgramCacheKey=()=>'mocape-printed-invitation';
  material.onBeforeCompile = shader => {
    shader.uniforms.mocNight=night; shader.uniforms.mocWind=wind;
    shader.vertexShader = 'uniform float mocWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.z+=.083*sin(3.14159*uv.x)*sin(3.14159*uv.y)*sin(13.*uv.x-1.4*uv.y+.69*mocWind);');
    shader.fragmentShader='uniform float mocNight;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.74,mocNight);').replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec2 cloth=vMapUv;
      // Three shielded luminaires cross-light the fabric. Pigment determines the reflected radiance.
      float reach=1.-cloth.y, radius=.075+.38*reach;
      vec3 pools=exp(-pow(abs(vec3(cloth.x)-vec3(.17,.50,.83))/radius,vec3(2.)));
      float wash=.255+.31*dot(pools,vec3(1.))/(1.+3.2*reach);
      float thread=1.-smoothstep(.15,.65,fwidth(cloth.x*1200.));
      float weave=1.+.018*thread*cos(cloth.x*7539.);
      reflectedLight.directDiffuse+=mocNight*diffuseColor.rgb*vec3(.91,.95,.91)*wash*weave;
    `);
  };
  const mid=54.9,z=-237.6,w=21.6,h=29.9,top=35.3,cols=24,rows=32;
  const positions=[],uvs=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
    const u=i/cols,v=j/rows;
    const sag=Math.sin(u*Math.PI);
    const drape=.10*Math.sin(u*26+.4)+sag*Math.sin(v*Math.PI)*(.31+.15*Math.sin(u*16+v*2.8));
    positions.push(mid+(u-.5)*w,top-v*h-.15*sag,z+drape);
    uvs.push(u,1-v);
    if(i<cols&&j<rows){const n=j*(cols+1)+i;indices.push(n,n+cols+1,n+1,n+1,n+cols+1,n+cols+2);}
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geom.setIndex(indices); geom.computeVertexNormals(); geom.computeBoundingSphere();
  const print = new T.Mesh(geom,material);
  print.name='暗壳 AI & 光域奖 · 设计黑客松邀请您来参加';
  group.add(print);
  for(const y of [top+.1,top-h-.12]) rod([mid-w/2-.28,y,z],[mid+w/2+.28,y,z],.125,'#798588');
  for(const k of [0,.25,.5,.75,1]){
    const x=mid+(k-.5)*(w-.2);
    rod([x,top+.08,z],[x,37.35,z-.8],.045,'#a1abac');
    rod([x,37.35,z-.8],[x,37.35,z-6.8],.12,'#69767a');
    rod([x,32.3,z-6.8],[x,37.35,z-6.8],.14,'#687477');
    rod([x,34.5,z-6.8],[x,37.35,z-3.65],.076,'#79858a');
  }
  for(const side of [-1,1]){
    const x=mid+side*w/2;
    rod([x,top-h,z],[x+side*.43,top-h-.36,z-4.1],.034,'#7d8788');
  }
  for(const k of [.17,.5,.83]){
    const x=mid+(k-.5)*w;
    rod([x,top+.32,z-.11],[x,top+.31,z+.7],.085,'#6b7476');
    cuboid(steel,x,top+.24,z+.75,1.45,.21,.33,'#4b585a');
    cuboid(lit,x,top+.119,z+.72,1.22,.027,.19,'#e9eee4');
  }
  return {wording:'暗壳 AI & 光域奖 设计黑客松邀请您来参加',size:[w,h],center:[mid,top-h/2,z],triangles:indices.length/3,draws:1};
};
