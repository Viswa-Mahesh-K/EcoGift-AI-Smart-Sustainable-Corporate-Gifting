import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function ThreeProductStudio({
  colorHex = "#2563eb",
  customName = "",
  customText = "",
  productTitle = "Eco Gift",
  previewImageUrl = "",
  height = 340
}) {
  const mountRef = useRef(null);
  const propsRef = useRef({ colorHex, customName, customText, productTitle });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    propsRef.current = { colorHex, customName, customText, productTitle };
  }, [colorHex, customName, customText, productTitle]);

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

    const width = container.clientWidth || 440;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.1, 4.2);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(3, 5, 4);
    scene.add(dir);

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);

    const drawLabelTexture = () => {
      const { colorHex: c, customName: nm, customText: txt, productTitle: title } = propsRef.current;
      ctx.fillStyle = c || "#2563eb";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(24, 24, 464, 464);

      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(String(title || "EcoGift").slice(0, 26), 256, 175);

      ctx.font = "bold 36px serif";
      ctx.fillText(nm ? nm.slice(0, 18) : "Your Custom Name", 256, 260);

      ctx.font = "18px sans-serif";
      ctx.fillStyle = "#fed7aa";
      ctx.fillText(txt ? txt.slice(0, 32) : "Custom Engraved Edition", 256, 325);
      texture.needsUpdate = true;
    };
    drawLabelTexture();

    const bodyMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.35,
      metalness: 0.2
    });
    const studioMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.0, 48), bodyMat);
    const capMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.92, 0.26, 48),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
    );
    capMesh.position.y = 1.13;

    const group = new THREE.Group();
    group.add(studioMesh, capMesh);
    scene.add(group);

    let dragging = false;
    let lastX = 0;
    let rotY = -0.35;
    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX || 0;
    };
    const onMove = (e) => {
      if (!dragging) return;
      rotY += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      drawLabelTexture();
      if (!dragging) rotY += 0.005;
      group.rotation.y += (rotY - group.rotation.y) * 0.12;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      dom.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      texture.dispose();
      renderer.dispose();
    };
  }, [height]);

  if (webglFailed) {
    return (
      <div
        style={{
          height,
          borderRadius: 20,
          background: colorHex,
          color: "#ffffff",
          display: "grid",
          placeItems: "center",
          padding: 24,
          textAlign: "center"
        }}
      >
        <div>
          {previewImageUrl && (
            <img
              src={previewImageUrl}
              alt="Custom artwork"
              style={{ width: 90, height: 90, objectFit: "cover", borderRadius: 14, marginBottom: 10 }}
            />
          )}
          <div style={{ fontSize: 13, opacity: 0.85 }}>{productTitle}</div>
          <strong style={{ fontSize: 24, display: "block", margin: "6px 0" }}>
            {customName || "Personalized Preview"}
          </strong>
          <div style={{ fontSize: 13 }}>{customText || "2D Fallback Customization View"}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 20,
        background: "radial-gradient(circle at top, #1e1b4b 0%, #0f172a 80%)",
        overflow: "hidden"
      }}
    >
      <div ref={mountRef} style={{ width: "100%", height, cursor: "grab" }} />
      {previewImageUrl && (
        <img
          src={previewImageUrl}
          alt="Uploaded custom artwork"
          style={{
            position: "absolute",
            top: 14,
            right: 14,
            width: 68,
            height: 68,
            borderRadius: 12,
            objectFit: "cover",
            border: "2px solid #ffffff"
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          bottom: 10,
          left: 14,
          fontSize: 11.5,
          color: "#cbd5e1",
          background: "rgba(15,23,42,0.72)",
          padding: "4px 10px",
          borderRadius: 999
        }}
      >
        Drag to rotate 3D customized preview
      </div>
    </div>
  );
}
