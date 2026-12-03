
import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

import {
  SecurityEffects,
} from "./SecurityEffects.js";

import {
  SecurityDirector,
} from "./SecurityDirector.js";

// ================================================
// CONFIGURATION
// ================================================

const CONFIG = {
  background: 0x03050b,
  fogColor: 0x080b16,

  camera: {
    fov: 55,
    near: 0.1,
    far: 150,
    x: 0,
    y: 0,
    z: 18,
  },

  particles: {
    count: 2600,
    radius: 30,
    size: 0.035,
  },

  core: {
    radius: 1.5,
    detail: 3,
  },

  shield: {
    radius: 2.7,
  },

  renderer: {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  },
};

const COLORS = {
  red: 0xff1538,
  blue: 0x008cff,
  orange: 0xff672f,
  white: 0xffffff,
};

// ================================================
// RANDOM HELPERS
// ================================================

const random = (min, max) => {
  return Math.random() * (max - min) + min;
};

const randomPoint = (radius = 10) => {
  return new THREE.Vector3(
    random(-radius, radius),
    random(-radius, radius),
    random(-radius, radius)
  );
};

// ================================================
// LIGHTING SYSTEM
// ================================================

const createLighting = (scene) => {
  const ambient = new THREE.AmbientLight(
    0x243044,
    1.1
  );

  const red = new THREE.PointLight(
    COLORS.red,
    2.2,
    30
  );

  red.position.set(-5, 2, 5);

  const blue = new THREE.PointLight(
    COLORS.blue,
    2,
    30
  );

  blue.position.set(5, -2, 4);

  const orange = new THREE.PointLight(
    COLORS.orange,
    1.5,
    25
  );

  orange.position.set(0, 5, -5);

  const topLight = new THREE.DirectionalLight(
    0xffffff,
    1.5
  );

  topLight.position.set(0, 8, 10);

  scene.add(
    ambient,
    red,
    blue,
    orange,
    topLight
  );

  return {
    ambient,
    red,
    blue,
    orange,
    topLight,
  };
};

// ================================================
// ENERGY CORE
// ================================================

const createEnergyCore = (scene) => {
  const group = new THREE.Group();

  const outerGeometry =
    new THREE.IcosahedronGeometry(
      CONFIG.core.radius,
      CONFIG.core.detail
    );

  const outerMaterial =
    new THREE.MeshStandardMaterial({
      color: COLORS.red,
      emissive: COLORS.red,
      emissiveIntensity: 1.8,
      metalness: 0.9,
      roughness: 0.15,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    });

  const outerCore = new THREE.Mesh(
    outerGeometry,
    outerMaterial
  );

  group.add(outerCore);

  const innerGeometry =
    new THREE.IcosahedronGeometry(0.9, 2);

  const innerMaterial =
    new THREE.MeshPhysicalMaterial({
      color: 0x071b35,
      emissive: COLORS.blue,
      emissiveIntensity: 2,
      metalness: 0.7,
      roughness: 0.1,
      transparent: true,
      opacity: 0.9,
    });

  const innerCore = new THREE.Mesh(
    innerGeometry,
    innerMaterial
  );

  group.add(innerCore);

  const glowGeometry =
    new THREE.SphereGeometry(0.58, 32, 32);

  const glowMaterial =
    new THREE.MeshBasicMaterial({
      color: COLORS.blue,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

  const innerGlow = new THREE.Mesh(
    glowGeometry,
    glowMaterial
  );

  group.add(innerGlow);

  const energyGeometry =
    new THREE.SphereGeometry(1.8, 32, 32);

  const energyMaterial =
    new THREE.MeshBasicMaterial({
      color: COLORS.red,
      wireframe: true,
      transparent: true,
      opacity: 0.13,
    });

  const energySphere = new THREE.Mesh(
    energyGeometry,
    energyMaterial
  );

  group.add(energySphere);

  scene.add(group);

  return {
    group,
    outerCore,
    innerCore,
    innerGlow,
    energySphere,
  };
};

// ================================================
// ENERGY RINGS
// ================================================

const createEnergyRings = (scene) => {
  const group = new THREE.Group();

  const rings = [];

  for (let i = 0; i < 7; i++) {
    const geometry = new THREE.TorusGeometry(
      2.2 + i * 0.35,
      0.012,
      8,
      120
    );

    const material =
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0
          ? COLORS.red
          : COLORS.blue,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
      });

    const ring = new THREE.Mesh(
      geometry,
      material
    );

    ring.rotation.x = random(-1, 1);
    ring.rotation.y = random(-1, 1);

    group.add(ring);
    rings.push(ring);
  }

  scene.add(group);

  return {
    group,
    rings,
  };
};

// ================================================
// SHIELD SYSTEM
// ================================================

const createShield = (scene) => {
  const group = new THREE.Group();

  const geometry =
    new THREE.IcosahedronGeometry(
      CONFIG.shield.radius,
      2
    );

  const material =
    new THREE.MeshPhysicalMaterial({
      color: 0x082b49,
      emissive: COLORS.blue,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.2,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      wireframe: false,
    });

  const shield = new THREE.Mesh(
    geometry,
    material
  );

  group.add(shield);

  const outlineGeometry =
    new THREE.IcosahedronGeometry(
      CONFIG.shield.radius + 0.04,
      2
    );

  const outlineMaterial =
    new THREE.MeshBasicMaterial({
      color: COLORS.blue,
      wireframe: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });

  const outline = new THREE.Mesh(
    outlineGeometry,
    outlineMaterial
  );

  group.add(outline);

  scene.add(group);

  return {
    group,
    shield,
    outline,
  };
};

// ================================================
// PARTICLE FIELD
// ================================================

const createParticleField = (scene) => {
  const count = CONFIG.particles.count;

  const geometry = new THREE.BufferGeometry();

  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const index = i * 3;

    positions[index] = random(-25, 25);
    positions[index + 1] = random(-18, 18);
    positions[index + 2] = random(-25, 25);

    velocities[index] = random(-0.002, 0.002);
    velocities[index + 1] = random(-0.003, 0.003);
    velocities[index + 2] = random(-0.002, 0.002);

    sizes[i] = random(0.5, 2);
  }

  geometry.setAttribute(
    "position",
    new THREE.BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    "aSize",
    new THREE.BufferAttribute(sizes, 1)
  );

  const material =
    new THREE.PointsMaterial({
      color: 0x9dbbff,
      size: CONFIG.particles.size,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

  const particles = new THREE.Points(
    geometry,
    material
  );

  scene.add(particles);

  return {
    particles,
    geometry,
    material,
    velocities,
    count,
  };
};

// ================================================
// RADAR GRID
// ================================================

const createRadarGrid = (scene) => {
  const group = new THREE.Group();

  const geometry =
    new THREE.RingGeometry(4, 4.015, 128);

  const material =
    new THREE.MeshBasicMaterial({
      color: COLORS.blue,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });

  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(
      geometry,
      material.clone()
    );

    ring.scale.setScalar(1 + i * 0.8);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -5 - i * 0.01;

    group.add(ring);
  }

  scene.add(group);

  return group;
};

// ================================================
// LASER SCANNER
// ================================================

const createLaserScanner = (scene) => {
  const group = new THREE.Group();

  const geometry =
    new THREE.PlaneGeometry(13, 0.025);

  const material =
    new THREE.MeshBasicMaterial({
      color: COLORS.red,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

  const laser = new THREE.Mesh(
    geometry,
    material
  );

  laser.position.z = 0.5;

  group.add(laser);

  scene.add(group);

  const animation = gsap.to(
    laser.position,
    {
      y: 9,
      duration: 3,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    }
  );

  return {
    group,
    laser,
    animation,
  };
};

// ================================================
// ORBIT NODES
// ================================================

const createOrbitNodes = (scene) => {
  const group = new THREE.Group();
  const nodes = [];

  for (let i = 0; i < 18; i++) {
    const geometry =
      new THREE.SphereGeometry(
        random(0.025, 0.065),
        12,
        12
      );

    const material =
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0
          ? COLORS.red
          : COLORS.blue,
      });

    const node = new THREE.Mesh(
      geometry,
      material
    );

    const angle = (i / 18) * Math.PI * 2;

    node.position.set(
      Math.cos(angle) * 4,
      Math.sin(angle) * 3,
      random(-1, 1)
    );

    group.add(node);
    nodes.push(node);
  }

  scene.add(group);

  return {
    group,
    nodes,
  };
};

// ================================================
// ELECTRIC ARCS
// ================================================

const createElectricArcs = (scene) => {
  const group = new THREE.Group();
  const arcs = [];

  for (let i = 0; i < 14; i++) {
    const points = [];

    const start = randomPoint(4);
    const end = randomPoint(4);

    points.push(start);

    for (let j = 1; j < 7; j++) {
      const alpha = j / 7;

      points.push(
        new THREE.Vector3(
          THREE.MathUtils.lerp(
            start.x,
            end.x,
            alpha
          ) + random(-0.5, 0.5),

          THREE.MathUtils.lerp(
            start.y,
            end.y,
            alpha
          ) + random(-0.5, 0.5),

          THREE.MathUtils.lerp(
            start.z,
            end.z,
            alpha
          )
        )
      );
    }

    points.push(end);

    const geometry =
      new THREE.BufferGeometry().setFromPoints(
        points
      );

    const material =
      new THREE.LineBasicMaterial({
        color: i % 2 === 0
          ? COLORS.blue
          : COLORS.red,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
      });

    const arc = new THREE.Line(
      geometry,
      material
    );

    group.add(arc);
    arcs.push(arc);
  }

  scene.add(group);

  return {
    group,
    arcs,
  };
};

// ================================================
// ANIMATION UPDATE
// ================================================

const updateParticleField = (
  particleSystem,
  delta
) => {
  const {
    geometry,
    velocities,
    count,
  } = particleSystem;

  const positions =
    geometry.attributes.position.array;

  for (let i = 0; i < count; i++) {
    const index = i * 3;

    positions[index] += velocities[index] * delta;
    positions[index + 1] += velocities[index + 1] * delta;
    positions[index + 2] += velocities[index + 2] * delta;

    if (positions[index] > 25) {
      positions[index] = -25;
    }

    if (positions[index] < -25) {
      positions[index] = 25;
    }

    if (positions[index + 1] > 18) {
      positions[index + 1] = -18;
    }

    if (positions[index + 1] < -18) {
      positions[index + 1] = 18;
    }

    if (positions[index + 2] > 25) {
      positions[index + 2] = -25;
    }

    if (positions[index + 2] < -25) {
      positions[index + 2] = 25;
    }
  }

  geometry.attributes.position.needsUpdate = true;
};

// ================================================
// MAIN SECURITY SCENE
// ================================================

const SecurityScene = () => {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;

    if (!container) return;

    let animationFrame = 0;
    let destroyed = false;

    const clock = new THREE.Clock();

    // --------------------------------------------
    // SCENE
    // --------------------------------------------

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(
      CONFIG.background
    );

    scene.fog = new THREE.FogExp2(
      CONFIG.fogColor,
      0.018
    );

    // --------------------------------------------
    // CAMERA
    // --------------------------------------------

    const camera = new THREE.PerspectiveCamera(
      CONFIG.camera.fov,
      container.clientWidth /
        Math.max(container.clientHeight, 1),
      CONFIG.camera.near,
      CONFIG.camera.far
    );

    camera.position.set(
      CONFIG.camera.x,
      CONFIG.camera.y,
      CONFIG.camera.z
    );

    // --------------------------------------------
    // RENDERER
    // --------------------------------------------

    const renderer = new THREE.WebGLRenderer({
      alpha: CONFIG.renderer.alpha,
      antialias: CONFIG.renderer.antialias,
      powerPreference:
        CONFIG.renderer.powerPreference,
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2)
    );

    renderer.setSize(
      container.clientWidth,
      container.clientHeight
    );

    renderer.outputColorSpace =
      THREE.SRGBColorSpace;

    renderer.toneMapping =
      THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    // --------------------------------------------
    // CREATE SYSTEMS
    // --------------------------------------------

    const lights = createLighting(scene);

    const core = createEnergyCore(scene);

    const shield = createShield(scene);

    const energyRings = createEnergyRings(scene);

    const particleSystem = createParticleField(scene);

    const radar = createRadarGrid(scene);

    const scanner = createLaserScanner(scene);

    const orbitNodes = createOrbitNodes(scene);

    const electricArcs = createElectricArcs(scene);

    // --------------------------------------------
    // EFFECT ENGINE
    // --------------------------------------------

    const effects = new SecurityEffects(scene);

    // --------------------------------------------
    // CINEMATIC DIRECTOR
    // --------------------------------------------

    const director = new SecurityDirector({
      scene,
      camera,
      core,
      shield,
      lights,
      effects,
    });

    director.start();

    // --------------------------------------------
    // MOUSE PARALLAX
    // --------------------------------------------

    const mouse = {
      x: 0,
      y: 0,
    };

    const targetMouse = {
      x: 0,
      y: 0,
    };

    const handleMouseMove = (event) => {
      const rect =
        container.getBoundingClientRect();

      targetMouse.x =
        ((event.clientX - rect.left) /
          rect.width) * 2 - 1;

      targetMouse.y =
        -((event.clientY - rect.top) /
          rect.height) * 2 + 1;
    };

    const handleTouchMove = (event) => {
      if (!event.touches.length) return;

      const touch = event.touches[0];

      const rect =
        container.getBoundingClientRect();

      targetMouse.x =
        ((touch.clientX - rect.left) /
          rect.width) * 2 - 1;

      targetMouse.y =
        -((touch.clientY - rect.top) /
          rect.height) * 2 + 1;
    };

    container.addEventListener(
      "mousemove",
      handleMouseMove
    );

    container.addEventListener(
      "touchmove",
      handleTouchMove,
      { passive: true }
    );

    // --------------------------------------------
    // RESIZE HANDLER
    // --------------------------------------------

    const handleResize = () => {
      if (destroyed) return;

      const width = container.clientWidth;
      const height = container.clientHeight;

      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);

      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
      );
    };

    const resizeObserver =
      new ResizeObserver(handleResize);

    resizeObserver.observe(container);

    // --------------------------------------------
    // ANIMATION LOOP
    // --------------------------------------------

    const animate = () => {
      if (destroyed) return;

      animationFrame =
        requestAnimationFrame(animate);

      const delta = Math.min(
        clock.getDelta(),
        0.05
      );

      const elapsed = clock.elapsedTime;

      // Core movement
      core.innerCore.rotation.x += delta * 0.35;
      core.innerCore.rotation.y += delta * 0.55;

      core.outerCore.rotation.x -= delta * 0.2;
      core.outerCore.rotation.z += delta * 0.25;

      core.energySphere.rotation.y += delta * 0.18;

      // Energy rings
      energyRings.rings.forEach((ring, index) => {
        ring.rotation.x +=
          delta * (0.08 + index * 0.015);

        ring.rotation.y +=
          delta * (0.1 + index * 0.012);
      });

      // Shield
      shield.group.rotation.x =
        Math.sin(elapsed * 0.3) * 0.08;

      // Radar
      radar.rotation.z += delta * 0.08;

      // Orbit nodes
      orbitNodes.group.rotation.z += delta * 0.12;

      orbitNodes.nodes.forEach((node, index) => {
        node.scale.setScalar(
          0.8 +
          Math.sin(elapsed * 2 + index) * 0.25
        );
      });

      // Electric arcs
      electricArcs.arcs.forEach((arc, index) => {
        arc.material.opacity =
          0.12 +
          Math.abs(
            Math.sin(elapsed * 2 + index)
          ) * 0.4;
      });

      // Particles
      updateParticleField(
        particleSystem,
        delta * 60
      );

      // Mouse camera movement
      mouse.x +=
        (targetMouse.x - mouse.x) * 0.025;

      mouse.y +=
        (targetMouse.y - mouse.y) * 0.025;

      camera.position.x = mouse.x * 0.7;
      camera.position.y = mouse.y * 0.5;

      camera.lookAt(0, 0, 0);

      // Update visual effects
      effects.update(delta);

      renderer.render(scene, camera);
    };

    animate();

    // --------------------------------------------
    // CLEANUP
    // --------------------------------------------

    return () => {
      destroyed = true;

      cancelAnimationFrame(animationFrame);

      director.destroy();

      scanner.animation.kill();

      container.removeEventListener(
        "mousemove",
        handleMouseMove
      );

      container.removeEventListener(
        "touchmove",
        handleTouchMove
      );

      resizeObserver.disconnect();

      // Dispose scene resources
      scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (object.material) {
          const materials = Array.isArray(
            object.material
          )
            ? object.material
            : [object.material];

          materials.forEach((material) => {
            Object.values(material).forEach((value) => {
              if (value?.isTexture) {
                value.dispose();
              }
            });

            material.dispose();
          });
        }
      });

      renderer.dispose();

      renderer.domElement.remove();

      scene.clear();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full overflow-hidden"
      aria-hidden="true"
    />
  );
};

export default SecurityScene;
