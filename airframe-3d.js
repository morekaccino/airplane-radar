/*
 * Airplane Radar 3D airframe stage.
 * Loads open-license glTF models on demand, normalizes them, renders them as a
 * green wireframe mesh, and shows a turntable view inside the inspector
 * Airframe tab. Falls back to the SVG plate when WebGL or loading fails.
 */
(function () {
  "use strict";
  const root = window;
  const CATALOG = root.RADAR_AIRFRAME_MODELS;
  const VENDOR_SRC = "vendor/airframe-three.min.js";

  let canvas = null;
  let stage = null;
  let THREE = null;
  let GLTFLoader = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let pivot = null;

  let active = false;
  let visible = true;
  let glFailed = false;
  let observed = false;
  let resizeObs = null;
  let io = null;

  let currentKey = "";
  let currentInfo = null;
  let shownKey = "";
  let loadingKey = "";
  let failedKey = "";
  let loadSeq = 0;
  let pending = false;

  const motionQuery = typeof root.matchMedia === "function"
    ? root.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
  let reducedMotion = Boolean(motionQuery && motionQuery.matches);

  let yaw = -0.62;
  let pitch = 0;
  let raf = 0;
  let lastT = 0;
  let dragging = false;
  let dragState = null;
  let lastTap = null;

  let vendorPromise = null;
  let displayed = null;
  let displayedGeos = new Set();

  const SPIN_RATE = 0.42;
  const TARGET_SIZE = 2.4;
  const CAMERA_FOV = 30;
  const CAMERA_ELEV = 0.42;
  const BASE_DIST = 3.9;

  function loadVendor() {
    if (root.RADAR_THREE) {
      THREE = root.RADAR_THREE.THREE;
      GLTFLoader = root.RADAR_THREE.GLTFLoader;
      return Promise.resolve();
    }
    if (!vendorPromise) {
      vendorPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = VENDOR_SRC;
        s.async = true;
        s.onload = () => {
          if (!root.RADAR_THREE) return reject(new Error("3D runtime missing"));
          THREE = root.RADAR_THREE.THREE;
          GLTFLoader = root.RADAR_THREE.GLTFLoader;
          resolve();
        };
        s.onerror = () => reject(new Error("3D runtime failed to load"));
        document.head.appendChild(s);
      });
    }
    return vendorPromise;
  }

  function initGL() {
    if (renderer || glFailed) return Boolean(renderer);
    if (!canvas) return false;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(Math.min(root.devicePixelRatio || 1, 2));

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 0.1, 100);
      pivot = new THREE.Group();
      pivot.rotation.order = "YXZ";
      scene.add(pivot);

      canvas.addEventListener("webglcontextlost", onContextLost, false);
      canvas.addEventListener("webglcontextrestored", onContextRestored, false);
      return true;
    } catch (_) {
      glFailed = true;
      renderer = null;
      return false;
    }
  }

  function onContextLost(e) {
    e.preventDefault();
    renderer = null;
    disposeDisplay();
    fallbackPlate();
  }

  function onContextRestored() {
    glFailed = false;
    if (stage) stage.classList.remove("is-3d-error");
    if (active && currentKey) {
      shownKey = "";
      startShow();
    }
  }

  function resize() {
    if (!renderer || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    camera.aspect = aspect;
    const dist = BASE_DIST * Math.max(1, 1.35 / aspect);
    camera.position.set(0, Math.sin(CAMERA_ELEV) * dist, Math.cos(CAMERA_ELEV) * dist);
    camera.lookAt(0, -0.03, 0);
    camera.updateProjectionMatrix();
    if (!needsLoop()) renderNow();
  }

  function needsLoop() {
    return Boolean(renderer && scene && active && visible && !document.hidden && !dragging && !reducedMotion);
  }

  function renderNow() {
    if (!renderer || !scene || !camera) return;
    if (pivot) pivot.rotation.set(pitch, yaw, 0, "YXZ");
    renderer.render(scene, camera);
  }

  function kick() {
    if (dragging) return;
    if (needsLoop()) {
      if (!raf) {
        lastT = performance.now();
        raf = requestAnimationFrame(tick);
      }
    } else if (renderer) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      renderNow();
    }
  }

  function tick(t) {
    raf = 0;
    if (!needsLoop()) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - lastT) / 1000));
    lastT = t;
    if (!dragging && !reducedMotion) yaw += dt * SPIN_RATE;
    renderNow();
    raf = requestAnimationFrame(tick);
  }

  function applyGreenMesh(sceneRoot) {
    const meshes = [];
    sceneRoot.traverse((obj) => { if (obj.isMesh) meshes.push(obj); });
    const fillMat = new THREE.MeshBasicMaterial({
      color: 0x062b1b, transparent: true, opacity: 0.74, depthWrite: true,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
      toneMapped: false,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00e05a, wireframe: true, transparent: true, opacity: 0.10,
      depthWrite: false, toneMapped: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0x00e05a, transparent: true, opacity: 0.66,
      depthWrite: false, toneMapped: false,
    });
    for (const obj of meshes) {
      obj.material = fillMat;
      obj.renderOrder = 1;
      const wire = new THREE.Mesh(obj.geometry, wireMat);
      wire.name = "mesh-wire";
      wire.renderOrder = 2;
      wire.frustumCulled = obj.frustumCulled;
      obj.add(wire);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(obj.geometry, 22), edgeMat);
      edges.name = "mesh-edges";
      edges.renderOrder = 3;
      edges.frustumCulled = obj.frustumCulled;
      obj.add(edges);
    }
  }

  function stripEffects(sceneRoot) {
    const remove = [];
    sceneRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      const nodeName = obj.name || "";
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const matNames = mats.filter(Boolean).map((m) => m.name || "").join(" ");
      if (/landing[_\s-]?cone|landing[_\s-]?light|light[_\s-]?cone|taxi[_\s-]?light|shadow[_\s-]?map|^shadow$|shadow[_\s-]?plane|beacon[_\s-]?cone|navlight[_\s-]?cone/i.test(nodeName) ||
          /\blight_cone\b/i.test(matNames)) {
        remove.push(obj);
      }
    });
    for (const obj of remove) {
      if (obj.parent) obj.parent.remove(obj);
    }
  }

  function collectGeos(rootObj) {
    const set = new Set();
    if (!rootObj) return set;
    rootObj.traverse((o) => { if (o.geometry) set.add(o.geometry); });
    return set;
  }

  function disposeDisplay() {
    if (!displayed) return;
    const mats = new Set();
    const texs = new Set();
    displayed.traverse((o) => {
      if (!o.material) return;
      const arr = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of arr) {
        if (!m) continue;
        mats.add(m);
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (v && v.isTexture) texs.add(v);
        }
      }
    });
    displayedGeos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
    displayed = null;
    displayedGeos = new Set();
    if (pivot) pivot.clear();
  }

  function normalize(sceneRoot) {
    sceneRoot.updateMatrixWorld(true);
    const fixed = new THREE.Group();
    fixed.add(sceneRoot);
    let box = new THREE.Box3().setFromObject(fixed);
    if (box.isEmpty()) throw new Error("empty model");
    let size = box.getSize(new THREE.Vector3());
    // The shortest axis is the aircraft's vertical axis.
    const dims = [size.x, size.y, size.z];
    let up = 1;
    if (dims[2] < dims[up]) up = 2;
    if (dims[0] < dims[up]) up = 0;
    if (up === 2) fixed.rotation.x = -Math.PI / 2;
    else if (up === 0) fixed.rotation.z = Math.PI / 2;
    fixed.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(fixed);
    const center = box.getCenter(new THREE.Vector3());
    size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = TARGET_SIZE / maxDim;
    fixed.scale.setScalar(scale);
    fixed.position.copy(center).multiplyScalar(-scale);
    return fixed;
  }

  function loadModelBuffer(file) {
    return fetch(file).then((res) => {
      if (!res.ok) throw new Error(`model ${res.status}`);
      return res.arrayBuffer();
    });
  }

  function parseModel(buf) {
    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.parse(buf, "", resolve, reject);
    });
  }

  function showCanvas() {
    if (!stage || !canvas) return;
    stage.classList.add("has-3d");
    stage.classList.remove("is-3d-error", "is-loading");
    stage.dataset.model = currentInfo && currentInfo.model ? currentInfo.model.id : "";
    canvas.hidden = false;
    const label = currentInfo && currentInfo.label ? currentInfo.label : "Aircraft";
    canvas.setAttribute("aria-label", `3D model of ${label}. Drag to rotate.`);
  }

  function fallbackPlate() {
    if (stage) {
      stage.classList.remove("has-3d", "is-loading");
      stage.classList.add("is-3d-error");
    }
    if (canvas) canvas.hidden = true;
    if (stage) stage.dataset.model = "plate";
    shownKey = "";
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  function startShow() {
    if (!active || !currentKey) return;
    const info = currentInfo;
    if (!info || !info.model) { fallbackPlate(); return; }
    const token = ++loadSeq;
    loadingKey = currentKey;
    failedKey = "";
    if (stage) {
      stage.classList.add("is-loading");
      stage.classList.remove("is-3d-error");
      delete stage.dataset.error;
    }
    pending = false;
    loadVendor()
      .then(() => {
        if (token !== loadSeq) throw new Error("superseded");
        if (!initGL()) throw new Error("webgl unavailable");
        return loadModelBuffer(info.model.file);
      })
      .then((buf) => {
        if (token !== loadSeq) throw new Error("superseded");
        return parseModel(buf);
      })
      .then((gltf) => {
        if (token !== loadSeq) throw new Error("superseded");
        const rootObj = gltf.scene || (gltf.scenes && gltf.scenes[0]);
        if (!rootObj) throw new Error("no scene");
        disposeDisplay();
        stripEffects(rootObj);
        applyGreenMesh(rootObj);
        const fixed = normalize(rootObj);
        pivot.add(fixed);
        displayed = rootObj;
        displayedGeos = collectGeos(rootObj);
        loadingKey = "";
        shownKey = currentKey;
        showCanvas();
        pending = true;
        resize();
        kick();
      })
      .catch((err) => {
        if (token !== loadSeq) return;
        loadingKey = "";
        if (String(err && err.message) === "superseded") return;
        failedKey = currentKey;
        if (stage) stage.dataset.error = String((err && err.message) || err);
        fallbackPlate();
      });
  }

  function setContact(info) {
    if (!canvas || !stage || !CATALOG) return;
    const model = CATALOG.modelFor(info || {});
    currentInfo = Object.assign({}, info || {}, { model });
    const key = model ? model.id : "";
    currentKey = key;
    if (!model) {
      loadSeq++;
      loadingKey = "";
      shownKey = "";
      disposeDisplay();
      fallbackPlate();
      return;
    }
    if (shownKey === key) {
      // Model already displayed; keep spinning and keep the label current.
      refreshLabel((info && info.label) || "Aircraft");
      if (active) kick();
      return;
    }
    if (active && loadingKey === key) return;
    if (active && failedKey === key) {
      fallbackPlate();
      return;
    }
    if (!active) {
      // Prepare label now; load only when the Airframe tab opens.
      loadSeq++;
      loadingKey = "";
      fallbackPlate();
      if (stage) stage.classList.remove("is-3d-error");
      pending = true;
      return;
    }
    if (shownKey && !pending) disposeDisplay();
    startShow();
  }

  function setActive(flag) {
    active = Boolean(flag);
    if (active) {
      if (currentKey && shownKey !== currentKey && failedKey !== currentKey) {
        if (loadingKey !== currentKey) startShow();
      } else {
        kick();
      }
    } else if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function bind() {
    if (!canvas || !stage || observed) return;
    observed = true;
    if (typeof ResizeObserver !== "undefined") {
      resizeObs = new ResizeObserver(() => {
        if (canvas.hidden) return;
        resize();
        kick();
      });
      resizeObs.observe(canvas);
    }
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((entries) => {
        visible = entries.some((e) => e.isIntersecting);
        if (visible) kick(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }, { threshold: 0.05 });
      io.observe(stage);
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      } else {
        kick();
      }
    });
    const resetView = () => {
      yaw = -0.62;
      pitch = 0;
      kick();
    };
    if (motionQuery && motionQuery.addEventListener) {
      motionQuery.addEventListener("change", (e) => {
        reducedMotion = Boolean(e.matches);
        if (reducedMotion) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          renderNow();
        } else {
          kick();
        }
      });
    }
    const stopDrag = (e, cancelled) => {
      if (!dragState) return;
      if (e && e.pointerId != null && e.pointerId !== dragState.id) return;
      const st = dragState;
      dragging = false;
      dragState = null;
      if (e && e.pointerId != null && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      if (!cancelled && st.pointerType === "touch" && st.moved < 8 && performance.now() - st.downAt < 320) {
        const now = performance.now();
        if (lastTap && now - lastTap.t < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 32) {
          lastTap = null;
          resetView();
        } else {
          lastTap = { t: now, x: e.clientX, y: e.clientY };
        }
      } else if (!cancelled) {
        lastTap = null;
      }
      kick();
    };
    canvas.addEventListener("pointerdown", (e) => {
      if (!renderer || !shownKey) return;
      if (e.isPrimary === false) return;
      if (e.button > 0) return;
      dragState = {
        id: e.pointerId,
        pointerType: e.pointerType || "mouse",
        x: e.clientX,
        y: e.clientY,
        moved: 0,
        downAt: performance.now(),
      };
      dragging = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (e.cancelable) e.preventDefault();
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const dx = e.clientX - dragState.x;
      const dy = e.clientY - dragState.y;
      if (!dx && !dy) return;
      dragState.x = e.clientX;
      dragState.y = e.clientY;
      dragState.moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.011;
      pitch += dy * 0.007;
      if (e.cancelable) e.preventDefault();
      renderNow();
    }, { passive: false });
    canvas.addEventListener("pointerup", (e) => stopDrag(e, false));
    canvas.addEventListener("pointercancel", (e) => stopDrag(e, true));
    canvas.addEventListener("lostpointercapture", (e) => { if (dragState) stopDrag(e, true); });
    canvas.addEventListener("dblclick", (e) => {
      if (e.cancelable) e.preventDefault();
      resetView();
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function configure(canvasEl, stageEl) {
    canvas = canvasEl;
    stage = stageEl;
    if (!canvas || !stage) return;
    bind();
  }

  function reset() {
    loadSeq++;
    loadingKey = "";
    failedKey = "";
    active = false;
    pending = false;
    shownKey = "";
    currentKey = "";
    currentInfo = null;
    yaw = -0.62;
    pitch = 0;
    if (dragState && canvas && canvas.hasPointerCapture && canvas.hasPointerCapture(dragState.id)) {
      try { canvas.releasePointerCapture(dragState.id); } catch (_) {}
    }
    dragging = false;
    dragState = null;
    lastTap = null;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    disposeDisplay();
    if (renderer) renderer.clear();
    if (canvas) {
      canvas.hidden = true;
      canvas.setAttribute("aria-label", "3D airframe model");
    }
    if (stage) {
      stage.classList.remove("has-3d", "is-loading", "is-3d-error");
      delete stage.dataset.error;
      stage.dataset.model = "plate";
    }
  }

  function refreshLabel(label) {
    if (!canvas || !label) return;
    canvas.setAttribute("aria-label", `3D model of ${label}. Drag to rotate.`);
  }

  root.RADAR_AIRFRAME_3D = {
    configure,
    setContact,
    setActive,
    reset,
    refreshLabel,
  };
})();
