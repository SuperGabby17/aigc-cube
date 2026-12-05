// Freestanding granite desk and the glazed wall on the visitor's left (+u).
window.FutianVisitorCentre=(()=>{
  const wall=23.97,deskX=19.83,deskZ=15.45;
  const solids=[
    [deskX-1.03,deskX+1.03,deskZ-2.33,deskZ+2.33,.15,1.34],
    [wall-.12,wall+.18,10.95,21.16,.15,9.82],
    [wall-.14,wall+.19,5.02,6.25,.15,3.20],
    [wall-.14,wall+.19,8.48,10.95,.15,3.20],
    [wall-.14,wall+.19,5.02,10.95,3.20,9.82]
  ];
  function build({box,face,clear,taper,mat,c,print,label,lettering}){
    const metal=mat.metal,stone=mat.stone,enamel=10;
    function artFace(x,z0,z1,y0,y1,crop){
      print([[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]],crop);
    }
    // Full-height panels return around the corner. The dark bed of their joints
    // is slightly recessed, so the wall remains closed from the side.
    box(wall+.095,.16,16.055,.16,9.60,10.21,'#666961');
    for(let row=0;row<7;row++)for(let col=0;col<7;col++){
      const h=1.347,w=1.458,y=.31+row*h,z=10.95+(col+.5)*w;
      box(wall-.006,y,z,.144,h-.015,w-.014,['#e0dfcd','#dedfcc','#d9dccd','#deded0'][(2*row+col)%4],enamel);
    }
    box(wall-.009,.151,16.055,.181,.156,10.21,'#474a45',stone);
    // Blue transom, upper frosted lights and two glass leaves parked to the
    // sides of the opening. The passage continues into the circulating aisle.
    for(const z of [5.045,10.94])box(wall,.166,z,.32,9.53,.09,'#a5adb0',metal);
    box(wall-.008,3.20,7.99,.31,1.11,5.88,'#233b64',enamel);
    for(const y of [3.22,3.5,3.87,4.29])box(wall-.17,y,7.99,.025,.024,5.88,'#8495ac',metal);
    box(wall-.002,4.33,7.99,.30,1.15,5.88,'#d8dacc',enamel);
    for(const z of [5.08,7.99,10.9])box(wall,5.55,z,.20,4.19,.065,'#80958e',metal);
    for(const z of [6.54,9.46])box(wall+.026,5.55,z,.14,4.18,2.86,'#a4bec0',enamel);
    for(const [a,b] of [[5.05,6.25],[8.48,10.91]]){
      clear([[wall,.18,a],[wall,.18,b],[wall,3.19,b],[wall,3.19,a]]);
      box(wall-.025,1.10,(a+b)/2,.04,.105,b-a,'#4c374f');
      for(const z of [a,b])box(wall,.18,z,.15,3.01,.045,'#97a8a4',metal);
      box(wall-.10,.93,b-.13,.075,.40,.033,'#b7b9ad',metal);
    }
    // The photograph's desk has a wide metal waist and an inset dark plinth.
    const tiers=[
      [.155,1.58,.48,.09],[.29,1.58,.48,.09],[.34,1.82,.62,.15],
      [.86,2.31,1.01,.22],[.93,2.31,1.01,.22],[1.31,1.97,.61,.16]
    ];
    function ring([y,w,d,b]){
      return [[-d,-w+b],[-d,w-b],[-d+b,w],[d-b,w],[d,w-b],[d,-w+b],[d-b,-w],[-d+b,-w]].map(([x,z])=>[deskX+x,y,deskZ+z]);
    }
    const rings=tiers.map(ring),shades=['#41403b','#5f5a51','#9b998c','#9e9b90','#c3b5a3'];
    for(let level=0;level<rings.length-1;level++)for(let j=0;j<8;j++){
      const k=(j+1)%8;
      face([rings[level][j],rings[level][k],rings[level+1][k],rings[level+1][j]],shades[level],level===3?metal:stone);
    }
    face(rings.at(-1),'#bdb4a2',stone);
    const slope=(ratio,z)=>[deskX-1.016+ratio*.40,.934+ratio*.38,deskZ+z];
    const panel=(left,right,bottom,top)=>[slope(bottom,left),slope(bottom,right),slope(top,right),slope(top,left)];
    face(panel(-1.75,-.61,.09,.90),'#4c514e',metal);
    print(panel(-1.70,-.66,.14,.85).map(([x,y,z])=>[x-.003,y+.003,z]),[265,1034,256,136]);
    print(panel(-.18,1.55,.15,.79).map(([x,y,z])=>[x-.005,y+.005,z]),[540,1035,474,105]);
    box(deskX+.10,1.312,deskZ-.42,.18,.014,.36,'#626d69',metal);
    box(deskX+.13,1.325,deskZ-.42,.014,.114,.34,'#e6e5d5');
    box(deskX+.20,1.315,deskZ+.14,.22,.06,.34,'#373a39');
    // An orchid sprays out from the pot, with individual sepals and a throat.
    const ox=deskX+.16,oz=deskZ+1.08;
    taper(ox,oz,[1.313,1.36,1.61,1.64],[.094,.115,.155,.147],['#bdc1af','#c8cec0','#eff1e1'],mat.jade);
    function stem(a,b,w,colour){
      const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,X=-dz*w/l,Z=dx*w/l;
      face([[a[0]-X,a[1],a[2]-Z],[a[0]+X,a[1],a[2]+Z],[b[0]+X,b[1],b[2]+Z],[b[0]-X,b[1],b[2]-Z]],colour,mat.plaster);
      face([[a[0]-w,a[1],a[2]],[a[0]+w,a[1],a[2]],[b[0]+w,b[1],b[2]],[b[0]-w,b[1],b[2]]],colour,mat.plaster);
    }
    for(let i=0;i<11;i++){
      const a=i*2.4,dx=Math.cos(a),dz=Math.sin(a),len=.24+(i%4)*.025;
      face([[ox,1.62,oz],[ox+dx*.15-dz*.047,1.76,oz+dz*.15+dx*.047],[ox+dx*len,1.56,oz+dz*len],[ox+dx*.15+dz*.047,1.74,oz+dz*.15-dx*.047]],i%2?'#4b693a':'#536e44',mat.leaf);
    }
    for(let i=0;i<7;i++){
      const a=i*2.4,dX=Math.cos(a)*.19,dZ=Math.sin(a)*.26,h=2.00+(i%3)*.085;
      let prev=[ox,1.63,oz];
      for(let j=1;j<=6;j++){
        const t=j/6,p=[ox+dX*t*t,h-(h-1.64)*(1-t)*(1-t)-.075*t*t,oz+dZ*t*t];
        stem(prev,p,.0055,'#577246');prev=p;
        if(j<3)continue;
        const n=[-.93,.17,Math.sin(a)*.55],sz=.043+(j%2)*.009;
        for(let k=0;k<5;k++){
          const theta=k*2*Math.PI/5+.3,v=Math.sin(theta),u=Math.cos(theta),at=(z,y,x)=>[p[0]+n[2]*z+x,p[1]+y,p[2]+z];
          face([p,at(u*sz*.5-v*sz*.37,v*sz*.5+u*sz*.37,-.016),at(u*sz,v*sz,-.018),at(u*sz*.5+v*sz*.37,v*sz*.5-u*sz*.37,-.016)],['#d8a8d7','#c990c8','#edc2df'][(i+j+k)%3],mat.plaster);
        }
        face([[p[0]-.023,p[1]+.013,p[2]],[p[0]-.025,p[1],p[2]+.014],[p[0]-.025,p[1]-.014,p[2]],[p[0]-.025,p[1],p[2]-.014]],'#b8447b',mat.plaster);
      }
    }
    c.save();c.fillStyle='#d9e1d9';c.fillRect(264,1033,258,138);
    c.fillStyle='#38706e';c.fillRect(264,1033,258,25);
    label('访客登记',280,1053,15,'#fffef6',600);label('欢迎来到荣超大厦',281,1089,19,'#324b4c',600);
    for(let j=0;j<2;j++){
      c.fillStyle='#b8c9c2';c.fillRect(280,1103+j*23,222,1);
      label(j?'联系前台':'来访预约',282,1119+j*23,13,'#4a635c');
    }
    c.strokeStyle='#433930';c.lineWidth=4;c.beginPath();c.arc(568,1086,21,0,2*Math.PI);c.stroke();
    label('i',563,1101,39,'#433930',650);
    label('访客服务中心',602,1087,53,'#403a33',650);label('VISITOR SERVICE CENTER',605,1120,17,'#51483c',550);
    c.fillStyle='#e6dfd3';c.fillRect(4,1029,249,247);c.restore();
    const artZ=14.97,w=2.48,h=2.33,y=3.40;
    box(wall-.09,y-.025,artZ,.10,h+.050,w+.050,'#8d816e',metal);
    artFace(wall-.149,artZ-w/2,artZ+w/2,y,y+h,[4,1029,249,247]);
    const state={desk:[deskX,deskZ],painting:false};
    const picture=new Image();
    picture.onload=()=>{c.drawImage(picture,4,1029,249,247);lettering.needsUpdate=true;state.painting=true;};
    picture.src='data:image/webp;base64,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';
    return state;
  }
  return {build,solids};
})();
