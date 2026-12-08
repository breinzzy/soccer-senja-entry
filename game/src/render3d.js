// Drawing only: a Three.js sunset pitch at Tanjung — striped grass, marked
// areas, two goals with nets, floodlights, bamboo stands full of crowd, the
// sea behind the east goal and palm trees. The camera rides high and wide
// and follows the ball gently, broadcast style, so the whole pitch and both
// goals stay in frame and the ball always reads.
import { PALETTE, PITCH } from './config.js';
import { crowdJumpY } from './crowd.js';

const HALF = PITCH.length / 2;
const HALFW = PITCH.width / 2;

function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new window.THREE.CanvasTexture(c);
  t.colorSpace = window.THREE.SRGBColorSpace;
  return t;
}

function skyTexture() {
  return makeCanvas(1024, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.45, PALETTE.skyMid);
    grad.addColorStop(0.75, PALETTE.skyLow);
    grad.addColorStop(1, '#ffd9a0');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff2c8';
    g.beginPath(); g.arc(w * 0.72, h * 0.62, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,242,200,0.35)';
    g.beginPath(); g.arc(w * 0.72, h * 0.62, 90, 0, Math.PI * 2); g.fill();
  });
}

function ballTexture() {
  return makeCanvas(256, 128, (g, w, h) => {
    g.fillStyle = '#f8f8f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1c1c22';
    const spots = [[64, 32], [192, 32], [128, 64], [32, 96], [224, 96], [128, 110]];
    for (const [x, y] of spots) {
      g.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = x + Math.cos(a) * 13; const py = y + Math.sin(a) * 13;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
    }
  });
}

function netTexture() {
  return makeCanvas(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(244,246,238,0.85)';
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
}

function labelSprite(text, bg, fg) {
  const tex = makeCanvas(256, 72, (g, w, h) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect(6, 8, w - 12, h - 16, 14); g.fill();
    g.fillStyle = fg; g.font = 'bold 34px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 1);
  });
  const mat = new window.THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new window.THREE.Sprite(mat);
  sprite.scale.set(5.4, 1.5, 1);
  return sprite;
}

export function createRenderer(canvas) {
  const THREE = window.THREE;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xe8804a, 90, 190);

  const camera = new THREE.PerspectiveCamera(60, 1280 / 480, 0.1, 400);
  camera.position.set(0, 36, 52);

  const hemi = new THREE.HemisphereLight(0xffe0b3, 0x2a6b3c, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb36b, 1.6);
  sun.position.set(40, 38, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -45; sun.shadow.camera.right = 45;
  sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9db8ff, 0.35);
  fill.position.set(-30, 24, 30);
  scene.add(fill);

  // ---- pitch: mowing stripes, lines, boxes, centre circle ----
  const pitchGroup = new THREE.Group();
  scene.add(pitchGroup);
  const stripeCount = 14;
  for (let i = 0; i < stripeCount; i += 1) {
    const mat = new THREE.MeshLambertMaterial({ color: i % 2 ? PALETTE.grassA : PALETTE.grassB });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.length / stripeCount, PITCH.width), mat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(-HALF + (PITCH.length / stripeCount) * (i + 0.5), 0, 0);
    strip.receiveShadow = true;
    pitchGroup.add(strip);
  }
  const lineMat = new THREE.MeshBasicMaterial({ color: PALETTE.line });
  function line(w, d, x, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    pitchGroup.add(m);
  }
  line(PITCH.length, 0.28, 0, -HALFW); line(PITCH.length, 0.28, 0, HALFW);
  line(0.28, PITCH.width, -HALF, 0); line(0.28, PITCH.width, HALF, 0);
  line(0.28, PITCH.width, 0, 0);
  // Penalty and six-yard boxes, both ends.
  for (const s of [-1, 1]) {
    line(11, 0.28, s * (HALF - 5.5), -13); line(11, 0.28, s * (HALF - 5.5), 13);
    line(0.28, 26, s * (HALF - 11), 0);
    line(5.5, 0.28, s * (HALF - 2.75), -8); line(5.5, 0.28, s * (HALF - 2.75), 8);
    line(0.28, 16, s * (HALF - 5.5), 0);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), lineMat);
    spot.rotation.x = -Math.PI / 2; spot.position.set(s * (HALF - 8), 0.02, 0);
    pitchGroup.add(spot);
  }
  const centre = new THREE.Mesh(new THREE.RingGeometry(6.4, 6.68, 48), lineMat);
  centre.rotation.x = -Math.PI / 2; centre.position.set(0, 0.02, 0);
  pitchGroup.add(centre);
  const centreSpot = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), lineMat);
  centreSpot.rotation.x = -Math.PI / 2; centreSpot.position.set(0, 0.02, 0);
  pitchGroup.add(centreSpot);
  // Corner arcs.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.98, 24, 1, 0, Math.PI / 2), lineMat);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = sx * sz > 0 ? Math.PI : Math.PI / 2;
    arc.position.set(sx * HALF, 0.02, sz * HALFW);
    pitchGroup.add(arc);
  }

  // ---- goals: posts, crossbar, net ----
  function buildGoal(side) {
    const g = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf4f6ee, roughness: 0.4 });
    for (const z of [-PITCH.goalWidth / 2, PITCH.goalWidth / 2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, PITCH.goalHeight, 12), postMat);
      post.position.set(0, PITCH.goalHeight / 2, z);
      post.castShadow = true;
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, PITCH.goalWidth + 0.28, 12), postMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0, PITCH.goalHeight, 0);
    g.add(bar);
    const netMat = new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, side: THREE.DoubleSide, opacity: 0.55, depthWrite: false });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalWidth, PITCH.goalHeight), netMat);
    back.position.set(side * -PITCH.goalDepth, PITCH.goalHeight / 2, 0);
    back.rotation.y = side * Math.PI / 2;
    g.add(back);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalDepth, PITCH.goalWidth), netMat);
    top.rotation.x = -Math.PI / 2;
    top.rotation.z = side * Math.PI / 2;
    top.position.set(side * -PITCH.goalDepth / 2, PITCH.goalHeight, 0);
    g.add(top);
    for (const z of [-1, 1]) {
      const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(PITCH.goalDepth, PITCH.goalHeight), netMat);
      sideNet.rotation.y = side * Math.PI / 2;
      sideNet.position.set(side * -PITCH.goalDepth / 2, PITCH.goalHeight / 2, z * PITCH.goalWidth / 2);
      g.add(sideNet);
    }
    g.position.set(side * HALF, 0, 0);
    scene.add(g);
  }
  buildGoal(-1);
  buildGoal(1);

  // ---- surroundings: sea, stands, crowd, palms, floodlights ----
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 60),
    new THREE.MeshLambertMaterial({ color: 0x1d6f8f }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(HALF + 46, -0.15, 0);
  scene.add(sea);
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 70),
    new THREE.MeshLambertMaterial({ color: 0xe8d29a }),
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(HALF + 8, -0.08, 0);
  scene.add(beach);

  // One big stand on the far side (the camera's side stays open, so the
  // near touchline is never hidden behind a roof). A low terrace sits
  // behind the camera and is never in frame.
  const standMat = new THREE.MeshLambertMaterial({ color: PALETTE.stand });
  const crowdGeo = new THREE.BoxGeometry(0.85, 1.05, 0.85);
  const crowdMeshes = [];
  const standZ = -(HALFW + 10);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(PITCH.length + 16, 2.2, 7), standMat);
  stand.position.set(0, 1.1, standZ);
  stand.castShadow = true;
  scene.add(stand);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(PITCH.length + 18, 0.45, 9), new THREE.MeshLambertMaterial({ color: 0x8a2f23 }));
  roof.position.set(0, 6.4, standZ);
  scene.add(roof);
  for (const px of [-30, 0, 30]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6.4, 8), standMat);
    pole.position.set(px, 3.2, standZ - 3.4);
    scene.add(pole);
  }
  {
    // One instanced mesh per shirt colour: each carries its own material
    // colour, so the crowd reads as a bright mosaic with no per-instance
    // colour attribute to lose.
    const dummy = new THREE.Object3D();
    const perColour = 40;
    for (let c = 0; c < PALETTE.crowd.length; c += 1) {
      const mat = new THREE.MeshBasicMaterial({ color: PALETTE.crowd[c] });
      const inst = new THREE.InstancedMesh(crowdGeo, mat, perColour);
      for (let i = 0; i < perColour; i += 1) {
        const idx = c * perColour + i;
        const cx = -PITCH.length / 2 - 4 + (idx % 40) * ((PITCH.length + 8) / 40);
        const row = Math.floor(idx / 40);
        dummy.position.set(cx, 2.6 + row * 0.35, standZ + 1.8 + row * 1.4);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
      crowdMeshes.push({ inst, base: 2.6, count: perColour, side: -1, standZ, offset: c * perColour });
    }
  }
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(PITCH.length + 16, 1.2, 6), standMat);
  terrace.position.set(0, 0.6, HALFW + 16);
  scene.add(terrace);
  // Floodlight towers, well outside the frame's corners — the near ones
  // used to jut into the bottom-right corner as a white slab.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 13, 8), new THREE.MeshLambertMaterial({ color: 0x3a3f4a }));
    pole.position.set(sx * (HALF + 26), 6.5, sz * (HALFW + 28));
    scene.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.6, 0.6), new THREE.MeshBasicMaterial({ color: PALETTE.floodlight }));
    head.position.set(sx * (HALF + 26), 13.4, sz * (HALFW + 28));
    head.lookAt(0, 0, 0);
    scene.add(head);
  }
  // Palm trees along the beach end.
  function palm(x, z, s) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * s, 0.45 * s, 7 * s, 8), new THREE.MeshLambertMaterial({ color: 0x6b4a2a }));
    trunk.position.y = 3.5 * s;
    trunk.rotation.z = 0.12;
    g.add(trunk);
    for (let i = 0; i < 6; i += 1) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.9 * s, 4.4 * s, 4), new THREE.MeshLambertMaterial({ color: 0x2e7d43 }));
      const a = (i / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 1.6 * s, 7 * s, Math.sin(a) * 1.6 * s);
      leaf.rotation.z = Math.cos(a) * 1.1;
      leaf.rotation.x = -Math.sin(a) * 1.1;
      g.add(leaf);
    }
    g.position.set(x, 0, z);
    scene.add(g);
  }
  palm(HALF + 12, -16, 1); palm(HALF + 13, 14, 1.2); palm(HALF + 11, 26, 0.9);
  palm(-HALF - 10, -20, 1.1); palm(-HALF - 12, 18, 1);

  // ---- players and ball ----
  const playerMeshes = new Map();
  const ballShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 }),
  );
  ballShadow.rotation.x = -Math.PI / 2;
  ballShadow.position.y = 0.03;
  scene.add(ballShadow);

  // A gold ring on the grass under the ball, pulsing gently: the ball's
  // position reads at a glance even when it is small, fast or at a
  // controlled player's feet.
  const ballRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.5, 40),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.8, side: THREE.DoubleSide }),
  );
  ballRing.rotation.x = -Math.PI / 2;
  ballRing.position.y = 0.04;
  scene.add(ballRing);

  function buildPlayer(p, team) {
    const g = new THREE.Group();
    const kit = new THREE.MeshLambertMaterial({ color: team.kit });
    const kitLight = new THREE.MeshLambertMaterial({ color: team.kitLight });
    const shorts = new THREE.MeshLambertMaterial({ color: team.shorts });
    const skin = new THREE.MeshLambertMaterial({ color: 0xc98d64 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.55), kit);
    torso.position.y = 1.55;
    torso.castShadow = true;
    g.add(torso);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.22, 0.57), kitLight);
    stripe.position.y = 1.85;
    g.add(stripe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), skin);
    head.position.y = 2.42;
    head.castShadow = true;
    g.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), new THREE.MeshLambertMaterial({ color: 0x1c1a18 }));
    hair.position.y = 2.48;
    g.add(hair);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.36), shorts);
    legL.position.set(-0.24, 0.55, 0);
    legL.castShadow = true;
    g.add(legL);
    const legR = legL.clone();
    legR.position.x = 0.24;
    g.add(legR);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.26), kit);
    armL.position.set(-0.62, 1.55, 0);
    g.add(armL);
    const armR = armL.clone();
    armR.position.x = 0.62;
    g.add(armR);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    ring.visible = false;
    g.add(ring);
    const label = labelSprite(`#${p.number} ${p.name.toUpperCase()}`, 'rgba(16,20,32,0.82)', '#f4f6ee');
    label.position.y = 3.35;
    label.visible = false;
    g.add(label);
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    g.add(shadow);
    scene.add(g);
    playerMeshes.set(p, { group: g, legL, legR, armL, armR, ring, label, phase: Math.random() * 6 });
    return g;
  }

  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 24, 18),
    new THREE.MeshLambertMaterial({ map: ballTexture() }),
  );
  ballMesh.castShadow = true;
  // The ball renders bigger than its physics radius, so it reads at speed
  // in a still frame; the world still simulates the 0.55 ball.
  ballMesh.scale.setScalar(1.6);
  scene.add(ballMesh);

  // The ball's trail: a dotted ribbon behind a fast ball, so a pass that
  // travels and a shot that rises both read at speed in a still frame.
  const TRAIL_N = 16;
  const trailDots = [];
  for (let i = 0; i < TRAIL_N; i += 1) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 10, 8),
      new THREE.MeshBasicMaterial({ color: PALETTE.trail, transparent: true, opacity: 0 }),
    );
    scene.add(dot);
    trailDots.push(dot);
  }
  const trailPoints = [];
  function seedTrail(points) {
    trailPoints.length = 0;
    for (const p of points) trailPoints.push({ x: p[0], y: p[1] ?? 0.55, z: p[2] });
  }
  function updateTrail(ballState) {
    const speed = Math.hypot(ballState.vx, ballState.vz);
    const flying = ballState.owner === null && (speed > 6 || ballState.y > 1.2);
    if (flying) {
      trailPoints.push({ x: ballState.x, y: ballState.y, z: ballState.z });
      while (trailPoints.length > TRAIL_N) trailPoints.shift();
    } else if (trailPoints.length > 0) {
      trailPoints.shift();
    }
    for (let i = 0; i < TRAIL_N; i += 1) {
      const dot = trailDots[i];
      if (i < trailPoints.length) {
        const pt = trailPoints[i];
        const f = (i + 1) / trailPoints.length;
        dot.position.set(pt.x, pt.y, pt.z);
        dot.material.opacity = 0.35 + 0.6 * f;
        dot.scale.setScalar(0.9 + 0.8 * f);
        dot.visible = true;
      } else {
        dot.visible = false;
      }
    }
  }

  let excitement = 0;
  let time = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(ratio);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function screenToPitch(nx, ny) {
    const v = new THREE.Vector3(nx * 2 - 1, -(ny * 2 - 1), 0.5);
    v.unproject(camera);
    const dir = v.sub(camera.position).normalize();
    const t = -camera.position.y / dir.y;
    if (!Number.isFinite(t) || t < 0) return null;
    return { x: camera.position.x + dir.x * t, z: camera.position.z + dir.z * t };
  }

  function render(state, screen, dt) {
    time += dt;
    const ball = state.ball;
    // Broadcast camera: high and wide, eased gently towards the ball, so
    // the whole pitch and both goals stay in frame at any moment. The
    // follow is deliberately light: chasing the ball is what pushed the
    // far goal out of frame in v2.
    const targetX = ball.x * 0.25;
    const want = new THREE.Vector3(targetX, 36, 52);
    camera.position.lerp(want, 0.06);
    camera.lookAt(ball.x * 0.3, 0, ball.z * 0.2);
    // Crowd jumps when excitement is high — a wave sweeps the stand.
    const dummy = new THREE.Object3D();
    for (const crowd of crowdMeshes) {
      for (let i = 0; i < crowd.count; i += 1) {
        const idx = (crowd.offset || 0) + i;
        const row = Math.floor(idx / 40);
        const cx = -PITCH.length / 2 - 4 + (idx % 40) * ((PITCH.length + 8) / 40);
        const jump = crowdJumpY(excitement, time, idx);
        dummy.position.set(cx, crowd.base + row * 0.35 + jump, crowd.standZ + 1.8 + row * 1.4);
        dummy.updateMatrix();
        crowd.inst.setMatrixAt(i, dummy.matrix);
      }
      crowd.inst.instanceMatrix.needsUpdate = true;
    }
    // Players.
    for (const p of state.players) {
      let mesh = playerMeshes.get(p);
      if (!mesh) {
        const team = p.team === 'home'
          ? { kit: 0xd9382b, kitLight: 0xff6a3d, shorts: 0x1d2a4a }
          : { kit: 0x0e7d7b, kitLight: 0x2fd4c8, shorts: 0xf2f0e6 };
        buildPlayer(p, team);
        mesh = playerMeshes.get(p);
      }
      const speed = Math.hypot(p.vx, p.vz);
      mesh.phase += dt * (4 + speed * 1.4);
      const swing = Math.min(speed / 9, 1) * 0.55;
      mesh.legL.rotation.x = Math.sin(mesh.phase) * swing;
      mesh.legR.rotation.x = -Math.sin(mesh.phase) * swing;
      mesh.armL.rotation.x = -Math.sin(mesh.phase) * swing * 0.7;
      mesh.armR.rotation.x = Math.sin(mesh.phase) * swing * 0.7;
      mesh.group.position.set(p.x, 0, p.z);
      mesh.group.rotation.y = -p.facing + Math.PI / 2;
      // A diving keeper leans hard sideways, off the ground.
      if (p.dive > 0) {
        mesh.group.rotation.z = p.diveDir * p.dive * 0.85;
        mesh.group.position.y = p.dive * 0.3;
      } else {
        mesh.group.rotation.z = 0;
      }
      const isControlled = state.controlled === p;
      mesh.ring.visible = isControlled;
      mesh.label.visible = isControlled || p.role === 'GK';
      if (isControlled) mesh.ring.rotation.z = time * 1.5;
    }
    // Ball: spin with its travel, shadow glued to the grass, gold ring
    // marking its spot, trail behind.
    const ballSpeed = Math.hypot(ball.vx, ball.vz);
    ballMesh.position.set(ball.x, ball.y, ball.z);
    ballMesh.rotation.x += (ball.vz * dt) / 0.55;
    ballMesh.rotation.z -= (ball.vx * dt) / 0.55;
    updateTrail(ball);
    ballRing.position.set(ball.x, 0.04, ball.z);
    ballRing.material.opacity = 0.55 + 0.25 * Math.sin(time * 5);
    ballRing.scale.setScalar(1 + 0.08 * Math.sin(time * 5));
    ballShadow.position.set(ball.x, 0.03, ball.z);
    const shadowScale = Math.max(0.45, 1 - (ball.y - 0.55) * 0.16);
    ballShadow.scale.setScalar(shadowScale);
    ballShadow.material.opacity = 0.32 * shadowScale;
    void screen;
    void ballSpeed;
    renderer.render(scene, camera);
  }

  return {
    render,
    resize,
    screenToPitch,
    seedTrail,
    setExcitement(v) { excitement = v; },
    get canvas() { return canvas; },
  };
}
