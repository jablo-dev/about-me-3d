import { Group, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import { PlanetService } from './planet.service';
import en from '../../../public/i18n/en.json';
import de from '../../../public/i18n/de.json';

describe('Planet scanner', () => {
  it('rotates every translated landmark into picking range and wraps around', () => {
    const planet = new PlanetService();
    const parent = new Group();
    planet.create(parent);
    const camera = new PerspectiveCamera(50, 1, .1, 500);
    camera.position.set(-3, 3, 21);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    for (const [index, site] of planet.sites.entries()) {
      expect(en.surface[site.id].joke).toBeTruthy();
      expect(de.surface[site.id].joke).toBeTruthy();
      planet.scan();
      expect(planet.selected()).toBe(index);
      if (site.id === 'remote') continue;
      for (let frame = 0; frame < 90; frame++) planet.animate(1 / 60);
      planet.updateSpots(camera, 800);
      parent.updateMatrixWorld();
      const globe = planet.getPlanet();
      expect(globe.children).toHaveLength(0);
      const spot = new Vector3().setFromSphericalCoords(4.5, Math.PI / 2 - site.latitude, site.longitude);
      globe.localToWorld(spot).project(camera);
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(spot.x, spot.y), camera);
      expect(planet.pick(ray)).toBe(index);
    }
    planet.scan();
    expect(planet.selected()).toBe(0);
    planet.startDrag();
    planet.drag(15, 500);
    expect(planet.selected()).toBe(-1);
    planet.dispose();
  });
});
