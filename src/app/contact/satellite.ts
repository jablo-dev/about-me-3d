import * as THREE from 'three';

/** A transparent, fixed-aspect view driven by the landing page's animation loop. */
export class Satellite {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-5, 5, 3, -3, .1, 30);
  private readonly craft = new THREE.Group();
  private readonly beacon = new THREE.MeshBasicMaterial({ color: 0x54ffcd });
  private readonly waves: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
  private lastFrame = -1;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setSize(800, 480, false);
    this.camera.position.z = 10;
    const sun = new THREE.DirectionalLight(0xfff4dd, 3);
    sun.position.set(-4, 6, 4);
    const rim = new THREE.DirectionalLight(0x61bfff, 4);
    rim.position.set(4, 1, -3);
    this.scene.add(this.craft, sun, rim, new THREE.HemisphereLight(0xc9eaff, 0x52689b, 1.6));

    const alloy = new THREE.MeshStandardMaterial({ color: 0xc3dcf4, metalness: .48 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffb345, metalness: .4 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x273953 });
    const cells = new THREE.MeshStandardMaterial({ color: 0x2045a0, roughness: .35 });
    const grid = new THREE.MeshBasicMaterial({ color: 0x699fda });
    const box = new THREE.BoxGeometry();
    const part = (material: THREE.Material, size: THREE.Vector3Tuple,
                  position: THREE.Vector3Tuple) => {
      const mesh = new THREE.Mesh(box, material);
      mesh.scale.set(...size);
      mesh.position.set(...position);
      this.craft.add(mesh);
    };

    part(alloy, [5, .13, .13], [0, 0, 0]);
    part(gold, [1.35, 1.25, 1.25], [0, 0, 0]);
    part(dark, [.98, .73, .1], [0, 0, .63]);
    for (let i = -2; i <= 2; i++) part(alloy, [.8, .045, .1], [0, .125 * i, .69]);
    for (const side of [-1, 1]) {
      part(alloy, [1.44, .13, 1.34], [0, side * .61, 0]);
      part(alloy, [2.85, 1.45, .09], [side * 2.56, 0, 0]);
      part(cells, [2.75, 1.35, .04], [side * 2.56, 0, .06]);
      for (let i = -3; i <= 3; i++) {
        part(grid, [i === 0 ? .045 : .014, 1.35, .01], [side * 2.56 + i * .345, 0, .09]);
      }
      for (let i = -1; i <= 1; i++) {
        part(grid, [2.75, .014, .01], [side * 2.56, i * .34, .09]);
      }
      part(this.beacon, [.1, .1, .13], [side * 3.94, .68, .06]);
    }

    // The reflector, feed and wavefronts share the same antenna axis.
    const antenna = new THREE.Group();
    antenna.position.y = .63;
    antenna.rotation.set(.65, 0, -.38);
    this.craft.add(antenna);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(.035, .12, 1.08), gold);
    mast.position.y = .54;
    const dish = new THREE.Mesh(new THREE.LatheGeometry(
      Array.from({ length: 16 }, (_, i) => new THREE.Vector2(i / 18, .32 + .0016 * i * i)), 48
    ), new THREE.MeshStandardMaterial({ color: 0xe7f4ff, side: THREE.DoubleSide }));
    const feed = new THREE.Mesh(new THREE.SphereGeometry(.09), this.beacon);
    feed.position.y = 1.08;
    antenna.add(mast, dish, feed);
    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(new THREE.RingGeometry(.978, 1, 80),
        new THREE.MeshBasicMaterial({ color: 0x68eaff, side: THREE.DoubleSide,
          transparent: true, depthWrite: false }));
      wave.rotation.x = Math.PI / 2;
      antenna.add(wave);
      this.waves.push(wave);
    }
  }

  render(time: number): void {
    const t = this.motion.matches ? 0 : time;
    if (t === this.lastFrame || (t > this.lastFrame && t - this.lastFrame < 1 / 30)) return;
    this.lastFrame = t;
    this.craft.position.y = -.52 + .08 * Math.sin(t * .75);
    this.craft.rotation.set(.12, -.32 + .09 * Math.sin(t * .4), -.23 + .035 * Math.sin(t * .6));
    this.beacon.color.setHex(0x54ffcd).multiplyScalar(.35 + .9 * Math.cos(t * 1.6) ** 8);
    this.waves.forEach((wave, i) => {
      const phase = (t / 3.6 + i / 3 + .1) % 1;
      wave.position.y = 1.15 + 1.65 * phase;
      wave.scale.setScalar(.28 + 1.22 * phase);
      wave.material.opacity = .85 * Math.sin(Math.PI * phase);
    });
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.renderer.dispose();
  }
}
