import { Injectable, signal } from '@angular/core';
import * as THREE from 'three';
import { SCENE_CONFIG } from '../config/scene.config';

import { LANDMARKS, SCAN_SURFACE } from './planet-landmarks';

@Injectable({
  providedIn: 'root',
})
export class PlanetService {
  readonly selected = signal(-1);
  readonly moonIndex = LANDMARKS.length;
  readonly sites = [...LANDMARKS, { id: 'remote' }] as const;
  private readonly spots = LANDMARKS.map(({ longitude, latitude }) =>
    new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - latitude, longitude));
  private readonly scanTime = { value: 0 };
  private readonly scanIndex = { value: -1 };
  private readonly spotScale = { value: 1 };
  private readonly reduceMotion = typeof matchMedia === 'function'
    ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  private hitRadius = 0;
  private planet!: THREE.Mesh;
  private planetAtmo!: THREE.Mesh;
  private rotationY = 0;
  private spinVelocity = 0;
  private isDragging = false;
  private readonly config = SCENE_CONFIG;

  create(parentGroup: THREE.Group): void {
    this.createPlanet(parentGroup);
    this.createAtmosphere(parentGroup);
  }

  private createPlanet(parentGroup: THREE.Group): void {
    const planetGeo = new THREE.SphereGeometry(
      this.config.PLANET.RADIUS,
      this.config.PLANET.SEGMENTS,
      this.config.PLANET.SEGMENTS
    );
    // Sample in object space so the storm belts rotate seamlessly with the globe.
    const planetMat = new THREE.ShaderMaterial({
      defines: { SPOT_COUNT: this.spots.length },
      uniforms: {
        spots: { value: this.spots },
        scanTime: this.scanTime,
        scanIndex: this.scanIndex,
        spotScale: this.spotScale,
      },
      vertexShader: `
        varying vec3 surface, n, eye;
        void main() {
          surface = normalize(position);
          n = normalMatrix * normal;
          vec4 pos = modelViewMatrix * vec4(position, 1.);
          eye = -pos.xyz;
          gl_Position = projectionMatrix * pos;
        }`,
      fragmentShader: `
        varying vec3 surface, n, eye;
        ${SCAN_SURFACE}
        float hash(vec3 p) {
          p = fract(p * .1031);
          p += dot(p, p.yzx + 33.33);
          return fract((p.x + p.y) * p.z);
        }
        float noise(vec3 p) {
          vec3 a = floor(p), f = fract(p);
          f = f*f*(3.-2.*f);
          vec3 d = vec3(1.,0.,0.);
          return mix(mix(mix(hash(a),hash(a+d.xyy),f.x),
                         mix(hash(a+d.yxy),hash(a+d.xxy),f.x),f.y),
                     mix(mix(hash(a+d.yyx),hash(a+d.xyx),f.x),
                         mix(hash(a+d.yxx),hash(a+1.),f.x),f.y),f.z);
        }
        float clouds(vec3 p) {
          return .54*noise(p) + .27*noise(p*2.13) + .13*noise(p*4.37) + .06*noise(p*9.1);
        }
        void main() {
          vec3 p = normalize(surface);
          float warp = clouds(p*4.);
          float h = p.y + .14*(warp-.5) + .018*sin(p.x*11.+p.z*6.);
          float vapor = clouds(vec3(p.x*10., h*65., p.z*10.) + 3.*warp);
          float band = .5+.5*sin(23.*h + 5.*vapor + 1.4*sin(8.*h));
          float wisps = clouds(vec3(p.x*28.,h*180.,p.z*28.)+6.*vapor);
          vec3 sea = mix(vec3(.025,.055,.17), vec3(.07,.38,.59), band*.65+vapor*.35);
          sea = mix(sea, vec3(.46,.79,.91), smoothstep(.49,.81,vapor*.6+wisps*.4));
          sea *= .65 + .7*wisps;
          vec3 normalV = normalize(n);
          float sun = dot(normalV,normalize(vec3(-.84,.56,.27)));
          float rim = pow(1.-max(0.,dot(normalV,normalize(eye))),3.);
          vec3 color = sea*(.14+1.23*smoothstep(-.26,.94,sun));
          color += vec3(.23,.77,1.)*rim*(.48+.65*max(sun,0.));
          gl_FragColor = vec4(scanSurface(color, p),1.);
        }`,
    });
    this.planet = new THREE.Mesh(planetGeo, planetMat);
    parentGroup.add(this.planet);
  }

  private createAtmosphere(parentGroup: THREE.Group): void {
    this.planetAtmo = new THREE.Mesh(new THREE.SphereGeometry(this.config.ATMOSPHERE.RADIUS, 96, 64),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
        vertexShader: `
          varying float edge;
          void main(){
            vec4 pos = modelViewMatrix * vec4(position,1.);
            edge = max(0., dot(normalMatrix * normal, normalize(pos.xyz)));
            gl_Position = projectionMatrix * pos;
          }`,
        fragmentShader: `
          varying float edge;
          void main(){ gl_FragColor = vec4(.1,.65,1.,.52*pow(edge*2.7,3.)); }`,
      }));
    parentGroup.add(this.planetAtmo);
  }

  getPlanet(): THREE.Mesh {
    return this.planet;
  }

  pick(ray: THREE.Raycaster): number {
    // Give each small dot a larger click target, but ignore the far hemisphere.
    const center = this.planet.getWorldPosition(new THREE.Vector3());
    const point = new THREE.Vector3();
    const normal = new THREE.Vector3();
    let closest = this.hitRadius;
    let index = -1;
    this.spots.forEach((spot, i) => {
      normal.copy(spot).transformDirection(this.planet.matrixWorld);
      point.copy(center).addScaledVector(normal, this.config.PLANET.RADIUS);
      if (normal.dot(ray.ray.direction) >= 0) return;
      const distance = ray.ray.distanceToPoint(point);
      if (distance < closest) {
        closest = distance;
        index = i;
      }
    });
    return index;
  }

  updateSpots(camera: THREE.PerspectiveCamera, height: number): void {
    const distance = camera.position.distanceTo(this.planet.getWorldPosition(new THREE.Vector3()));
    const unitsPerPixel = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / height;
    this.hitRadius = 16 * unitsPerPixel;
    this.spotScale.value = THREE.MathUtils.clamp(120 * unitsPerPixel / this.config.PLANET.RADIUS, .65, 1.65);
  }

  scan(index = (this.selected() + 1) % this.sites.length): void {
    this.spinVelocity = 0;
    this.selected.set(index);
  }

  startDrag(): void {
    this.isDragging = true;
  }

  drag(deltaX: number, canvasWidth: number): void {
    if (!this.isDragging || !deltaX) return;
    this.selected.set(-1);
    const rotation = (deltaX / canvasWidth) * Math.PI * 1.8;
    this.rotationY += rotation;
    this.spinVelocity = THREE.MathUtils.clamp(rotation * .35, -.055, .055);
  }

  endDrag(): void {
    this.isDragging = false;
  }

  isDraggingPlanet(): boolean {
    return this.isDragging;
  }

  animate(dt: number): void {
    const baseRotSpeed = this.isDragging ? 0 : this.config.DEFAULT_ROT_SPEED;
    if (Math.abs(this.spinVelocity) > 0.00001) {
      const decayRate = this.isDragging ? 0.99 : 0.975;
      this.spinVelocity *= decayRate ** (dt * 60);
    } else {
      this.spinVelocity = 0;
    }

    const index = this.selected();
    this.scanIndex.value = index;
    if (!this.reduceMotion?.matches) this.scanTime.value = (this.scanTime.value + dt / 2.4) % 1;
    if (index >= 0 && index < this.moonIndex) {
      // Turn along the shortest arc, including across the longitude seam.
      const delta = -.14 - LANDMARKS[index].longitude - this.rotationY;
      this.rotationY += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-6 * dt));
    } else {
      this.rotationY += (baseRotSpeed + this.spinVelocity) * dt * 60;
    }
    this.planet.rotation.y = this.rotationY;
    this.planetAtmo.rotation.y = this.rotationY * 1.08;
  }

  dispose(): void {
    if (this.planet) {
      this.planet.geometry.dispose();
      (this.planet.material as THREE.Material).dispose();
    }
    if (this.planetAtmo) {
      this.planetAtmo.geometry.dispose();
      (this.planetAtmo.material as THREE.Material).dispose();
    }
  }
}
