import { Injectable, signal } from '@angular/core';
import * as THREE from 'three';
import { SCENE_CONFIG } from '../config/scene.config';

import { SCAN_SURFACE } from './planet-landmarks';

@Injectable({ providedIn: 'root' })
export class MoonService {
  readonly paused = signal(false);
  readonly boosting = signal(false);
  private readonly config = SCENE_CONFIG.MOON;
  private moon!: THREE.Group;
  private readonly spot = new THREE.Vector3();
  private readonly scanTime = { value: 0 };
  private readonly scanIndex = { value: -1 };
  private readonly spotScale = { value: 1 };
  private readonly reduceMotion = typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  private hitRadius = 0;
  private rock!: THREE.Mesh;
  private angle = .62;
  private remaining = 0;
  private initialSpeed = 1;
  private readonly offset = new THREE.Vector3();

  create(scene: THREE.Scene): void {
    this.moon = new THREE.Group();
    const rock = new THREE.IcosahedronGeometry(.54, 18);
    const vertices = rock.getAttribute('position');
    const colors = [];
    const direction = new THREE.Vector3();
    const craters = Array.from({ length: 42 }, (_, i) =>
      new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - (i + .5) / 21), i * 2.4));
    for (let i = 0; i < vertices.count; i++) {
      direction.fromBufferAttribute(vertices, i).normalize();
      const { x, y, z } = direction;
      let height = .012 * Math.sin(x * 49 + y * 31) * Math.cos(z * 40);
      craters.forEach((center, index) => {
        const d = direction.distanceTo(center) / (.095 + (index % 5) * .037);
        if (d < 1.3) height += .035 * Math.exp(-65 * (d - 1) ** 2) - .08 * Math.max(0, 1 - d*d);
      });
      const light = .62 + height * 4;
      colors.push(light * .83, light * .91, light);
      direction.multiplyScalar(.54 * (1 + height));
      vertices.setXYZ(i, direction.x, direction.y, direction.z);
    }
    rock.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    rock.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true });
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, {
        spots: { value: [this.spot] }, scanTime: this.scanTime,
        scanIndex: this.scanIndex, spotScale: this.spotScale,
      });
      shader.vertexShader = 'varying vec3 lunarSurface;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n lunarSurface = position;'
      );
      shader.fragmentShader = '#define SPOT_COUNT 1\nvarying vec3 lunarSurface;\n' +
        SCAN_SURFACE + shader.fragmentShader.replace('#include <colorspace_fragment>',
          '#include <colorspace_fragment>\n gl_FragColor.rgb = scanSurface(gl_FragColor.rgb, normalize(lunarSurface));');
    };
    this.rock = new THREE.Mesh(rock, material);
    this.moon.add(this.rock);
    scene.add(this.moon);
  }

  getMoon(): THREE.Group { return this.moon; }
  getPosition(): THREE.Vector3 { return this.moon.position; }

  boost(): void {
    this.initialSpeed = this.paused() ? 0 : this.speedAt(this.config.BOOST_DURATION - this.remaining);
    this.paused.set(false);
    this.remaining = this.config.BOOST_DURATION;
    this.boosting.set(true);
  }

  togglePause(): void {
    this.paused.update(value => !value);
    this.remaining = 0;
    this.boosting.set(false);
  }

  private orbitPoint(angle: number, center: THREE.Vector3): THREE.Vector3 {
    const radius = this.config.ORBIT_RADIUS;
    const depth = radius * Math.sin(angle);
    return this.offset.set(radius * Math.cos(angle), depth * Math.sin(this.config.ORBIT_TILT),
      depth * Math.cos(this.config.ORBIT_TILT)).add(center);
  }

  private speedAt(t: number): number {
    const { BOOST_DURATION, BOOST_ACCELERATION_TIME: up, BOOST_DECELERATION_TIME: down,
      BOOST_MULTIPLIER: peak } = this.config;
    return this.initialSpeed
      + (peak - this.initialSpeed) * THREE.MathUtils.smoothstep(t, 0, up)
      - (peak - 1) * THREE.MathUtils.smoothstep(t, BOOST_DURATION - down, BOOST_DURATION);
  }

  // Integrate the smoothstep speed ramps so frames crossing a phase boundary
  // cover exactly the same distance at any refresh rate.
  private boostDistance(t: number): number {
    const { BOOST_DURATION, BOOST_ACCELERATION_TIME: up, BOOST_DECELERATION_TIME: down,
      BOOST_MULTIPLIER: peak } = this.config;
    const ramp = (time: number, duration: number) => {
      const x = THREE.MathUtils.clamp(time / duration, 0, 1);
      return duration * x ** 3 * (1 - x / 2) + Math.max(0, time - duration);
    };
    return this.initialSpeed * t
      + (peak - this.initialSpeed) * ramp(t, up)
      - (peak - 1) * ramp(t - (BOOST_DURATION - down), down);
  }

  animate(dt: number, center: THREE.Vector3): void {
    if (!this.paused()) {
      if (!this.reduceMotion?.matches) this.scanTime.value = (this.scanTime.value + dt / 2.4) % 1;
    const boostedTime = Math.min(dt, this.remaining);
      const elapsed = this.config.BOOST_DURATION - this.remaining;
      const distance = boostedTime > 0
        ? this.boostDistance(elapsed + boostedTime) - this.boostDistance(elapsed)
        : 0;
      this.angle += this.config.BASE_SPEED * (distance + dt - boostedTime);
      this.remaining -= boostedTime;
      if (this.remaining < 1e-9) this.remaining = 0;
      this.boosting.set(this.remaining > 0);
    }

    this.moon.position.copy(this.orbitPoint(this.angle, center));
    this.rock.rotation.y = -this.angle;
  }

  updateSpot(camera: THREE.PerspectiveCamera, height: number, selected: boolean): void {
    // Keep the scanner on the visible upper hemisphere as the rock turns.
    const eye = camera.position.clone().sub(this.moon.position);
    const pixel = 2 * eye.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
    eye.normalize();
    this.spot.set(0, 1, 0).addScaledVector(eye, -eye.y).normalize()
      .multiplyScalar(.62).addScaledVector(eye, Math.sqrt(1 - .62 ** 2))
      .applyQuaternion(this.rock.quaternion.clone().invert());
    this.scanIndex.value = selected ? 0 : -1;
    this.spotScale.value = THREE.MathUtils.clamp(105 * pixel / .54, 2.2, 8);
    this.hitRadius = Math.min(.28, 12 * pixel);
  }

  pick(ray: THREE.Raycaster): 'spot' | 'rock' | undefined {
    const target = this.rock.localToWorld(this.spot.clone().multiplyScalar(.54));
    if (ray.ray.distanceToPoint(target) < this.hitRadius) return 'spot';
    if (ray.intersectObject(this.rock, false).length) return 'rock';
    return undefined;
  }

  dispose(): void {
    this.rock.geometry.dispose();
    (this.rock.material as THREE.Material).dispose();
  }
}
