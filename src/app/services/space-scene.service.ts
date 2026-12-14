import { Injectable } from '@angular/core';
import * as THREE from 'three';
import { SCENE_CONFIG } from '../config/scene.config';
import { PlanetService } from './planet.service';
import { MoonService } from './moon.service';

@Injectable({
  providedIn: 'root',
})
export class SpaceSceneService {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private spaceGroup!: THREE.Group;
  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private readonly config = SCENE_CONFIG;
  private dragLastX = 0;
  private dragDistance = 0;
  private collapsing = false;
  private collapseElapsed = 0;
  private prevElapsed = 0;
  private canvasObserver?: ResizeObserver;

  constructor(
    private planetService: PlanetService,
    private moonService: MoonService
  ) {}

  init(canvas: HTMLCanvasElement): void {
    const w = canvas.clientWidth || window.innerWidth * 0.55;
    const h = canvas.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      this.config.SPACE_CAMERA.FOV,
      w / h,
      this.config.SPACE_CAMERA.NEAR,
      this.config.SPACE_CAMERA.FAR
    );
    this.camera.position.set(
      this.config.SPACE_CAMERA.POSITION.x,
      this.config.SPACE_CAMERA.POSITION.y,
      this.config.SPACE_CAMERA.POSITION.z
    );
    this.camera.lookAt(
      new THREE.Vector3(
        this.config.ORBIT_CENTER.x,
        this.config.ORBIT_CENTER.y,
        this.config.ORBIT_CENTER.z
      )
    );

    this.setupLighting();
    this.setupSpaceGroup();
    this.canvasObserver = new ResizeObserver(() => this.resize(canvas));
    this.canvasObserver.observe(canvas);
  }

  private setupLighting(): void {
    const sunLight = new THREE.DirectionalLight(
      this.config.LIGHTING.SUN.COLOR,
      this.config.LIGHTING.SUN.INTENSITY
    );
    sunLight.position.set(
      this.config.LIGHTING.SUN.POSITION.x,
      this.config.LIGHTING.SUN.POSITION.y,
      this.config.LIGHTING.SUN.POSITION.z
    );
    this.scene.add(sunLight);

    this.scene.add(new THREE.AmbientLight(
      this.config.LIGHTING.AMBIENT.COLOR,
      this.config.LIGHTING.AMBIENT.INTENSITY
    ));

    const fillLight = new THREE.DirectionalLight(
      this.config.LIGHTING.FILL.COLOR,
      this.config.LIGHTING.FILL.INTENSITY
    );
    fillLight.position.set(
      this.config.LIGHTING.FILL.POSITION.x,
      this.config.LIGHTING.FILL.POSITION.y,
      this.config.LIGHTING.FILL.POSITION.z
    );
    this.scene.add(fillLight);
  }

  private setupSpaceGroup(): void {
    this.spaceGroup = new THREE.Group();
    this.spaceGroup.position.set(
      this.config.ORBIT_CENTER.x,
      this.config.ORBIT_CENTER.y,
      this.config.ORBIT_CENTER.z
    );
    this.scene.add(this.spaceGroup);

    this.planetService.create(this.spaceGroup);
    this.moonService.create(this.scene);
  }

  handleClick(event: MouseEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    if (this.dragDistance > 5) return;
    const moon = this.hitsMoon();
    if (moon === 'spot') this.planetService.scan(this.planetService.moonIndex);
    else if (moon === 'rock') this.moonService.boost();
    else {
      const index = this.planetService.pick(this.raycaster);
      if (index >= 0) this.planetService.scan(index);
    }
  }

  private hitsMoon(): 'spot' | 'rock' | undefined {
    const target = this.moonService.pick(this.raycaster);
    if (!target) return undefined;
    const planet = this.raycaster.intersectObject(this.planetService.getPlanet(), false)[0];
    const distance = this.raycaster.ray.origin.distanceTo(this.moonService.getPosition());
    return planet && planet.distance < distance ? undefined : target;
  }

  handleHover(event: MouseEvent, canvas: HTMLCanvasElement): void {
    if (this.planetService.isDraggingPlanet()) return;

    const rect = canvas.getBoundingClientRect();
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);

    const planetHits = this.raycaster.intersectObject(this.planetService.getPlanet(), false);

    if (this.hitsMoon() || this.planetService.pick(this.raycaster) >= 0) canvas.style.cursor = 'pointer';
    else if (planetHits.length > 0) canvas.style.cursor = 'grab';
    else canvas.style.cursor = 'default';
  }

  handleDragStart(event: MouseEvent, canvas: HTMLCanvasElement): void {
    const rect = canvas.getBoundingClientRect();
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    this.dragDistance = 0;
    if (this.hitsMoon()) return;
    const hits = this.raycaster.intersectObject(this.planetService.getPlanet(), false);

    if (hits.length > 0) {
      this.planetService.startDrag();
      this.dragLastX = event.clientX;
      canvas.style.cursor = 'grabbing';
      event.preventDefault();
    }
  }

  handleDrag(event: MouseEvent, canvas: HTMLCanvasElement): void {
    if (!this.planetService.isDraggingPlanet()) return;

    const deltaX = event.clientX - this.dragLastX;
    this.dragLastX = event.clientX;
    this.dragDistance += Math.abs(deltaX);
    this.planetService.drag(deltaX, canvas.clientWidth);
    canvas.style.cursor = 'grabbing';
  }

  handleDragEnd(canvas: HTMLCanvasElement): void {
    if (!this.planetService.isDraggingPlanet()) return;
    this.planetService.endDrag();
    canvas.style.cursor = 'default';
  }

  collapse(): void {
    if (this.collapsing) return;
    this.collapsing = true;
    this.collapseElapsed = 0;
  }

  isCollapsing(): boolean {
    return this.collapsing;
  }

  animate(): void {
    const t = this.clock.getElapsedTime();
    const dt = Math.min(Math.max(t - this.prevElapsed, 0), 0.1);
    this.prevElapsed = t;

    const orbitCenter = new THREE.Vector3(
      this.config.ORBIT_CENTER.x,
      this.config.ORBIT_CENTER.y,
      this.config.ORBIT_CENTER.z
    );

    if (this.collapsing) {
      this.collapseElapsed += dt;
      const moon = this.moonService.getMoon();

      // Brief violent shake, then implode into nothing.
      const progress = Math.min(this.collapseElapsed / 1.4, 1);
      const shake = progress < 0.35 ? (0.35 - progress) * 0.6 : 0;
      const scale = Math.max(0, Math.pow(1 - progress, 2));

      this.spaceGroup.scale.setScalar(scale);
      this.spaceGroup.position.set(
        orbitCenter.x + (Math.random() - 0.5) * shake,
        orbitCenter.y + (Math.random() - 0.5) * shake,
        orbitCenter.z
      );
      this.spaceGroup.rotation.z += dt * 4 * (1 - progress);
      moon.scale.setScalar(scale);

      if (progress >= 1) {
        this.spaceGroup.visible = false;
        moon.visible = false;
      }

      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.planetService.animate(dt);
    this.moonService.animate(dt, orbitCenter);

    this.camera.position.x = Math.sin(t * 0.07) * 0.8;
    this.camera.position.y = 3 + Math.cos(t * 0.05) * 0.6;
    this.camera.position.z = Math.max(21, 21 / this.camera.aspect);
    this.camera.lookAt(orbitCenter);
    const height = this.renderer.domElement.height / this.renderer.getPixelRatio();
    this.planetService.updateSpots(this.camera, height);
    this.moonService.updateSpot(this.camera, height, this.planetService.selected() === this.planetService.moonIndex);

    this.renderer.render(this.scene, this.camera);
  }

  resize(canvas: HTMLCanvasElement): void {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  dispose(): void {
    this.canvasObserver?.disconnect();
    this.planetService.dispose();
    this.moonService.dispose();
    this.renderer?.dispose();
  }
}
