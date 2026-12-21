import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as P from './props.js';
import { woodTexture, matTexture, stainTexture, labelTexture } from './textures.js';

/*
  The ML engineer's desk: a walnut top, a green cutting mat (a nod to the AI Studio "wrapped" mat),
  one hanging Edison bulb doing all the lighting, and a dozen props that react when clicked.
*/

const MAT_Y = 10; // top of the cutting mat
const HAND = '"Caveat", cursive';
const MONO = '"JetBrains Mono", monospace';
const DISPLAY = '"Anton", Impact, sans-serif';

export function createDesk({ stage, ctx }) {
  const { scene, gl, camera } = stage;
  if (!gl) return null;

  scene.background = new THREE.Color(0x0b0907);
  scene.fog = new THREE.Fog(0x0b0907, 6500, 13500);

  const pmrem = new THREE.PMREMGenerator(gl);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.22;

  /* ---------- lights ---------- */
  const BULB = new THREE.Vector3(780, 1450, -1150);
  const hemi = new THREE.HemisphereLight(0x8a94b8, 0x2a1a10, 0.5);
  scene.add(hemi);
  const spot = new THREE.SpotLight(0xffd29a, 5.2, 0, 0.92, 0.9, 0);
  spot.position.copy(BULB);
  spot.target.position.set(-60, 0, 120);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 300;
  spot.shadow.camera.far = 6000;
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 1.5;
  spot.shadow.radius = 6;
  scene.add(spot, spot.target);
  const glowLight = new THREE.PointLight(0xffb469, 2.2, 0, 0);
  glowLight.position.copy(BULB).add(new THREE.Vector3(0, -180, 0));
  scene.add(glowLight);
  // a faint cold rim from a window we never see, so shadows aren't pitch black
  const rim = new THREE.DirectionalLight(0x6f86c9, 0.35);
  rim.position.set(-3000, 2200, -1800);
  scene.add(rim);
  // torch for when the lights are off
  const torch = new THREE.SpotLight(0xfff3dd, 0, 0, 0.32, 0.55, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.camera.near = 200;
  torch.shadow.camera.far = 12000;
  scene.add(torch, torch.target);

  /* ---------- desk, mat, wall ---------- */
  const desk = new THREE.Mesh(new THREE.BoxGeometry(7800, 140, 5200), new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.62, metalness: 0.02 }));
  desk.position.set(0, -70, -400);
  desk.receiveShadow = true;
  scene.add(desk);

  const matTex = matTexture(65, 45);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(2600, MAT_Y, 1800),
    [0, 1, 2, 3, 4, 5].map((i) => (i === 2 ? new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.78 }) : new THREE.MeshStandardMaterial({ color: 0x2d6b44, roughness: 0.8 })))
  );
  mat.position.set(-80, MAT_Y / 2, 40);
  mat.rotation.y = 0.035;
  mat.receiveShadow = true;
  scene.add(mat);

  const wallTex = labelTexture(512, 512, (c, w, h) => {
    c.fillStyle = '#2b2a26';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.05})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(6, 3);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14000, 6000), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 }));
  wall.position.set(0, 2200, -3000);
  wall.receiveShadow = true;
  scene.add(wall);
  scene.add(corkboard());

  /* ---------- props ---------- */
  const hits = [];
  const items = {};
  const tweens = [];
  const tickers = [];

  function place(obj, x, z, ry = 0, y = MAT_Y) {
    obj.position.set(x, y, z);
    obj.rotation.y = ry;
    scene.add(obj);
    return obj;
  }
  function interactive(obj, info) {
    obj.userData.info = info;
    obj.traverse((m) => {
      if (m.isMesh) {
        m.userData.owner = obj;
        hits.push(m);
      }
    });
    items[info.id] = obj;
    return obj;
  }
  function tween(dur, fn, done) {
    tweens.push({ t0: performance.now(), dur, fn, done });
  }
  const worldOf = (obj, dy = 0) => obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0));

  // bulb
  const bulb = P.bulb();
  const bulbPivot = new THREE.Group();
  bulbPivot.position.set(BULB.x, 4200, BULB.z);
  bulb.position.set(0, BULB.y - 4200 + 190, 0);
  bulbPivot.add(bulb);
  scene.add(bulbPivot);
  interactive(bulb, { id: 'bulb', name: 'The light bulb', hint: 'click to switch it off (or on)' });

  const dustPts = P.dust(170, 1700, 1500);
  dustPts.position.set(BULB.x - 350, MAT_Y, BULB.z + 650);
  scene.add(dustPts);

  // mug + steam + coaster
  const coaster = place(P.coaster(), 980, -380, 0, 0);
  const mug = interactive(place(P.mug(), 980, -380, -0.5, 14), { id: 'mug', name: 'Coffee, mug #3', hint: 'click for a sip' });
  const steam = P.steam();
  steam.position.set(980, 14 + mug.userData.top - 40, -380);
  scene.add(steam);
  coaster.receiveShadow = true;

  // laptop
  const lap = interactive(place(P.laptop(), -1650, -1350, 0.38, 0), { id: 'laptop', name: 'Laptop (training run)', hint: 'click to open a terminal' });

  // books + duck on top
  const books = interactive(place(P.bookStack(), -1500, 160, 0.22, 0), { id: 'books', name: 'Computer-science books', hint: 'click for a review' });
  const duck = interactive(place(P.duck(), -1500, 160, 0.9, books.userData.top), { id: 'duck', name: 'Rubber duck (Minodor-class)', hint: 'click to ask for debugging advice' });

  // pencils
  const cup = interactive(place(P.pencilCup(), 1680, -1050, 0.4, 0), { id: 'cup', name: 'Pen cup', hint: 'pip install sleep' });
  const p1 = P.pencil(700, 0xf3c623);
  p1.rotation.set(0, 0, Math.PI / 2);
  p1.children.forEach((c) => (c.rotation.y += Math.PI / 6));
  const loosePencil = new THREE.Group();
  loosePencil.add(p1);
  interactive(place(loosePencil, 560, 600, -0.5, MAT_Y + 15), { id: 'pencil', name: 'Pencil', hint: 'click to roll it' });
  const pen1 = P.pen(620, 0xe2463b);
  pen1.rotation.set(0, 0, Math.PI / 2);
  const loosePen = new THREE.Group();
  loosePen.add(pen1);
  interactive(place(loosePen, -820, -560, 1.25, MAT_Y + 18), { id: 'pen', name: 'Red pen', hint: 'for grading my own code' });

  // ruler
  interactive(place(P.ruler(), -40, 760, 0.06, MAT_Y), { id: 'ruler', name: 'Ruler, 30 cm', hint: 'click to measure something' });

  // mouse + pad
  const pad = place(P.mousepad(), 1540, 430, -0.12, 0);
  pad.scale.set(0.62, 1, 0.62);
  const mouse = interactive(place(P.mouse(), 1560, 450, -0.25, 8), { id: 'mouse', name: 'Mouse (not a hamster)', hint: 'click it' });

  // phone
  const phone = interactive(place(P.phone(), 1110, 610, 0.26, MAT_Y), { id: 'phone', name: 'Phone', hint: 'click to check notifications' });

  // tomato & Gus
  const tomato = interactive(place(P.tomato(), -760, 720, 0, MAT_Y), { id: 'tomato', name: 'Cherry tomato', hint: 'Gus’s favourite. Click to call him' });
  const gus = place(P.hamster(), -1500, -420, 0, 0);
  gus.scale.setScalar(0.85);
  gus.visible = false;
  interactive(gus, { id: 'gus', name: 'Gus, Chief Compute Officer', hint: 'a hamster of few words' });

  // small things
  const ringObj = interactive(place(P.ring(), 560, 160, 0.4, MAT_Y), { id: 'ring', name: 'A plain gold ring', hint: 'you could put it on…' });
  const cube = interactive(place(P.rubik(), -1180, 690, 0.5, MAT_Y), { id: 'cube', name: 'Rubik’s cube', hint: 'click to twist' });
  const ball = interactive(place(P.football(), 1610, -380, 0.3, 0), { id: 'ball', name: 'Football stress ball', hint: 'click to take a penalty' });
  const paper = interactive(place(P.paperBall(), 1440, -20, 0, 0), { id: 'paper', name: 'model_final_v2_FINAL.py', hint: 'a rejected draft' });
  const plantObj = interactive(place(P.plant(), 1280, -1330, 0, 0), { id: 'plant', name: 'Succulent', hint: 'the only thing here that never overfits' });

  // sticky notes and stickers
  interactive(place(P.stickyNote(['TODO:', '1. fix bug', '2. make 2 new bugs', '3. coffee'], '#ffe066', 0.12), -900, -640, 0, MAT_Y + 0.5), { id: 'todo', name: 'Sticky note', hint: 'my very honest TODO list' });
  interactive(place(P.stickyNote(['↑↑↓↓←→←→', 'B A', '(trust me)'], '#ff9cc2', -0.2), 1520, 830, 0, 0.5), { id: 'konami-note', name: 'Pink sticky note', hint: 'a cheat code? on a desk?' });
  interactive(place(P.stickyNote(['loss ↓', 'me ↑', 'sleep →∅'], '#8fd3ff', 0.35), -1180, -650, 0, MAT_Y + 0.7), { id: 'note2', name: 'Blue sticky note', hint: 'state of the union' });
  const helloSticker = P.sticker((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(6, 6, w - 12, h - 12, 40);
    c.fill();
    c.fillStyle = '#e64b4b';
    c.beginPath();
    c.roundRect(20, 20, w - 40, h - 40, 30);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(34, h * 0.4, w - 68, h * 0.46);
    c.textAlign = 'center';
    c.font = `${h * 0.15}px ${DISPLAY}`;
    c.fillText('HELLO', w / 2, h * 0.2);
    c.font = `600 ${h * 0.08}px ${MONO}`;
    c.fillText('my name is', w / 2, h * 0.32);
    c.fillStyle = '#1b1a17';
    c.font = `700 ${h * 0.2}px ${HAND}`;
    c.fillText('Minodor', w / 2, h * 0.7);
  }, 420, 300);
  interactive(place(helloSticker, 760, -820, -0.22, MAT_Y + 0.4), { id: 'sticker', name: '“Hello my name is” sticker', hint: 'middle names are a choice (not mine)' });
  const pSticker = P.sticker((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#2c4bd1';
    c.beginPath();
    c.arc(w / 2, h / 2, w / 2 - 22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = `${w * 0.2}px ${DISPLAY}`;
    c.fillText('p < 0.05', w / 2, h * 0.52);
    c.font = `600 ${w * 0.06}px ${MONO}`;
    c.fillText('SIGNIFICANTLY COOL', w / 2, h * 0.66);
  }, 240, 240);
  place(pSticker, -1150, 1060, 0.3, 0.6);

  // coffee stains
  const stainTex = stainTexture();
  for (const [x, z, s] of [
    [700, -60, 1],
    [-420, -760, 0.9],
  ]) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(300 * s, 300 * s), new THREE.MeshStandardMaterial({ map: stainTex, transparent: true, depthWrite: false, roughness: 0.8 }));
    st.rotation.x = -Math.PI / 2;
    st.position.set(x, MAT_Y + 0.3, z);
    scene.add(st);
  }

  /* ---------- behaviour ---------- */
  let lightOn = true;
  let sips = 0;
  let twists = 0;
  let quack = 0;
  let gusBusy = false;
  const base = { spot: spot.intensity, glow: glowLight.intensity, hemi: hemi.intensity, rim: rim.intensity, env: scene.environmentIntensity };

  function setLight(on) {
    lightOn = on;
    const k = on ? 1 : 0;
    spot.intensity = base.spot * k;
    glowLight.intensity = base.glow * k;
    hemi.intensity = on ? base.hemi : 0.06;
    rim.intensity = on ? base.rim : 0.12;
    scene.environmentIntensity = on ? base.env : 0.03;
    const u = bulb.userData;
    u.glow.visible = u.halo.visible = on;
    u.glassMat.emissiveIntensity = on ? 1.2 : 0;
    u.glassMat.opacity = on ? 0.55 : 0.3;
    u.filMat.color.set(on ? 0xffe2a8 : 0x3a2a1a);
    dustPts.visible = on;
    torch.intensity = on ? 0 : 9;
    ctx.onLight?.(on);
  }

  const advice = [
    'Have you tried printing the tensor shapes?',
    'It’s an off-by-one. It’s always an off-by-one.',
    'Did you call model.eval()? Quack.',
    'Lower the learning rate. No, lower.',
    'Is the test set leaking into training? Check again.',
    'Explain it to me slowly. …See? You found it.',
    'Restart the kernel. Then restart yourself. Water helps.',
    'Read the error message. The whole thing. Yes, the last line too.',
  ];
  const reviews = {
    'INTRODUCTION TO ALGORITHMS': '“Introduction to Algorithms”: 1,300 pages. The word “introduction” is doing a lot of work. ★★★★★',
    'DEEP LEARNING': '“Deep Learning”: read chapter 6 three times, understood it on the fourth. The book did not change. I did. ★★★★★',
    'ATTENTION IS ALL YOU NEED': '“Attention Is All You Need”: technically a paper, printed and bound out of respect. Coffee stain on page 3 is load-bearing. ★★★★★',
  };

  const actions = {
    bulb() {
      setLight(!lightOn);
      ctx.sfx('switch');
      ctx.egg('lights');
      ctx.say(lightOn ? 'Let there be light (and gradients).' : 'Lights off. Your cursor is a torch now.', worldOf(bulb, -350));
    },
    mug() {
      sips++;
      ctx.sfx('sip');
      ctx.egg('coffee');
      const c = mug.userData.coffee;
      const cr = mug.userData.crema;
      const y0 = mug.position.y;
      tween(900, (k) => {
        const s = Math.sin(k * Math.PI);
        mug.position.y = y0 + s * 160;
        mug.rotation.z = s * 0.35;
      }, () => {
        mug.position.y = y0;
        mug.rotation.z = 0;
      });
      const left = Math.max(0, 4 - sips);
      c.position.y = cr.position.y = 40 + (mug.userData.top - 102) * (left / 4) + 20;
      c.visible = cr.visible = left > 0;
      const lines = ['Sip one: neurons online.', 'Sip two: now I understand backprop.', 'Sip three: now I understand everything.', 'Mug empty. Refilling… productivity restored.'];
      ctx.say(lines[Math.min(sips, 4) - 1], worldOf(mug, mug.userData.top + 140));
      if (left === 0) {
        setTimeout(() => {
          sips = 0;
          c.visible = cr.visible = true;
          c.position.y = mug.userData.top - 62;
          cr.position.y = c.position.y + 0.5;
        }, 2600);
      }
    },
    laptop() {
      ctx.sfx('click');
      ctx.egg('terminal');
      ctx.openTerminal?.();
    },
    books(mesh) {
      const t = mesh?.userData?.title;
      ctx.sfx('thud');
      ctx.egg('books');
      if (mesh) {
        const r0 = mesh.rotation.y;
        tween(500, (k) => (mesh.rotation.y = r0 + Math.sin(k * Math.PI * 3) * 0.04 * (1 - k)), () => (mesh.rotation.y = r0));
      }
      ctx.say(reviews[t] || 'Books: the original pre-trained models.', worldOf(books, 420));
    },
    duck() {
      ctx.sfx('quack');
      ctx.egg('duck');
      const s0 = duck.scale.y;
      tween(420, (k) => {
        const q = Math.sin(k * Math.PI);
        duck.scale.set(1 + q * 0.08, s0 - q * 0.16, 1 + q * 0.08);
      }, () => duck.scale.set(1, 1, 1));
      ctx.say(`🦆 ${advice[quack++ % advice.length]}`, worldOf(duck, 520));
    },
    cup() {
      ctx.sfx('rattle');
      const r0 = cup.rotation.z;
      tween(500, (k) => (cup.rotation.z = r0 + Math.sin(k * Math.PI * 4) * 0.05 * (1 - k)));
      ctx.say('$ pip install sleep\nERROR: No matching distribution found for sleep', worldOf(cup, 820));
    },
    pencil() {
      ctx.sfx('roll');
      const o = items.pencil;
      const x0 = o.position.x, z0 = o.position.z;
      const inner = o.children[0];
      const dir = new THREE.Vector3(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y));
      tween(1200, (k) => {
        const e = Math.sin(k * Math.PI);
        o.position.x = x0 + dir.x * e * 140;
        o.position.z = z0 + dir.z * e * 140;
        inner.rotation.x = e * Math.PI * 2.2;
      }, () => {
        o.position.x = x0;
        o.position.z = z0;
        inner.rotation.x = 0;
      });
    },
    pen() {
      ctx.sfx('click');
      ctx.say('The red pen. Used exclusively on my own code, mostly at 2 a.m.', worldOf(items.pen, 160));
    },
    ruler() {
      ctx.sfx('tick');
      ctx.say('Distance to graduation: June 2028. The ruler is not long enough.', worldOf(items.ruler, 120));
    },
    mouse() {
      ctx.sfx('click');
      const x0 = mouse.position.x;
      tween(380, (k) => (mouse.position.x = x0 + Math.sin(k * Math.PI) * 50), () => (mouse.position.x = x0));
      ctx.say('Note: this is a mouse. Gus is a hamster. He asked me to make that very clear.', worldOf(mouse, 220));
    },
    phone() {
      buzz(true);
    },
    tomato() {
      callGus();
    },
    gus() {
      ctx.sfx('squeak');
      ctx.say('Gus: “…” (He’s a hamster of few words.)', worldOf(gus, 320));
    },
    ring() {
      ctx.sfx('shimmer');
      ctx.egg('ring');
      const r0 = ringObj.rotation.y;
      tween(900, (k) => {
        ringObj.position.y = MAT_Y + Math.sin(k * Math.PI) * 90;
        ringObj.rotation.y = r0 + k * Math.PI * 2;
      }, () => (ringObj.position.y = MAT_Y));
      ctx.ring?.();
    },
    cube() {
      twists++;
      ctx.sfx('twist');
      const { cube: inner, cubies, step } = cube.userData;
      const top = cubies.filter((c) => Math.abs(c.position.y - step) < 1);
      const pivot = new THREE.Group();
      inner.add(pivot);
      top.forEach((c) => pivot.attach(c));
      tween(420, (k) => (pivot.rotation.y = (k * Math.PI) / 2), () => {
        pivot.rotation.y = Math.PI / 2;
        pivot.updateMatrixWorld(true);
        top.forEach((c) => {
          inner.attach(c);
          c.position.set(Math.round(c.position.x / step) * step, Math.round(c.position.y / step) * step, Math.round(c.position.z / step) * step);
        });
        inner.remove(pivot);
      });
      if (twists % 4 === 0) {
        ctx.egg('cube');
        ctx.say('Solved! (It was solved already. I just undid my own changes, like a true engineer.)', worldOf(cube, 320));
      } else ctx.say(['Scrambling…', 'Still scrambling…', 'Almost there. Probably.'][(twists % 4) - 1], worldOf(cube, 320));
    },
    ball() {
      ctx.sfx('boing');
      ctx.egg('ball');
      const b = ball.userData.ball;
      tween(1100, (k) => {
        const h = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 420;
        b.position.y = 105 + h;
        b.rotation.x = k * 8;
      }, () => (b.position.y = 105));
      const sides = ['left', 'right', 'centre'];
      ctx.say(`Penalty! …Saved. The goalkeeper model learned you always shoot ${sides[Math.floor(Math.random() * 3)]}.`, worldOf(ball, 420));
    },
    paper() {
      ctx.sfx('crumple');
      ctx.egg('paper');
      const o = paper;
      const y0 = o.position.y;
      tween(700, (k) => {
        o.position.y = y0 + Math.sin(k * Math.PI) * 220;
        o.rotation.z = k * 3;
      }, () => (o.position.y = y0));
      ctx.say('model_final_v2_FINAL.py: “Reviewer 2 would like to see more baselines.”', worldOf(paper, 300));
    },
    plant() {
      ctx.sfx('rustle');
      const r0 = plantObj.rotation.z;
      tween(800, (k) => (plantObj.rotation.z = r0 + Math.sin(k * Math.PI * 4) * 0.04 * (1 - k)));
      ctx.say('Watered weekly. Never overfits. A better role model than most of my models.', worldOf(plantObj, 600));
    },
    todo() {
      ctx.sfx('paper');
      ctx.say('Step 2 is the only one I never forget.', worldOf(items.todo, 120));
    },
    'konami-note'() {
      ctx.sfx('paper');
      ctx.say('↑ ↑ ↓ ↓ ← → ← → B A … try typing it. Anywhere.', worldOf(items['konami-note'], 120));
    },
    note2() {
      ctx.sfx('paper');
      ctx.say('A very honest status report.', worldOf(items.note2, 120));
    },
    sticker() {
      ctx.sfx('peel');
      ctx.say('Minodor: my real middle name. Sounds like a wizard. Codes like a Ciprian.', worldOf(items.sticker, 120));
    },
  };

  function callGus() {
    if (gusBusy) return;
    gusBusy = true;
    ctx.egg('gus');
    ctx.sfx('squeak');
    const start = new THREE.Vector3(-1500, 0, -420);
    const end = tomato.position.clone().add(new THREE.Vector3(-150, -MAT_Y, -60));
    gus.visible = true;
    gus.position.copy(start);
    gus.lookAt(end.x, 0, end.z);
    ctx.say('Gus has entered the chat.', worldOf(books, 520));
    const run = (from, to, dur, done) => {
      tween(dur, (k) => {
        gus.position.lerpVectors(from, to, k);
        gus.position.y = (to.y > 0 ? MAT_Y : 0) * k + Math.abs(Math.sin(k * Math.PI * 9)) * 26;
        gus.rotation.z = Math.sin(k * Math.PI * 9) * 0.05;
      }, done);
    };
    run(start, end, 1700, () => {
      gus.position.y = MAT_Y;
      ctx.sfx('munch');
      const s0 = tomato.scale.x;
      tween(1600, (k) => {
        const s = s0 * (1 - k * 0.85);
        tomato.scale.setScalar(Math.max(0.15, s));
        gus.scale.setScalar(0.85 + Math.sin(k * Math.PI * 8) * 0.02);
      }, () => {
        tomato.visible = false;
        ctx.say('Tomato processed. Gus approves. Compute restored.', worldOf(gus, 300));
        const back = start.clone();
        gus.lookAt(back.x, gus.position.y, back.z);
        run(gus.position.clone(), back, 1700, () => {
          gus.visible = false;
          setTimeout(() => {
            tomato.scale.setScalar(1);
            tomato.visible = true;
            gusBusy = false;
          }, 2500);
        });
      });
    });
  }

  let buzzT = 30 + Math.random() * 20;
  function buzz(clicked) {
    ctx.sfx('buzz');
    phone.userData.wake();
    const x0 = phone.position.x;
    tween(600, (k) => (phone.position.x = x0 + Math.sin(k * Math.PI * 16) * 6 * (1 - k)), () => (phone.position.x = x0));
    if (clicked) {
      ctx.egg('phone');
      ctx.say('Mama: “Ai mâncat?” (Romanian for “Have you eaten?”, sent every few hours, like a cron job.)', worldOf(phone, 160));
    }
  }

  /* ---------- picking ---------- */
  function hitTest(x, y) {
    const ray = stage.pick(x, y);
    const hit = ray.intersectObjects(hits, false).find((h) => h.object.visible && isVisible(h.object));
    if (!hit) return null;
    const owner = hit.object.userData.owner;
    return { owner, mesh: hit.object, info: owner.userData.info, point: hit.point };
  }
  function isVisible(o) {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  }

  function click(x, y) {
    const h = hitTest(x, y);
    if (!h) return false;
    const fn = actions[h.info.id];
    if (fn) fn(h.mesh);
    return true;
  }

  // torch aims where the pointer points
  const deskPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MAT_Y);
  const aim = new THREE.Vector3();
  function pointer(x, y) {
    if (lightOn) return;
    const ray = stage.pick(x, y).ray;
    if (ray.intersectPlane(deskPlane, aim)) torch.target.position.copy(aim);
  }

  /* ---------- frame ---------- */
  let lapT = 0;
  function update(dt, t) {
    // the bulb sways a little, so the light (and every shadow) breathes
    const sway = Math.sin(t * 0.55) * 0.018 + Math.sin(t * 0.21) * 0.01;
    bulbPivot.rotation.z = sway;
    bulbPivot.rotation.x = Math.cos(t * 0.43) * 0.012;
    bulb.updateMatrixWorld(true);
    const bp = bulb.getWorldPosition(new THREE.Vector3());
    spot.position.set(bp.x, bp.y - 200, bp.z);
    glowLight.position.set(bp.x, bp.y - 200, bp.z);
    if (lightOn) {
      const flicker = 1 + Math.sin(t * 23) * 0.004 + Math.sin(t * 7.3) * 0.006;
      spot.intensity = base.spot * flicker;
    }
    torch.position.copy(camera.position).add(new THREE.Vector3(260, -120, 0));
    steam.userData.update(t, lightOn ? 1 : 0.35);
    if (dustPts.visible) dustPts.userData.update(t);

    lapT += dt;
    if (lapT > 0.7) {
      lapT = 0;
      lap.userData.tick();
    }
    phone.userData.tick(dt);
    buzzT -= dt;
    if (buzzT < 0) {
      buzzT = 45 + Math.random() * 40;
      buzz(false);
    }
    duck.userData.hat.rotation.y = Math.sin(t * 0.7) * 0.05;

    const now = performance.now();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const k = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        tweens.splice(i, 1);
        tw.done?.();
      }
    }
    for (const f of tickers) f(dt, t);
  }

  return {
    MAT_Y,
    restPosition: new THREE.Vector3(-40, MAT_Y + 1, 20),
    update,
    hitTest,
    click,
    pointer,
    setLight,
    get lightOn() {
      return lightOn;
    },
    callGus,
    items,
  };
}

/* a cork board on the wall, mostly in shadow: an exam timetable, a mountain postcard, a loss curve */
function corkboard() {
  const g = new THREE.Group();
  const cork = labelTexture(1024, 640, (c, w, h) => {
    c.fillStyle = '#9b6b3f';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = `rgba(${Math.random() < 0.5 ? '60,35,15' : '200,160,110'},${Math.random() * 0.35})`;
      c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    c.strokeStyle = '#4a3220';
    c.lineWidth = 30;
    c.strokeRect(0, 0, w, h);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2600, 1600, 30), new THREE.MeshStandardMaterial({ map: cork, roughness: 1 }));
  g.add(board);
  const papers = [
    { x: -820, y: 200, w: 640, h: 460, r: -0.04, draw: (c, w, h) => {
      c.fillStyle = '#f4efe3';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#1b1a17';
      c.font = `64px ${DISPLAY}`;
      c.fillText('EXAM SEASON', 40, 90);
      c.font = `500 30px ${MONO}`;
      ['MON  Algorithms', 'WED  Probability', 'FRI  Databases', 'SAT  sleep (tentative)'].forEach((l, i) => c.fillText(l, 40, 170 + i * 60));
    } },
    { x: 60, y: 260, w: 520, h: 380, r: 0.05, draw: (c, w, h) => {
      const g2 = c.createLinearGradient(0, 0, 0, h);
      g2.addColorStop(0, '#9ec5ff');
      g2.addColorStop(1, '#f7e3c1');
      c.fillStyle = g2;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#3d5a80';
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(w * 0.3, h * 0.35);
      c.lineTo(w * 0.5, h * 0.6);
      c.lineTo(w * 0.72, h * 0.25);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.moveTo(w * 0.72, h * 0.25);
      c.lineTo(w * 0.66, h * 0.36);
      c.lineTo(w * 0.78, h * 0.36);
      c.fill();
      c.fillStyle = '#1b1a17';
      c.font = `700 44px ${HAND}`;
      c.fillText('next: mountains ⛰', 24, h - 26);
    } },
    { x: 860, y: 120, w: 560, h: 420, r: -0.07, draw: (c, w, h) => {
      c.fillStyle = '#fffdf6';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9c2b0';
      for (let i = 1; i < 8; i++) {
        c.beginPath();
        c.moveTo(40, i * 50);
        c.lineTo(w - 30, i * 50);
        c.stroke();
      }
      c.strokeStyle = '#e2463b';
      c.lineWidth = 6;
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const x = 50 + i * 6, y = 60 + 300 * Math.exp(-i / 14) + Math.sin(i) * 6;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
      c.fillStyle = '#1b1a17';
      c.font = `700 46px ${HAND}`;
      c.fillText('it goes down!!', 240, 200);
    } },
  ];
  for (const p of papers) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), new THREE.MeshStandardMaterial({ map: labelTexture(p.w, p.h, p.draw), roughness: 0.9 }));
    m.position.set(p.x, p.y, 18);
    m.rotation.z = p.r;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(16, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe2463b, roughness: 0.3 }));
    pin.position.set(p.x, p.y + p.h / 2 - 30, 34);
    g.add(m, pin);
  }
  g.position.set(-600, 1500, -2980);
  g.traverse((m) => m.isMesh && (m.receiveShadow = true));
  return g;
}
