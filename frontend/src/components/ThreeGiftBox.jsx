import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { resolveProductImage } from "../utils/productVisuals";

const playUnboxingChime = (stepNum) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = {
      2: [523.25, 659.25],
      3: [587.33, 783.99],
      4: [659.25, 880.0],
      5: [783.99, 1046.5],
      6: [1046.5, 1318.51]
    }[stepNum];
    if (!notes) return;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.09;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
    setTimeout(() => ctx.close().catch(() => {}), 750);
  } catch {
    // audio unavailable
  }
};

const STEP_LABELS = [
  { step: 1, label: "1. Closed Box" },
  { step: 2, label: "2. Remove Ribbon" },
  { step: 3, label: "3. Open Lid" },
  { step: 4, label: "4. Reveal Gifts" },
  { step: 5, label: "5. Greeting Card" },
  { step: 6, label: "6. Final Preview" }
];

const buildWrapTexture = (boxColor, wrapStyle) => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = boxColor || "#1e1b4b";
  ctx.fillRect(0, 0, 512, 512);

  const style = String(wrapStyle || "Classic");
  ctx.save();
  if (style === "Luxury" || style === "Premium") {
    ctx.strokeStyle = "rgba(251, 191, 36, 0.28)";
    ctx.lineWidth = 4;
    for (let i = -512; i < 1024; i += 44) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();
    }
  } else if (style === "Floral") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (let x = 48; x < 512; x += 96) {
      for (let y = 48; y < 512; y += 96) {
        for (let p = 0; p < 5; p += 1) {
          const ang = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(ang) * 14, y + Math.sin(ang) * 14, 10, 6, ang, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else if (style === "Celebration") {
    const confettiColors = ["rgba(251,191,36,0.45)", "rgba(244,114,182,0.4)", "rgba(56,189,248,0.4)"];
    for (let i = 0; i < 80; i += 1) {
      ctx.fillStyle = confettiColors[i % confettiColors.length];
      const rx = ((i * 73) % 480) + 16;
      const ry = ((i * 137) % 480) + 16;
      ctx.fillRect(rx, ry, 10, 10);
    }
  } else if (style === "Minimal") {
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, 464, 464);
  } else {
    // Classic subtle weave
    ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
    for (let y = 0; y < 512; y += 16) ctx.fillRect(0, y, 512, 2);
    for (let x = 0; x < 512; x += 16) ctx.fillRect(x, 0, 2, 512);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

const wrapLines = (ctx, text, maxWidth) => {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 5);
};

const buildGreetingCardTexture = ({
  recipientName = "",
  senderName = "",
  greetingTitle = "A Special Gift For You",
  greetingMessage = "",
  occasion = "",
  cardStyle = "ELEGANT",
  fontStyle = "SERIF"
}) => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 440;
  const ctx = canvas.getContext("2d");

  const bgMap = {
    ELEGANT: "#fffdf7",
    BOTANICAL: "#f0fdf4",
    MODERN: "#eff6ff",
    FESTIVE: "#fff7ed",
    MINIMAL: "#ffffff"
  };
  const accentMap = {
    ELEGANT: "#9f1239",
    BOTANICAL: "#15803d",
    MODERN: "#1d4ed8",
    FESTIVE: "#c2410c",
    MINIMAL: "#0f172a"
  };

  ctx.fillStyle = bgMap[cardStyle] || "#fffdf7";
  ctx.fillRect(0, 0, 640, 440);

  const accent = accentMap[cardStyle] || "#1e1b4b";
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, 604, 404);
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, 580, 380);

  const fontFamily =
    fontStyle === "SCRIPT" ? "Georgia, cursive" : fontStyle === "MODERN" ? "sans-serif" : "Georgia, serif";

  ctx.textAlign = "center";
  ctx.fillStyle = accent;
  ctx.font = `bold 20px ${fontFamily}`;
  ctx.fillText(occasion ? `${occasion.toUpperCase()} GREETINGS` : "PERSONALIZED GREETING", 320, 74);

  ctx.font = `bold 30px ${fontFamily}`;
  ctx.fillStyle = "#0f172a";
  ctx.fillText(String(greetingTitle || "A Special Gift For You").slice(0, 34), 320, 120);

  ctx.textAlign = "left";
  ctx.font = `bold 22px ${fontFamily}`;
  ctx.fillStyle = accent;
  ctx.fillText(`To: ${recipientName || "Dear Friend"}`, 58, 170);

  ctx.font = `20px ${fontFamily}`;
  ctx.fillStyle = "#334155";
  const bodyMsg = greetingMessage || "Thank you for making every moment memorable. Enjoy this sustainable gift!";
  const lines = wrapLines(ctx, bodyMsg, 520);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, 58, 214 + idx * 30);
  });

  ctx.textAlign = "right";
  ctx.font = `bold 22px ${fontFamily}`;
  ctx.fillStyle = accent;
  ctx.fillText(`From: ${senderName || "GoldenGifts Atelier"}`, 582, 384);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

const buildFallbackProductTexture = (name, category, price) => {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 360, 360);
  grad.addColorStop(0, "#0B3829");
  grad.addColorStop(1, "#064B35");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 360, 360);

  ctx.fillStyle = "#FFF8F1";
  ctx.fillRect(16, 16, 328, 328);

  ctx.fillStyle = "#F7EFE5";
  ctx.fillRect(24, 24, 312, 210);
  ctx.fillStyle = "#C99A45";
  ctx.textAlign = "center";
  ctx.font = "bold 20px Georgia, serif";
  ctx.fillText(String(category || "Luxury Selection").slice(0, 24), 180, 118);

  ctx.fillStyle = "#252525";
  ctx.font = "bold 22px Georgia, serif";
  const words = wrapLines(ctx, name || "Curated Gift", 290).slice(0, 2);
  words.forEach((ln, i) => ctx.fillText(ln, 180, 266 + i * 28));

  if (price) {
    ctx.fillStyle = "#064B35";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(`₹${Number(price).toLocaleString("en-IN")}`, 180, 326);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
};

export default function ThreeGiftBox({
  isOpen = false,
  boxColor = "#064B35",
  ribbonColor = "#C99A45",
  wrapStyle = "Classic",
  boxSize = "MEDIUM",
  items = [],
  recipientName = "",
  senderName = "",
  greetingTitle = "A Special Gift For You",
  greetingMessage = "",
  occasion = "",
  cardStyle = "ELEGANT",
  fontStyle = "SERIF",
  decorations = [],
  hideProductsForSurprise = false,
  animationStep = null,
  onStepChange = null,
  height = 420
}) {
  const wrapperRef = useRef(null);
  const mountRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const [internalStep, setInternalStep] = useState(isOpen ? 6 : 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isFallbackFullscreen, setIsFallbackFullscreen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const isFullscreen = isNativeFullscreen || isFallbackFullscreen;
  const activeStep = animationStep !== null ? animationStep : internalStep;
  const activeStepRef = useRef(activeStep);
  useEffect(() => {
    activeStepRef.current = activeStep;
  }, [activeStep]);

  const setStep = (next) => {
    setInternalStep(next);
    if (typeof onStepChange === "function") onStepChange(next);
  };

  // Sync legacy isOpen prop when animationStep is uncontrolled
  useEffect(() => {
    if (animationStep !== null) return;
    setTimeout(() => {
      setInternalStep(isOpen ? 6 : 1);
    }, 0);
  }, [isOpen, animationStep]);

  // Sequence playback timer (Steps 1 -> 6)
  useEffect(() => {
    if (!isPlaying) return undefined;
    const timer = setInterval(() => {
      const current = activeStepRef.current;
      const next = current >= 6 ? 6 : current + 1;
      activeStepRef.current = next;
      setInternalStep(next);
      if (typeof onStepChange === "function") onStepChange(next);
      if (soundOn && next > current) playUnboxingChime(next);
      if (next >= 6) setIsPlaying(false);
    }, 1150);
    return () => clearInterval(timer);
  }, [isPlaying, onStepChange, soundOn]);

  // Sync native browser Fullscreen API + Escape key for fallback fullscreen
  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      setIsNativeFullscreen(Boolean(fsEl && wrapperRef.current && fsEl === wrapperRef.current));
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape" && isFallbackFullscreen) {
        setIsFallbackFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isFallbackFullscreen]);

  const normalizedItems = useMemo(
    () =>
      (Array.isArray(items) ? items : []).slice(0, 6).map((it, idx) => ({
        id: it.id || it.productId || `item-${idx}`,
        name: it.productName || it.name || `Gift Item ${idx + 1}`,
        category: it.category || "Sustainable Gift",
        price: it.effectivePrice ?? it.unitPrice ?? it.price ?? 0,
        quantity: it.quantity || 1,
        image: resolveProductImage(it)
      })),
    [items]
  );

  const itemsSignature = useMemo(
    () => JSON.stringify(normalizedItems.map((i) => `${i.id}:${i.image}:${i.quantity}`)),
    [normalizedItems]
  );

  const stateRef = useRef({
    step: activeStep,
    boxColor,
    ribbonColor,
    wrapStyle,
    boxSize,
    recipientName,
    senderName,
    greetingTitle,
    greetingMessage,
    occasion,
    cardStyle,
    fontStyle,
    decorations,
    hideProductsForSurprise
  });

  useEffect(() => {
    stateRef.current = {
      step: activeStep,
      boxColor,
      ribbonColor,
      wrapStyle,
      boxSize,
      recipientName,
      senderName,
      greetingTitle,
      greetingMessage,
      occasion,
      cardStyle,
      fontStyle,
      decorations,
      hideProductsForSurprise
    };
  }, [
    activeStep,
    boxColor,
    ribbonColor,
    wrapStyle,
    boxSize,
    recipientName,
    senderName,
    greetingTitle,
    greetingMessage,
    occasion,
    cardStyle,
    fontStyle,
    decorations,
    hideProductsForSurprise
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let animationId;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setTimeout(() => setWebglFailed(true), 0);
      return undefined;
    }

    const width = container.clientWidth || 560;
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.maxWidth = "100%";
    renderer.domElement.style.display = "block";
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 6.4);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 3.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.55, 0);
    controlsRef.current = controls;

    // Studio Lighting + Ground Shadow Catcher
    const hemi = new THREE.HemisphereLight(0xffffff, 0x312e81, 0.9);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = true;
    const fillLight = new THREE.DirectionalLight(0xc7d2fe, 0.55);
    fillLight.position.set(-5, 4, -4);
    scene.add(hemi, keyLight, fillLight);

    const floorShadow = new THREE.Mesh(
      new THREE.CircleGeometry(4.2, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.25, roughness: 0.9 })
    );
    floorShadow.rotation.x = -Math.PI / 2;
    floorShadow.position.y = -0.82;
    floorShadow.receiveShadow = true;
    scene.add(floorShadow);

    const giftRoot = new THREE.Group();
    scene.add(giftRoot);

    // Build hollow 4-walled gift box cavity + inner lining + hinged lid
    const wrapTex = buildWrapTexture(boxColor, wrapStyle);
    const outerMat = new THREE.MeshStandardMaterial({
      map: wrapTex,
      roughness: 0.42,
      metalness: 0.12
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xfdf8ef,
      roughness: 0.78
    });

    const W = 2.6;
    const H = 1.45;
    const D = 2.6;
    const T = 0.1;

    const baseGroup = new THREE.Group();
    // Bottom slab + inner velvet floor
    const bottomOuter = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), outerMat);
    bottomOuter.position.y = -H / 2 + T / 2;
    bottomOuter.castShadow = true;
    bottomOuter.receiveShadow = true;
    const innerFloor = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2.1, D - T * 2.1), innerMat);
    innerFloor.rotation.x = -Math.PI / 2;
    innerFloor.position.y = -H / 2 + T + 0.01;
    innerFloor.receiveShadow = true;
    baseGroup.add(bottomOuter, innerFloor);

    // 4 distinct side walls (outer + inner surface faces)
    const wallFBGeo = new THREE.BoxGeometry(W, H, T);
    const wallLRGeo = new THREE.BoxGeometry(T, H, D - T * 2);

    const frontWall = new THREE.Mesh(wallFBGeo, outerMat);
    frontWall.position.set(0, 0, D / 2 - T / 2);
    const backWall = new THREE.Mesh(wallFBGeo, outerMat);
    backWall.position.set(0, 0, -D / 2 + T / 2);
    const leftWall = new THREE.Mesh(wallLRGeo, outerMat);
    leftWall.position.set(-W / 2 + T / 2, 0, 0);
    const rightWall = new THREE.Mesh(wallLRGeo, outerMat);
    rightWall.position.set(W / 2 - T / 2, 0, 0);

    // Inner side linings (offset cleanly by 0.005 inside walls to avoid z-fighting)
    const innerFront = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, H - T), innerMat);
    innerFront.rotation.y = Math.PI;
    innerFront.position.set(0, 0.04, D / 2 - T - 0.006);
    const innerBack = new THREE.Mesh(new THREE.PlaneGeometry(W - T * 2, H - T), innerMat);
    innerBack.position.set(0, 0.04, -D / 2 + T + 0.006);
    const innerLeft = new THREE.Mesh(new THREE.PlaneGeometry(D - T * 2, H - T), innerMat);
    innerLeft.rotation.y = Math.PI / 2;
    innerLeft.position.set(-W / 2 + T + 0.006, 0.04, 0);
    const innerRight = new THREE.Mesh(new THREE.PlaneGeometry(D - T * 2, H - T), innerMat);
    innerRight.rotation.y = -Math.PI / 2;
    innerRight.position.set(W / 2 - T - 0.006, 0.04, 0);

    baseGroup.add(frontWall, backWall, leftWall, rightWall, innerFront, innerBack, innerLeft, innerRight);
    giftRoot.add(baseGroup);

    // Hinged Lid pivoting smoothly along back top edge
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, H / 2, -D / 2);
    giftRoot.add(lidPivot);

    const lidTop = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.18, D + 0.14), outerMat);
    lidTop.position.set(0, 0.18, D / 2);
    lidTop.castShadow = true;
    const lidLipF = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.24, 0.08), outerMat);
    lidLipF.position.set(0, 0.04, D + 0.03);
    const lidLipB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.24, 0.08), outerMat);
    lidLipB.position.set(0, 0.04, -0.03);
    const lidLipL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, D + 0.02), outerMat);
    lidLipL.position.set(-W / 2 - 0.03, 0.04, D / 2);
    const lidLipR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, D + 0.02), outerMat);
    lidLipR.position.set(W / 2 + 0.03, 0.04, D / 2);
    lidPivot.add(lidTop, lidLipF, lidLipB, lidLipL, lidLipR);

    // Wrapped Ribbon + Multi-Loop Decorative Bow (separates cleanly in Step 2)
    const ribbonGroup = new THREE.Group();
    giftRoot.add(ribbonGroup);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(ribbonColor || "#f97316"),
      roughness: 0.25,
      metalness: 0.35,
      transparent: true,
      opacity: 1
    });

    const rSide1 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, H + 0.04, 0.26), ribbonMat);
    const rSide2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, H + 0.04, D + 0.05), ribbonMat);
    const rTop1 = new THREE.Mesh(new THREE.BoxGeometry(W + 0.18, 0.04, 0.28), ribbonMat);
    rTop1.position.y = H / 2 + 0.28;
    const rTop2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, D + 0.18), ribbonMat);
    rTop2.position.y = H / 2 + 0.28;

    const bowCenter = new THREE.Group();
    bowCenter.position.set(0, H / 2 + 0.36, 0);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 20), ribbonMat);
    bowCenter.add(knot);
    for (let i = 0; i < 4; i += 1) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 14, 28), ribbonMat);
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      loop.position.set(Math.cos(ang) * 0.22, 0.1, Math.sin(ang) * 0.22);
      loop.rotation.y = -ang;
      loop.rotation.x = Math.PI / 6;
      bowCenter.add(loop);
    }
    ribbonGroup.add(rSide1, rSide2, rTop1, rTop2, bowCenter);

    // Real Selected Gift Products Seated Inside Box Cavity (NO random cubes!)
    const productsGroup = new THREE.Group();
    giftRoot.add(productsGroup);

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const disposableTextures = [];

    const displayItems = normalizedItems.length
      ? normalizedItems
      : [{ id: "empty", name: "Select Items in Cart or Studio", category: "Gift Ready", price: 0, quantity: 1, image: "" }];

    const cols = displayItems.length <= 2 ? displayItems.length : 3;
    const productObjects = displayItems.map((item, idx) => {
      const itemWrap = new THREE.Group();
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const rowCount = Math.ceil(displayItems.length / cols);
      const colCount = Math.min(cols, displayItems.length - row * cols);
      const xPos = (col - (colCount - 1) / 2) * 0.72;
      const zPos = rowCount > 1 ? (row === 0 ? -0.45 : 0.45) : 0.08;
      itemWrap.position.set(xPos, -0.18, zPos);

      const fallbackTex = buildFallbackProductTexture(item.name, item.category, item.price);
      disposableTextures.push(fallbackTex);
      const faceMat = new THREE.MeshStandardMaterial({
        map: fallbackTex,
        roughness: 0.3,
        metalness: 0.08
      });

      if (item.image && !hideProductsForSurprise) {
        loader.load(
          item.image,
          (loadedTex) => {
            loadedTex.colorSpace = THREE.SRGBColorSpace;
            disposableTextures.push(loadedTex);
            faceMat.map = loadedTex;
            faceMat.needsUpdate = true;
          },
          undefined,
          () => {
            // Keep clean labeled fallback texture if cross-origin CDN rejects WebGL texture
          }
        );
      }

      const isBottle = /flask|bottle|tumbler|drink|cup|candle|carafe|attar/i.test(
        `${item.name} ${item.category}`
      );
      const isWatch = /watch|chrono|clock/i.test(`${item.name} ${item.category}`);

      const frameColor = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.35,
        metalness: 0.15
      });

      if (hideProductsForSurprise) {
        const mysteryMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35 });
        const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 24), mysteryMat);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5, roughness: 0.25 })
        );
        cap.position.y = 0.34;
        itemWrap.add(pouch, cap);
      } else if (isBottle) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.78, 28), faceMat);
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.14, 24),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.35 })
        );
        cap.position.y = 0.45;
        const basePad = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 24), frameColor);
        basePad.position.y = -0.4;
        itemWrap.add(cyl, cap, basePad);
      } else if (isWatch) {
        const caseMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.1, 32),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.25 })
        );
        caseMesh.rotation.x = Math.PI / 2 - 0.35;
        const dial = new THREE.Mesh(new THREE.CircleGeometry(0.24, 32), faceMat);
        dial.rotation.x = -0.35;
        dial.position.set(0, 0.02, 0.056);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 0.06), frameColor);
        strap.rotation.x = -0.35;
        itemWrap.add(strap, caseMesh, dial);
      } else {
        // Framed 3D Display Card Standee with real product photograph on front
        const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.32), frameColor);
        pedestal.position.y = -0.34;
        const backing = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.68, 0.05), frameColor);
        backing.rotation.x = -0.18;
        const photoFace = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.62), faceMat);
        photoFace.rotation.x = -0.18;
        photoFace.position.set(0, 0.005, 0.028);
        itemWrap.add(pedestal, backing, photoFace);
      }

      productsGroup.add(itemWrap);
      return itemWrap;
    });

    // Personalized 3D Greeting Card (Step 5)
    const cardGroup = new THREE.Group();
    cardGroup.position.set(0, 0.45, -0.55);
    giftRoot.add(cardGroup);

    const cardTex = buildGreetingCardTexture({
      recipientName,
      senderName,
      greetingTitle,
      greetingMessage,
      occasion,
      cardStyle,
      fontStyle
    });
    disposableTextures.push(cardTex);

    const cardFrontMat = new THREE.MeshStandardMaterial({
      map: cardTex,
      roughness: 0.4,
      transparent: true,
      opacity: 0
    });
    const cardBackMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.5,
      transparent: true,
      opacity: 0
    });
    const cardPlate = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.18, 0.03), [
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardFrontMat,
      cardBackMat
    ]);
    cardGroup.add(cardPlate);

    // Perimeter Decorations Group (never obstructing box interior!)
    const decoGroup = new THREE.Group();
    giftRoot.add(decoGroup);

    const buildDecorations = (selectedList) => {
      while (decoGroup.children.length) {
        decoGroup.remove(decoGroup.children[0]);
      }
      const list = Array.isArray(selectedList) ? selectedList : [];
      if (!list.length) return;

      const colorByDeco = {
        Flowers: 0xf472b6,
        Hearts: 0xe11d48,
        Stars: 0xfbbf24,
        Confetti: 0x38bdf8,
        Leaves: 0x10b981,
        Occasion: 0xa855f7
      };

      const totalNodes = 8;
      for (let i = 0; i < totalNodes; i += 1) {
        const type = list[i % list.length];
        const mat = new THREE.MeshStandardMaterial({
          color: colorByDeco[type] || 0xf97316,
          roughness: 0.3,
          metalness: 0.25
        });
        const angle = (i / totalNodes) * Math.PI * 2;
        const radius = 1.85;
        let mesh;
        if (type === "Stars" || type === "Confetti") {
          mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
        } else if (type === "Hearts" || type === "Flowers") {
          mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), mat);
        } else {
          mesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), mat);
        }
        mesh.position.set(Math.cos(angle) * radius, -0.55, Math.sin(angle) * radius);
        decoGroup.add(mesh);
      }
    };
    buildDecorations(decorations);

    let lastWrapKey = `${boxColor}|${wrapStyle}`;
    let lastCardKey = `${recipientName}|${senderName}|${greetingTitle}|${greetingMessage}|${occasion}|${cardStyle}|${fontStyle}`;
    let lastDecoKey = JSON.stringify(decorations || []);

    let curLidAngle = 0;
    let curRibbonY = 0;
    let curRibbonOpacity = 1;
    let curProdY = -0.18;
    let curCardY = 0.4;
    let curCardOpacity = 0;

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const st = stateRef.current;

      const nextWrapKey = `${st.boxColor}|${st.wrapStyle}`;
      if (nextWrapKey !== lastWrapKey) {
        lastWrapKey = nextWrapKey;
        const nextTex = buildWrapTexture(st.boxColor, st.wrapStyle);
        disposableTextures.push(nextTex);
        outerMat.map = nextTex;
        outerMat.needsUpdate = true;
      }

      const nextCardKey = `${st.recipientName}|${st.senderName}|${st.greetingTitle}|${st.greetingMessage}|${st.occasion}|${st.cardStyle}|${st.fontStyle}`;
      if (nextCardKey !== lastCardKey) {
        lastCardKey = nextCardKey;
        const nextCardTex = buildGreetingCardTexture(st);
        disposableTextures.push(nextCardTex);
        cardFrontMat.map = nextCardTex;
        cardFrontMat.needsUpdate = true;
      }

      const nextDecoKey = JSON.stringify(st.decorations || []);
      if (nextDecoKey !== lastDecoKey) {
        lastDecoKey = nextDecoKey;
        buildDecorations(st.decorations);
      }

      ribbonMat.color.lerp(new THREE.Color(st.ribbonColor || "#f97316"), 0.14);

      const scaleTarget = st.boxSize === "SMALL" ? 0.86 : st.boxSize === "LARGE" ? 1.16 : 1.0;
      giftRoot.scale.lerp(new THREE.Vector3(scaleTarget, scaleTarget, scaleTarget), 0.1);

      // Animation Targets per 6-Step Sequence
      const step = st.step || 1;
      const targetRibbonY = step >= 2 ? 1.45 : 0;
      const targetRibbonOpacity = step >= 2 ? 0 : 1;
      const targetLidAngle = step >= 3 ? -1.65 : 0;
      const targetProdY = step >= 4 ? 0.36 : -0.22;
      const targetCardY = step >= 5 ? 1.42 : 0.35;
      const targetCardOpacity = step >= 5 ? 1 : 0;

      curRibbonY += (targetRibbonY - curRibbonY) * 0.1;
      curRibbonOpacity += (targetRibbonOpacity - curRibbonOpacity) * 0.12;
      ribbonGroup.position.y = curRibbonY;
      ribbonMat.opacity = curRibbonOpacity;
      ribbonGroup.visible = curRibbonOpacity > 0.03;

      curLidAngle += (targetLidAngle - curLidAngle) * 0.09;
      lidPivot.rotation.x = curLidAngle;

      curProdY += (targetProdY - curProdY) * 0.09;
      const t = Date.now() * 0.0022;
      productObjects.forEach((obj, idx) => {
        const floatOffset = step >= 4 ? Math.sin(t + idx) * 0.05 : 0;
        obj.position.y = curProdY + floatOffset;
      });

      curCardY += (targetCardY - curCardY) * 0.09;
      curCardOpacity += (targetCardOpacity - curCardOpacity) * 0.12;
      cardGroup.position.y = curCardY;
      cardGroup.rotation.x = -0.18;
      cardFrontMat.opacity = curCardOpacity;
      cardBackMat.opacity = curCardOpacity;
      cardGroup.visible = curCardOpacity > 0.03;

      decoGroup.children.forEach((node, idx) => {
        node.rotation.y += 0.012;
        node.position.y = -0.52 + Math.sin(t + idx) * 0.06;
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const syncViewportSize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || height;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };

    const onFullscreenResize = () => {
      requestAnimationFrame(syncViewportSize);
      setTimeout(syncViewportSize, 80);
    };

    const resizeObs = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncViewportSize) : null;
    if (resizeObs) resizeObs.observe(container);
    window.addEventListener("resize", syncViewportSize);
    document.addEventListener("fullscreenchange", onFullscreenResize);
    document.addEventListener("webkitfullscreenchange", onFullscreenResize);

    return () => {
      cancelAnimationFrame(animationId);
      if (resizeObs) resizeObs.disconnect();
      window.removeEventListener("resize", syncViewportSize);
      document.removeEventListener("fullscreenchange", onFullscreenResize);
      document.removeEventListener("webkitfullscreenchange", onFullscreenResize);
      controls.dispose();
      disposableTextures.forEach((tx) => tx.dispose());
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, itemsSignature, hideProductsForSurprise]);

  const handleResetView = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 3.6, 6.4);
      controlsRef.current.target.set(0, 0.55, 0);
      controlsRef.current.update();
    }
  };

  const handleZoom = (scaleFactor) => {
    if (!cameraRef.current || !controlsRef.current) return;
    const target = controlsRef.current.target;
    const offset = cameraRef.current.position.clone().sub(target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * scaleFactor, 3.6, 10.5);
    offset.setLength(nextLen);
    cameraRef.current.position.copy(target).add(offset);
    controlsRef.current.update();
  };

  const handleReplay = () => {
    setStep(1);
    setIsPlaying(true);
  };

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (activeStep >= 6) {
      setStep(1);
    }
    setIsPlaying(true);
  };

  const enterFullscreenAndPlay = async () => {
    if (activeStep >= 6 || activeStep === 1) {
      setStep(1);
    }
    setIsPlaying(true);
    const el = wrapperRef.current;
    if (!el) {
      setIsFallbackFullscreen(true);
      return;
    }
    try {
      if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      } else {
        setIsFallbackFullscreen(true);
      }
    } catch {
      setIsFallbackFullscreen(true);
    }
  };

  const exitFullscreen = async () => {
    setIsFallbackFullscreen(false);
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch {
      // ignore
    }
  };

  if (webglFailed) {
    return (
      <div
        style={{
          borderRadius: 22,
          background: "linear-gradient(155deg, #0f172a, #1e1b4b)",
          color: "#ffffff",
          padding: 22
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <strong>Interactive Gift Preview (2D Fallback)</strong>
          <span className="pill-badge" style={{ background: ribbonColor, color: "#ffffff" }}>
            {wrapStyle} · {boxSize}
          </span>
        </div>
        <div
          style={{
            borderRadius: 16,
            padding: 18,
            background: boxColor,
            border: `4px solid ${ribbonColor}`,
            display: "grid",
            gap: 12
          }}
        >
          {activeStep >= 4 && !hideProductsForSurprise && (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              {normalizedItems.map((it) => (
                <div
                  key={it.id}
                  style={{
                    background: "rgba(255,255,255,0.95)",
                    color: "#0f172a",
                    padding: 8,
                    borderRadius: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 8
                  }}
                >
                  {it.image && (
                    <img src={it.image} alt={it.name} style={{ width: 42, height: 42, borderRadius: 8, objectFit: "cover" }} />
                  )}
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{it.name}</span>
                </div>
              ))}
            </div>
          )}
          {activeStep >= 5 && (
            <div style={{ background: "#fffdf7", color: "#0f172a", padding: 14, borderRadius: 12 }}>
              <div style={{ fontWeight: 700 }}>{greetingTitle}</div>
              <div>To: {recipientName || "Dear Friend"}</div>
              <p style={{ margin: "6px 0" }}>{greetingMessage}</p>
              <div style={{ textAlign: "right", fontWeight: 700 }}>From: {senderName || "Sender"}</div>
            </div>
          )}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
          {STEP_LABELS.map((s) => (
            <button key={s.step} type="button" className="btn btn-outline btn-sm" style={{ color: "#fff" }} onClick={() => setStep(s.step)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      style={
        isFullscreen
          ? {
              position: "fixed",
              inset: 0,
              width: "100vw",
              height: "100vh",
              zIndex: 99999,
              background: "radial-gradient(circle at 50% 42%, #0e4a35 0%, #052118 84%)",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden"
            }
          : {
              borderRadius: 20,
              background: "radial-gradient(circle at 50% 35%, #0d4633 0%, #07261c 80%)",
              overflow: "hidden",
              border: "1px solid rgba(201, 154, 69, 0.4)",
              boxShadow: "0 14px 34px rgba(11, 56, 41, 0.16)"
            }
      }
    >
      <div style={{ position: "relative", flex: isFullscreen ? 1 : undefined, minHeight: isFullscreen ? 0 : undefined }}>
        <div
          ref={mountRef}
          style={{
            width: "100%",
            height: isFullscreen ? "100%" : height,
            cursor: "grab"
          }}
        />
        <div
          style={{
            position: "absolute",
            top: isFullscreen ? 20 : 12,
            left: isFullscreen ? 24 : 12,
            right: isFullscreen ? 24 : 12,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pointerEvents: "none",
            flexWrap: "wrap",
            gap: 8
          }}
        >
          <span
            style={{
              fontSize: 11.5,
              color: "#FFF8F1",
              background: "rgba(11, 56, 41, 0.8)",
              border: "1px solid rgba(201, 154, 69, 0.35)",
              padding: "6px 12px",
              borderRadius: 999
            }}
          >
            {isFullscreen ? "GoldenGifts Theatre · Esc to exit · " : ""}Drag to rotate · Use +/− to zoom · {wrapStyle} ({boxSize})
          </span>
          <div style={{ display: "flex", gap: 7, pointerEvents: "auto", flexWrap: "wrap" }}>
            {!isFullscreen ? (
              <button
                type="button"
                className="btn btn-gold btn-sm"
                onClick={enterFullscreenAndPlay}
                style={{ fontWeight: 700 }}
              >
                ▶ Play Fullscreen
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-gold btn-sm" onClick={handleTogglePlayPause}>
                  {isPlaying ? "❚❚ Pause" : "▶ Play"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ background: "rgba(11,56,41,0.8)", color: "#FFF8F1", borderColor: "rgba(201,154,69,0.4)" }}
                  onClick={() => setSoundOn((s) => !s)}
                >
                  {soundOn ? "🔊 Sound On" : "🔇 Sound Off"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ background: "rgba(159,45,45,0.88)", color: "#FFF8F1", borderColor: "rgba(255,255,255,0.25)" }}
                  onClick={exitFullscreen}
                >
                  ✕ Exit Fullscreen
                </button>
              </>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ background: "rgba(11,56,41,0.8)", color: "#FFF8F1", borderColor: "rgba(201,154,69,0.35)" }}
              onClick={handleReplay}
            >
              ↺ Replay
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ background: "rgba(11,56,41,0.8)", color: "#FFF8F1", borderColor: "rgba(201,154,69,0.35)" }}
              onClick={() => handleZoom(0.84)}
              aria-label="Zoom in"
            >
              +
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ background: "rgba(11,56,41,0.8)", color: "#FFF8F1", borderColor: "rgba(201,154,69,0.35)" }}
              onClick={() => handleZoom(1.18)}
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ background: "rgba(11,56,41,0.8)", color: "#FFF8F1", borderColor: "rgba(201,154,69,0.35)" }}
              onClick={handleResetView}
            >
              Reset
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          padding: isFullscreen ? "14px 20px 18px" : "10px 14px 14px",
          background: "rgba(7, 38, 28, 0.92)",
          borderTop: "1px solid rgba(201, 154, 69, 0.25)",
          display: "flex",
          gap: 7,
          flexWrap: "wrap",
          justifyContent: "center"
        }}
      >
        {STEP_LABELS.map((item) => (
          <button
            key={item.step}
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setStep(item.step);
            }}
            style={{
              padding: "6px 12px",
              borderRadius: 999,
              border: activeStep === item.step ? "1px solid #C99A45" : "1px solid rgba(255,248,241,0.16)",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              background: activeStep === item.step ? "#C99A45" : "rgba(255,248,241,0.08)",
              color: "#FFF8F1"
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
