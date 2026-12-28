import type { DepartmentId } from '../types';

export interface AgentLayoutDef {
  department: DepartmentId;
  agentId: string;
  name: string;
  shortName: string;
  role: string;
  deptLabel: string;
  modelUrl: string;
  accent: string;
  /** Seated position in Three.js Y-up space (feet at y = 0, centered on real W7 chair seat). */
  seatPos: [number, number, number];
  /** Yaw in radians (0 faces +Z, +PI/2 faces +X, PI faces -Z, -PI/2 faces -X). */
  seatYaw: number;
  /** Standing position directly behind/beside the chair for clean sit/stand transitions. */
  approachPos: [number, number, number];
  /** Nearest node id in WALK_GRAPH connected to approachPos. */
  graphNode: string;
  /** Optional standing observation offset inside the room. */
  observePos: [number, number, number];
}

/**
 * Exact live EXP_W7 coordinates derived directly from blender/scripts/studio7_claude/s7_web.py:
 *   Blender: X(px) = (px - 671.5) / 23.9,  Y(py) = (430 - py) / 23.65
 *   Three.js Y-up: (x, z, -y) -> Z(py) = (py - 430) / 23.65
 */
export const AGENT_LAYOUTS: Record<DepartmentId, AgentLayoutDef> = {
  '01-product-ba': {
    department: '01-product-ba',
    agentId: 'ws-agent-01-ba',
    name: 'Product & BA Agent',
    shortName: 'BA',
    role: 'Product & Business Analyst',
    deptLabel: 'Product & BA',
    modelUrl: '/models/agents/agent-01-ba.glb',
    accent: '#2563eb',
    // Real chair: b01_ba(445, 398, rz=0) -> faces -Z dual Gantt/Flow monitors
    seatPos: [-9.48, 0, -0.73],
    seatYaw: Math.PI,
    approachPos: [-9.48, 0, -0.05],
    graphNode: 'ba_desk',
    observePos: [-8.22, 0, -0.05],
  },
  '02-uiux-brand': {
    department: '02-uiux-brand',
    agentId: 'ws-agent-02-ux',
    name: 'UI/UX Agent',
    shortName: 'UI/UX',
    role: 'UI/UX & Brand Designer',
    deptLabel: 'UI/UX & Brand',
    modelUrl: '/models/agents/agent-02-ux.glb',
    accent: '#8b5cf6',
    // Real chair: b03_figma(610, 268, rz=0) -> faces -Z Figma display
    seatPos: [-2.57, 0, -6.23],
    seatYaw: Math.PI,
    approachPos: [-2.57, 0, -5.65],
    graphNode: 'uiux_desk',
    observePos: [-0.82, 0, -4.4],
  },
  '03-frontend-web3d': {
    department: '03-frontend-web3d',
    agentId: 'ws-agent-03-fe',
    name: 'Frontend Agent',
    shortName: 'Frontend',
    role: 'Frontend & Web 3D Engineer',
    deptLabel: 'Frontend & Web 3D',
    modelUrl: '/models/agents/agent-03-fe.glb',
    accent: '#0891b2',
    // Real chair: b06_webgl(968, 218, rz=-PI/2) -> faces +X curved Web3D desk
    seatPos: [11.75, 0, -8.96],
    seatYaw: Math.PI / 2,
    approachPos: [10.85, 0, -8.96],
    graphNode: 'fe_desk',
    observePos: [7.2, 0, -7.8],
  },
  '04-backend-db': {
    department: '04-backend-db',
    agentId: 'ws-agent-04-be',
    name: 'Backend Agent',
    shortName: 'Backend',
    role: 'Backend & Database Engineer',
    deptLabel: 'Backend & Database',
    modelUrl: '/models/agents/agent-04-be.glb',
    accent: '#059669',
    // Real chair: b08_backend(476, 592, rz=+PI/2) -> faces -X 6-monitor L-desk
    seatPos: [-7.54, 0, 6.85],
    seatYaw: -Math.PI / 2,
    approachPos: [-6.82, 0, 6.85],
    graphNode: 'be_desk',
    observePos: [-6.72, 0, 4.65],
  },
  '05-devops-security': {
    department: '05-devops-security',
    agentId: 'ws-agent-05-ops',
    name: 'DevOps Agent',
    shortName: 'DevOps',
    role: 'DevOps & Cloud Security',
    deptLabel: 'DevOps & Security',
    modelUrl: '/models/agents/agent-05-ops.glb',
    accent: '#d97706',
    // Real chair: b12_soc(912, 412, 0, r=1.9, a=+0.3) -> faces curved SOC monitors & NOC wall
    seatPos: [11.21, 0, -1.12],
    seatYaw: 1.8708,
    approachPos: [10.49, 0, -0.89],
    graphNode: 'ops_desk',
    observePos: [7.47, 0, 1.85],
  },
  '06-qa-automation': {
    department: '06-qa-automation',
    agentId: 'ws-agent-06-qa',
    name: 'QA Agent',
    shortName: 'QA',
    role: 'Web QA & Automation Lead',
    deptLabel: 'Web QA & Automation',
    modelUrl: '/models/agents/agent-06-qa.glb',
    accent: '#dc2626',
    // Real chair: b13_qa(725, 612, rz=0) -> faces -Z dual monitors
    seatPos: [2.24, 0, 8.3],
    seatYaw: Math.PI,
    approachPos: [2.24, 0, 8.95],
    graphNode: 'qa_desk',
    observePos: [-0.85, 0, 5.45],
  },
  '07-production-growth': {
    department: '07-production-growth',
    agentId: 'ws-agent-07-prod',
    name: 'Content Agent',
    shortName: 'Content',
    role: 'Content, SEO & Growth',
    deptLabel: 'Content, SEO & Growth',
    modelUrl: '/models/agents/agent-07-content.glb',
    accent: '#b48322',
    // Real chair: b15_seo(866, 532, rz=0) -> faces -Z Analytics/Funnel monitors
    seatPos: [8.14, 0, 4.93],
    seatYaw: Math.PI,
    approachPos: [8.14, 0, 5.65],
    graphNode: 'content_desk',
    observePos: [7.05, 0, 3.89],
  },
};

export interface WalkNode {
  pos: [number, number, number];
  neighbors: string[];
}

/**
 * Wall-free corridor & doorway graph derived directly from s7_web.py EXP_W7 pixel coordinates.
 * Connects all 7 rooms cleanly via real doorways and the Coffee Core / Central Corridors.
 */
export const WALK_GRAPH: Record<string, WalkNode> = {
  // 01 Product & BA workroom -> south doorway onto west aisle / south corridor
  ba_desk: { pos: [-9.48, 0, -0.05], neighbors: ['ba_door'] },
  ba_door: { pos: [-8.22, 0, 0.0], neighbors: ['ba_desk', 'corr_w_aisle'] },
  corr_w_aisle: { pos: [-6.92, 0, 0.0], neighbors: ['ba_door', 'be_north_aisle'] },
  be_north_aisle: { pos: [-6.72, 0, 4.65], neighbors: ['corr_w_aisle', 'corr_s_west', 'be_desk'] },

  // 02 UI/UX Lab -> doorway (640..664, y=304) onto North corridor
  uiux_desk: { pos: [-2.57, 0, -5.65], neighbors: ['uiux_door'] },
  uiux_door: { pos: [-0.82, 0, -5.33], neighbors: ['uiux_desk', 'corr_n_mid'] },

  // 03 Frontend & Web 3D -> doorway (756..792, y=304) onto North corridor East
  fe_desk: { pos: [10.85, 0, -8.96], neighbors: ['fe_center'] },
  fe_center: { pos: [7.2, 0, -7.8], neighbors: ['fe_desk', 'fe_door'] },
  fe_door: { pos: [4.29, 0, -5.33], neighbors: ['fe_center', 'ops_n_corr'] },

  // 04 Backend & DB -> north doorway (500..522, y=540)
  be_desk: { pos: [-6.82, 0, 6.85], neighbors: ['be_north_aisle'] },

  // 05 DevOps SOC -> south doorway (838..862, y=500)
  ops_desk: { pos: [10.49, 0, -0.89], neighbors: ['ops_s_aisle'] },
  ops_s_aisle: { pos: [10.49, 0, 1.85], neighbors: ['ops_desk', 'ops_door_in'] },
  ops_door_in: { pos: [7.47, 0, 1.85], neighbors: ['ops_s_aisle', 'ops_door_s'] },
  ops_door_s: { pos: [7.47, 0, 2.96], neighbors: ['ops_door_in', 'corr_s_east', 'seo_open'] },

  // 06 QA & Automation -> doorway (634..660, y=542)
  qa_desk: { pos: [2.24, 0, 8.95], neighbors: ['qa_aisle_w'] },
  qa_aisle_w: { pos: [-0.15, 0, 8.95], neighbors: ['qa_desk', 'qa_door_in'] },
  qa_door_in: { pos: [-0.85, 0, 5.45], neighbors: ['qa_aisle_w', 'qa_door'] },
  qa_door: { pos: [-1.03, 0, 4.74], neighbors: ['qa_door_in', 'corr_s_mid'] },

  // 07 Content, SEO & Growth -> open west edge (840, y=502..542)
  content_desk: { pos: [8.14, 0, 5.65], neighbors: ['seo_open'] },
  seo_open: { pos: [7.05, 0, 3.89], neighbors: ['content_desk', 'ops_door_s', 'corr_s_east'] },

  // North Corridor (z = -4.40)
  corr_n_left: { pos: [-6.67, 0, -4.4], neighbors: ['corr_n_mid'] },
  corr_n_mid: { pos: [-0.82, 0, -4.4], neighbors: ['corr_n_left', 'uiux_door', 'ops_n_corr', 'coffee_n'] },
  ops_n_corr: { pos: [1.53, 0, -4.4], neighbors: ['corr_n_mid', 'fe_door', 'coffee_n'] },

  // Coffee Core East Open Lounge (between island x=-2.5 and green wall x=+1.2)
  coffee_n: { pos: [-0.69, 0, -2.5], neighbors: ['corr_n_mid', 'ops_n_corr', 'coffee_mid'] },
  coffee_mid: { pos: [-0.69, 0, -0.5], neighbors: ['coffee_n', 'coffee_s'] },
  coffee_s: { pos: [-0.69, 0, 2.2], neighbors: ['coffee_mid', 'corr_s_mid'] },

  // South Corridor (z = +3.72)
  corr_s_west: { pos: [-6.72, 0, 3.72], neighbors: ['be_north_aisle', 'corr_s_mid'] },
  corr_s_mid: { pos: [-1.03, 0, 3.72], neighbors: ['corr_s_west', 'coffee_s', 'qa_door', 'corr_s_east'] },
  corr_s_east: { pos: [4.33, 0, 3.72], neighbors: ['corr_s_mid', 'ops_door_s', 'seo_open'] },
};

export interface RestHotspot {
  id: string;
  node: string;
  faceTarget: [number, number, number];
  kind: 'social' | 'observe' | 'coffee';
}

/** Verified open floor hotspots in live EXP_W7 Coffee Core, Corridors & Frontend open lounge. */
export const REST_HOTSPOTS: RestHotspot[] = [
  { id: 'coffee_1', node: 'coffee_n', faceTarget: [-2.4, 0, -2.2], kind: 'coffee' },
  { id: 'coffee_2', node: 'coffee_mid', faceTarget: [-2.4, 0, -0.5], kind: 'coffee' },
  { id: 'coffee_3', node: 'coffee_s', faceTarget: [-2.4, 0, 1.8], kind: 'social' },
  { id: 'corr_n_1', node: 'corr_n_mid', faceTarget: [-0.82, 0, -6.5], kind: 'observe' },
  { id: 'corr_n_2', node: 'corr_n_left', faceTarget: [-6.67, 0, -7.0], kind: 'observe' },
  { id: 'corr_s_1', node: 'corr_s_east', faceTarget: [6.8, 0, 4.9], kind: 'social' },
  { id: 'corr_s_2', node: 'corr_s_mid', faceTarget: [1.5, 0, 6.2], kind: 'observe' },
  { id: 'fe_lounge', node: 'fe_center', faceTarget: [8.5, 0, -10.0], kind: 'observe' },
];

/** BFS shortest path returning array of [x, 0, z] waypoints from startNode to endNode. */
export function findWalkPath(startNode: string, endNode: string): Array<[number, number, number]> {
  if (startNode === endNode) {
    const n = WALK_GRAPH[endNode];
    return n ? [n.pos] : [];
  }
  if (!WALK_GRAPH[startNode] || !WALK_GRAPH[endNode]) return [];

  const queue: string[] = [startNode];
  const prev = new Map<string, string | null>([[startNode, null]]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === endNode) break;
    const node = WALK_GRAPH[cur];
    if (!node) continue;
    for (const next of node.neighbors) {
      if (!prev.has(next) && WALK_GRAPH[next]) {
        prev.set(next, cur);
        queue.push(next);
      }
    }
  }

  if (!prev.has(endNode)) return [];
  const path: Array<[number, number, number]> = [];
  let cursor: string | null = endNode;
  while (cursor !== null) {
    path.push(WALK_GRAPH[cursor].pos);
    cursor = prev.get(cursor) ?? null;
  }
  path.reverse();
  return path;
}
