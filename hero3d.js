(function () {
  const container = document.getElementById('hero3d');
  if (!container) return;
  const T = window.THREE;

  function fallback() {
    container.classList.add('hero3d-fallback');
  }
  if (!T) { fallback(); return; }

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    fallback();
    return;
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const world = new T.Group();
  scene.add(world);

  scene.add(new T.HemisphereLight(0xfff8e8, 0xc8bba8, 2.2));
  const light = new T.DirectionalLight(0xfff4df, 2.6);
  light.position.set(-4, 9, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.5, far: 25 });
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.025;
  light.shadow.radius = 4;
  scene.add(light);
  const fill = new T.DirectionalLight(0xffffff, 0.7);
  fill.position.set(5, 4, -3);
  scene.add(fill);

  const materials = {};
  function mat(color, extra = {}) {
    const key = color + JSON.stringify(extra);
    if (!materials[key]) materials[key] = new T.MeshStandardMaterial({ color, roughness: 0.72, ...extra });
    return materials[key];
  }

  function add(geometry, color, x, y, z, parent = world) {
    const mesh = new T.Mesh(geometry, typeof color === 'object' ? color : mat(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const boxCache = {};
  function box(w, h, d, color, x, y, z, parent = world, r = 0.06) {
    r = Math.min(r, w / 2.1, h / 2.1, d / 2.1);
    const key = [w, h, d, r].join(',');
    if (!boxCache[key]) {
      const b = r * 0.65;
      const hw = w / 2 - b, hh = h / 2 - b;
      const rr = Math.max(0.001, r - b * 0.4);
      const s = new T.Shape();
      s.moveTo(-hw + rr, -hh);
      s.lineTo(hw - rr, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + rr);
      s.lineTo(hw, hh - rr); s.quadraticCurveTo(hw, hh, hw - rr, hh);
      s.lineTo(-hw + rr, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - rr);
      s.lineTo(-hw, -hh + rr); s.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);
      const g = new T.ExtrudeGeometry(s, {
        depth: Math.max(0.001, d - 2 * b), bevelEnabled: true,
        bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5, steps: 1
      });
      g.center();
      boxCache[key] = g;
    }
    return add(boxCache[key], color, x, y, z, parent);
  }

  function sphere(r, color, x, y, z, parent = world, sx = 1, sy = 1, sz = 1) {
    const m = add(new T.SphereGeometry(r, 32, 24), color, x, y, z, parent);
    m.scale.set(sx, sy, sz);
    return m;
  }

  function cylinder(rt, rb, h, color, x, y, z, parent = world) {
    return add(new T.CylinderGeometry(rt, rb, h, 32), color, x, y, z, parent);
  }

  function limb(a, b, r, color, parent = world) {
    const va = new T.Vector3(...a), vb = new T.Vector3(...b);
    const dir = vb.clone().sub(va);
    const m = add(new T.CylinderGeometry(r, r, Math.max(0.001, dir.length()), 20), color, 0, 0, 0, parent);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    sphere(r, color, ...a, parent);
    sphere(r, color, ...b, parent);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
    return m;
  }

  function group(x, y, z, parent = world) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function plane(w, h, texture, x, y, z, parent) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  const white = 0xfffdf6, navy = 0x12305b, dark = 0x202a38;
  const yellow = 0xffc72c, wood = 0xc99555, skin = 0xd9a17b, hair = 0x2b211f;
  const shirt = 0xf3f1e8, headphone = 0xedc4c2;

  // Rug.
  const rug = group(-0.15, 0, 0.65);
  rug.rotation.y = -0.03;
  box(5.5, .07, 3.8, 0xd99b2b, 0, .035, 0, rug, .03);
  box(5.15, .025, 3.45, 0xf0d875, 0, .08, 0, rug, .01);
  box(4.55, .025, 2.9, 0xe2ac3d, 0, .095, 0, rug, .01);
  box(4.25, .025, 2.6, 0xf2df91, 0, .11, 0, rug, .01);

  // Desk.
  const desk = group(0, 0, -1.05);
  box(4.65, .2, 1.85, white, 0, 1.85, 0, desk, .09);
  [[-2.05, -.68], [2.05, -.68], [-2.05, .68], [2.05, .68]].forEach(([x, z]) => {
    box(.17, 1.75, .17, wood, x, .9, z, desk, .04);
  });
  box(4.1, .12, .12, wood, 0, .55, -.68, desk, .03);

  // Shelves and storage beneath the desk.
  box(1.25, .08, 1.35, 0xe8dfcf, 1.25, .65, 0, desk);
  box(.65, .48, .8, navy, 1.05, .93, -.1, desk);
  box(.32, .4, .7, yellow, 1.58, .89, -.1, desk);

  // Dual monitors.
  function monitor(x, rotation, kind) {
    const m = group(x, 1.96, -1.48);
    m.rotation.y = rotation;
    box(.62, .07, .4, 0x303744, 0, .035, 0, m);
    box(.13, .42, .13, 0x303744, 0, .25, -.03, m);
    box(1.65, 1.12, .13, dark, 0, .98, 0, m, .06);
    const tex = canvasTexture(512, 340, (c, w, h) => {
      c.fillStyle = '#172333'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#243348'; c.fillRect(0, 0, w, 32);
      ['#ff8b78', '#ffc72c', '#8fd0c4'].forEach((col, i) => {
        c.fillStyle = col; c.beginPath(); c.arc(20 + i * 20, 16, 5, 0, Math.PI * 2); c.fill();
      });
      if (kind === 'robot') {
        c.strokeStyle = '#2c4055'; c.lineWidth = 1;
        for (let i = 0; i < w; i += 32) { c.beginPath(); c.moveTo(i, 32); c.lineTo(i, h); c.stroke(); }
        for (let j = 32; j < h; j += 32) { c.beginPath(); c.moveTo(0, j); c.lineTo(w, j); c.stroke(); }
        c.strokeStyle = '#8fd0c4'; c.lineWidth = 18; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(190, 275); c.lineTo(190, 210); c.lineTo(270, 120); c.lineTo(355, 155); c.stroke();
        c.fillStyle = '#ffc72c';
        [[190,210],[270,120],[355,155]].forEach(([a,b]) => { c.beginPath(); c.arc(a,b,15,0,Math.PI*2); c.fill(); });
        c.fillStyle = '#f5f3ec'; c.fillRect(145, 275, 90, 18);
        c.strokeStyle = '#f5f3ec'; c.lineWidth = 8;
        c.beginPath(); c.moveTo(355,155); c.lineTo(380,180); c.moveTo(355,155); c.lineTo(340,190); c.stroke();
        c.fillStyle = '#8fd0c4'; c.font = '20px monospace'; c.fillText('ROS 2 / SIMULATION', 22, 65);
      } else {
        const colors = ['#8fd0c4','#ffc72c','#8db7ef','#f5f3ec','#e9a0a0'];
        for (let i = 0; i < 11; i++) {
          const indent = (i % 4 === 1 || i % 4 === 2) ? 28 : 0;
          let x = 28 + indent;
          for (let j = 0; j < 3; j++) {
            const len = 35 + ((i * 37 + j * 53) % 105);
            c.fillStyle = colors[(i + j) % colors.length];
            c.fillRect(x, 55 + i * 24, len, 9);
            x += len + 12;
          }
        }
      }
    });
    plane(1.49, .97, tex, 0, .98, .071, m);
  }
  monitor(-.92, .12, 'robot');
  monitor(.88, -.12, 'code');

  // Keyboard, mouse and electronics on the desk.
  box(1.15, .045, .36, 0xe5e1d7, -.1, 1.98, -.65, world, .02);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 10; col++) {
      box(.075, .018, .07, 0xffffff, -.57 + col * .104, 2.01, -.76 + row * .105, world, .008);
    }
  }
  sphere(.1, navy, .72, 2.0, -.62, world, .8, .45, 1.2);

  const pcb = group(1.48, 1.98, -.65);
  pcb.rotation.y = -.2;
  box(.62, .045, .43, 0x258c78, 0, 0, 0, pcb, .015);
  box(.18, .05, .18, dark, 0, .045, 0, pcb, .01);
  for (let i = 0; i < 5; i++) {
    box(.035, .035, .08, 0xe6c66d, -.22 + i * .11, .04, -.16, pcb, .005);
    box(.035, .035, .08, 0xe6c66d, -.22 + i * .11, .04, .16, pcb, .005);
  }
  sphere(.025, 0xff5b45, .22, .05, .05, pcb);

  // Small articulated robot arm.
  const robot = group(-1.65, 1.96, -.72);
  cylinder(.27, .3, .12, navy, 0, .06, 0, robot);
  cylinder(.17, .2, .18, yellow, 0, .2, 0, robot);
  const arm = group(0, .28, 0, robot);
  limb([0,0,0], [.05,.48,0], .1, yellow, arm);
  sphere(.14, navy, .05,.48,0,arm);
  limb([.05,.48,0], [.43,.65,.05], .085, yellow, arm);
  sphere(.11, navy, .43,.65,.05,arm);
  limb([.43,.65,.05], [.48,.43,.08], .06, dark, arm);
  box(.2,.05,.08,dark,.48,.4,.08,arm,.015);
  box(.04,.13,.08,dark,.4,.33,.08,arm,.01);
  box(.04,.13,.08,dark,.56,.33,.08,arm,.01);

  // Mug and pencil cup.
  cylinder(.12,.1,.25,yellow,1.95,2.08,-1.35);
  cylinder(.095,.095,.01,0x65432e,1.95,2.21,-1.35);
  const handle = add(new T.TorusGeometry(.08,.025,10,20),yellow,2.09,2.08,-1.35);
  handle.rotation.y = 0;
  cylinder(.13,.12,.3,0x8fb8d8,-2.02,2.1,-1.5);
  [[-.05,navy],[.02,yellow],[.07,0xe58b70]].forEach(([x,col],i) => {
    const p = cylinder(.018,.018,.4,col,-2.02+x,2.3,-1.5+(i-1)*.04);
    p.rotation.z = (i-1)*.15;
  });

  // Chair.
  const chair = group(0,0,.75);
  box(1.05,.16,.95,white,0,.98,0,chair,.08);
  box(1.05,.56,.17,white,0,1.33,.48,chair,.08);
  const metal = 0x777d83;
  [-1,1].forEach(side => {
    limb([side*.43,.98,-.35],[side*.43,.18,-.35],.035,metal,chair);
    limb([side*.43,.18,-.35],[side*.43,.18,.48],.035,metal,chair);
    limb([side*.43,.18,.48],[side*.43,1.25,.48],.035,metal,chair);
  });

  // Sofiya, seated at the desk.
  const person = group(0,0,.55);
  box(.72,.88,.43,shirt,0,1.65,0,person,.2);
  sphere(.17,skin,0,2.12,0,person);
  [-1,1].forEach(side => {
    const collar = new T.Shape();
    collar.moveTo(0,0);
    collar.lineTo(side*.19,.04);
    collar.lineTo(side*.13,-.17);
    collar.closePath();
    add(new T.ExtrudeGeometry(collar,{depth:.025,bevelEnabled:true,bevelSize:.015,bevelThickness:.01,bevelSegments:2}),0xfffdf5,side*.015,2.10,-.235,person);
  });
  const head = group(0,2.62,-.02,person);
  sphere(.57,skin,0,0,-.04,head,1,1.04,.94);

  // Continuous long hair, with a side-swept hairline above the face.
  const hairTexture = canvasTexture(1024,256,(c,w,h)=>{
    c.fillStyle='#2b211f';c.fillRect(0,0,w,h);
    for(let i=0;i<160;i++){
      const x=i/160*w;
      c.strokeStyle=i%3===0?'rgba(91,65,53,.30)':'rgba(12,9,8,.22)';
      c.lineWidth=i%4===0?3:1.5;
      c.beginPath();c.moveTo(x,0);
      c.bezierCurveTo(x+4,h*.3,x-4,h*.7,x+2,h);
      c.stroke();
    }
  });
  const hairMaterial=new T.MeshStandardMaterial({map:hairTexture,roughness:.62,side:T.DoubleSide});
  function smooth(a,b,x){const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  {
    const rows=72,cols=128,positions=[],uvs=[],indices=[];
    for(let i=0;i<=rows;i++){
      for(let j=0;j<=cols;j++){
        const a=-Math.PI+j/cols*Math.PI*2;
        const face=smooth(1.65,2.65,Math.abs(a));
        // Asymmetric forehead line creates a side part.
        const forehead=1.12+.13*Math.sin(a);
        const frontEnd=forehead/(Math.PI/2)*.5;
        const end=1+(frontEnd-1)*face;
        const u=(i/rows)*end;
        let x,y,z;
        if(u<=.5){
          const phi=u/.5*Math.PI/2;
          x=.625*Math.sin(phi)*Math.sin(a);
          y=.06+.625*Math.cos(phi);
          z=-.005+.595*Math.sin(phi)*Math.cos(a);
        }else{
          const p=(u-.5)/.5;
          const rx=.625+.045*Math.sin(Math.PI*p)-.055*p*p;
          const rz=.595-.12*p;
          y=.06-.88*p+Math.pow(p,4)*.035*Math.cos(a*5);
          x=rx*Math.sin(a);
          z=-.005-.055*p*p+rz*Math.cos(a);
        }
        positions.push(x,y,z);
        uvs.push(j/cols,1-i/rows);
      }
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=i*(cols+1)+j,b=a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    g.setIndex(indices);g.computeVertexNormals();
    add(g,hairMaterial,0,0,0,head);
  }

  function curveTube(points,radius,color,parent=head) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return add(new T.TubeGeometry(curve,48,radius,8,false),color,0,0,0,parent);
  }

  // Pale pink over-ear headphones.
  const band=add(new T.TorusGeometry(1,.065,12,64,Math.PI),headphone,0,.06,.02,head);
  band.scale.set(.70,.68,1.25);
  const innerBand=add(new T.TorusGeometry(1,.035,10,64,Math.PI),0x514744,0,.06,.02,head);
  innerBand.scale.set(.65,.62,1.05);
  [-1,1].forEach(side=>{
    sphere(.25,0x8e7772,side*.59,-.02,.02,head,.34,1.12,.88);
    sphere(.25,headphone,side*.67,-.02,.02,head,.43,1.16,.94);
    sphere(.17,0xf8e9e3,side*.755,-.02,.02,head,.20,1.12,.88);
    box(.07,.16,.10,0x77716d,side*.68,.25,.02,head,.025);
  });

  // Face is on the side toward the monitors; subtle head movement reveals part of it.
  [-1,1].forEach(side => {
    sphere(.105,0xfffaf0,side*.20,.015,-.535,head,1,1.22,.40);
    sphere(.065,0x35231c,side*.20-.018,.015,-.574,head,.85,1.25,.35);
    sphere(.035,0x171313,side*.20-.022,.015,-.596,head,.8,1.2,.25);
    sphere(.016,0xffffff,side*.20-.035,.045,-.606,head);
    const brow=sphere(.10,hair,side*.20,.19,-.535,head,1,.20,.25);
    brow.rotation.z=side*-.10;
    const cheek=sphere(.075,0xd99575,side*.31,-.16,-.46,head,1,.55,.12);
    cheek.rotation.y=-side*.55;
  });
  sphere(.06,skin,0,-.09,-.565,head,.8,1,.8);
  curveTube([[-.12,-.25,-.515],[0,-.285,-.535],[.12,-.25,-.515]],.014,0x8c4e3d);

  const arms = [];
  [-1,1].forEach(side => {
    const a = group(side*.38,1.98,0,person);
    limb([0,0,0],[side*.12,-.4,-.12],.14,shirt,a);
    limb([side*.12,-.4,-.12],[side*.02,-.48,-.65],.11,shirt,a);
    sphere(.11,skin,side*.02,-.48,-.7,a);
    arms.push(a);
    limb([side*.2,1.2,0],[side*.25,1.08,-.65],.17,navy,person);
    limb([side*.25,1.08,-.65],[side*.3,.35,-.55],.14,navy,person);
    box(.3,.18,.48,white,side*.3,.27,-.7,person,.08);
  });

  // Wall shelf.
  box(1.65,.12,.48,wood,-1.65,4.05,-2.25,world,.04);
  box(.16,.35,.25,wood,-2.2,3.83,-2.32,world,.03);
  box(.16,.35,.25,wood,-1.1,3.83,-2.32,world,.03);
  [navy,yellow,0xe58b70,0x8fd0c4].forEach((col,i) => {
    const b = box(.18,.62+(i%2)*.12,.32,col,-2.2+i*.21,4.43+(i%2)*.06,-2.25,world,.025);
    if(i===3) b.rotation.z=-.15;
  });
  cylinder(.16,.12,.25,white,-1.15,4.24,-2.23);
  sphere(.2,0x75b83d,-1.15,4.48,-2.23,world,1,1.2,1);

  // Notice board.
  const board = group(.65,4.35,-2.3);
  board.rotation.z = -.025;
  box(2.65,1.65,.16,0xd8c5a5,0,0,0,board,.08);
  box(2.43,1.43,.06,0xa88b70,0,0,.1,board,.03);

  const sketch = canvasTexture(256,320,(c,w,h)=>{
    c.fillStyle='#fffdf6';c.fillRect(0,0,w,h);
    c.strokeStyle='#31557d';c.lineWidth=7;
    c.strokeRect(65,125,126,110);
    c.beginPath();c.arc(128,125,42,Math.PI,0);c.stroke();
    c.beginPath();c.arc(128,175,12,0,Math.PI*2);c.stroke();
    c.strokeStyle='#c5bba9';c.lineWidth=5;
    for(let i=0;i<2;i++){c.beginPath();c.moveTo(45,265+i*20);c.lineTo(210,265+i*20);c.stroke();}
  });
  const note = canvasTexture(256,320,(c,w,h)=>{
    c.fillStyle='#fffdf6';c.fillRect(0,0,w,h);
    c.fillStyle='#ffc72c';c.fillRect(30,55,196,75);
    c.fillStyle='#c5bba9';
    for(let i=0;i<5;i++)c.fillRect(30,160+i*25,i===4?120:196,8);
  });
  function paper(x,y,rot,tex) {
    const p=group(x,y,.15,board);p.rotation.z=rot;
    box(.72,.94,.025,white,0,0,0,p,.01);
    plane(.69,.9,tex,0,0,.016,p);
    sphere(.075,0xe86b70,0,.36,.06,p,1,1,.6);
  }
  paper(-.65,.15,-.08,sketch);
  paper(.62,-.18,.12,note);

  // Framed picture.
  const frame=group(2.85,3.45,-1.95);
  frame.rotation.y=-.18;
  frame.rotation.z=-.08;
  box(1.35,1.12,.14,0x9fc3df,0,0,0,frame,.09);
  box(1.12,.89,.04,0x78a9ce,0,0,.09,frame,.02);
  sphere(.13,white,.25,.18,.13,frame,1,1,.2);
  const mountain=new T.Shape();
  mountain.moveTo(-.5,-.32);mountain.lineTo(-.12,.2);mountain.lineTo(.12,-.08);
  mountain.lineTo(.28,.08);mountain.lineTo(.5,-.32);mountain.closePath();
  add(new T.ShapeGeometry(mountain),white,0,0,.13,frame);

  // Plant.
  const plant=group(3.05,0,-.35);
  cylinder(.48,.36,.85,white,0,.43,0,plant);
  cylinder(.5,.5,.12,0xe9e3d6,0,.86,0,plant);
  cylinder(.43,.43,.02,0x6c5038,0,.93,0,plant);
  cylinder(.485,.47,.08,0xc9b99d,0,.35,0,plant);
  for(let i=0;i<7;i++){
    const pivot=group(0,.9,0,plant);
    pivot.rotation.y=i*Math.PI*2/7;
    const leaf=sphere(.5,i%2?0x91cf32:0x70b92d,.28,.65,0,pivot,.48,1.55,.18);
    leaf.rotation.z=-.48;
  }

  // A small mobile robot on the rug.
  const bot=group(-2.65,.12,1.25);
  bot.rotation.y=.45;
  box(.75,.32,.65,navy,0,.3,0,bot,.1);
  box(.6,.08,.5,yellow,0,.5,0,bot,.03);
  [-1,1].forEach(side=>{
    const wheel=cylinder(.18,.18,.12,dark,side*.43,.2,0,bot);
    wheel.rotation.z=Math.PI/2;
    sphere(.055,0x8fd0c4,side*.16,.34,.34,bot);
  });
  cylinder(.025,.025,.3,dark,0,.68,0,bot);
  sphere(.07,yellow,0,.85,0,bot);

  let targetX=0,targetY=0,currentX=0,currentY=0;
  let dragging=false,lastX=0,dragRotation=0;
  const hero=document.getElementById('hero');

  hero.addEventListener('pointermove',e=>{
    const r=hero.getBoundingClientRect();
    targetX=((e.clientX-r.left)/r.width-.5)*2;
    targetY=((e.clientY-r.top)/r.height-.5)*2;
    if(dragging){
      dragRotation=Math.max(-.65,Math.min(.65,dragRotation+(e.clientX-lastX)*.006));
      lastX=e.clientX;
    }
    if(reduced) render(0);
  });
  hero.addEventListener('pointerleave',()=>{targetX=0;targetY=0;dragging=false;});
  renderer.domElement.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'){dragging=true;lastX=e.clientX;}
  });
  window.addEventListener('pointerup',()=>{dragging=false;});

  function resize(){
    const w=container.clientWidth,h=container.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    const distance=camera.aspect<1 ? 13.8/Math.max(camera.aspect,.65) : Math.max(13.5,14.2/camera.aspect);
    camera.position.set(-.30*distance,.32*distance,.90*distance);
    camera.lookAt(.1,2.2,-.35);
    camera.updateProjectionMatrix();
    render(0);
  }

  function render(t){
    currentX+=(targetX-currentX)*.05;
    currentY+=(targetY-currentY)*.05;
    if(!dragging)dragRotation*=.97;
    world.rotation.y=.12+currentX*.12+dragRotation;
    world.rotation.x=currentY*.025;
    if(!reduced){
      head.rotation.y=Math.sin(t*.0007)*.12;
      arms[0].rotation.x=Math.sin(t*.006)*.025;
      arms[1].rotation.x=Math.sin(t*.006+1.5)*.025;
      arm.rotation.y=Math.sin(t*.001)*.3;
      bot.position.y=.12+Math.sin(t*.002)*.015;
    }
    renderer.render(scene,camera);
  }

  let visible=true;
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(container);
  new ResizeObserver(resize).observe(container);
  resize();

  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    visible=false;
    fallback();
  });

  function loop(t){
    requestAnimationFrame(loop);
    if(visible&&!document.hidden)render(t);
  }
  if(!reduced)requestAnimationFrame(loop);
})();
