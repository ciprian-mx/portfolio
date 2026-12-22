import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as P from './props.js';
import { deskPad, leatherBump, wallpaper, woodTexture } from './textures.js';
import { drawRosette, guilloche } from '../book/art.js';

/*
  The ML engineer's desk after hours: smoked walnut, a navy leather pad tooled in gold, one hanging
  Edison bulb doing the lighting, a hologram doing the showing off, and props that react when clicked.
*/

const MAT_Y = 10; // top of the desk pad
const SERIF = '"Bona Nova", Georgia, serif';

export function createDesk({ stage, ctx }) {
  const { scene, gl, camera } = stage;
  if (!gl) return null;

  scene.background = new THREE.Color(0x070c0a);
  scene.fog = new THREE.Fog(0x070c0a, 6500, 13500);

  const pmrem = new THREE.PMREMGenerator(gl);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.24;
  P.setEnvironment(scene.environment);

  /* ---------- lights ---------- */
  const BULB = new THREE.Vector3(780, 1450, -1150);
  const hemi = new THREE.HemisphereLight(0x9db6c4, 0x1c1712, 0.55);
  scene.add(hemi);
  const spot = new THREE.SpotLight(0xffdcae, 5.4, 0, 0.92, 0.9, 0);
  spot.position.set(BULB.x, BULB.y - 10, BULB.z);
  spot.target.position.set(-60, 0, 120);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.camera.near = 300;
  spot.shadow.camera.far = 6000;
  spot.shadow.bias = -0.0004;
  spot.shadow.normalBias = 1.5;
  spot.shadow.radius = 6;
  spot.shadow.autoUpdate = false; // shadows are only redrawn when something that casts one moves (refreshShadows)
  spot.shadow.needsUpdate = true;
  scene.add(spot, spot.target);
  const glowLight = new THREE.PointLight(0xffc68a, 1.7, 0, 0);
  glowLight.position.copy(spot.position);
  scene.add(glowLight);
  // a faint cold rim from a window we never see, so shadows aren't pitch black
  const rim = new THREE.DirectionalLight(0x6fa3b8, 0.4);
  rim.position.set(-3000, 2200, -1800);
  scene.add(rim);
  // torch for when the lights are off
  const torch = new THREE.SpotLight(0xfff3dd, 0, 0, 0.32, 0.55, 0);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.camera.near = 200;
  torch.shadow.camera.far = 12000;
  torch.shadow.autoUpdate = false;
  torch.shadow.needsUpdate = true;
  scene.add(torch, torch.target);

  /* ---------- desk, pad, wall ---------- */
  const desk = new THREE.Mesh(new THREE.BoxGeometry(7800, 140, 5200), new THREE.MeshPhysicalMaterial({ map: woodTexture(), roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.34 }));
  desk.position.set(0, -70, -400);
  desk.receiveShadow = true;
  scene.add(desk);

  const pad = deskPad(65, 45);
  const top = new THREE.MeshStandardMaterial({ map: pad.map, roughnessMap: pad.metal, metalnessMap: pad.metal, roughness: 1, metalness: 1, bumpMap: leatherBump(), bumpScale: 1.5 });
  const edge = new THREE.MeshStandardMaterial({ color: 0x0d1628, roughness: 0.7 });
  const mat = new THREE.Mesh(new THREE.BoxGeometry(2600, MAT_Y, 1800), [edge, edge, top, edge, edge, edge]);
  mat.position.set(-80, MAT_Y / 2, 40);
  mat.rotation.y = 0.035;
  mat.receiveShadow = true;
  mat.castShadow = true;
  scene.add(mat);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14000, 6000), new THREE.MeshStandardMaterial({ map: wallpaper(), roughness: 0.9 }));
  wall.position.set(0, 2200, -3000);
  wall.receiveShadow = true;
  scene.add(wall);
  scene.add(gallery());

  /* ---------- props ---------- */
  const hits = [];
  const items = {};
  const tweens = [];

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
  // The desk is only drawn when it has to be, so whatever changes it says so. 1: the picture, 2: the shadows too
  let changed = 2;
  const touch = (n = 2) => (changed = Math.max(changed, n));
  const later = (ms, fn) => setTimeout(() => (fn(), touch()), ms);
  const worldOf = (obj, dy = 0) => obj.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, dy, 0));

  // bulb
  const bulb = P.bulb();
  const bulbPivot = new THREE.Group();
  bulbPivot.position.set(BULB.x, 4200, BULB.z);
  bulb.position.set(0, BULB.y - 4200 + 190, 0);
  bulbPivot.add(bulb);
  scene.add(bulbPivot);
  interactive(bulb, { id: 'bulb', name: 'The light bulb', hint: 'Click to switch it off (or on)' });

  const dustPts = P.dust(170, 1700, 1500);
  dustPts.position.set(BULB.x - 350, MAT_Y, BULB.z + 650);
  scene.add(dustPts);

  // mug + steam + coaster
  place(P.coaster(), 980, -380, 0, 0);
  const mug = interactive(place(P.mug(), 980, -380, -0.5, 13), { id: 'mug', name: 'Coffee, cup number three', hint: 'Click for a sip' });
  const steam = P.steam();
  steam.position.set(980, 14 + mug.userData.top - 40, -380);
  scene.add(steam);

  // laptop
  const lap = interactive(place(P.laptop(), -1650, -1350, 0.38, 0), { id: 'laptop', name: 'Laptop, mid training run', hint: 'Click to open a terminal' });

  // books + duck on top
  const books = interactive(place(P.bookStack(), -1395, 150, 0.2, 0), { id: 'books', name: 'Computer science, bound in cloth', hint: 'Click a volume for a review' });
  const duck = interactive(place(P.duck(), -1290, 130, -0.62, books.userData.top), { id: 'duck', name: 'Senior debugging duck', hint: 'Click to ask for advice' });

  // pencils
  const cup = interactive(place(P.pencilCup(), 1680, -1050, 0.4, 0), { id: 'cup', name: 'Pen cup', hint: 'pip install sleep' });
  const p1 = P.pencil(700, 0x1c4738);
  p1.rotation.set(0, 0, Math.PI / 2);
  p1.children.forEach((c) => (c.rotation.y += Math.PI / 6));
  const loosePencil = new THREE.Group();
  loosePencil.add(p1);
  interactive(place(loosePencil, 580, 600, -0.5, MAT_Y + 15), { id: 'pencil', name: 'Pencil', hint: 'Click to roll it' });
  const pen1 = P.pen(660, 0x14233f);
  pen1.rotation.set(0, 0, Math.PI / 2);
  const loosePen = new THREE.Group();
  loosePen.add(pen1);
  interactive(place(loosePen, -700, -455, 1.2, MAT_Y + 21), { id: 'pen', name: 'Fountain pen', hint: 'For signing off my own pull requests' });

  // ruler
  interactive(place(P.ruler(), -40, 760, 0.06, MAT_Y), { id: 'ruler', name: 'Brass ruler, 30 cm', hint: 'Click to measure something' });

  // mouse + pad
  const mouseMat = place(P.mousepad(), 1540, 430, -0.12, 0);
  mouseMat.scale.set(0.62, 1, 0.62);
  const mouse = interactive(place(P.mouse(), 1560, 450, -0.25, 8), { id: 'mouse', name: 'Mouse (not a hamster)', hint: 'Click it. It’s what it’s for' });

  // phone
  const phone = interactive(place(P.phone(), 1110, 610, 0.26, MAT_Y), { id: 'phone', name: 'Phone', hint: 'Click to check notifications' });

  // tomato & Gus
  const tomato = interactive(place(P.tomato(), -760, 720, 0, MAT_Y), { id: 'tomato', name: 'Cherry tomato', hint: 'Gus’s favourite. Click to call him' });
  const gus = place(P.hamster(), -1500, -420, 0, 0);
  gus.scale.setScalar(0.85);
  gus.visible = false;
  interactive(gus, { id: 'gus', name: 'Gus, Chief Compute Officer', hint: 'A hamster of few words' });

  // small things
  const ringObj = interactive(place(P.ring(), 560, 160, 0.4, MAT_Y), { id: 'ring', name: 'A plain gold ring', hint: 'You could put it on…' });
  const cube = interactive(place(P.rubik(), -1180, 690, 0.5, MAT_Y), { id: 'cube', name: 'Rubik’s cube, boardroom edition', hint: 'Click to twist' });
  const ball = interactive(place(P.football(), 1610, -380, 0.3, 0), { id: 'ball', name: 'Match ball, 1934 or so', hint: 'Click to bounce it' });
  const paper = interactive(place(P.paperBall(), 1440, -20, 0, 0), { id: 'paper', name: 'model_final_v2_FINAL.py', hint: 'A rejected draft' });
  const plantObj = interactive(place(P.plant(), 1280, -1330, 0, 0), { id: 'plant', name: 'Succulent', hint: 'The only thing here that never overfits' });

  // cards, a name plate, a coin, and the hologram
  interactive(place(P.noteCard(['1. Fix bug', '2. Make two new bugs', '3. Coffee'], { title: 'To do', rot: 0.1, w: 372, h: 266 }), -890, -650, 0, MAT_Y + 0.5), { id: 'todo', name: 'To do', hint: 'My very honest list' });
  interactive(place(P.noteCard(['\u2191 \u2191 \u2193 \u2193', '\u2190 \u2192 \u2190 \u2192 B A'], { dark: true, title: 'Trust me:', rot: 0.14, w: 372, h: 262 }), -560, -1120, 0, 0.5), { id: 'konami-note', name: 'A card with a code', hint: 'For whom? For you' });
  interactive(place(P.noteCard(['loss \u2193', 'me \u2191', 'sleep \u2192 \u2205'], { rot: 0.24, w: 270, h: 215 }), -1235, -640, 0, MAT_Y + 0.7), { id: 'note2', name: 'State of the union', hint: 'Updated nightly' });
  interactive(place(P.nameplate(), 730, -960, -0.14, 0), { id: 'sticker', name: 'Name plate', hint: 'Middle names are a choice (not mine)' });
  interactive(place(P.coin(), 730, 350, 0.3, MAT_Y), { id: 'coin', name: 'Commemorative coin', hint: 'Click to test a hypothesis' });
  const holo = interactive(place(P.hologram(), 60, -1090, 0, 0), { id: 'holo', name: 'Desk hologram', hint: 'Click to change the shape' });
  const holoLight = new THREE.PointLight(0x7ff0cf, 0.55, 1500, 0.6);
  holoLight.position.set(60, 300, -1010);
  scene.add(holoLight);

  /* ---------- behaviour ---------- */
  let lightOn = true;
  let sips = 0;
  let twists = 0;
  let quack = 0;
  let gusBusy = false;
  let flips = 0;
  const base = { spot: spot.intensity, glow: glowLight.intensity, hemi: hemi.intensity, rim: rim.intensity, env: scene.environmentIntensity };

  const shiny = new Set();
  scene.traverse((o) => {
    for (const m of [].concat(o.material || [])) if (m.envMap) shiny.add(m);
  });
  shiny.forEach((m) => (m.userData.env = m.envMapIntensity));

  function setLight(on) {
    lightOn = on;
    const k = on ? 1 : 0;
    spot.intensity = base.spot * k;
    glowLight.intensity = base.glow * k;
    hemi.intensity = on ? base.hemi : 0.06;
    rim.intensity = on ? base.rim : 0.12;
    scene.environmentIntensity = on ? base.env : 0.03;
    for (const m of shiny) m.envMapIntensity = m.userData.env * (on ? 1 : 0.12); // brass must not glow in the dark
    holoLight.intensity = on ? 0.55 : 0.8;
    const u = bulb.userData;
    u.glow.visible = u.halo.visible = on;
    u.glassMat.emissiveIntensity = on ? 1.2 : 0;
    u.glassMat.opacity = on ? 0.55 : 0.3;
    u.filMat.color.set(on ? 0xffe2a8 : 0x3a2a1a);
    dustPts.visible = on;
    torch.intensity = on ? 0 : 9;
    touch();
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
    'Introduction to Algorithms': '“Introduction to Algorithms”: 1,300 pages. The word “introduction” is doing a lot of work. ★★★★★',
    'Deep Learning': '“Deep Learning”: read chapter 6 three times, understood it on the fourth. The book did not change. I did. ★★★★★',
    'Attention Is All You Need': '“Attention Is All You Need”: technically a paper, printed and bound out of respect. Coffee stain on page 3 is load-bearing. ★★★★★',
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
        later(2600, () => {
          sips = 0;
          c.visible = cr.visible = true;
          c.position.y = mug.userData.top - 62;
          cr.position.y = c.position.y + 0.5;
        });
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
      const vol = mesh?.parent;
      if (vol && vol !== books) {
        const r0 = (vol.userData.r0 ??= vol.rotation.y);
        tween(500, (k) => (vol.rotation.y = r0 + Math.sin(k * Math.PI * 3) * 0.04 * (1 - k)), () => (vol.rotation.y = r0));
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
      ctx.say(advice[quack++ % advice.length], worldOf(duck, 520));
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
      ctx.say('Signs approvals. Mostly my own, mostly at 2 a.m.', worldOf(items.pen, 160));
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
      const r = ball.userData.r;
      const rx = (b.userData.rx ??= b.rotation.x);
      tween(1100, (k) => {
        b.position.y = r + Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k) * 420;
        b.rotation.x = rx + k * Math.PI * 2;
      }, () => {
        b.position.y = r;
        b.rotation.x = rx;
      });
      ctx.say('Hand-stitched, eighteen panels, zero goals. Undefeated, technically.', worldOf(ball, 420));
    },
    coin() {
      flips++;
      ctx.sfx('shimmer');
      const o = items.coin;
      const inner = o.children[0];
      tween(1000, (k) => {
        o.position.y = MAT_Y + Math.sin(k * Math.PI) * 420;
        inner.rotation.x = k * Math.PI * 8;
      }, () => {
        o.position.y = MAT_Y;
        inner.rotation.x = 0;
        ctx.sfx('tick');
      });
      ctx.say(flips < 20 ? `Heads. (n = ${flips}: not enough data to publish.)` : `Heads. (n = ${flips}. Submitting this one.)`, worldOf(o, 200));
    },
    holo() {
      ctx.sfx('shimmer');
      ctx.egg('holo');
      const i = holo.userData.next();
      tween(1300, holo.userData.morph);
      ctx.say(['A trefoil knot. It cannot be untied. Neither can my schedule.', 'The loss landscape. The minimum is in there somewhere.', 'Gus, in 2,016 points of light. He approved the budget himself.'][i], worldOf(holo, 130));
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
      ctx.say('Two out of three is a passing grade.', worldOf(items.note2, 120));
    },
    sticker() {
      ctx.sfx('tick');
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
          later(2500, () => {
            tomato.scale.setScalar(1);
            tomato.visible = true;
            gusBusy = false;
          });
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
    if (!ray.intersectPlane(deskPlane, aim)) return;
    torch.target.position.copy(aim);
    touch();
  }

  /* ---------- frame ---------- */
  // What moves by itself: the bulb sways and flickers, steam rises, dust floats, the hologram turns.
  // None of it moves a shadow, so a step costs one plain picture.
  let lapT = 0;
  function drift(dt, t) {
    bulbPivot.rotation.z = Math.sin(t * 0.55) * 0.018 + Math.sin(t * 0.21) * 0.01;
    bulbPivot.rotation.x = Math.cos(t * 0.43) * 0.012;
    if (lightOn) spot.intensity = base.spot * (1 + Math.sin(t * 23) * 0.004 + Math.sin(t * 7.3) * 0.006);
    steam.userData.update(t, lightOn ? 1 : 0.35);
    if (dustPts.visible) dustPts.userData.update(t);
    holo.userData.update(dt, t);
    duck.userData.hat.rotation.y = Math.sin(t * 0.7) * 0.05;
    lapT += dt;
    if (lapT > 0.7) {
      lapT = 0;
      lap.userData.tick();
    }
    touch(1);
  }
  drift(0, 0); // the picture they start from, and keep on computers too slow for the rest

  const torchAt = new THREE.Vector3();
  let driftT = 0;
  /* fps: how often things may move by themselves (quality.js).
     Returns what has to be redrawn: 0 nothing, 1 the desk, 2 the desk and its shadows */
  function update(dt, t, fps) {
    driftT += dt;
    if (fps && driftT > 1 / fps - 0.003) {
      drift(driftT, t);
      driftT = 0;
    }
    if (phone.userData.tick(dt)) touch(1);
    buzzT -= dt;
    if (buzzT < 0) {
      buzzT = 45 + Math.random() * 40;
      buzz(false);
    }
    // the torch is held next to your head
    torchAt.set(camera.position.x + 260, camera.position.y - 120, camera.position.z);
    if (!lightOn && torchAt.distanceToSquared(torch.position) > 1) {
      torch.position.copy(torchAt);
      touch();
    }

    const now = performance.now();
    if (tweens.length) touch();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      const k = Math.min(1, (now - tw.t0) / tw.dur);
      tw.fn(k);
      if (k >= 1) {
        tweens.splice(i, 1);
        tw.done?.();
      }
    }
    const c = changed;
    changed = 0;
    return c;
  }

  // only the light that is on
  function refreshShadows() {
    (lightOn ? spot : torch).shadow.needsUpdate = true;
  }

  return {
    MAT_Y,
    restPosition: new THREE.Vector3(-40, MAT_Y + 1, 20),
    update,
    refreshShadows,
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

/* engravings on the wall, mostly in shadow: an exam timetable, some mountains, a loss curve */
function gallery() {
  const g = new THREE.Group();
  const sheet = (c, w, h, title) => {
    c.fillStyle = '#e8e9de';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#17305a';
    c.lineWidth = 2;
    c.strokeRect(38, 38, w - 76, h - 76);
    c.textAlign = 'center';
    c.font = `italic 400 40px ${SERIF}`;
    c.fillText(title, w / 2, h - 62);
  };
  const line = (c, n, f) => {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const [x, y] = f(i / n);
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  };
  const works = [
    { x: -1050, w: 700, h: 860, draw: (c, w, h) => {
      sheet(c, w, h, 'Exam season');
      c.textAlign = 'left';
      c.font = `400 44px ${SERIF}`;
      ['Monday, algorithms', 'Wednesday, probability', 'Friday, databases', 'Saturday, sleep (tentative)'].forEach((l, i) => c.fillText(l, 86, 190 + i * 92));
    } },
    { x: 0, w: 980, h: 860, draw: (c, w, h) => {
      sheet(c, w, h, 'Next: mountains');
      for (let k = 0; k < 26; k++) {
        const y0 = 250 + k * 17;
        c.lineWidth = 1.6;
        line(c, 160, (u) => {
          const m = Math.exp(-(((u - 0.62) / 0.13) ** 2)) * 1.1 + Math.exp(-(((u - 0.34) / 0.12) ** 2)) * 0.8;
          return [80 + u * (w - 160), y0 - m * (150 - k * 5) - Math.sin(u * 60 + k) * m * 7];
        });
      }
    } },
    { x: 1050, w: 700, h: 860, draw: (c, w, h) => {
      sheet(c, w, h, 'It goes down');
      drawRosette(c, w / 2, h * 0.42, 260, guilloche('loss', 0.7), { color: 'rgba(23,48,90,0.28)', width: 1.3, steps: 900 });
      c.lineWidth = 5;
      line(c, 90, (u) => [90 + u * (w - 180), 130 + 480 * (1 - Math.exp(-u * 5)) + Math.sin(u * 80) * 7 * (1 - u)]);
    } },
  ];
  for (const p of works) {
    const f = P.framed(p.w, p.h, p.draw);
    f.position.x = p.x;
    g.add(f);
  }
  g.position.set(-350, 1650, -2996);
  return g;
}
