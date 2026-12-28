import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

/**
 * Xe, xe máy, thuyền và người ngoài trời của campus.
 * Tuyến đường sinh từ blender/scripts/citylife_claude/routes.py (đã kiểm tra va chạm trong Blender).
 * Mọi đối tượng trên cùng một tuyến chạy cùng tốc độ và cách đều nhau nên không bao giờ đè lên nhau.
 */
type Vec3 = [number, number, number];
interface Route { id: string; kind: 'car' | 'scooter' | 'walk' | 'boat'; speed: number; pts: Vec3[]; actors: string[] }
interface Placed { m: string; p: Vec3; r: number; s: number }
interface TrafficData { routes: Route[]; static: Placed[] }

interface Track { route: Route; cum: number[]; length: number }
interface Mover { track: Track; offset: number; model: string; phase: number }

const WALK_FRAMES = 12;
const STRIDE = 1.45; // mét cho một chu kỳ bước

export class CityTraffic {
  private readonly group = new THREE.Group();
  private readonly material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 });
  private geometries = new Map<string, THREE.BufferGeometry>();
  private meshes = new Map<string, THREE.InstancedMesh>();
  private movers: Mover[] = [];
  private loading: Promise<void> | null = null;
  private time = 0;
  private readonly speedScale =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1;

  private readonly dummy = new THREE.Object3D();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();

  constructor() {
    this.group.name = 'CITY_TRAFFIC';
  }

  /** Gắn vào model campus; truyền null khi chuyển sang cảnh khác. */
  public attach(root: THREE.Object3D | null): void {
    this.group.removeFromParent();
    if (!root) return;
    root.add(this.group);
    this.loading ??= this.load().catch((error: unknown) => {
      console.error('CityTraffic: không nạp được dữ liệu giao thông', error);
      this.loading = null;
    });
  }

  private async load(): Promise<void> {
    const draco = new DRACOLoader().setDecoderPath('/draco/');
    const loader = new GLTFLoader().setDRACOLoader(draco);
    const [gltf, response] = await Promise.all([
      loader.loadAsync('/models/city-actors.glb'),
      fetch('/data/city-traffic.json'),
    ]);
    if (!response.ok) throw new Error(`city-traffic.json: HTTP ${response.status}`);
    const data = (await response.json()) as TrafficData;
    draco.dispose();

    gltf.scene.updateMatrixWorld(true);
    for (const node of gltf.scene.children) {
      node.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geometry = mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrixWorld);
        this.geometries.set(node.name, geometry);
      });
    }

    this.buildStatic(data.static);
    this.buildMovers(data.routes);
    this.update(0);
  }

  private createMesh(key: string, model: string, capacity: number, shadow: boolean): THREE.InstancedMesh | null {
    const geometry = this.geometries.get(model);
    if (!geometry) {
      console.warn(`CityTraffic: thiếu mô hình "${model}"`);
      return null;
    }
    const mesh = new THREE.InstancedMesh(geometry, this.material, capacity);
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    this.meshes.set(key, mesh);
    this.group.add(mesh);
    return mesh;
  }

  private buildStatic(items: Placed[]): void {
    const byModel = new Map<string, Placed[]>();
    for (const item of items) {
      const list = byModel.get(item.m) ?? [];
      list.push(item);
      byModel.set(item.m, list);
    }
    for (const [model, list] of byModel) {
      const mesh = this.createMesh(`static:${model}`, model, list.length, !model.startsWith('p'));
      if (!mesh) continue;
      list.forEach((item, i) => {
        this.dummy.position.set(...item.p);
        this.dummy.rotation.set(0, item.r, 0);
        this.dummy.scale.setScalar(item.s);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private buildMovers(routes: Route[]): void {
    const totals = new Map<string, number>();
    for (const route of routes) {
      const cum = [0];
      for (let i = 1; i <= route.pts.length; i++) {
        const p = route.pts[i - 1];
        const q = route.pts[i % route.pts.length];
        cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[2] - p[2]));
      }
      const track: Track = { route, cum, length: cum[cum.length - 1] };
      route.actors.forEach((model, i) => {
        this.movers.push({ track, model, offset: (i / route.actors.length) * track.length, phase: (i * 0.37) % 1 });
        totals.set(model, (totals.get(model) ?? 0) + 1);
      });
    }
    for (const [model, count] of totals) {
      if (/^p\d$/.test(model)) {
        for (let f = 0; f < WALK_FRAMES; f++) {
          this.createMesh(`${model}:${f}`, `${model}_walk${String(f).padStart(2, '0')}`, count, false);
        }
      } else {
        this.createMesh(`move:${model}`, model, count, true);
      }
    }
  }

  private sample(track: Track, distance: number, out: THREE.Vector3): void {
    const { cum, route, length } = track;
    const d = ((distance % length) + length) % length;
    let lo = 0;
    let hi = cum.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= d) lo = mid;
      else hi = mid;
    }
    const p = route.pts[lo];
    const q = route.pts[(lo + 1) % route.pts.length];
    const t = (d - cum[lo]) / Math.max(1e-6, cum[lo + 1] - cum[lo]);
    out.set(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
  }

  public update(dt: number): void {
    if (!this.group.parent || this.movers.length === 0) return;
    this.time += dt * this.speedScale;

    const used = new Map<string, number>();
    for (const [key, mesh] of this.meshes) if (!key.startsWith('static:')) mesh.count = 0;

    for (const mover of this.movers) {
      const { track, model } = mover;
      const { kind, speed } = track.route;
      const distance = mover.offset + this.time * speed;

      this.sample(track, distance, this.a);
      // hướng nhìn lấy theo dây cung trước-sau để vào cua mượt
      const reach = kind === 'walk' ? 0.5 : 1.4;
      this.sample(track, distance - reach, this.b);
      const back = this.b.clone();
      this.sample(track, distance + reach, this.b);
      const yaw = Math.atan2(-(this.b.z - back.z), this.b.x - back.x);

      this.dummy.position.copy(this.a);
      this.dummy.rotation.set(0, yaw, 0);
      this.dummy.scale.setScalar(1);

      let key = `move:${model}`;
      if (kind === 'walk') {
        const frame = Math.floor(((distance / STRIDE + mover.phase) % 1) * WALK_FRAMES) % WALK_FRAMES;
        key = `${model}:${frame}`;
      } else if (kind === 'boat') {
        this.dummy.position.y += Math.sin(this.time * 1.3 + mover.offset) * 0.08;
        this.dummy.rotation.x = Math.sin(this.time * 1.1 + mover.offset) * 0.025;
      }

      const mesh = this.meshes.get(key);
      if (!mesh) continue;
      const index = used.get(key) ?? 0;
      used.set(key, index + 1);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(index, this.dummy.matrix);
      mesh.count = index + 1;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
