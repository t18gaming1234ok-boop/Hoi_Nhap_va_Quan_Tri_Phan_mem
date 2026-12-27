import {
  type AppStateSnapshot,
  type BlenderApp,
  type ProjectedCallout,
} from '../scene/BlenderApp';
import {
  type BlenderSceneKey,
  type BlenderSceneMeta,
} from '../data/blenderScenes';
import {
  type SeasonMode,
  type WeatherCondition,
  type WeatherIntensity,
  type WeatherState,
  type WindStrength,
} from '../scene/WeatherSystem';

const CARD_W = 212;
const EDGE_PAD = 18;
const MIN_GAP_Y = 64;
const TOP_SAFE = 104;
const BOTTOM_SAFE = 98;

type GlassThemePref = 'auto' | 'light' | 'dark';

const SEASON_ITEMS: Array<{ id: SeasonMode; label: string; sub: string; iconKey: keyof typeof ICONS }> = [
  { id: 'default', label: 'Tự nhiên', sub: 'Mặc định', iconKey: 'autoGlass' },
  { id: 'spring', label: 'Xuân', sub: 'Hoa đào', iconKey: 'spring' },
  { id: 'summer', label: 'Hạ', sub: 'Nắng hè', iconKey: 'summer' },
  { id: 'autumn', label: 'Thu', sub: 'Lá vàng', iconKey: 'autumn' },
  { id: 'winter', label: 'Đông', sub: 'Tuyết rơi', iconKey: 'winter' },
];

const CONDITION_ITEMS: Array<{ id: WeatherCondition; label: string; iconKey: keyof typeof ICONS }> = [
  { id: 'clear', label: 'Quang đãng', iconKey: 'clear' },
  { id: 'rain', label: 'Mưa rào', iconKey: 'rain' },
  { id: 'storm', label: 'Giông sét', iconKey: 'storm' },
  { id: 'night', label: 'Đêm sao', iconKey: 'night' },
];

const INTENSITY_ITEMS: Array<{ id: WeatherIntensity; label: string }> = [
  { id: 'light', label: 'Nhẹ' },
  { id: 'medium', label: 'Vừa' },
  { id: 'heavy', label: 'Mạnh' },
];

const WIND_ITEMS: Array<{ id: WindStrength; label: string }> = [
  { id: 'calm', label: 'Êm' },
  { id: 'breezy', label: 'Mạnh' },
];

// Crisp minimal inline SVG icons (14px stroke icons matching Liquid Glass)
const ICONS = {
  layers:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  reset:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  weather:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M17.66 6.34l1.41-1.41"/><path d="M15.5 11.5a4 4 0 0 0-7.2-1.8"/><path d="M7 19h9.5a3.5 3.5 0 0 0 .5-6.96 4.5 4.5 0 0 0-8.66-1.26A3.2 3.2 0 0 0 7 19z"/></svg>',
  spring:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.2"/><path d="M12 9.8C12 6.8 9.7 5 9.7 5s2.3-1.4 4.6 0c0 0-2.3 1.8-2.3 4.8z"/><path d="M14.1 11.3c2.8-.9 3.9-3.6 3.9-3.6s2 1.8 1.4 4.4c0 0-2.5-1.7-5.3-.8z"/><path d="M13.3 13.8c1.7 2.4 4.6 2.6 4.6 2.6s-1 2.4-3.7 2.7c0 0 .8-2.9-.9-5.3z"/><path d="M10.7 13.8c-1.7 2.4-.9 5.3-.9 5.3-2.7-.3-3.7-2.7-3.7-2.7s2.9-.2 4.6-2.6z"/><path d="M9.9 11.3C7.1 10.4 4.6 12.1 4.6 12.1 4 9.5 6 7.7 6 7.7s1.1 2.7 3.9 3.6z"/></svg>',
  summer:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.93 4.93l1.77 1.77M17.3 17.3l1.77 1.77M2 12h2.5M19.5 12H22M4.93 19.07l1.77-1.77M17.3 6.7l1.77-1.77"/></svg>',
  autumn:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22v-5"/><path d="M12 2l2.2 4.5 4.3-1.2-1.8 4.4 3.8 2.3-4.6 2.1.6 3.4-4.5-1.5-4.5 1.5.6-3.4L3.5 12l3.8-2.3-1.8-4.4 4.3 1.2L12 2z"/></svg>',
  winter:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9L4.9 19.1"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L7 12l-2.5 2.5M19.5 9.5L17 12l2.5 2.5"/></svg>',
  clear:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/></svg>',
  rain:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15h11a4 4 0 0 0 .5-7.97 5 5 0 0 0-9.66-1.26A3.5 3.5 0 0 0 6 15z"/><path d="M8 19l-1 2M12 19l-1 2M16 19l-1 2"/></svg>',
  storm:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14h11a4 4 0 0 0 .5-7.97 5 5 0 0 0-9.66-1.26A3.5 3.5 0 0 0 6 14z"/><polyline points="13 14 10 19 13.5 19 11 23"/></svg>',
  night:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 13.2A8.5 8.5 0 1 1 10.8 3a6.7 6.7 0 0 0 10.2 10.2z"/><path d="M18 4v2M17 5h2M21 8v1.5M20.25 8.75h1.5"/></svg>',
  autoGlass:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
  lightGlass:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>',
  darkGlass:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  arrowLeft:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  compass:
    '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
};

interface LayoutItem {
  item: ProjectedCallout;
  side: 'left' | 'right';
  cardX: number;
  cardY: number;
}

export class BlenderHUD {
  private root: HTMLElement;
  private app: BlenderApp;
  private unsubscribe: () => void;

  private titleEl!: HTMLElement;
  private subEl!: HTMLElement;
  private calloutBtn!: HTMLButtonElement;
  private weatherBtn!: HTMLButtonElement;
  private weatherDotEl!: HTMLSpanElement;
  private weatherPanelEl!: HTMLElement;
  private weatherLiveEl!: HTMLSpanElement;
  private weatherResetBtn!: HTMLButtonElement;
  private seasonBtns = new Map<SeasonMode, HTMLButtonElement>();
  private conditionBtns = new Map<WeatherCondition, HTMLButtonElement>();
  private intensityBtns = new Map<WeatherIntensity, HTMLButtonElement>();
  private windBtns = new Map<WindStrength, HTMLButtonElement>();
  private weatherOpen = false;

  private themeBtn!: HTMLButtonElement;
  private themeLabelEl!: HTMLSpanElement;
  private themeIconEl!: HTMLSpanElement;
  private campusBtn!: HTMLButtonElement;

  private calloutLayer!: HTMLDivElement;
  private calloutSvg!: SVGSVGElement;
  private calloutCardsEl!: HTMLDivElement;

  private dockEl!: HTMLElement;
  private dockIndicatorEl!: HTMLSpanElement;
  private dockButtons = new Map<BlenderSceneKey, HTMLButtonElement>();
  private dockResizeObserver: ResizeObserver | null = null;

  private zoneHudEl!: HTMLDivElement;
  private zoneHeadingEl!: HTMLElement;
  private zoneMetaEl!: HTMLElement;
  private zoneTabsEl!: HTMLDivElement;

  private loadPillEl!: HTMLDivElement;
  private loadTextEl!: HTMLSpanElement;
  private loadBarFillEl!: HTMLDivElement;

  private errorToastEl!: HTMLDivElement;

  private lastCalloutKey = '';
  private currentEffectiveLightSky = false;
  private currentSceneKey: BlenderSceneKey = 'TT_Campus';
  private currentWeather: WeatherState = {
    season: 'default',
    condition: 'clear',
    intensity: 'medium',
    wind: 'calm',
  };
  private themePref: GlassThemePref = 'auto';
  private effectiveTheme: 'light' | 'dark' = 'dark';
  private cardEls = new Map<string, HTMLButtonElement>();
  private rafCausticId = 0;

  private pointerMoveHandler: (e: PointerEvent) => void;
  private outsidePointerHandler: (e: PointerEvent) => void;
  private keydownHandler: (e: KeyboardEvent) => void;
  private resizeHandler: () => void;

  constructor(root: HTMLElement, app: BlenderApp) {
    this.root = root;
    this.app = app;

    this.pointerMoveHandler = (e: PointerEvent) => this.handlePointerCaustics(e);
    this.outsidePointerHandler = (e: PointerEvent) => {
      if (!this.weatherOpen) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (this.weatherPanelEl.contains(target) || this.weatherBtn.contains(target)) return;
      this.setWeatherOpen(false);
    };
    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.weatherOpen) {
        e.stopPropagation();
        this.setWeatherOpen(false);
      }
    };
    this.resizeHandler = () => this.positionDockIndicator(false);

    this.buildDOM();
    this.root.addEventListener('pointermove', this.pointerMoveHandler, { passive: true });
    document.addEventListener('pointerdown', this.outsidePointerHandler);
    window.addEventListener('keydown', this.keydownHandler, true);
    window.addEventListener('resize', this.resizeHandler, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      this.dockResizeObserver = new ResizeObserver(() => this.positionDockIndicator(false));
      this.dockResizeObserver.observe(this.dockEl);
    }

    this.app.setCalloutsCallback((items) => this.renderCallouts(items));
    this.unsubscribe = this.app.onStateChange((snap) => this.syncState(snap));
  }

  private computeEffectiveTheme(lightSky: boolean): 'light' | 'dark' {
    if (this.themePref === 'light') return 'light';
    if (this.themePref === 'dark') return 'dark';
    return lightSky ? 'light' : 'dark';
  }

  private cycleGlassTheme(): void {
    const order: GlassThemePref[] = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(this.themePref) + 1) % order.length];
    this.themePref = next;
    this.effectiveTheme = this.computeEffectiveTheme(this.currentEffectiveLightSky);
    this.root.dataset.glassTheme = this.effectiveTheme;
    this.updateThemeButton();
    // Force immediate callout leader color refresh
    this.lastCalloutKey = '';
  }

  private setWeatherOpen(open: boolean): void {
    this.weatherOpen = open;
    this.weatherPanelEl.classList.toggle('is-hidden', !open);
    this.weatherBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    const isCustom = this.currentWeather.season !== 'default' || this.currentWeather.condition !== 'clear';
    this.weatherBtn.classList.toggle('is-active', open || isCustom);
  }

  private formatWeatherSummary(w: WeatherState): string {
    const seasonObj = SEASON_ITEMS.find((s) => s.id === w.season);
    const condObj = CONDITION_ITEMS.find((c) => c.id === w.condition);
    if (w.season === 'default' && w.condition === 'clear') return 'Tự nhiên · Theo cảnh 3D';
    if (w.season !== 'default' && w.condition === 'clear') {
      return `${seasonObj?.label ?? ''} · ${seasonObj?.sub ?? ''}`;
    }
    if (w.season === 'default') return condObj?.label ?? 'Tùy chỉnh';
    return `${seasonObj?.label ?? ''} · ${condObj?.label ?? ''}`;
  }

  private syncWeatherUI(w: WeatherState): void {
    this.currentWeather = w;
    const isCustom = w.season !== 'default' || w.condition !== 'clear';
    this.weatherBtn.classList.toggle('is-active', this.weatherOpen || isCustom);
    this.weatherBtn.dataset.season = w.season;
    this.weatherDotEl.classList.toggle('is-visible', isCustom);
    this.weatherLiveEl.textContent = this.formatWeatherSummary(w);
    this.weatherResetBtn.disabled = !isCustom;
    this.weatherResetBtn.classList.toggle('is-muted', !isCustom);

    for (const [id, btn] of this.seasonBtns.entries()) {
      const act = id === w.season;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    }
    for (const [id, btn] of this.conditionBtns.entries()) {
      const act = id === w.condition;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    }
    for (const [id, btn] of this.intensityBtns.entries()) {
      const act = id === w.intensity;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    }
    for (const [id, btn] of this.windBtns.entries()) {
      const act = id === w.wind;
      btn.classList.toggle('is-active', act);
      btn.setAttribute('aria-pressed', act ? 'true' : 'false');
    }
  }

  private updateThemeButton(): void {
    if (this.themePref === 'auto') {
      this.themeIconEl.innerHTML = ICONS.autoGlass;
      this.themeLabelEl.textContent = 'Kính: Tự động';
      this.themeBtn.title = 'Kính thích ứng tự động theo ánh sáng cảnh 3D';
    } else if (this.themePref === 'light') {
      this.themeIconEl.innerHTML = ICONS.lightGlass;
      this.themeLabelEl.textContent = 'Kính: Sáng';
      this.themeBtn.title = 'Đang khóa chất liệu kính sáng trong suốt';
    } else {
      this.themeIconEl.innerHTML = ICONS.darkGlass;
      this.themeLabelEl.textContent = 'Kính: Tối';
      this.themeBtn.title = 'Đang khóa chất liệu kính tối mờ';
    }
  }

  private handlePointerCaustics(e: PointerEvent): void {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      '.lg-surface, .callout-card'
    );
    if (!target) return;
    if (this.rafCausticId) window.cancelAnimationFrame(this.rafCausticId);
    const clientX = e.clientX;
    const clientY = e.clientY;
    this.rafCausticId = window.requestAnimationFrame(() => {
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const mx = ((clientX - rect.left) / rect.width) * 100;
      const my = ((clientY - rect.top) / rect.height) * 100;
      target.style.setProperty('--mx', `${mx.toFixed(1)}%`);
      target.style.setProperty('--my', `${my.toFixed(1)}%`);
      this.rafCausticId = 0;
    });
  }

  private positionDockIndicator(animate: boolean): void {
    const activeBtn = this.dockButtons.get(this.currentSceneKey);
    if (!activeBtn || !this.dockIndicatorEl) return;
    const x = activeBtn.offsetLeft;
    const w = activeBtn.offsetWidth;
    if (w <= 0) return;
    if (!animate) {
      this.dockIndicatorEl.style.transition = 'none';
    } else {
      this.dockIndicatorEl.style.transition = '';
    }
    this.dockIndicatorEl.style.width = `${w}px`;
    this.dockIndicatorEl.style.transform = `translate3d(${x}px, 0, 0)`;
    if (!animate) {
      // Force layout commit so next switch animates cleanly with spring easing
      void this.dockIndicatorEl.offsetWidth;
      this.dockIndicatorEl.style.transition = '';
    }
  }

  private buildDOM(): void {
    this.root.innerHTML = '';
    this.root.dataset.glassTheme = 'dark';

    // Top Floating Layer — Detached Left Title Capsule + Right Toolbar Capsule
    const header = document.createElement('header');
    header.className = 'hud-header lg-header';

    const titleCapsule = document.createElement('div');
    titleCapsule.className = 'lg-surface lg-title-capsule';

    const crest = document.createElement('span');
    crest.className = 'lg-brand-crest';
    const crestImg = document.createElement('img');
    crestImg.src = '/brand/tt-logo-mark.png';
    crestImg.alt = 'TT GROUP';
    crestImg.className = 'lg-brand-logo';
    crest.appendChild(crestImg);

    const titleBlock = document.createElement('div');
    titleBlock.className = 'header-title-block lg-title-text';
    this.titleEl = document.createElement('h1');
    this.titleEl.className = 'hero-floor-title lg-title';
    this.subEl = document.createElement('div');
    this.subEl.className = 'hero-floor-sub lg-subtitle';
    titleBlock.append(this.titleEl, this.subEl);

    titleCapsule.append(crest, titleBlock);

    // Detached Right Action Cluster
    const rightCluster = document.createElement('div');
    rightCluster.className = 'lg-right-cluster';

    const toolbar = document.createElement('div');
    toolbar.className = 'lg-surface lg-toolbar';
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'Công cụ góc nhìn và chất liệu kính');

    this.calloutBtn = document.createElement('button');
    this.calloutBtn.type = 'button';
    this.calloutBtn.className = 'lg-tool-btn is-active';
    this.calloutBtn.innerHTML = `<span class="lg-btn-icon">${ICONS.layers}</span><span>Nhãn 3D</span>`;
    this.calloutBtn.addEventListener('click', () => this.app.toggleCallouts());

    const sep1 = document.createElement('span');
    sep1.className = 'lg-tool-sep';
    sep1.setAttribute('aria-hidden', 'true');

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'lg-tool-btn';
    resetBtn.innerHTML = `<span class="lg-btn-icon">${ICONS.reset}</span><span>Đặt lại góc</span>`;
    resetBtn.addEventListener('click', () => this.app.resetCamera());

    const sep2 = document.createElement('span');
    sep2.className = 'lg-tool-sep';
    sep2.setAttribute('aria-hidden', 'true');

    this.weatherBtn = document.createElement('button');
    this.weatherBtn.type = 'button';
    this.weatherBtn.className = 'lg-tool-btn lg-weather-trigger';
    this.weatherBtn.setAttribute('aria-expanded', 'false');
    this.weatherBtn.setAttribute('aria-controls', 'lg-weather-panel');
    this.weatherBtn.title = 'Điều khiển 4 mùa và thời tiết 3D';
    this.weatherDotEl = document.createElement('span');
    this.weatherDotEl.className = 'lg-weather-dot';
    this.weatherDotEl.setAttribute('aria-hidden', 'true');
    this.weatherBtn.innerHTML = `<span class="lg-btn-icon">${ICONS.weather}</span><span>Thời tiết</span>`;
    this.weatherBtn.appendChild(this.weatherDotEl);
    this.weatherBtn.addEventListener('click', () => this.setWeatherOpen(!this.weatherOpen));

    const sep3 = document.createElement('span');
    sep3.className = 'lg-tool-sep';
    sep3.setAttribute('aria-hidden', 'true');

    this.themeBtn = document.createElement('button');
    this.themeBtn.type = 'button';
    this.themeBtn.className = 'lg-tool-btn';
    this.themeIconEl = document.createElement('span');
    this.themeIconEl.className = 'lg-btn-icon';
    this.themeLabelEl = document.createElement('span');
    this.themeBtn.append(this.themeIconEl, this.themeLabelEl);
    this.themeBtn.addEventListener('click', () => this.cycleGlassTheme());
    this.updateThemeButton();

    toolbar.append(this.calloutBtn, sep1, resetBtn, sep2, this.weatherBtn, sep3, this.themeBtn);

    // Contextual expanding Campus return capsule
    this.campusBtn = document.createElement('button');
    this.campusBtn.type = 'button';
    this.campusBtn.className = 'lg-surface lg-cta-pill is-collapsed';
    this.campusBtn.innerHTML = `<span class="lg-btn-icon">${ICONS.compass}</span><span>Toàn cảnh</span>`;
    this.campusBtn.addEventListener('click', () => {
      void this.app.switchScene('TT_Campus');
    });

    rightCluster.append(toolbar, this.campusBtn);
    header.append(titleCapsule, rightCluster);

    // SVG Perimeter Callouts Layer
    this.calloutLayer = document.createElement('div');
    this.calloutLayer.className = 'callouts-layer';

    this.calloutSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.calloutSvg.classList.add('callout-svg');
    this.calloutSvg.setAttribute('width', '100%');
    this.calloutSvg.setAttribute('height', '100%');

    this.calloutCardsEl = document.createElement('div');
    this.calloutLayer.append(this.calloutSvg, this.calloutCardsEl);

    // Bottom Liquid Glass Dock with Sliding Physical Lens Indicator
    this.dockEl = document.createElement('nav');
    this.dockEl.className = 'floor-dock blender-dock lg-surface lg-dock';
    this.dockEl.setAttribute('aria-label', 'Chuyển đổi khu vực TT GROUP');

    this.dockIndicatorEl = document.createElement('span');
    this.dockIndicatorEl.className = 'lg-dock-indicator';
    this.dockIndicatorEl.setAttribute('aria-hidden', 'true');
    this.dockEl.appendChild(this.dockIndicatorEl);

    const scenes = this.app.getScenes();
    let prevGroup: BlenderSceneMeta['group'] | null = null;
    for (const s of scenes) {
      if (prevGroup && prevGroup !== s.group) {
        const sep = document.createElement('span');
        sep.className = 'dock-divider lg-dock-sep';
        sep.setAttribute('aria-hidden', 'true');
        this.dockEl.appendChild(sep);
      }
      prevGroup = s.group;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dock-tab blender-dock-tab lg-dock-tab';
      btn.textContent = s.tabLabel;
      btn.title = s.titleVi;
      btn.addEventListener('click', () => {
        void this.app.switchScene(s.key);
      });
      this.dockButtons.set(s.key, btn);
      this.dockEl.appendChild(btn);
    }

    // Contextual Morphing Zone View Bar (Detached Liquid Glass Capsules)
    this.zoneHudEl = document.createElement('div');
    this.zoneHudEl.className = 'room-hud lg-zone-hud is-hidden';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'room-title-block lg-zone-left';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'back-chip lg-surface lg-back-pill';
    backBtn.innerHTML = `<span class="lg-btn-icon">${ICONS.arrowLeft}</span><span>Mặt bằng</span>`;
    backBtn.addEventListener('click', () => this.app.backToOverview());

    const zoneInfoGlass = document.createElement('div');
    zoneInfoGlass.className = 'lg-surface lg-zone-info';
    this.zoneMetaEl = document.createElement('div');
    this.zoneMetaEl.className = 'lg-zone-meta';
    this.zoneHeadingEl = document.createElement('div');
    this.zoneHeadingEl.className = 'lg-zone-heading';
    zoneInfoGlass.append(this.zoneMetaEl, this.zoneHeadingEl);

    titleWrap.append(backBtn, zoneInfoGlass);

    this.zoneTabsEl = document.createElement('div');
    this.zoneTabsEl.className = 'room-switcher lg-surface lg-zone-switcher';

    this.zoneHudEl.append(titleWrap, this.zoneTabsEl);

    // Floating Liquid Glass Loading Pill
    this.loadPillEl = document.createElement('div');
    this.loadPillEl.className = 'blender-load-pill lg-surface lg-load-pill is-hidden';
    const loadTop = document.createElement('div');
    loadTop.className = 'blender-load-row lg-load-row';
    const loadLogo = document.createElement('img');
    loadLogo.src = '/brand/tt-logo-mark.png';
    loadLogo.alt = '';
    loadLogo.className = 'lg-load-logo';
    loadLogo.setAttribute('aria-hidden', 'true');
    this.loadTextEl = document.createElement('span');
    this.loadTextEl.textContent = 'Đang tải mô hình 3D…';
    loadTop.append(loadLogo, this.loadTextEl);

    const barTrack = document.createElement('div');
    barTrack.className = 'blender-load-track lg-load-track';
    this.loadBarFillEl = document.createElement('div');
    this.loadBarFillEl.className = 'blender-load-fill lg-load-fill';
    barTrack.appendChild(this.loadBarFillEl);

    this.loadPillEl.append(loadTop, barTrack);

    // Error Toast
    this.errorToastEl = document.createElement('div');
    this.errorToastEl.className = 'blender-error-toast lg-surface is-hidden';

    // Detached Floating Liquid Glass Weather & 4-Season Control Panel
    this.weatherPanelEl = document.createElement('section');
    this.weatherPanelEl.id = 'lg-weather-panel';
    this.weatherPanelEl.className = 'lg-surface lg-weather-panel is-hidden';
    this.weatherPanelEl.setAttribute('aria-label', 'Bảng điều khiển 4 mùa và thời tiết');
    const stopEvent = (ev: Event) => ev.stopPropagation();
    this.weatherPanelEl.addEventListener('pointerdown', stopEvent);
    this.weatherPanelEl.addEventListener('mousedown', stopEvent);
    this.weatherPanelEl.addEventListener('wheel', stopEvent, { passive: true });
    this.weatherPanelEl.addEventListener('touchstart', stopEvent, { passive: true });

    const wHead = document.createElement('div');
    wHead.className = 'lg-weather-head';
    const wTitleWrap = document.createElement('div');
    wTitleWrap.className = 'lg-weather-title-wrap';
    const wTitle = document.createElement('div');
    wTitle.className = 'lg-weather-title';
    wTitle.textContent = 'Khí hậu & 4 Mùa';
    this.weatherLiveEl = document.createElement('span');
    this.weatherLiveEl.className = 'lg-weather-live';
    this.weatherLiveEl.textContent = 'Tự nhiên · Theo cảnh 3D';
    wTitleWrap.append(wTitle, this.weatherLiveEl);

    this.weatherResetBtn = document.createElement('button');
    this.weatherResetBtn.type = 'button';
    this.weatherResetBtn.className = 'lg-weather-reset is-muted';
    this.weatherResetBtn.textContent = 'Mặc định';
    this.weatherResetBtn.disabled = true;
    this.weatherResetBtn.addEventListener('click', () => this.app.resetWeather());
    wHead.append(wTitleWrap, this.weatherResetBtn);

    // Section 1: 4 Seasons
    const secSeason = document.createElement('div');
    secSeason.className = 'lg-weather-section';
    const lblSeason = document.createElement('div');
    lblSeason.className = 'lg-weather-section-label';
    lblSeason.textContent = '4 Mùa';
    const seasonGrid = document.createElement('div');
    seasonGrid.className = 'lg-season-grid';
    for (const item of SEASON_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-weather-chip';
      btn.dataset.season = item.id;
      btn.innerHTML =
        `<span class="lg-chip-icon">${ICONS[item.iconKey]}</span>` +
        `<span class="lg-chip-text"><strong>${item.label}</strong><small>${item.sub}</small></span>`;
      btn.addEventListener('click', () => this.app.setWeather({ season: item.id }));
      this.seasonBtns.set(item.id, btn);
      seasonGrid.appendChild(btn);
    }
    secSeason.append(lblSeason, seasonGrid);

    // Section 2: Weather Conditions
    const secCond = document.createElement('div');
    secCond.className = 'lg-weather-section';
    const lblCond = document.createElement('div');
    lblCond.className = 'lg-weather-section-label';
    lblCond.textContent = 'Thời tiết';
    const condGrid = document.createElement('div');
    condGrid.className = 'lg-condition-grid';
    for (const item of CONDITION_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-weather-chip is-compact';
      btn.dataset.condition = item.id;
      btn.innerHTML =
        `<span class="lg-chip-icon">${ICONS[item.iconKey]}</span>` +
        `<span class="lg-chip-text"><strong>${item.label}</strong></span>`;
      btn.addEventListener('click', () => this.app.setWeather({ condition: item.id }));
      this.conditionBtns.set(item.id, btn);
      condGrid.appendChild(btn);
    }
    secCond.append(lblCond, condGrid);

    // Section 3: Density & Wind tuning
    const secTune = document.createElement('div');
    secTune.className = 'lg-weather-section lg-weather-tuning';

    const rowInt = document.createElement('div');
    rowInt.className = 'lg-tuning-row';
    const lblInt = document.createElement('span');
    lblInt.className = 'lg-tuning-label';
    lblInt.textContent = 'Mật độ';
    const segInt = document.createElement('div');
    segInt.className = 'lg-seg-group';
    for (const item of INTENSITY_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-seg-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', () => this.app.setWeather({ intensity: item.id }));
      this.intensityBtns.set(item.id, btn);
      segInt.appendChild(btn);
    }
    rowInt.append(lblInt, segInt);

    const rowWind = document.createElement('div');
    rowWind.className = 'lg-tuning-row';
    const lblWind = document.createElement('span');
    lblWind.className = 'lg-tuning-label';
    lblWind.textContent = 'Gió';
    const segWind = document.createElement('div');
    segWind.className = 'lg-seg-group';
    for (const item of WIND_ITEMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-seg-btn';
      btn.textContent = item.label;
      btn.addEventListener('click', () => this.app.setWeather({ wind: item.id }));
      this.windBtns.set(item.id, btn);
      segWind.appendChild(btn);
    }
    rowWind.append(lblWind, segWind);

    secTune.append(rowInt, rowWind);
    this.weatherPanelEl.append(wHead, secSeason, secCond, secTune);

    this.root.append(
      this.calloutLayer,
      header,
      this.weatherPanelEl,
      this.dockEl,
      this.zoneHudEl,
      this.loadPillEl,
      this.errorToastEl
    );
  }

  private syncState(snap: AppStateSnapshot): void {
    const sceneChanged = this.currentSceneKey !== snap.currentScene;
    this.currentSceneKey = snap.currentScene;
    this.currentEffectiveLightSky = snap.effectiveLightSky;
    const prevTheme = this.effectiveTheme;
    this.effectiveTheme = this.computeEffectiveTheme(snap.effectiveLightSky);
    this.root.dataset.glassTheme = this.effectiveTheme;
    if (prevTheme !== this.effectiveTheme) {
      this.lastCalloutKey = '';
    }

    this.syncWeatherUI(snap.weather);

    this.titleEl.textContent = snap.meta.titleVi;
    this.subEl.textContent = snap.meta.subtitleVi;

    this.calloutBtn.classList.toggle('is-active', snap.showCallouts);
    const onCampus = snap.currentScene === 'TT_Campus';
    this.campusBtn.classList.toggle('is-collapsed', onCampus);
    this.campusBtn.setAttribute('aria-hidden', onCampus ? 'true' : 'false');
    this.campusBtn.tabIndex = onCampus ? -1 : 0;

    for (const [key, btn] of this.dockButtons.entries()) {
      const isAct = key === snap.currentScene;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-current', isAct ? 'page' : 'false');
    }

    // Slide physical lens indicator after active class layout settles
    window.requestAnimationFrame(() => this.positionDockIndicator(sceneChanged));

    const inZone = snap.mode === 'ZONE_VIEW';
    this.dockEl.classList.toggle('is-hidden', inZone);
    this.zoneHudEl.classList.toggle('is-hidden', !inZone);

    if (inZone && snap.activeZoneId) {
      const zone = snap.meta.zones.find((z) => z.id === snap.activeZoneId);
      if (zone) {
        this.zoneHeadingEl.textContent = zone.title;
        this.zoneMetaEl.textContent = `${snap.meta.tabLabel} — ${zone.subtitle}`;
      }
      this.zoneTabsEl.innerHTML = '';
      for (const z of snap.meta.zones) {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = `room-tab lg-zone-tab${z.id === snap.activeZoneId ? ' is-active' : ''}`;
        tab.textContent = z.title.length > 20 ? `${z.title.slice(0, 18)}…` : z.title;
        tab.title = z.title;
        tab.addEventListener('click', () => this.app.flyToZone(z.id));
        this.zoneTabsEl.appendChild(tab);
      }
    }

    this.loadPillEl.classList.toggle('is-hidden', !snap.isLoading);
    if (snap.isLoading) {
      this.loadTextEl.textContent = `Đang tải ${snap.meta.tabLabel}… ${snap.loadPct}%`;
      this.loadBarFillEl.style.width = `${snap.loadPct}%`;
    }

    if (snap.errorMessage) {
      this.errorToastEl.textContent = snap.errorMessage;
      this.errorToastEl.classList.remove('is-hidden');
    } else {
      this.errorToastEl.classList.add('is-hidden');
    }
  }

  private renderCallouts(items: ProjectedCallout[]): void {
    const visible = items.filter((i) => i.visible);
    if (visible.length === 0) {
      if (this.lastCalloutKey !== '') {
        this.calloutSvg.innerHTML = '';
        this.calloutCardsEl.innerHTML = '';
        this.cardEls.clear();
        this.lastCalloutKey = '';
      }
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardKey = visible.map((v) => v.zone.id).join('|');
    if (cardKey !== this.lastCalloutKey) {
      this.calloutCardsEl.innerHTML = '';
      this.cardEls.clear();
      for (const v of visible) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `callout-card lg-callout${v.zone.navigateTo ? ' is-nav-card' : ''}`;

        const textWrap = document.createElement('div');
        textWrap.className = 'lg-callout-text';
        const en = document.createElement('span');
        en.className = 'callout-en lg-callout-title';
        en.textContent = v.zone.title;
        const vi = document.createElement('span');
        vi.className = 'callout-vi lg-callout-sub';
        vi.textContent = v.zone.subtitle;
        textWrap.append(en, vi);

        const dot = document.createElement('span');
        dot.className = `lg-callout-gem${v.zone.navigateTo ? ' is-gold' : ''}`;
        dot.setAttribute('aria-hidden', 'true');

        btn.append(dot, textWrap);
        btn.addEventListener('click', () => this.app.flyToZone(v.zone.id));
        this.calloutCardsEl.appendChild(btn);
        this.cardEls.set(v.zone.id, btn);
      }
      this.lastCalloutKey = cardKey;
    }

    const left: LayoutItem[] = [];
    const right: LayoutItem[] = [];
    for (const item of visible) {
      const side: 'left' | 'right' = item.x < vw * 0.5 ? 'left' : 'right';
      const entry: LayoutItem = {
        item,
        side,
        cardX: side === 'left' ? EDGE_PAD : Math.max(EDGE_PAD, vw - EDGE_PAD - CARD_W),
        cardY: Math.max(TOP_SAFE, Math.min(vh - BOTTOM_SAFE, item.y)),
      };
      if (side === 'left') left.push(entry);
      else right.push(entry);
    }

    const resolveColumn = (col: LayoutItem[]): void => {
      col.sort((a, b) => a.cardY - b.cardY);
      for (let i = 1; i < col.length; i++) {
        if (col[i].cardY - col[i - 1].cardY < MIN_GAP_Y) {
          col[i].cardY = col[i - 1].cardY + MIN_GAP_Y;
        }
      }
      if (col.length > 0 && col[col.length - 1].cardY > vh - BOTTOM_SAFE) {
        const overflow = col[col.length - 1].cardY - (vh - BOTTOM_SAFE);
        for (const entry of col) {
          entry.cardY -= overflow;
        }
      }
      for (const entry of col) {
        entry.cardY = Math.max(TOP_SAFE, Math.min(vh - BOTTOM_SAFE, entry.cardY));
      }
    };

    resolveColumn(left);
    resolveColumn(right);

    const leftAnchorX = Math.min(EDGE_PAD + CARD_W + 16, vw * 0.24);
    const rightAnchorX = Math.max(vw - EDGE_PAD - CARD_W - 16, vw * 0.76);
    const all = [...left, ...right];
    const isLight = this.effectiveTheme === 'light';

    let svgMarkup = '';
    for (const entry of all) {
      const card = this.cardEls.get(entry.item.zone.id);
      if (card) {
        card.classList.toggle('align-right', entry.side === 'right');
        card.style.transform = `translate3d(${entry.cardX.toFixed(1)}px, ${(entry.cardY - 23).toFixed(1)}px, 0)`;
      }

      const ax = entry.item.x;
      const ay = entry.item.y;
      const startX = entry.side === 'left' ? entry.cardX + CARD_W : entry.cardX;
      const elbowX = entry.side === 'left' ? leftAnchorX : rightAnchorX;
      const isNav = Boolean(entry.item.zone.navigateTo);
      const strokeColor = isNav
        ? isLight
          ? 'rgba(180, 122, 24, 0.88)'
          : 'rgba(246, 207, 127, 0.92)'
        : isLight
          ? 'rgba(15, 28, 48, 0.56)'
          : 'rgba(255, 255, 255, 0.60)';
      const dotColor = isNav
        ? '#f0bd5e'
        : isLight
          ? '#102038'
          : '#ffffff';
      const dotRing = isLight
        ? ' stroke="rgba(255,255,255,0.92)" stroke-width="1.6"'
        : ' stroke="rgba(12,22,40,0.45)" stroke-width="1.2"';

      svgMarkup +=
        `<polyline points="${startX.toFixed(1)},${entry.cardY.toFixed(1)} ${elbowX.toFixed(1)},${entry.cardY.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)}" ` +
        `fill="none" stroke="${strokeColor}" stroke-width="${isNav ? '1.45' : '1.15'}" stroke-linecap="round" stroke-linejoin="round" />` +
        `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="${isNav ? '4.4' : '3.8'}" fill="${dotColor}"${dotRing} />`;
    }

    this.calloutSvg.innerHTML = svgMarkup;
  }

  public dispose(): void {
    this.unsubscribe();
    this.root.removeEventListener('pointermove', this.pointerMoveHandler);
    document.removeEventListener('pointerdown', this.outsidePointerHandler);
    window.removeEventListener('keydown', this.keydownHandler, true);
    window.removeEventListener('resize', this.resizeHandler);
    if (this.rafCausticId) window.cancelAnimationFrame(this.rafCausticId);
    if (this.dockResizeObserver) {
      this.dockResizeObserver.disconnect();
      this.dockResizeObserver = null;
    }
    this.root.innerHTML = '';
  }
}
