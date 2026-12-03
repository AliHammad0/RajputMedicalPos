
import * as THREE from "three";
import { gsap } from "gsap";

const random = (min, max) => Math.random() * (max - min) + min;

const COLORS = {
  red: 0xff1838,
  blue: 0x00aaff,
  orange: 0xff6b22,
  white: 0xffffff,
};

export class SecurityDirector {
  constructor({
    scene,
    camera,
    core,
    shield,
    lights,
    effects,
  }) {
    this.scene = scene;
    this.camera = camera;
    this.core = core;
    this.shield = shield;
    this.lights = lights;
    this.effects = effects;

    this.active = false;
    this.timelines = [];
    this.intervals = [];

    this.originalCameraPosition = camera
      ? camera.position.clone()
      : new THREE.Vector3(0, 0, 18);

    this.eventCount = 0;
    this.lastEvent = 0;
  }

  // ---------------------------------------------
  // SAFE TIMELINE MANAGER
  // ---------------------------------------------

  addTimeline(timeline) {
    if (timeline) {
      this.timelines.push(timeline);
    }

    return timeline;
  }

  addInterval(callback, duration) {
    const interval = window.setInterval(() => {
      if (!this.active) return;
      callback();
    }, duration);

    this.intervals.push(interval);

    return interval;
  }

  // ---------------------------------------------
  // START CINEMATIC ENGINE
  // ---------------------------------------------

  start() {
    if (this.active) return;

    this.active = true;

    this.playIntroSequence();
    this.startAmbientAnimations();
    this.startAutomaticEvents();
  }

  // ---------------------------------------------
  // INTRO SEQUENCE
  // ---------------------------------------------

  playIntroSequence() {
    const timeline = gsap.timeline({
      paused: false,
    });

    if (this.camera) {
      this.camera.position.set(0, 0, 27);

      timeline.to(
        this.camera.position,
        {
          z: this.originalCameraPosition.z,
          duration: 3.5,
          ease: "power3.out",
        },
        0
      );
    }

    if (this.core?.group) {
      this.core.group.scale.setScalar(0.01);

      timeline.to(
        this.core.group.scale,
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 2.2,
          ease: "elastic.out(1, 0.55)",
        },
        0.3
      );
    }

    if (this.shield?.group) {
      this.shield.group.scale.setScalar(0.1);

      timeline.to(
        this.shield.group.scale,
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 2,
          ease: "back.out(1.7)",
        },
        1.1
      );
    }

    timeline.call(() => {
      this.triggerShieldActivation();
    }, null, 1.8);

    timeline.call(() => {
      this.triggerEnergySurge();
    }, null, 2.8);

    timeline.call(() => {
      this.triggerImpact();
    }, null, 3.4);

    this.addTimeline(timeline);
  }

  // ---------------------------------------------
  // AMBIENT ANIMATIONS
  // ---------------------------------------------

  startAmbientAnimations() {
    if (this.core?.group) {
      const coreRotation = gsap.to(
        this.core.group.rotation,
        {
          y: "+=" + Math.PI * 2,
          duration: 24,
          repeat: -1,
          ease: "none",
        }
      );

      this.addTimeline(coreRotation);
    }

    if (this.shield?.group) {
      const shieldRotation = gsap.to(
        this.shield.group.rotation,
        {
          y: "+=" + Math.PI * 2,
          duration: 40,
          repeat: -1,
          ease: "none",
        }
      );

      this.addTimeline(shieldRotation);
    }

    if (this.core?.innerGlow?.material) {
      const glowPulse = gsap.to(
        this.core.innerGlow.material,
        {
          opacity: 0.35,
          duration: 1.8,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      );

      this.addTimeline(glowPulse);
    }

    if (this.lights?.red) {
      const redPulse = gsap.to(
        this.lights.red,
        {
          intensity: 2.8,
          duration: 1.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      );

      this.addTimeline(redPulse);
    }

    if (this.lights?.blue) {
      const bluePulse = gsap.to(
        this.lights.blue,
        {
          intensity: 2.2,
          duration: 2.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }
      );

      this.addTimeline(bluePulse);
    }
  }

  // ---------------------------------------------
  // AUTOMATIC CINEMATIC EVENTS
  // ---------------------------------------------

  startAutomaticEvents() {
    this.addInterval(() => {
      this.triggerRandomLightning();
    }, 2200);

    this.addInterval(() => {
      this.triggerEnergySurge();
    }, 6500);

    this.addInterval(() => {
      this.triggerRandomImpact();
    }, 9500);

    this.addInterval(() => {
      this.triggerSecurityPulse();
    }, 12000);
  }

  // ---------------------------------------------
  // SHIELD ACTIVATION
  // ---------------------------------------------

  triggerShieldActivation() {
    if (!this.active) return;

    const material = this.shield?.shield?.material;

    if (material) {
      gsap.fromTo(
        material,
        {
          opacity: 0.05,
        },
        {
          opacity: 0.42,
          duration: 1.2,
          ease: "power2.out",
        }
      );
    }

    if (this.shield?.outline?.material) {
      gsap.fromTo(
        this.shield.outline.material,
        {
          opacity: 0.1,
        },
        {
          opacity: 1,
          duration: 1.4,
          ease: "power2.out",
        }
      );
    }

    if (this.shield?.group) {
      gsap.fromTo(
        this.shield.group.scale,
        {
          x: 0.65,
          y: 0.65,
          z: 0.65,
        },
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 1.1,
          ease: "elastic.out(1, 0.5)",
        }
      );
    }

    this.triggerEnergySurge();
  }

  // ---------------------------------------------
  // ENERGY SURGE
  // ---------------------------------------------

  triggerEnergySurge() {
    if (!this.active) return;

    const position = this.getCorePosition();

    this.effects?.triggerEnergy?.(position);

    if (this.core?.group) {
      gsap.fromTo(
        this.core.group.scale,
        {
          x: 1,
          y: 1,
          z: 1,
        },
        {
          x: 1.12,
          y: 1.12,
          z: 1.12,
          duration: 0.35,
          repeat: 1,
          yoyo: true,
          ease: "power2.inOut",
        }
      );
    }

    if (this.lights?.blue) {
      gsap.fromTo(
        this.lights.blue,
        {
          intensity: 0.5,
        },
        {
          intensity: 3.5,
          duration: 0.3,
          repeat: 1,
          yoyo: true,
        }
      );
    }
  }

  // ---------------------------------------------
  // IMPACT EFFECT
  // ---------------------------------------------

  triggerImpact(position = null) {
    if (!this.active) return;

    const impactPosition = position || this.getCorePosition();

    this.effects?.triggerImpact?.(impactPosition);

    this.cameraShake(0.18, 0.35);

    if (this.lights?.red) {
      gsap.fromTo(
        this.lights.red,
        {
          intensity: 0.4,
        },
        {
          intensity: 4,
          duration: 0.12,
          repeat: 1,
          yoyo: true,
        }
      );
    }

    this.eventCount += 1;
  }

  triggerRandomImpact() {
    const position = new THREE.Vector3(
      random(-3, 3),
      random(-2, 2),
      random(-1, 1)
    );

    this.triggerImpact(position);
  }

  // ---------------------------------------------
  // LIGHTNING EFFECT
  // ---------------------------------------------

  triggerRandomLightning() {
    if (!this.active) return;

    const start = new THREE.Vector3(
      random(-5, 5),
      random(2, 5),
      random(-1, 1)
    );

    const end = new THREE.Vector3(
      random(-4, 4),
      random(-3, 1),
      random(-1, 1)
    );

    this.effects?.triggerLightning?.(start, end);

    if (this.lights?.red) {
      gsap.to(this.lights.red, {
        intensity: random(2, 4),
        duration: 0.12,
        yoyo: true,
        repeat: 1,
      });
    }
  }

  // ---------------------------------------------
  // SECURITY PULSE
  // ---------------------------------------------

  triggerSecurityPulse() {
    if (!this.active) return;

    const position = this.getCorePosition();

    this.effects?.triggerEnergy?.(position);

    if (this.core?.outerCore?.material) {
      gsap.fromTo(
        this.core.outerCore.material,
        {
          emissiveIntensity: 0.4,
        },
        {
          emissiveIntensity: 2.5,
          duration: 0.7,
          repeat: 1,
          yoyo: true,
        }
      );
    }

    if (this.shield?.outline?.material) {
      gsap.fromTo(
        this.shield.outline.material,
        {
          opacity: 0.25,
        },
        {
          opacity: 1,
          duration: 0.6,
          repeat: 1,
          yoyo: true,
        }
      );
    }
  }

  // ---------------------------------------------
  // CAMERA SHAKE
  // ---------------------------------------------

  cameraShake(amount = 0.15, duration = 0.3) {
    if (!this.camera || !this.active) return;

    const original = this.camera.position.clone();

    const timeline = gsap.timeline();

    timeline.to(this.camera.position, {
      x: original.x + random(-amount, amount),
      y: original.y + random(-amount, amount),
      duration: 0.05,
      repeat: 4,
      yoyo: true,
      ease: "none",
    });

    timeline.to(this.camera.position, {
      x: original.x,
      y: original.y,
      z: original.z,
      duration,
      ease: "power2.out",
    });

    this.addTimeline(timeline);
  }

  // ---------------------------------------------
  // GET CORE POSITION
  // ---------------------------------------------

  getCorePosition() {
    if (!this.core?.group) {
      return new THREE.Vector3(0, 0, 0);
    }

    const position = new THREE.Vector3();

    this.core.group.getWorldPosition(position);

    return position;
  }

  // ---------------------------------------------
  // MANUAL BREACH VISUAL
  // ---------------------------------------------

  triggerSecurityBreach() {
    if (!this.active) return;

    const timeline = gsap.timeline();

    timeline.call(() => {
      this.triggerImpact();
    });

    timeline.call(() => {
      this.triggerRandomLightning();
    }, null, 0.15);

    timeline.call(() => {
      this.triggerEnergySurge();
    }, null, 0.35);

    if (this.lights?.red) {
      timeline.to(
        this.lights.red,
        {
          intensity: 5,
          duration: 0.15,
          repeat: 5,
          yoyo: true,
        },
        0
      );
    }

    this.addTimeline(timeline);
  }

  // ---------------------------------------------
  // MANUAL SYSTEM RESTART VISUAL
  // ---------------------------------------------

  triggerSystemRestart() {
    if (!this.active) return;

    const timeline = gsap.timeline();

    if (this.core?.group) {
      timeline.to(
        this.core.group.scale,
        {
          x: 0.05,
          y: 0.05,
          z: 0.05,
          duration: 0.5,
          ease: "power2.in",
        }
      );

      timeline.to(
        this.core.group.scale,
        {
          x: 1,
          y: 1,
          z: 1,
          duration: 1.5,
          ease: "elastic.out(1, 0.45)",
        }
      );
    }

    timeline.call(() => {
      this.triggerImpact();
      this.triggerShieldActivation();
    });

    this.addTimeline(timeline);
  }

  // ---------------------------------------------
  // PAUSE ENGINE
  // ---------------------------------------------

  pause() {
    this.timelines.forEach((timeline) => {
      timeline.pause();
    });
  }

  // ---------------------------------------------
  // RESUME ENGINE
  // ---------------------------------------------

  resume() {
    if (!this.active) return;

    this.timelines.forEach((timeline) => {
      timeline.resume();
    });
  }

  // ---------------------------------------------
  // CLEANUP
  // ---------------------------------------------

  stop() {
    if (!this.active) return;

    this.active = false;

    this.intervals.forEach((interval) => {
      window.clearInterval(interval);
    });

    this.intervals = [];

    this.timelines.forEach((timeline) => {
      timeline.kill();
    });

    this.timelines = [];

    gsap.killTweensOf(this.camera?.position);
    gsap.killTweensOf(this.core?.group?.scale);
    gsap.killTweensOf(this.shield?.group?.scale);

    if (this.camera) {
      this.camera.position.copy(
        this.originalCameraPosition
      );
    }

    this.effects?.clear?.();
  }

  // ---------------------------------------------
  // DESTROY ENGINE
  // ---------------------------------------------

  destroy() {
    this.stop();

    this.scene = null;
    this.camera = null;
    this.core = null;
    this.shield = null;
    this.lights = null;
    this.effects = null;
  }
}
