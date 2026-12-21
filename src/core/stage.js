import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

/* WebGL draws the desk, CSS3D draws the notebook; both share one camera so they line up exactly. */
export function createStage({ canvas, cssRoot }) {
  let gl = null;
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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

  const css = new CSS3DRenderer({ element: cssRoot });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 20, 40000);

  const size = { w: innerWidth, h: innerHeight, aspect: innerWidth / innerHeight };
  function resize() {
    size.w = innerWidth;
    size.h = innerHeight;
    size.aspect = size.w / size.h;
    camera.aspect = size.aspect;
    camera.updateProjectionMatrix();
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

  function render() {
    if (gl) gl.render(scene, camera);
    css.render(scene, camera);
  }

  return { gl, css, scene, camera, size, resize, pick, projectToElement, toScreen, render };
}
