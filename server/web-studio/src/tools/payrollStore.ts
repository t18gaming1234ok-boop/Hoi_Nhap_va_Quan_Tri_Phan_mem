import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEPARTMENT_ORDER, type DepartmentId } from '../types/schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const PAYROLL_FILE = path.join(DATA_DIR, 'payroll.json');

export interface PayrollEmployee {
  department: DepartmentId;
  name: string;
  title: string;
  avatarEmoji: string;
  accent: string;
  baseSalaryVnd: number;
  paidThisCycle: boolean;
  lastPaidAt: string | null;
  lastBonusVnd: number;
  totalReceivedVnd: number;
  payCount: number;
}

export interface PayrollHistoryEntry {
  id: string;
  departments: DepartmentId[];
  employeeNames: string[];
  baseTotalVnd: number;
  bonusTotalVnd: number;
  totalVnd: number;
  note: string;
  timestamp: string;
}

export interface PayrollState {
  cycleLabel: string;
  treasuryVnd: number;
  totalDisbursedVnd: number;
  employees: PayrollEmployee[];
  history: PayrollHistoryEntry[];
}

const DEFAULT_TREASURY_VND = 500_000_000;

const DEFAULT_EMPLOYEES: PayrollEmployee[] = [
  {
    department: '01-product-ba',
    name: 'Minh Anh',
    title: 'Lead Product & BA',
    avatarEmoji: '📋',
    accent: '#2563eb',
    baseSalaryVnd: 32_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '02-uiux-brand',
    name: 'Gia Huy',
    title: 'Art Director · UI/UX',
    avatarEmoji: '🎨',
    accent: '#8b5cf6',
    baseSalaryVnd: 30_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '03-frontend-web3d',
    name: 'Quốc Khánh',
    title: 'Senior Frontend & 3D',
    avatarEmoji: '💻',
    accent: '#0891b2',
    baseSalaryVnd: 38_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '04-backend-db',
    name: 'Thảo Vy',
    title: 'Principal Backend & DB',
    avatarEmoji: '🗄️',
    accent: '#0f766e',
    baseSalaryVnd: 36_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '05-devops-security',
    name: 'Đức Anh',
    title: 'DevOps & Security Lead',
    avatarEmoji: '🛡️',
    accent: '#d97706',
    baseSalaryVnd: 35_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '06-qa-automation',
    name: 'Hà My',
    title: 'QA & Playwright Lead',
    avatarEmoji: '🧪',
    accent: '#e11d48',
    baseSalaryVnd: 28_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
  {
    department: '07-production-growth',
    name: 'Ngọc Trâm',
    title: 'Production & SEO Head',
    avatarEmoji: '🚀',
    accent: '#059669',
    baseSalaryVnd: 34_000_000,
    paidThisCycle: false,
    lastPaidAt: null,
    lastBonusVnd: 0,
    totalReceivedVnd: 0,
    payCount: 0,
  },
];

function currentCycleLabel(now = new Date()): string {
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `Tháng ${mm}/${yyyy}`;
}

function makeInitialState(): PayrollState {
  return {
    cycleLabel: currentCycleLabel(),
    treasuryVnd: DEFAULT_TREASURY_VND,
    totalDisbursedVnd: 0,
    employees: DEFAULT_EMPLOYEES.map((e) => ({ ...e })),
    history: [],
  };
}

let cachedState: PayrollState | null = null;

function ensureDir(): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  } catch {
    // ignore
  }
}

function persist(state: PayrollState): void {
  try {
    ensureDir();
    fs.writeFileSync(PAYROLL_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // keep in-memory state working even if disk write fails
  }
}

export function getPayrollState(): PayrollState {
  if (cachedState) return structuredClone(cachedState);
  try {
    if (fs.existsSync(PAYROLL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PAYROLL_FILE, 'utf-8')) as Partial<PayrollState>;
      if (Array.isArray(parsed.employees) && parsed.employees.length === DEPARTMENT_ORDER.length) {
        cachedState = {
          cycleLabel: parsed.cycleLabel || currentCycleLabel(),
          treasuryVnd: typeof parsed.treasuryVnd === 'number' ? parsed.treasuryVnd : DEFAULT_TREASURY_VND,
          totalDisbursedVnd: typeof parsed.totalDisbursedVnd === 'number' ? parsed.totalDisbursedVnd : 0,
          employees: parsed.employees,
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 50) : [],
        };
        return structuredClone(cachedState);
      }
    }
  } catch {
    // fall through to default
  }
  cachedState = makeInitialState();
  persist(cachedState);
  return structuredClone(cachedState);
}

export interface PaySalaryResult {
  state: PayrollState;
  entry: PayrollHistoryEntry;
  paidDepartments: DepartmentId[];
}

export function paySalary(opts: {
  department?: DepartmentId;
  payAll?: boolean;
  bonusVnd?: number;
  note?: string;
}): PaySalaryResult {
  const state = getPayrollState();
  const bonusPerEmp = Math.max(0, Math.min(200_000_000, Math.round(opts.bonusVnd ?? 0)));

  let targets: PayrollEmployee[];
  if (opts.payAll) {
    const unpaid = state.employees.filter((e) => !e.paidThisCycle);
    // Allow re-paying everyone as bonus/extra payroll if all are already paid
    targets = unpaid.length > 0 ? unpaid : state.employees;
  } else if (opts.department) {
    const emp = state.employees.find((e) => e.department === opts.department);
    if (!emp) {
      throw new Error('Không tìm thấy nhân viên phòng ban này.');
    }
    targets = [emp];
  } else {
    throw new Error('Vui lòng chọn phòng ban hoặc phát lương toàn bộ.');
  }

  let baseTotalVnd = 0;
  let bonusTotalVnd = 0;
  const nowIso = new Date().toISOString();

  for (const emp of targets) {
    const baseToPay = emp.paidThisCycle && opts.payAll ? 0 : emp.baseSalaryVnd;
    const payout = baseToPay + bonusPerEmp;
    baseTotalVnd += baseToPay;
    bonusTotalVnd += bonusPerEmp;
    emp.paidThisCycle = true;
    emp.lastPaidAt = nowIso;
    emp.lastBonusVnd = bonusPerEmp;
    emp.totalReceivedVnd += payout;
    emp.payCount += 1;
  }

  const totalVnd = baseTotalVnd + bonusTotalVnd;
  if (totalVnd <= 0) {
    throw new Error('Cả 7 nhân viên đã nhận lương kỳ này. Hãy chọn mức thưởng hoặc bấm "Kỳ lương mới".');
  }
  if (state.treasuryVnd < totalVnd) {
    throw new Error(
      `Quỹ công ty không đủ (còn ${state.treasuryVnd.toLocaleString('vi-VN')}₫, cần ${totalVnd.toLocaleString('vi-VN')}₫). Hãy bấm "+ Nạp 200tr".`
    );
  }

  state.treasuryVnd -= totalVnd;
  state.totalDisbursedVnd += totalVnd;

  const entry: PayrollHistoryEntry = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    departments: targets.map((e) => e.department),
    employeeNames: targets.map((e) => e.name),
    baseTotalVnd,
    bonusTotalVnd,
    totalVnd,
    note: opts.note?.trim() || (opts.payAll ? `Phát lương ${state.cycleLabel}` : `Trả lương ${targets[0].name}`),
    timestamp: nowIso,
  };

  state.history.unshift(entry);
  if (state.history.length > 50) state.history.length = 50;

  cachedState = state;
  persist(state);
  return {
    state: structuredClone(state),
    entry,
    paidDepartments: entry.departments,
  };
}

export function topUpTreasury(amountVnd = 200_000_000): PayrollState {
  const state = getPayrollState();
  const safeAmount = Math.max(1_000_000, Math.min(5_000_000_000, Math.round(amountVnd)));
  state.treasuryVnd += safeAmount;
  cachedState = state;
  persist(state);
  return structuredClone(state);
}

export function resetPayrollCycle(): PayrollState {
  const state = getPayrollState();
  for (const emp of state.employees) {
    emp.paidThisCycle = false;
    emp.lastBonusVnd = 0;
  }
  state.cycleLabel = currentCycleLabel();
  cachedState = state;
  persist(state);
  return structuredClone(state);
}
