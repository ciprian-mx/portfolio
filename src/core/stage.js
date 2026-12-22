import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

/* WebGL draws the desk, CSS3D draws the notebook; both share one camera so they line up exactly.
   Neither is drawn by itself: main.js asks for the half that changed. */
export function createStage({ canvas, cssRoot }) {
  let gl = null;
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap; // PCFSoft is gone in r18x; setting it makes three swap it (and recompile every shader) on the first frame
  } catch (e) {
    console.warn('WebGL unavailable, showing the notebook without the desk.', e);
    gl = null;
    canvas.remove();
    document.documentElement.classList.add('no-webgl');
  }

  // no graphics card (switched off in the browser, or a remote desktop): the processor draws every pixel
  const c = gl?.getContext();
  const card = c && (c.getParameter(c.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? c.RENDERER) || '');
  const software = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(card);

  const css = new CSS3DRenderer({ element: cssRoot });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 20, 40000);

  const size = { w: innerWidth, h: innerHeight, aspect: innerWidth / innerHeight };
  // how sharp the desk is: its pixels per CSS pixel, never more than the screen has (quality.js picks it)
  let ratio = Infinity;
  const sharpest = () => Math.min(window.devicePixelRatio || 1, 2);
  const clampRatio = (r) => Math.min(r, sharpest());
  const isAt = (r) => !gl || Math.abs(clampRatio(r) - gl.getPixelRatio()) < 0.01;
  function setRatio(r) {
    ratio = r;
    if (!isAt(r)) gl.setPixelRatio(clampRatio(r)); // this empties the canvas: draw the desk right after
  }
  function resize() {
    size.w = innerWidth;
    size.h = innerHeight;
    size.aspect = size.w / size.h;
    camera.aspect = size.aspect;
    camera.updateProjectionMatrix();
    gl?.setPixelRatio(clampRatio(ratio)); // the window may have moved to another screen
    gl?.setSize(size.w, size.h, false);
    css.setSize(size.w, size.h);
  }
  resize();

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    ndc.set((clientX / size.w) * 2 - 1, -(clientY / size.h) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster;
  }

  // client point -> coordinates on a CSS3DObject's element (CSS px, origin top-left)
  const plane = new THREE.Plane();
  const n = new THREE.Vector3();
  const o = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const inv = new THREE.Matrix4();
  function projectToElement(object, w, h, clientX, clientY) {
    const m = object.matrixWorld;
    n.set(0, 0, 1).transformDirection(m);
    o.setFromMatrixPosition(m);
    plane.setFromNormalAndCoplanarPoint(n, o);
    if (!pick(clientX, clientY).ray.intersectPlane(plane, hit)) return null;
    inv.copy(m).invert();
    hit.applyMatrix4(inv);
    return { x: hit.x + w / 2, y: h / 2 - hit.y };
  }

  // world point -> screen px (for labels that follow 3D things)
  const tmp = new THREE.Vector3();
  function toScreen(v) {
    tmp.copy(v).project(camera);
    return { x: (tmp.x * 0.5 + 0.5) * size.w, y: (-tmp.y * 0.5 + 0.5) * size.h, behind: tmp.z > 1 };
  }

  // has the view moved since the notebook was last drawn?
  const drawnPos = new THREE.Vector3(Infinity, 0, 0);
  const drawnRot = new THREE.Quaternion();
  const viewMoved = () => !drawnPos.equals(camera.position) || !drawnRot.equals(camera.quaternion);

  function drawBook() {
    css.render(scene, camera);
    drawnPos.copy(camera.position);
    drawnRot.copy(camera.quaternion);
  }
  function drawDesk() {
    gl?.render(scene, camera);
  }

  /* milliseconds to draw the desk at a given sharpness. Reading a pixel back waits until the graphics card is
     really done; the best of a few tries, because everything else on the computer only ever adds time (and the
     first try also pays for the new canvas size) */
  function timeDesk(r) {
    const px = new Uint8Array(4);
    const finish = () => c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, px);
    setRatio(r);
    finish();
    let best = Infinity;
    for (let i = 0, spent = 0; i < 4 && spent < 80; i++) {
      const t0 = performance.now();
      gl.render(scene, camera);
      finish();
      const ms = performance.now() - t0;
      best = Math.min(best, ms);
      spent += ms;
    }
    return best;
  }

  return { gl, software, css, scene, camera, size, resize, pick, projectToElement, toScreen, sharpest, isAt, setRatio, viewMoved, drawBook, drawDesk, timeDesk };
}
