// Receiver for the white channel letters on Rongchao's photographed north curtain wall.
// Coordinates below are pixels within the existing 768 × 460 rectified facade photograph.
(() => {
  'use strict';
  const T=THREE;
  const outlines=[
    'M15 33 L37 32 L39 35 Q48 30 57 30 Q66 30 70 35 Q78 29 87 29 Q112 27 113 48 L113 72 L89 72 L89 48 Q89 42 84 42 Q79 42 78 48 L78 73 L53 73 L53 49 Q53 44 47 44 Q41 44 40 49 L40 74 L15 74 Z',
    'M117 30 Q127 29 143 28 Q166 26 174 34 Q178 38 177 46 L177 64 Q177 69 179 72 L155 72 L153 68 Q147 73 135 74 Q118 75 115 67 Q112 63 116 55 Q120 49 136 48 Q154 46 154 42 Q154 38 146 38 Q140 38 139 42 L118 43 Z M153 53 Q149 55 143 56 Q138 56 138 60 Q138 65 144 64 Q154 63 153 53 Z',
    'M186 18 L211 17 L211 29 L220 29 L220 39 L211 39 L211 56 Q211 60 219 59 L219 71 L201 71 Q187 71 186 62 L186 40 L178 40 L178 29 L186 29 Z',
    'M221 29 L244 28 L245 33 Q250 28 261 28 L261 43 Q245 42 245 50 L245 70 L220 71 Z',
    'M261 28 L285 27 L285 70 L261 70 Z M261 16 L285 15 L285 24 L261 25 Z',
    'M286 27 L309 27 L315 36 L322 27 L343 26 L328 49 L344 69 L321 70 L313 59 L307 70 L284 70 L301 48 Z'
  ];
  // The common atlas carries the sign face, cabinet edge and lamp spill in separate channels.
  function makeAtlas(){
    const W=1024,H=192, scale=1.92, ox=5,oy=3;
    const make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
    const mask=make(),ctx=mask.getContext('2d');ctx.fillStyle='#fff';ctx.setTransform(scale,0,0,scale,ox*scale,oy*scale);
    for(const path of outlines)ctx.fill(new Path2D(path),'evenodd');
    function alignedText(value,left,top,width,height,weight){
      ctx.save();ctx.font=weight+' 42px "PingFang SC","Microsoft YaHei",sans-serif';
      const m=ctx.measureText(value),bw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,bh=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
      ctx.translate(left,top);ctx.scale(width/bw,height/bh);ctx.fillText(value,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);ctx.restore();
    }
    alignedText('矩阵股份',360,25,143,26,800);alignedText('股票代码:301365',361,54,140,13,650);
    function layer(blur,dx,dy){
      const c=make(),a=c.getContext('2d');a.filter=blur?'blur('+blur+'px)':'none';a.drawImage(mask,dx,dy);return a.getImageData(0,0,W,H).data;
    }
    const body=layer(0,0,0),edge=layer(0,2.1,3.1),spill=layer(6,0,1),spread=layer(15,0,1);
    const c=make(),p=c.getContext('2d'),im=p.createImageData(W,H);
    for(let i=0;i<im.data.length;i+=4){
      im.data[i]=body[i+3];im.data[i+1]=edge[i+3];im.data[i+2]=Math.min(255,spill[i+3]*.68+spread[i+3]*.32);im.data[i+3]=255;
    }
    p.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.anisotropy=2;
    return {tex,rect:[-ox,-oy,W/scale-ox,H/scale-oy]};
  }
  window.makeMatrixSign=(scene,geo)=>{
    const host=geo.buildings.find(b=>b.id===geo.landmarks.rongchao.id);
    const ring=host.outer.slice(0,-1);
    const edges=ring.map((a,i)=>[a,ring[(i+1)%ring.length]]).filter(([a,b])=>Math.abs(a[0]-b[0])>20);
    const [start,end]=edges.sort((a,b)=>b[0][1]+b[1][1]-a[0][1]-a[1][1])[0].sort((a,b)=>a[0]-b[0]);
    const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    const top=host.height-.48,bottom=host.height*.49,mask=makeAtlas();
    const at=(u,v)=>[start[0]+dx*u/768+nx*.485,top-(top-bottom)*v/460,start[1]+dz*u/768+nz*.485];
    const [x0,y0,x1,y1]=mask.rect;
    const points=[at(x0,y1),at(x1,y1),at(x1,y0),at(x0,y0)];
    const group=new T.Group();group.name='荣超大厦 · 北立面 matrix 白色 LED 发光字';
    const [cx,cz]=FutianLayout.center(host);
    group.position.set(cx,0,cz);scene.add(group);
    const geoSign=new T.BufferGeometry();
    geoSign.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,y,z])=>[x-cx,y,z-cz]),3));
    geoSign.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));geoSign.setIndex([0,1,2,0,2,3]);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{matrixLightMask:{value:mask.tex}},
      vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 st;uniform sampler2D matrixLightMask;
      void main(){
        vec3 mask=texture2D(matrixLightMask,st).rgb;
        float edge=max(0.,mask.g-mask.r),body=mask.r;
        float spill=max(0.,mask.b-body*.55)*.47;
        float alpha=clamp(body+edge*.87+spill,0.,1.);
        if(alpha<.003)discard;
        vec3 color=(vec3(2.12,2.21,2.30)*body+vec3(.08,.135,.17)*edge*.87+vec3(.64,.82,1.03)*spill)/max(.001,alpha);
        gl_FragColor=vec4(color,alpha);
        #include <colorspace_fragment>
      }`});
    const panel=new T.Mesh(geoSign,mat);panel.renderOrder=2;panel.name='实拍定位 · matrix / 矩阵股份';group.add(panel);
    const center=at(257,46);
    return {group,center,stats:{draws:1,triangles:2,width:(503-15)*length/768,height:(74-15)*(top-bottom)/460},
      setNight(on){group.visible=Boolean(on);const s=on?FutianLayout.buildingFactor(host):1;group.scale.set(s,1,s);}
    };
  };
})();
