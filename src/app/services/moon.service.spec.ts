import { PerspectiveCamera, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { MoonService } from './moon.service';
import { SCENE_CONFIG } from '../config/scene.config';

describe('Moon orbit', () => {
  const center = new Vector3(3, 0, 0);
  let moon: MoonService;
  let scene: Scene;
  beforeEach(() => {
    scene = new Scene();
    moon = new MoonService();
    moon.create(scene);
  });
  afterEach(() => moon.dispose());

  it('pauses, resumes with a temporary boost and maintains orbital radius', () => {
    moon.animate(0, center);
    const start = moon.getPosition().clone();
    moon.togglePause();
    moon.animate(.1, center);
    expect(moon.getPosition()).toEqual(start);
    moon.boost();
    moon.animate(.1, center);
    expect(moon.paused()).toBe(false);
    expect(moon.boosting()).toBe(true);
    expect(start.sub(center).angleTo(moon.getPosition().clone().sub(center)))
      .toBeLessThan(.1 * SCENE_CONFIG.MOON.BASE_SPEED);
    for (let frame = 0; frame < 240; frame++) moon.animate(1 / 60, center);
    expect(moon.boosting()).toBe(false);
    expect(moon.getPosition().distanceTo(center)).toBeCloseTo(SCENE_CONFIG.MOON.ORBIT_RADIUS);
  });

  it('ramps up, holds peak speed and eases back to orbital speed', () => {
    const { BASE_SPEED, BOOST_MULTIPLIER } = SCENE_CONFIG.MOON;
    moon.animate(0, center);
    moon.boost();
    const samples = Array.from({ length: 41 }, () => {
      const before = moon.getPosition().clone().sub(center);
      moon.animate(.1, center);
      return before.angleTo(moon.getPosition().clone().sub(center)) / .1;
    });
    expect(samples[0]).toBeLessThan(BASE_SPEED * 1.5);
    expect(samples[12]).toBeCloseTo(BASE_SPEED * BOOST_MULTIPLIER, 6);
    expect(samples[23]).toBeCloseTo(samples[12], 6);
    for (let i = 1; i <= 12; i++) expect(samples[i]).toBeGreaterThan(samples[i - 1]);
    for (let i = 24; i <= 40; i++) expect(samples[i]).toBeLessThan(samples[i - 1]);
    expect(samples[40]).toBeCloseTo(BASE_SPEED, 6);
  });

  it('keeps speed continuous when boosted again during deceleration', () => {
    moon.boost();
    moon.animate(3.2, center);
    const step = () => {
      const before = moon.getPosition().clone().sub(center);
      moon.animate(.001, center);
      return before.angleTo(moon.getPosition().clone().sub(center)) / .001;
    };
    const speed = step();
    moon.boost();
    expect(step()).toBeCloseTo(speed, 2);
  });

  it('keeps the orbit clear during and after a boost', () => {
    moon.boost();
    for (let frame = 0; frame < 300; frame++) {
      moon.animate(1 / 60, center);
      expect(scene.children).toHaveLength(1);
      expect(scene.children[0]).toBe(moon.getMoon());
    }
  });

  it('distinguishes the remote job dot from the boost target', () => {
    const camera = new PerspectiveCamera(50, 1, .1, 500);
    camera.position.set(0, 3, 21);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const ray = new Raycaster();
    for (let frame = 0; frame < 48; frame++) {
      moon.animate(.9, center);
      moon.updateSpot(camera, 800, false);
      scene.updateMatrixWorld();
      const p = moon.getPosition().clone().project(camera);
      ray.setFromCamera(new Vector2(p.x, p.y), camera);
      expect(moon.pick(ray)).toBe('rock');
      const tip = moon.getPosition().clone().add(new Vector3(0, .335, 0)).project(camera);
      ray.setFromCamera(new Vector2(tip.x, tip.y), camera);
      expect(moon.pick(ray)).toBe('spot');
    }
  });

  it('moves through the same angle at 30 and 120 fps', () => {
    const arc = (fps: number) => {
      moon.animate(0, center);
      const start = moon.getPosition().clone().sub(center);
      moon.boost();
      for (let i = 0; i < fps * 5; i++) moon.animate(1 / fps, center);
      return start.angleTo(moon.getPosition().clone().sub(center));
    };
    expect(arc(30)).toBeCloseTo(arc(120), 6);
  });
});
