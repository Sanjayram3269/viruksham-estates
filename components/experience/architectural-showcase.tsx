"use client";

import { useEffect, useRef, useState } from "react";

export function ArchitecturalShowcase({ modelUrl }: { modelUrl?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const controls = useRef<{
    zoom: (factor: number) => void;
    rotate: (radians: number) => void;
    reset: () => void;
  } | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [state, setState] = useState("A study in light, proportion and space.");
  const [angle, setAngle] = useState(0);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some((entry) => entry.isIntersecting) &&
          matchMedia(
            "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          ).matches
        )
          setEnabled(true);
      },
      { rootMargin: "100px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!enabled || !host.current) return;
    let disposed = false;
    let cleanup = () => {};
    const element = host.current;
    async function mount() {
      const THREE = await import("three");
      const { OrbitControls } =
        await import("three/examples/jsm/controls/OrbitControls.js");
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setClearColor(0x182320, 1);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.setAttribute(
        "aria-label",
        "Interactive illustrative house. Drag to rotate; use zoom and reset buttons.",
      );
      renderer.domElement.setAttribute("role", "img");
      renderer.domElement.style.touchAction = "pan-y";
      element.replaceChildren(renderer.domElement);
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x182320, 22, 65);
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(11, 8, 12);
      const orbit = new OrbitControls(camera, renderer.domElement);
      orbit.target.set(0, 1, 0);
      orbit.minDistance = 8;
      orbit.maxDistance = 23;
      orbit.minPolarAngle = 0.3;
      orbit.maxPolarAngle = Math.PI / 2.08;
      orbit.enablePan = false;
      orbit.enableZoom = false; // Wheel remains available for normal page scrolling.
      orbit.touches.ONE = THREE.TOUCH.ROTATE;
      orbit.touches.TWO = THREE.TOUCH.DOLLY_PAN;
      const model = new THREE.Group();
      scene.add(model);
      cleanup = () => {
        orbit.dispose();
        renderer.dispose();
        element.replaceChildren();
        controls.current = null;
      };
      const stone = new THREE.MeshStandardMaterial({
        color: 0xd7c8b0,
        roughness: 0.85,
      });
      const ivory = new THREE.MeshStandardMaterial({
        color: 0xf0ece3,
        roughness: 0.72,
      });
      const bronze = new THREE.MeshStandardMaterial({
        color: 0x5e4934,
        roughness: 0.45,
        metalness: 0.25,
      });
      const glass = new THREE.MeshStandardMaterial({
        color: 0x375c5a,
        metalness: 0.45,
        roughness: 0.2,
      });
      const ground = new THREE.MeshStandardMaterial({
        color: 0x596251,
        roughness: 1,
      });
      const box = (
        x: number,
        y: number,
        z: number,
        w: number,
        h: number,
        d: number,
        material: InstanceType<typeof THREE.MeshStandardMaterial>,
      ) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        model.add(mesh);
        return mesh;
      };
      if (modelUrl) {
        const { GLTFLoader } =
          await import("three/examples/jsm/loaders/GLTFLoader.js");
        const gltf = await new GLTFLoader().loadAsync(modelUrl);
        if (disposed) {
          gltf.scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              object.geometry.dispose();
              for (const material of Array.isArray(object.material)
                ? object.material
                : [object.material])
                material.dispose();
            }
          });
          return;
        }
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        const center = bounds.getCenter(new THREE.Vector3());
        const extent = bounds.getSize(new THREE.Vector3());
        const scale = 6 / Math.max(extent.x, extent.y, extent.z);
        gltf.scene.position.copy(center.multiplyScalar(-scale));
        gltf.scene.scale.setScalar(scale);
        model.add(gltf.scene);
      } else {
        box(0, -0.3, 0, 12, 0.5, 10, ground);
        box(0, 0, 0, 8, 0.2, 6, stone);
        box(-1.4, 1.3, 0, 3.5, 2.5, 4.6, stone);
        box(1.7, 1.3, -0.6, 3.1, 2.5, 3.5, glass);
        box(0, 2.7, 0, 7.5, 0.3, 5.5, ivory);
        box(-0.5, 3.65, -0.7, 4.6, 1.6, 3.6, ivory);
        box(-0.3, 3.65, 1.13, 3.5, 1.2, 0.08, glass);
        box(-0.5, 4.5, -0.65, 5.2, 0.18, 4, ivory);
        box(1.75, 1.3, 1.22, 2.8, 2.2, 0.1, glass);
        for (let i = 0; i < 8; i++)
          box(0.5 + i * 0.38, 1.35, 1.35, 0.055, 2.4, 0.1, bronze);
        box(2.7, 1.3, 2.4, 0.13, 2.5, 0.13, bronze);
        box(0.3, 1.3, 2.4, 0.13, 2.5, 0.13, bronze);
        for (let i = 0; i < 5; i++)
          box(1.5, 0.07 + i * 0.035, 3 + i * 0.28, 2.7, 0.08, 0.5, stone);
        box(
          -3.3,
          0.25,
          3.3,
          2,
          0.12,
          1.9,
          new THREE.MeshStandardMaterial({
            color: 0x558d88,
            metalness: 0.4,
            roughness: 0.15,
          }),
        );
        for (const x of [-4.7, 4.8]) {
          box(x, 0.55, -2.8, 0.13, 1.1, 0.13, bronze);
          const tree = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.85, 1),
            new THREE.MeshStandardMaterial({ color: 0x4b6245, roughness: 1 }),
          );
          tree.position.set(x, 1.6, -2.8);
          tree.castShadow = true;
          model.add(tree);
        }
      }
      scene.add(new THREE.HemisphereLight(0xfff6de, 0x354438, 2.4));
      const sun = new THREE.DirectionalLight(0xffe1b4, 4);
      sun.position.set(-6, 12, 8);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      Object.assign(sun.shadow.camera, {
        left: -9,
        right: 9,
        top: 9,
        bottom: -9,
      });
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0x9cc9d2, 1.5);
      fill.position.set(8, 4, -5);
      scene.add(fill);
      const render = () => {
        if (!disposed) {
          renderer.render(scene, camera);
          setAngle(
            Math.round(THREE.MathUtils.radToDeg(orbit.getAzimuthalAngle())),
          );
        }
      };
      orbit.addEventListener("change", render);
      orbit.update();
      orbit.saveState();
      const resize = () => {
        const { width, height } = element.getBoundingClientRect();
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        render();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(element);
      resize();
      controls.current = {
        rotate: (radians) => {
          const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(orbit.target));
          spherical.theta += radians;
          camera.position.setFromSpherical(spherical).add(orbit.target);
          orbit.update(); render();
        },
        reset: () => {
          orbit.reset();
          render();
        },
        zoom: (factor) => {
          camera.position
            .sub(orbit.target)
            .multiplyScalar(factor)
            .clampLength(orbit.minDistance, orbit.maxDistance)
            .add(orbit.target);
          orbit.update();
          render();
        },
      };
      const lost = (event: Event) => {
        event.preventDefault();
        setState(
          "3D is unavailable on this device. The architectural study remains available below.",
        );
        setEnabled(false);
        setReady(false);
      };
      renderer.domElement.addEventListener("webglcontextlost", lost);
      setState("Drag to rotate · use the controls to explore");
      setReady(true);
      cleanup = () => {
        observer.disconnect();
        orbit.dispose();
        renderer.domElement.removeEventListener("webglcontextlost", lost);
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            for (const material of Array.isArray(object.material)
              ? object.material
              : [object.material]) {
              for (const value of Object.values(material))
                if (value instanceof THREE.Texture) value.dispose();
              material.dispose();
            }
          }
        });
        renderer.dispose();
        element.replaceChildren();
        controls.current = null;
      };
      if (disposed) cleanup();
    }
    mount().catch(() => {
      cleanup();
      if (!disposed) {
        setState(
          "Your device could not load 3D. You can continue exploring the website and enquire below.",
        );
        setEnabled(false);
      }
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [enabled, modelUrl]);

  return (
    <section className="showcase-section" aria-labelledby="showcase-heading">
      <div className="showcase-heading">
        <div>
          <p className="editorial-kicker">An architectural study / 01</p>
          <h2 id="showcase-heading" className="display-serif">
            A different
            <br />
            <em>perspective.</em>
          </h2>
        </div>
        <p>
          Explore the relationship between light, shelter and open space. An
          illustrative concept, independent of our project portfolio.
        </p>
      </div>
      <div className="showcase-stage">
        <div ref={host} className="showcase-canvas" />
        {(!enabled || !ready) && (
          <div className="showcase-fallback">
            <div className="concept-house" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <p>{state}</p>
            {!enabled && <button
              className="button-champagne"
              onClick={() => {
                setState("Loading the architectural study…");
                setReady(false);
                setEnabled(true);
              }}
            >
              Explore in 3D
            </button>}
          </div>
        )}
        <span className="showcase-label">
          Illustrative architectural concept · not an actual development
        </span>
      </div>
      <div className="showcase-toolbar">
        <p role="status" aria-live="polite">
          {state}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={!enabled || !ready}
            onClick={() => controls.current?.zoom(1.16)}
            aria-label="Zoom out"
          >
            −
          </button>
          <button
            disabled={!enabled || !ready}
            onClick={() => controls.current?.zoom(0.86)}
            aria-label="Zoom in"
          >
            +
          </button>
          <button disabled={!enabled || !ready} onClick={() => controls.current?.rotate(-0.25)}>Rotate left</button>
          <button disabled={!enabled || !ready} onClick={() => controls.current?.rotate(0.25)}>Rotate right</button>
          <button disabled={!enabled || !ready} onClick={() => controls.current?.reset()}>
            Reset view
          </button>
          <output aria-label="Camera rotation" data-testid="camera-angle">
            {angle}°
          </output>
        </div>
      </div>
    </section>
  );
}
