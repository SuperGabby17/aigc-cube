// Wheel spray sits at the two rear contact patches. Its footprint follows
// wheel track and speed instead of stretching a camera-facing billboard.
window.makeTrafficSpray=function(scene,capacity,clock){
  const T=THREE,pos=[],st=[],index=[];
  for(const side of [-1,1])for(const slope of [.15,.72]){
    const start=pos.length/3;
    for(let i=0;i<=7;i++){
      const u=i/7;
      for(const edge of [-1,1]){
        const fan=.018+.19*u;
        const x=side*(1.+.22*u+fan*edge*(1.-slope));
        const y=.028+.13*Math.sin(Math.PI*u)+fan*edge*slope+.045*u;
        pos.push(x,Math.max(.012,y),-.075-u*1.65);
        st.push(u,edge);
      }
      if(i){const a=start+2*(i-1);index.push(a,a+1,a+2,a+2,a+1,a+3);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('sprayUv',new T.Float32BufferAttribute(st,2));g.setIndex(index);
  const m=new T.ShaderMaterial({uniforms:{seconds:clock},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec2 sprayUv;varying vec2 coords;varying float phase;
      void main(){coords=sprayUv;phase=instanceMatrix[3].x*.29+instanceMatrix[3].z*.17;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float seconds;varying vec2 coords;varying float phase;
      void main(){
        float along=coords.x,edge=abs(coords.y);
        float envelope=(1.-edge*edge)*(1.-along)*(1.-smoothstep(.65,1.,along));
        float pulse=.66+.34*sin(phase-seconds*18.+along*12.+coords.y*3.);
        gl_FragColor=vec4(vec3(.32,.42,.47),.115*envelope*pulse);
        #include <colorspace_fragment>
      }`});
  const mesh=new T.InstancedMesh(g,m,capacity);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=3;
  mesh.name='雨天轮后细水雾';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);return mesh;
};
