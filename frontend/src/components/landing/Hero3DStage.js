import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function Hero3DStage({ children }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    let animationFrame = 0;
    let resizeObserver;
    let disposed = false;

    try {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 0, 10.5);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.domElement.className = 'taxora-three-canvas';
      renderer.domElement.setAttribute('aria-hidden', 'true');
      container.prepend(renderer.domElement);

      const studio = new THREE.Group();
      studio.position.set(1.35, -0.05, 0);
      scene.add(studio);

      const gold = new THREE.MeshPhysicalMaterial({
        color: 0xc5a66b,
        metalness: 0.92,
        roughness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.16,
      });
      const goldLight = new THREE.MeshStandardMaterial({
        color: 0xe3c285,
        metalness: 0.88,
        roughness: 0.24,
      });
      const navyGlass = new THREE.MeshPhysicalMaterial({
        color: 0x172747,
        metalness: 0.45,
        roughness: 0.18,
        transparent: true,
        opacity: 0.84,
        transmission: 0.12,
        clearcoat: 1,
      });
      const teal = new THREE.MeshStandardMaterial({
        color: 0x5c9d96,
        metalness: 0.55,
        roughness: 0.28,
      });

      // A dimensional PKR medallion with layered bevel-like rings.
      const medallion = new THREE.Group();
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 0.22, 96), gold);
      coin.rotation.x = Math.PI / 2;
      medallion.add(coin);

      const face = new THREE.Mesh(
        new THREE.CircleGeometry(1.43, 96),
        new THREE.MeshStandardMaterial({ color: 0x172747, metalness: 0.68, roughness: 0.32 })
      );
      face.position.z = 0.13;
      medallion.add(face);

      [1.48, 1.29].forEach((radius, index) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, index === 0 ? 0.035 : 0.014, 16, 100),
          index === 0 ? goldLight : gold
        );
        ring.position.z = 0.16 + index * 0.006;
        medallion.add(ring);
      });

      const emblemShape = new THREE.Shape();
      emblemShape.moveTo(-0.42, 0.78);
      emblemShape.lineTo(0.43, 0.78);
      emblemShape.lineTo(0.43, 0.59);
      emblemShape.lineTo(-0.13, 0.59);
      emblemShape.lineTo(-0.13, 0.19);
      emblemShape.lineTo(0.31, 0.19);
      emblemShape.lineTo(0.31, 0.02);
      emblemShape.lineTo(-0.13, 0.02);
      emblemShape.lineTo(-0.13, -0.39);
      emblemShape.bezierCurveTo(-0.13, -0.79, 0.42, -0.82, 0.42, -0.34);
      emblemShape.lineTo(0.61, -0.34);
      emblemShape.bezierCurveTo(0.61, -1.02, -0.3, -1.05, -0.3, -0.38);
      emblemShape.lineTo(-0.3, 0.59);
      emblemShape.lineTo(-0.42, 0.59);
      emblemShape.closePath();
      const emblem = new THREE.Mesh(new THREE.ExtrudeGeometry(emblemShape, {
        depth: 0.12, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.018, bevelSegments: 3,
      }), goldLight);
      emblem.position.set(-0.02, 0.02, 0.2);
      medallion.add(emblem);
      studio.add(medallion);

      // Floating glass financial panels create depth without competing with the headline.
      const makePanel = (w, h, x, y, z, rotation, accent) => {
        const group = new THREE.Group();
        const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.075), navyGlass);
        group.add(panel);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.025, 0.018), accent);
        edge.position.set(-w * 0.08, h * 0.27, 0.055);
        group.add(edge);
        const barGroup = new THREE.Group();
        for (let i = 0; i < 4; i += 1) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.18 + i * 0.1, 0.035), i === 3 ? teal : gold);
          bar.position.set(-0.42 + i * 0.28, -h * 0.22 + (0.18 + i * 0.1) / 2, 0.07);
          barGroup.add(bar);
        }
        group.add(barGroup);
        group.position.set(x, y, z);
        group.rotation.z = rotation;
        studio.add(group);
        return group;
      };

      const panelA = makePanel(1.62, 1.08, 2.2, 1.55, -0.65, -0.13, goldLight);
      const panelB = makePanel(1.42, 0.94, -2.2, -1.45, -0.9, 0.12, teal);
      const panelC = makePanel(1.05, 0.72, 2.35, -1.55, -1.1, 0.1, teal);

      const orbit = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.012, 8, 160), goldLight);
      orbit.rotation.set(0.8, 0.25, -0.25);
      orbit.position.z = -0.55;
      studio.add(orbit);

      const grid = new THREE.GridHelper(18, 36, 0x5c9d96, 0x25304b);
      grid.position.set(0, -2.45, -1.7);
      grid.material.transparent = true;
      grid.material.opacity = 0.2;
      scene.add(grid);

      const particles = new THREE.Group();
      const particleGeometry = new THREE.SphereGeometry(0.018, 8, 8);
      for (let i = 0; i < 70; i += 1) {
        const particle = new THREE.Mesh(particleGeometry, i % 5 === 0 ? teal : goldLight);
        particle.position.set((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6, -1.5 - Math.random() * 2);
        particles.add(particle);
      }
      scene.add(particles);

      scene.add(new THREE.AmbientLight(0xffffff, 1.05));
      const keyLight = new THREE.PointLight(0xe3c285, 95, 18);
      keyLight.position.set(3.5, 4, 5);
      scene.add(keyLight);
      const fillLight = new THREE.PointLight(0x5c9d96, 58, 18);
      fillLight.position.set(-4, -2, 3);
      scene.add(fillLight);
      const rimLight = new THREE.PointLight(0x8291aa, 28, 15);
      rimLight.position.set(0, 2, -3);
      scene.add(rimLight);

      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let pointerX = 0;
      let pointerY = 0;
      const onPointerMove = (event) => {
        const rect = container.getBoundingClientRect();
        pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.2;
        pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.14;
      };

      const resize = () => {
        if (disposed) return;
        const nextWidth = Math.max(container.clientWidth, 1);
        const nextHeight = Math.max(container.clientHeight, 1);
        camera.aspect = nextWidth / nextHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(nextWidth, nextHeight);
      };
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);
      } else {
        window.addEventListener('resize', resize);
      }
      container.addEventListener('pointermove', onPointerMove, { passive: true });

      const clock = new THREE.Clock();
      const animate = () => {
        if (disposed) return;
        animationFrame = window.requestAnimationFrame(animate);
        const elapsed = clock.getElapsedTime();
        if (!reduceMotion) {
          studio.rotation.y += (pointerX - studio.rotation.y) * 0.018;
          studio.rotation.x += (-pointerY - studio.rotation.x) * 0.018;
          medallion.position.y = Math.sin(elapsed * 0.7) * 0.09;
          medallion.rotation.z = Math.sin(elapsed * 0.24) * 0.035;
          panelA.position.y = 1.55 + Math.sin(elapsed * 0.55) * 0.11;
          panelB.position.y = -1.45 + Math.sin(elapsed * 0.62 + 1) * 0.1;
          panelC.position.y = -1.55 + Math.sin(elapsed * 0.7 + 2) * 0.08;
          orbit.rotation.z += 0.0008;
          particles.rotation.y += 0.00025;
        }
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(animationFrame);
        container.removeEventListener('pointermove', onPointerMove);
        if (resizeObserver) resizeObserver.disconnect();
        else window.removeEventListener('resize', resize);
        scene.traverse((object) => {
          if (object.geometry) object.geometry.dispose();
          if (object.material) {
            (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => material.dispose());
          }
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    } catch (error) {
      // Keep the editorial hero usable when WebGL is unavailable.
      container.classList.add('webgl-unavailable');
      console.warn('TAXORA 3D scene could not initialize:', error);
    }

    return () => {
      disposed = true;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      if (resizeObserver) resizeObserver.disconnect();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, []);

  return <div className="hero-3d-stage" ref={mountRef}>{children}</div>;
}
