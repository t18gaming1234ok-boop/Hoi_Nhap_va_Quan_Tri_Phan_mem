import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BlenderSceneKey } from '../data/blenderScenes';

export class BlenderModelLoader {
  private loader: GLTFLoader;
  private draco: DRACOLoader;
  private cache = new Map<BlenderSceneKey, THREE.Group>();

  constructor() {
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('/draco/');
    this.draco.preload();

    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);
  }

  public hasCached(key: BlenderSceneKey): boolean {
    return this.cache.has(key);
  }

  public async load(
    key: BlenderSceneKey,
    url: string,
    onProgress?: (pct: number) => void
  ): Promise<THREE.Group> {
    const cached = this.cache.get(key);
    if (cached) return cached;

    return new Promise((resolve, reject) => {
      this.loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          root.name = `blender-${key}`;

          // Cleanly remove stray default Blender "Cube" if present and tune PBR flags
          const toRemove: THREE.Object3D[] = [];
          root.traverse((obj) => {
            if (obj.name === 'Cube' || obj.name.startsWith('Cube.')) {
              toRemove.push(obj);
              return;
            }
            if (obj instanceof THREE.Mesh) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              let isGlass = false;
              let isWater = false;

              for (const m of mats) {
                if (!m) continue;
                const lower = m.name.toLowerCase();
                if (lower.includes('poolwater')) {
                  isWater = true;
                  isGlass = true;
                  m.transparent = true;
                  m.depthWrite = false;
                  if (m instanceof THREE.MeshStandardMaterial) {
                    m.opacity = 0.58;
                    m.roughness = 0.06;
                    m.metalness = 0.08;
                  }
                } else if (lower.includes('glass') || lower.includes('holo')) {
                  isGlass = true;
                  m.transparent = true;
                  m.depthWrite = false;
                  if (m instanceof THREE.MeshStandardMaterial && m.opacity > 0.72) {
                    m.opacity = lower.includes('towerglass') ? 0.85 : 0.34;
                  } else if (lower.includes('vitrine') && m instanceof THREE.MeshStandardMaterial) {
                    m.opacity = 0.16;
                  }
                }
                if (lower.includes('sea') || lower.includes('lotus_water')) {
                  isWater = true;
                }
                if (lower.includes('leaf') || lower.includes('glass') || lower.includes('sign') || lower.includes('scr') || lower.includes('art') || lower.includes('flag')) {
                  m.side = THREE.DoubleSide;
                }
              }

              obj.castShadow = !isGlass && !isWater;
              obj.receiveShadow = !isGlass;
            }
          });

          for (const rem of toRemove) {
            rem.parent?.remove(rem);
          }

          this.cache.set(key, root);
          resolve(root);
        },
        (evt) => {
          if (evt.total > 0 && onProgress) {
            onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
        (err) => {
          reject(err);
        }
      );
    });
  }

  public dispose(): void {
    for (const group of this.cache.values()) {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    }
    this.cache.clear();
    this.draco.dispose();
  }
}
