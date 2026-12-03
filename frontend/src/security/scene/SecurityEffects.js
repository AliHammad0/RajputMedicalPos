
import * as THREE from "three";
import { gsap } from "gsap";

// ======================================================
// MEDIPOS ADVANCED VISUAL EFFECTS ENGINE
// ======================================================

export const EFFECT_COLORS = {
  red: 0xff1238,
  blue: 0x236bff,
  cyan: 0x00eaff,
  orange: 0xff6828,
  white: 0xffffff,
};

// ======================================================
// RANDOM HELPERS
// ======================================================

const random = (min, max) => {
  return Math.random() * (max - min) + min;
};

const randomVector = (radius = 1) => {
  return new THREE.Vector3(
    random(-radius, radius),
    random(-radius, radius),
    random(-radius, radius)
  );
};

// ======================================================
// EXPLOSION SYSTEM
// ======================================================

export class ExplosionSystem {
  constructor(scene) {
    this.scene = scene;
    this.explosions = [];
    this.pool = [];
    this.maxExplosions = 12;
  }

  createParticle(position, color) {
    const geometry = new THREE.SphereGeometry(
      0.035,
      8,
      8
    );

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1,
    });

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.position.copy(position);

    this.scene.add(mesh);

    return {
      mesh,
      velocity: randomVector(random(0.04, 0.2)),
      life: 1,
      decay: random(0.008, 0.025),
    };
  }

  explode(position, options = {}) {
    const {
      count = 120,
      color = EFFECT_COLORS.red,
      power = 1,
    } = options;

    const particles = [];

    for (let index = 0; index < count; index++) {
      particles.push(
        this.createParticle(position, color)
      );
    }

    const light = new THREE.PointLight(
      color,
      100 * power,
      18
    );

    light.position.copy(position);

    this.scene.add(light);

    const explosion = {
      particles,
      light,
      life: 1,
    };

    this.explosions.push(explosion);

    if (this.explosions.length > this.maxExplosions) {
      this.removeExplosion(this.explosions.shift());
    }

    return explosion;
  }

  update() {
    this.explosions.forEach((explosion) => {
      explosion.particles.forEach((particle) => {
        if (particle.life <= 0) return;

        particle.mesh.position.add(
          particle.velocity
        );

        particle.velocity.multiplyScalar(0.97);

        particle.life -= particle.decay;

        particle.mesh.material.opacity =
          Math.max(0, particle.life);

        particle.mesh.scale.setScalar(
          Math.max(0, particle.life)
        );
      });

      explosion.light.intensity *= 0.9;

      explosion.life -= 0.015;
    });

    const expired = this.explosions.filter(
      (explosion) => explosion.life <= 0
    );

    expired.forEach((explosion) => {
      this.removeExplosion(explosion);
    });

    this.explosions = this.explosions.filter(
      (explosion) => explosion.life > 0
    );
  }

  removeExplosion(explosion) {
    if (!explosion) return;

    explosion.particles.forEach((particle) => {
      this.scene.remove(particle.mesh);
      particle.mesh.geometry.dispose();
      particle.mesh.material.dispose();
    });

    this.scene.remove(explosion.light);
    explosion.light.dispose();
  }

  clear() {
    this.explosions.forEach((explosion) => {
      this.removeExplosion(explosion);
    });

    this.explosions = [];
  }
}

// ======================================================
// SHOCKWAVE SYSTEM
// ======================================================

export class ShockwaveSystem {
  constructor(scene) {
    this.scene = scene;
    this.waves = [];
  }

  create(position, options = {}) {
    const {
      color = EFFECT_COLORS.red,
      maxScale = 12,
      duration = 1.5,
    } = options;

    const geometry = new THREE.RingGeometry(
      0.9,
      1,
      128
    );

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.position.copy(position);

    this.scene.add(mesh);

    const wave = {
      mesh,
      active: true,
    };

    this.waves.push(wave);

    gsap.to(mesh.scale, {
      x: maxScale,
      y: maxScale,
      z: maxScale,
      duration,
      ease: "power2.out",
      onComplete: () => {
        wave.active = false;
      },
    });

    gsap.to(material, {
      opacity: 0,
      duration,
      ease: "power2.out",
    });

    return wave;
  }

  update() {
    const expired = this.waves.filter(
      (wave) => !wave.active
    );

    expired.forEach((wave) => {
      this.scene.remove(wave.mesh);
      wave.mesh.geometry.dispose();
      wave.mesh.material.dispose();
    });

    this.waves = this.waves.filter(
      (wave) => wave.active
    );
  }

  clear() {
    this.waves.forEach((wave) => {
      gsap.killTweensOf(wave.mesh.scale);
      gsap.killTweensOf(wave.mesh.material);

      this.scene.remove(wave.mesh);
      wave.mesh.geometry.dispose();
      wave.mesh.material.dispose();
    });

    this.waves = [];
  }
}

// ======================================================
// ELECTRIC LIGHTNING SYSTEM
// ======================================================

export class LightningSystem {
  constructor(scene) {
    this.scene = scene;
    this.bolts = [];
  }

  createBolt(start, end, options = {}) {
    const {
      color = EFFECT_COLORS.cyan,
      segments = 24,
      displacement = 0.4,
    } = options;

    const points = [];

    for (let index = 0; index <= segments; index++) {
      const progress = index / segments;

      const point = new THREE.Vector3().lerpVectors(
        start,
        end,
        progress
      );

      if (index !== 0 && index !== segments) {
        point.x += random(
          -displacement,
          displacement
        );

        point.y += random(
          -displacement,
          displacement
        );

        point.z += random(
          -displacement,
          displacement
        );
      }

      points.push(point);
    }

    const geometry = new THREE.BufferGeometry()
      .setFromPoints(points);

    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
    });

    const bolt = new THREE.Line(
      geometry,
      material
    );

    this.scene.add(bolt);

    const record = {
      bolt,
      life: 1,
      decay: random(0.025, 0.06),
    };

    this.bolts.push(record);

    return bolt;
  }

  update() {
    this.bolts.forEach((record) => {
      record.life -= record.decay;

      record.bolt.material.opacity =
        Math.max(0, record.life);
    });

    const expired = this.bolts.filter(
      (record) => record.life <= 0
    );

    expired.forEach((record) => {
      this.scene.remove(record.bolt);
      record.bolt.geometry.dispose();
      record.bolt.material.dispose();
    });

    this.bolts = this.bolts.filter(
      (record) => record.life > 0
    );
  }

  clear() {
    this.bolts.forEach((record) => {
      this.scene.remove(record.bolt);
      record.bolt.geometry.dispose();
      record.bolt.material.dispose();
    });

    this.bolts = [];
  }
}

// ======================================================
// ENERGY PULSE SYSTEM
// ======================================================

export class EnergyPulseSystem {
  constructor(scene) {
    this.scene = scene;
    this.pulses = [];
  }

  create(position, options = {}) {
    const {
      color = EFFECT_COLORS.blue,
      radius = 0.15,
      maxRadius = 3,
      duration = 1.2,
    } = options;

    const geometry = new THREE.SphereGeometry(
      radius,
      24,
      24
    );

    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      wireframe: true,
    });

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.position.copy(position);

    this.scene.add(mesh);

    const pulse = {
      mesh,
      active: true,
    };

    this.pulses.push(pulse);

    gsap.to(mesh.scale, {
      x: maxRadius,
      y: maxRadius,
      z: maxRadius,
      duration,
      ease: "power2.out",
      onComplete: () => {
        pulse.active = false;
      },
    });

    gsap.to(material, {
      opacity: 0,
      duration,
    });

    return pulse;
  }

  update() {
    const expired = this.pulses.filter(
      (pulse) => !pulse.active
    );

    expired.forEach((pulse) => {
      this.scene.remove(pulse.mesh);
      pulse.mesh.geometry.dispose();
      pulse.mesh.material.dispose();
    });

    this.pulses = this.pulses.filter(
      (pulse) => pulse.active
    );
  }

  clear() {
    this.pulses.forEach((pulse) => {
      gsap.killTweensOf(pulse.mesh.scale);
      gsap.killTweensOf(pulse.mesh.material);

      this.scene.remove(pulse.mesh);
      pulse.mesh.geometry.dispose();
      pulse.mesh.material.dispose();
    });

    this.pulses = [];
  }
}

// ======================================================
// ENERGY SPARK SYSTEM
// ======================================================

export class SparkSystem {
  constructor(scene) {
    this.scene = scene;
    this.sparks = [];
  }

  create(position, options = {}) {
    const {
      count = 20,
      color = EFFECT_COLORS.orange,
      speed = 0.12,
    } = options;

    for (let index = 0; index < count; index++) {
      const geometry = new THREE.SphereGeometry(
        random(0.015, 0.045),
        6,
        6
      );

      const material = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
      });

      const mesh = new THREE.Mesh(
        geometry,
        material
      );

      mesh.position.copy(position);

      this.scene.add(mesh);

      this.sparks.push({
        mesh,
        velocity: randomVector(speed),
        life: random(0.4, 1),
        decay: random(0.01, 0.035),
      });
    }
  }

  update() {
    this.sparks.forEach((spark) => {
      spark.mesh.position.add(spark.velocity);

      spark.velocity.multiplyScalar(0.96);

      spark.life -= spark.decay;

      spark.mesh.material.opacity =
        Math.max(0, spark.life);
    });

    const expired = this.sparks.filter(
      (spark) => spark.life <= 0
    );

    expired.forEach((spark) => {
      this.scene.remove(spark.mesh);
      spark.mesh.geometry.dispose();
      spark.mesh.material.dispose();
    });

    this.sparks = this.sparks.filter(
      (spark) => spark.life > 0
    );
  }

  clear() {
    this.sparks.forEach((spark) => {
      this.scene.remove(spark.mesh);
      spark.mesh.geometry.dispose();
      spark.mesh.material.dispose();
    });

    this.sparks = [];
  }
}

// ======================================================
// COMBINED EFFECT MANAGER
// ======================================================

export class SecurityEffects {
  constructor(scene) {
    this.scene = scene;

    this.explosions = new ExplosionSystem(scene);
    this.shockwaves = new ShockwaveSystem(scene);
    this.lightning = new LightningSystem(scene);
    this.pulses = new EnergyPulseSystem(scene);
    this.sparks = new SparkSystem(scene);
  }

  triggerImpact(position = new THREE.Vector3()) {
    this.explosions.explode(position, {
      count: 100,
      color: EFFECT_COLORS.red,
      power: 1,
    });

    this.shockwaves.create(position, {
      color: EFFECT_COLORS.red,
      maxScale: 7,
    });

    this.sparks.create(position, {
      count: 30,
      color: EFFECT_COLORS.orange,
    });
  }

  triggerEnergy(position = new THREE.Vector3()) {
    this.pulses.create(position, {
      color: EFFECT_COLORS.cyan,
      maxRadius: 5,
    });

    this.sparks.create(position, {
      count: 45,
      color: EFFECT_COLORS.cyan,
      speed: 0.16,
    });
  }

  triggerLightning(start, end) {
    this.lightning.createBolt(start, end, {
      color: EFFECT_COLORS.cyan,
      segments: 30,
      displacement: 0.55,
    });
  }

  update() {
    this.explosions.update();
    this.shockwaves.update();
    this.lightning.update();
    this.pulses.update();
    this.sparks.update();
  }

  clear() {
    this.explosions.clear();
    this.shockwaves.clear();
    this.lightning.clear();
    this.pulses.clear();
    this.sparks.clear();
  }
}
