import * as THREE from 'three';

/** Convert Blender Z-up (x, y, z) to Three.js Y-up (x, z, -y) */
function b2t(x: number, y: number, z: number): THREE.Vector3 {
  return new THREE.Vector3(x, z, -y);
}

/** Metro station dwell easing: arrive smoothly -> dwell inside station -> accelerate smoothly */
function metroOffsetAt(u: number): number {
  const ease = (t: number) => t * t * (3 - 2 * t);
  if (u < 0.31) {
    return 0.04 + 0.30 * ease(u / 0.31);
  }
  if (u < 0.50) {
    return 0.34; // Station dwell!
  }
  return 0.34 + 0.62 * ease((u - 0.50) / 0.50);
}

export class CityAnimator {
  private ferrisRotator: THREE.Object3D | null = null;
  private ferrisCabins: THREE.Object3D[] = [];
  private metroTrain: THREE.Object3D | null = null;
  private evBlvd: THREE.Object3D[] = [];
  private evRnd: THREE.Object3D[] = [];
  private bayBoats: THREE.Object3D[] = [];
  private seagulls: THREE.Object3D[] = [];

  private metroCurve: THREE.CatmullRomCurve3;
  private blvdCurve: THREE.CatmullRomCurve3;
  private rndCurve: THREE.CatmullRomCurve3;
  private bayCurve: THREE.CatmullRomCurve3;

  private pScratch = new THREE.Vector3();
  private tScratch = new THREE.Vector3();
  private reducedMotion = false;

  constructor() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    // Exact viaduct outer track centerline (matching Blender ctrl_pts offset +2.0m, Z=9.92)
    this.metroCurve = new THREE.CatmullRomCurve3(
      [
        b2t(-138.0, 12.0, 9.92),
        b2t(-94.0, 44.0, 9.92),
        b2t(-48.8, 76.2, 9.92),
        b2t(2.0, 100.2, 9.92),
        b2t(68.0, 112.1, 9.92),
        b2t(146.0, 118.0, 9.92),
      ],
      false,
      'catmullrom',
      0.5
    );

    this.blvdCurve = new THREE.CatmullRomCurve3(
      [
        b2t(-45.2, -84.0, 0.06),
        b2t(-45.2, -38.0, 0.06),
        b2t(-45.2, 8.0, 0.06),
        b2t(-45.2, 24.0, 0.06),
        b2t(-50.0, 42.0, 0.06),
        b2t(-56.0, 40.0, 0.06),
        b2t(-52.8, 18.0, 0.06),
        b2t(-52.8, -32.0, 0.06),
        b2t(-52.8, -84.0, 0.06),
        b2t(-49.0, -90.0, 0.06),
      ],
      true,
      'catmullrom',
      0.4
    );

    const rndPts: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      rndPts.push(b2t(-56.0 + Math.cos(a) * 11.4, 32.0 + Math.sin(a) * 11.4, 0.06));
    }
    this.rndCurve = new THREE.CatmullRomCurve3(rndPts, true);

    this.bayCurve = new THREE.CatmullRomCurve3(
      [
        b2t(78.0, -68.0, -2.26),
        b2t(118.0, -82.0, -2.26),
        b2t(160.0, -64.0, -2.26),
        b2t(166.0, -40.0, -2.26),
        b2t(124.0, -34.0, -2.26),
        b2t(82.0, -46.0, -2.26),
      ],
      true
    );
  }

  public attach(root: THREE.Object3D | null): void {
    this.ferrisRotator = null;
    this.ferrisCabins = [];
    this.metroTrain = null;
    this.evBlvd = [];
    this.evRnd = [];
    this.bayBoats = [];
    this.seagulls = [];

    if (!root) return;
    root.traverse((obj) => {
      const n = obj.name;
      if (n === 'WEB_FERRIS_ROTATOR') this.ferrisRotator = obj;
      else if (n.startsWith('WEB_FERRIS_CABIN_')) this.ferrisCabins.push(obj);
      else if (n === 'WEB_METRO_TRAIN') this.metroTrain = obj;
      else if (n.startsWith('WEB_TRAFFIC_EV_')) this.evBlvd.push(obj);
      else if (n.startsWith('WEB_TRAFFIC_RND_')) this.evRnd.push(obj);
      else if (n.startsWith('WEB_BAY_BOAT_')) this.bayBoats.push(obj);
      else if (n.startsWith('WEB_SEAGULL_')) this.seagulls.push(obj);
    });

    this.evBlvd.sort((a, b) => a.name.localeCompare(b.name));
    this.evRnd.sort((a, b) => a.name.localeCompare(b.name));
    this.bayBoats.sort((a, b) => a.name.localeCompare(b.name));
    this.seagulls.sort((a, b) => a.name.localeCompare(b.name));

    // Place everything immediately at t=0
    this.update(0);
  }

  private placeOnCurve(obj: THREE.Object3D, curve: THREE.CatmullRomCurve3, u: number, bankZ = 0): void {
    const cu = Math.max(0, Math.min(0.9999, u));
    curve.getPointAt(cu, this.pScratch);
    curve.getTangentAt(cu, this.tScratch);
    obj.position.copy(this.pScratch);
    // Align local +X along curve tangent in Three.js XZ plane
    const yaw = Math.atan2(-this.tScratch.z, this.tScratch.x);
    obj.rotation.set(bankZ, yaw, 0);
  }

  public update(elapsed: number): void {
    const t = this.reducedMotion ? elapsed * 0.15 : elapsed;

    // 1. Giant Ferris Wheel (24s smooth revolution, all 24 cabins strictly upright!)
    if (this.ferrisRotator) {
      const ang = -(t / 24.0) * Math.PI * 2;
      this.ferrisRotator.rotation.z = ang;
      for (let i = 0; i < this.ferrisCabins.length; i++) {
        this.ferrisCabins[i].rotation.z = -ang;
      }
    }

    // 2. Elevated Hanoi Metro Train (18s loop with 3.4s station dwell)
    if (this.metroTrain) {
      const u = metroOffsetAt((t / 18.0) % 1.0);
      this.placeOnCurve(this.metroTrain, this.metroCurve, u);
    }

    // 3. West Boulevard EVs (24s closed loop)
    for (let i = 0; i < this.evBlvd.length; i++) {
      const u = ((t / 24.0) + i / Math.max(1, this.evBlvd.length)) % 1.0;
      this.placeOnCurve(this.evBlvd[i], this.blvdCurve, u);
    }

    // 4. NW Roundabout EVs (11s closed loop)
    for (let i = 0; i < this.evRnd.length; i++) {
      const u = ((t / 11.0) + i / Math.max(1, this.evRnd.length)) % 1.0;
      this.placeOnCurve(this.evRnd[i], this.rndCurve, u);
    }

    // 5. Bay Cruisers (28s closed oval + gentle wave pitch/roll)
    for (let i = 0; i < this.bayBoats.length; i++) {
      const u = ((t / 28.0) + i * 0.48) % 1.0;
      const heave = Math.sin(t * 1.4 + i * 2.1) * 0.08;
      const roll = Math.sin(t * 1.1 + i * 1.6) * 0.024;
      this.placeOnCurve(this.bayBoats[i], this.bayCurve, u, roll);
      this.bayBoats[i].position.y += heave;
    }

    // 6. Soaring Seagulls orbiting sky over Marina, Lake & Tower
    const orbits = [
      [30, -32, 22, 26, 0.0],
      [52, -18, 26, 32, 1.1],
      [88, 18, 28, 24, 2.2],
      [-14, 4, 48, 22, 3.3],
      [42, 62, 20, 28, 4.4],
      [112, 86, 42, 26, 5.5],
    ];
    for (let i = 0; i < this.seagulls.length && i < orbits.length; i++) {
      const [cx, cy, z0, rad, ph] = orbits[i];
      const a = (t / 16.0) * Math.PI * 2 + ph;
      const bx = cx + Math.cos(a) * rad;
      const by = cy + Math.sin(a) * rad * 0.78;
      const bz = z0 + Math.sin(a * 2.0) * 2.2;
      const g = this.seagulls[i];
      g.position.set(bx, bz, -by);
      const dx = -Math.sin(a) * rad;
      const dy = Math.cos(a) * rad * 0.78;
      g.rotation.set(0.22, Math.atan2(dy, dx), 0.08 * Math.sin(t * 4.5 + ph));
    }
  }
}
