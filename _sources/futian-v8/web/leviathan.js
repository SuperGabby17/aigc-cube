// A permanent aircraft shares the city clock with traffic. Its orbital phase
// and passenger identity stay continuous across facade shows and day changes.
window.makeFutianLeviathan = function (parent) {
  const T = THREE, root = new T.Group();
  const hull = makeLeviathanModel(), screen = makeLeviathanScreen();
  root.name = '高空环城 · 先锋飞空艇';
  root.rotation.order = 'YXZ';
  root.add(hull.group, screen.group);
  parent.add(root);
  const duration = 310, angularRate = 2 * Math.PI / duration;
  const centreX = 185, centreZ = -1120, radiusX = 1190, radiusZ = 1640;
  const initialPhase = -Math.PI / 2 - .34;
  const eyeLocal = new T.Vector3(295.5, 45.3, 0), eyeMap = new T.Vector3();
  const forward = new T.Vector3();
  let mounted = false, seconds = 0;
  function update(t) {
    seconds = t;
    const phase = initialPhase + (t % duration) * angularRate;
    const s = Math.sin(phase), c = Math.cos(phase);
    const dx = -radiusX * s, dz = radiusZ * c, dy = 16 * Math.cos(2 * phase);
    root.position.set(centreX + radiusX * c, 782 + 8 * Math.sin(2 * phase), centreZ + radiusZ * s);
    root.rotation.set(.014 + .004 * c, -Math.atan2(dz, dx), Math.atan2(dy,Math.hypot(dx,dz)), 'YXZ');
    hull.update(t);
    screen.update(t);
  }
  function frameSkyline(camera, skylineBlend) {
    if (skylineBlend <= 0) return;
    // Reserve a little sky for the masts. The civic axis and horizon stay level.
    camera.projectionMatrix.elements[9] += .16 * Math.min(1,camera.aspect) * skylineBlend;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }
  function bridgePose() {
    eyeMap.copy(eyeLocal).applyQuaternion(root.quaternion).add(root.position);
    forward.set(1,0,0).applyQuaternion(root.quaternion);
    const {x,y,z} = root.position;
    return {x,y:y-82,z,dx:forward.x,dz:forward.z,width:182,height:176,length:650,
      eye:{x:eyeMap.x,y:eyeMap.y,z:eyeMap.z,yaw:Math.atan2(forward.x,forward.z),pitch:-.14}};
  }
  update(0);
  return {root,update,frameSkyline,bridgePose,pass:0,visible:true,
    setMounted(on){mounted=on;root.visible=!mounted;},
    inspect(){return {flying:true,mounted,elapsed:seconds,pass:0,lap:Math.floor(seconds/duration),duration,position:root.position.toArray(),
      triangles:hull.triangles+4,panels:screen.stats};}};
};
