import { buildRealtimeGreeting, type VoiceAudioEngine } from './voiceAudioEngine';
import { uiSoundEngine } from '../audio/uiSoundEngine';
import { TOTAL_VOICE_COMMANDS, VOICE_COMMAND_GROUPS } from './voiceCommandCatalog';
import type { ListenState, VoiceCommandRouter } from './voiceCommandRouter';
import type { VoiceProfile, VoiceSettings } from './voiceTypes';

const QUICK_COMMANDS = [
  'Mở phòng Giám đốc',
  'Xem bể bơi vô cực',
  'Bật mùa đông tuyết rơi',
  'Xoay phải',
  'Chạy thử 7 phòng',
  'Báo cáo tiến độ',
];

const MIC_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';

const GEAR_SVG =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

const SPEAKER_SVG =
  '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';

function normalizeFilter(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export class VoiceControlPanel {
  public readonly pillWrap: HTMLDivElement;
  public readonly popoverEl: HTMLDivElement;
  public readonly greetingEl: HTMLDivElement;
  public readonly transcriptEl: HTMLDivElement;

  private audio: VoiceAudioEngine;
  private router: VoiceCommandRouter;

  private micBtn: HTMLButtonElement;
  private micLabel: HTMLSpanElement;
  private cfgBtn: HTMLButtonElement;
  private tabSettingsBtn: HTMLButtonElement;
  private tabCommandsBtn: HTMLButtonElement;
  private settingsPane: HTMLDivElement;
  private commandsPane: HTMLDivElement;
  private cmdGroupsEl: HTMLDivElement;
  private cmdSearchEl: HTMLInputElement;
  private voiceListEl: HTMLDivElement;
  private rateValEl: HTMLSpanElement;
  private volValEl: HTMLSpanElement;
  private rateInput: HTMLInputElement;
  private volInput: HTMLInputElement;
  private replyBoxEl: HTMLDivElement;
  private cmdInputEl: HTMLInputElement;
  private activeTab: 'settings' | 'commands' = 'settings';
  private popoverOpen = false;
  private greetingDismissed = false;
  private greetingTimer: number | null = null;
  private transcriptTimer: number | null = null;
  private gestureUnlocked = false;
  private unsubs: Array<() => void> = [];
  private disposed = false;

  constructor(audio: VoiceAudioEngine, router: VoiceCommandRouter) {
    this.audio = audio;
    this.router = router;

    // 1. Top pill cluster: [Mic "Giọng nói"] [Gear]
    this.pillWrap = document.createElement('div');
    this.pillWrap.className = 'ws-voice-pill-wrap';

    this.micBtn = document.createElement('button');
    this.micBtn.type = 'button';
    this.micBtn.className = 'ws-pill ws-voice-pill';
    this.micBtn.title = 'Bật/tắt điều khiển bằng giọng nói tiếng Việt';
    this.micBtn.innerHTML = MIC_SVG;
    this.micLabel = document.createElement('span');
    this.micLabel.textContent = 'Giọng nói';
    this.micBtn.appendChild(this.micLabel);

    this.cfgBtn = document.createElement('button');
    this.cfgBtn.type = 'button';
    this.cfgBtn.className = 'ws-pill ws-voice-gear';
    this.cfgBtn.title = 'Tùy chỉnh giọng đọc & danh sách lệnh';
    this.cfgBtn.setAttribute('aria-label', 'Tùy chỉnh giọng nói');
    this.cfgBtn.innerHTML = GEAR_SVG;

    this.pillWrap.append(this.micBtn, this.cfgBtn);

    // 2. Live transcript chip
    this.transcriptEl = document.createElement('div');
    this.transcriptEl.className = 'ws-voice-transcript';
    this.transcriptEl.style.display = 'none';

    // 3. Real-time greeting banner
    this.greetingEl = document.createElement('div');
    this.greetingEl.className = 'ws-voice-greeting';
    this.greetingEl.style.display = 'none';

    // 4. Liquid Glass Popover
    this.popoverEl = document.createElement('div');
    this.popoverEl.className = 'ws-voice-popover';
    this.popoverEl.style.display = 'none';

    const head = document.createElement('div');
    head.className = 'ws-voice-popover__head';
    head.innerHTML = `
      <div>
        <div class="ws-voice-popover__title">Điều khiển & Giọng đọc AI</div>
        <div class="ws-voice-popover__sub">Tiếng Việt · ${TOTAL_VOICE_COMMANDS}+ lệnh toàn dự án</div>
      </div>
    `;
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ws-btn ws-btn--sm';
    closeBtn.textContent = 'Đóng';
    closeBtn.addEventListener('click', () => this.setPopoverOpen(false));
    head.appendChild(closeBtn);
    this.popoverEl.appendChild(head);

    // 2-Tab switcher
    const tabBar = document.createElement('div');
    tabBar.className = 'ws-voice-tabs';
    this.tabSettingsBtn = document.createElement('button');
    this.tabSettingsBtn.type = 'button';
    this.tabSettingsBtn.className = 'ws-voice-tab is-active';
    this.tabSettingsBtn.textContent = 'Giọng & Cài đặt';
    this.tabCommandsBtn = document.createElement('button');
    this.tabCommandsBtn.type = 'button';
    this.tabCommandsBtn.className = 'ws-voice-tab';
    this.tabCommandsBtn.textContent = `${TOTAL_VOICE_COMMANDS}+ Lệnh mẫu`;
    this.tabSettingsBtn.addEventListener('click', () => this.setActiveTab('settings'));
    this.tabCommandsBtn.addEventListener('click', () => this.setActiveTab('commands'));
    tabBar.append(this.tabSettingsBtn, this.tabCommandsBtn);
    this.popoverEl.appendChild(tabBar);

    // ---- PANE A: Settings ----
    this.settingsPane = document.createElement('div');
    this.settingsPane.className = 'ws-voice-pane';

    const toggles = document.createElement('div');
    toggles.className = 'ws-voice-toggles';
    const settings = this.audio.getSettings();
    const mkToggle = (key: keyof VoiceSettings, label: string) => {
      const lbl = document.createElement('label');
      lbl.className = 'ws-voice-toggle';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = Boolean(settings[key]);
      cb.addEventListener('change', () => {
        this.audio.updateSettings({ [key]: cb.checked } as Partial<VoiceSettings>);
      });
      const txt = document.createElement('span');
      txt.textContent = label;
      lbl.append(cb, txt);
      return { lbl, cb };
    };
    const tEnabled = mkToggle('enabled', 'Bật phản hồi giọng nói');
    const tNarrate = mkToggle('autoNarrateStudio', 'Tự báo cáo 7 phòng Web Studio');
    const tGreet = mkToggle('greetingEnabled', 'Chào theo thời gian thực khi mở web');
    const tCont = mkToggle('continuousListen', 'Nghe liên tục (rảnh tay)');
    const sfxLbl = document.createElement('label');
    sfxLbl.className = 'ws-voice-toggle';
    const sfxCb = document.createElement('input');
    sfxCb.type = 'checkbox';
    sfxCb.checked = uiSoundEngine.isEnabled();
    sfxCb.addEventListener('change', () => uiSoundEngine.setEnabled(sfxCb.checked));
    const sfxTxt = document.createElement('span');
    sfxTxt.textContent = 'Âm thanh & hiệu ứng tương tác UI';
    sfxLbl.append(sfxCb, sfxTxt);
    toggles.append(tEnabled.lbl, tNarrate.lbl, tGreet.lbl, tCont.lbl, sfxLbl);
    this.settingsPane.appendChild(toggles);

    // Sliders: Speed + Volume
    const sliders = document.createElement('div');
    sliders.className = 'ws-voice-sliders';

    const rateRow = document.createElement('div');
    rateRow.className = 'ws-voice-slider-row';
    this.rateValEl = document.createElement('span');
    this.rateValEl.textContent = `${settings.rate.toFixed(2)}×`;
    this.rateInput = document.createElement('input');
    this.rateInput.type = 'range';
    this.rateInput.min = '0.85';
    this.rateInput.max = '1.4';
    this.rateInput.step = '0.05';
    this.rateInput.value = String(settings.rate);
    this.rateInput.addEventListener('input', () => {
      const v = Number(this.rateInput.value);
      this.rateValEl.textContent = `${v.toFixed(2)}×`;
      this.audio.updateSettings({ rate: v });
    });
    const rLabel = document.createElement('div');
    rLabel.className = 'ws-voice-slider-label';
    rLabel.innerHTML = '<span>Tốc độ đọc</span>';
    rLabel.appendChild(this.rateValEl);
    rateRow.append(rLabel, this.rateInput);

    const volRow = document.createElement('div');
    volRow.className = 'ws-voice-slider-row';
    this.volValEl = document.createElement('span');
    this.volValEl.textContent = `${Math.round(settings.volume * 100)}%`;
    this.volInput = document.createElement('input');
    this.volInput.type = 'range';
    this.volInput.min = '0';
    this.volInput.max = '1';
    this.volInput.step = '0.05';
    this.volInput.value = String(settings.volume);
    this.volInput.addEventListener('input', () => {
      const v = Number(this.volInput.value);
      this.volValEl.textContent = `${Math.round(v * 100)}%`;
      this.audio.updateSettings({ volume: v });
    });
    const vLabel = document.createElement('div');
    vLabel.className = 'ws-voice-slider-label';
    vLabel.innerHTML = '<span>Âm lượng</span>';
    vLabel.appendChild(this.volValEl);
    volRow.append(vLabel, this.volInput);

    sliders.append(rateRow, volRow);
    this.settingsPane.appendChild(sliders);

    // Voice picker list
    const listTitle = document.createElement('div');
    listTitle.className = 'ws-voice-section-label';
    listTitle.innerHTML = '<span>Chọn giọng đọc</span>';
    const greetBtn = document.createElement('button');
    greetBtn.type = 'button';
    greetBtn.className = 'ws-voice-mini-btn';
    greetBtn.innerHTML = `${SPEAKER_SVG}<span>Phát lời chào</span>`;
    greetBtn.addEventListener('click', () => this.triggerGreeting(true));
    listTitle.appendChild(greetBtn);
    this.settingsPane.appendChild(listTitle);

    this.voiceListEl = document.createElement('div');
    this.voiceListEl.className = 'ws-voice-list';
    this.settingsPane.appendChild(this.voiceListEl);
    this.renderVoiceList(this.audio.getVoices(), settings.voiceId);

    // Quick command input + chips
    const cmdTitle = document.createElement('div');
    cmdTitle.className = 'ws-voice-section-label';
    cmdTitle.innerHTML = '<span>Ra lệnh nhanh (nói hoặc gõ)</span>';
    this.settingsPane.appendChild(cmdTitle);

    const cmdForm = document.createElement('form');
    cmdForm.className = 'ws-voice-cmd-form';
    this.cmdInputEl = document.createElement('input');
    this.cmdInputEl.type = 'text';
    this.cmdInputEl.className = 'ws-voice-cmd-input';
    this.cmdInputEl.placeholder = 'VD: Xem bể bơi, Xoay phải, Duyệt sản phẩm...';
    const cmdSend = document.createElement('button');
    cmdSend.type = 'submit';
    cmdSend.className = 'ws-btn ws-btn--gold ws-btn--sm';
    cmdSend.textContent = 'Gửi';
    cmdForm.append(this.cmdInputEl, cmdSend);
    cmdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = this.cmdInputEl.value.trim();
      if (!val) return;
      this.cmdInputEl.value = '';
      void this.router.executeCommand(val);
    });
    this.settingsPane.appendChild(cmdForm);

    const chips = document.createElement('div');
    chips.className = 'ws-voice-chips';
    for (const c of QUICK_COMMANDS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ws-voice-chip';
      btn.textContent = c;
      btn.addEventListener('click', () => {
        void this.router.executeCommand(c);
      });
      chips.appendChild(btn);
    }
    this.settingsPane.appendChild(chips);

    // ---- PANE B: Searchable Full Command Catalog ----
    this.commandsPane = document.createElement('div');
    this.commandsPane.className = 'ws-voice-pane';
    this.commandsPane.style.display = 'none';

    this.cmdSearchEl = document.createElement('input');
    this.cmdSearchEl.type = 'text';
    this.cmdSearchEl.className = 'ws-voice-cmd-input';
    this.cmdSearchEl.placeholder = 'Tìm lệnh nhanh (VD: bể bơi, zalo, xoay, tuyết)...';
    this.cmdSearchEl.addEventListener('input', () => this.renderCommandGroups(this.cmdSearchEl.value));
    this.commandsPane.appendChild(this.cmdSearchEl);

    this.cmdGroupsEl = document.createElement('div');
    this.cmdGroupsEl.className = 'ws-voice-groups';
    this.commandsPane.appendChild(this.cmdGroupsEl);
    this.renderCommandGroups('');

    this.replyBoxEl = document.createElement('div');
    this.replyBoxEl.className = 'ws-voice-reply';
    this.replyBoxEl.style.display = 'none';

    this.popoverEl.append(this.settingsPane, this.commandsPane, this.replyBoxEl);

    // Wire events
    this.micBtn.addEventListener('click', () => this.router.toggleListening());
    this.cfgBtn.addEventListener('click', () => this.setPopoverOpen(!this.popoverOpen));

    this.unsubs.push(
      this.router.onStateChange((st) => this.syncListenState(st)),
      this.router.onTranscript((txt, isFinal) => this.showTranscript(txt, isFinal)),
      this.router.onReply((txt) => {
        this.replyBoxEl.textContent = `AI: ${txt}`;
        this.replyBoxEl.style.display = 'block';
      }),
      this.audio.onVoicesChange((voices) => {
        this.renderVoiceList(voices, this.audio.getSettings().voiceId);
      }),
      this.audio.onSettingsChange((s) => {
        tEnabled.cb.checked = s.enabled;
        tNarrate.cb.checked = s.autoNarrateStudio;
        tGreet.cb.checked = s.greetingEnabled;
        tCont.cb.checked = s.continuousListen;
        this.rateInput.value = String(s.rate);
        this.rateValEl.textContent = `${s.rate.toFixed(2)}×`;
        this.volInput.value = String(s.volume);
        this.volValEl.textContent = `${Math.round(s.volume * 100)}%`;
        this.renderVoiceList(this.audio.getVoices(), s.voiceId);
      }),
      this.audio.onSpeakingChange((speaking) => {
        this.micBtn.classList.toggle('ws-voice-pill--speaking', speaking);
      }),
      this.audio.onAnySpeak(() => {
        // Cancel any armed first-gesture boot greeting the moment any voice action fires
        this.disarmFirstGestureGreeting();
      }),
      uiSoundEngine.onChange((en) => {
        sfxCb.checked = en;
      })
    );
  }

  public setActiveTab(tab: 'settings' | 'commands'): void {
    this.activeTab = tab;
    this.tabSettingsBtn.classList.toggle('is-active', tab === 'settings');
    this.tabCommandsBtn.classList.toggle('is-active', tab === 'commands');
    this.settingsPane.style.display = tab === 'settings' ? 'flex' : 'none';
    this.commandsPane.style.display = tab === 'commands' ? 'flex' : 'none';
  }

  public openCommandsTab(): void {
    this.setPopoverOpen(true);
    this.setActiveTab('commands');
  }

  public setPopoverOpen(open: boolean): void {
    this.popoverOpen = open;
    this.popoverEl.style.display = open ? 'flex' : 'none';
    this.cfgBtn.classList.toggle('ws-voice-gear--active', open);
    if (open) {
      this.setActiveTab(this.activeTab);
    }
  }

  private renderCommandGroups(query: string): void {
    const q = normalizeFilter(query);
    this.cmdGroupsEl.textContent = '';
    let matchedCount = 0;

    for (const grp of VOICE_COMMAND_GROUPS) {
      const items = q
        ? grp.commands.filter(
            (c) => normalizeFilter(c).includes(q) || normalizeFilter(grp.title).includes(q)
          )
        : grp.commands;
      if (items.length === 0) continue;
      matchedCount += items.length;

      const block = document.createElement('div');
      block.className = 'ws-voice-group';

      const title = document.createElement('div');
      title.className = 'ws-voice-group__title';
      title.textContent = `${grp.icon} ${grp.title} (${items.length})`;
      block.appendChild(title);

      const chipWrap = document.createElement('div');
      chipWrap.className = 'ws-voice-chips';
      for (const cmd of items) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ws-voice-chip';
        btn.textContent = cmd;
        btn.title = `Bấm để chạy ngay: ${cmd}`;
        btn.addEventListener('click', () => {
          void this.router.executeCommand(cmd);
        });
        chipWrap.appendChild(btn);
      }
      block.appendChild(chipWrap);
      this.cmdGroupsEl.appendChild(block);
    }

    if (matchedCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'ws-voice-empty';
      empty.textContent = `Không tìm thấy lệnh khớp “${query}”.`;
      this.cmdGroupsEl.appendChild(empty);
    }
  }

  private syncListenState(st: ListenState): void {
    this.micBtn.classList.toggle('ws-voice-pill--listening', st === 'listening');
    this.micBtn.classList.toggle('ws-voice-pill--paused', st === 'paused_tts');
    if (st === 'listening') {
      this.micLabel.textContent = 'Đang nghe...';
    } else if (st === 'paused_tts') {
      this.micLabel.textContent = 'Đang nói...';
    } else {
      this.micLabel.textContent = 'Giọng nói';
    }
  }

  private showTranscript(txt: string, isFinal: boolean): void {
    this.transcriptEl.textContent = isFinal ? `“${txt}”` : `… ${txt}`;
    this.transcriptEl.classList.toggle('ws-voice-transcript--final', isFinal);
    this.transcriptEl.style.display = 'block';
    if (this.transcriptTimer !== null) window.clearTimeout(this.transcriptTimer);
    this.transcriptTimer = window.setTimeout(
      () => {
        this.transcriptEl.style.display = 'none';
        this.transcriptTimer = null;
      },
      isFinal ? 3600 : 2000
    );
  }

  private renderVoiceList(voices: VoiceProfile[], selectedId: string): void {
    this.voiceListEl.textContent = '';
    for (const v of voices) {
      const row = document.createElement('div');
      row.className = `ws-voice-item ${v.id === selectedId ? 'is-selected' : ''}`;

      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = 'ws-voice-item__main';
      selectBtn.innerHTML = `
        <span class="ws-voice-swatch" style="background:${v.accent}"></span>
        <span class="ws-voice-item__text">
          <span class="ws-voice-item__name">${v.label}</span>
          <span class="ws-voice-item__role">${v.role}</span>
        </span>
      `;
      selectBtn.addEventListener('click', () => {
        this.audio.updateSettings({ voiceId: v.id });
        void this.audio.previewVoice(v.id);
      });

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'ws-voice-item__play';
      playBtn.title = `Nghe thử ${v.shortLabel}`;
      playBtn.setAttribute('aria-label', `Nghe thử ${v.shortLabel}`);
      playBtn.innerHTML = SPEAKER_SVG;
      playBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        void this.audio.previewVoice(v.id);
      });

      row.append(selectBtn, playBtn);
      this.voiceListEl.appendChild(row);
    }
  }

  public triggerGreeting(force = false): void {
    if (this.disposed) return;
    const s = this.audio.getSettings();
    if (!force && (!s.greetingEnabled || !s.enabled)) return;

    const g = buildRealtimeGreeting();
    this.showGreetingBanner(g.headline, g.periodLabel, g.spokenText, false);

    void this.audio.speak(g.spokenText, { priority: 'urgent', force }).then(({ blocked }) => {
      if (this.disposed) return;
      if (blocked && !force) {
        this.showGreetingBanner(g.headline, g.periodLabel, g.spokenText, true);
        this.armFirstGestureGreeting(g.spokenText);
      } else {
        this.autoHideGreeting(9500);
      }
    });
  }

  private showGreetingBanner(headline: string, periodLabel: string, spokenText: string, needsClick: boolean): void {
    if (this.greetingDismissed && needsClick) return;
    this.greetingEl.textContent = '';

    const badge = document.createElement('span');
    badge.className = 'ws-voice-greeting__badge';
    badge.textContent = periodLabel;

    const textWrap = document.createElement('div');
    textWrap.className = 'ws-voice-greeting__body';
    const title = document.createElement('div');
    title.className = 'ws-voice-greeting__title';
    title.textContent = headline;
    const sub = document.createElement('div');
    sub.className = 'ws-voice-greeting__sub';
    sub.textContent = needsClick
      ? 'Bấm để nghe lời chào trực tiếp bằng giọng AI'
      : spokenText;
    textWrap.append(title, sub);

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'ws-btn ws-btn--gold ws-btn--sm';
    playBtn.innerHTML = `${SPEAKER_SVG}<span>${needsClick ? 'Nghe lời chào' : 'Nghe lại'}</span>`;
    playBtn.addEventListener('click', () => {
      this.gestureUnlocked = true;
      void this.audio.speak(spokenText, { priority: 'urgent', force: true });
      this.autoHideGreeting(8000);
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'ws-voice-greeting__close';
    closeBtn.textContent = '×';
    closeBtn.setAttribute('aria-label', 'Đóng lời chào');
    closeBtn.addEventListener('click', () => {
      this.greetingDismissed = true;
      this.greetingEl.style.display = 'none';
    });

    this.greetingEl.append(badge, textWrap, playBtn, closeBtn);
    this.greetingEl.style.display = 'flex';
  }

  private autoHideGreeting(ms: number): void {
    if (this.greetingTimer !== null) window.clearTimeout(this.greetingTimer);
    this.greetingTimer = window.setTimeout(() => {
      this.greetingEl.style.display = 'none';
      this.greetingTimer = null;
    }, ms);
  }

  private gestureUnlockFn: ((e: Event) => void) | null = null;

  private disarmFirstGestureGreeting(): void {
    if (!this.gestureUnlockFn) return;
    window.removeEventListener('pointerdown', this.gestureUnlockFn);
    window.removeEventListener('keydown', this.gestureUnlockFn);
    this.gestureUnlockFn = null;
    this.gestureUnlocked = true;
  }

  private armFirstGestureGreeting(spokenText: string): void {
    if (this.gestureUnlocked || this.gestureUnlockFn) return;
    const unlock = (ev: Event) => {
      this.disarmFirstGestureGreeting();
      if (this.disposed) return;
      // Do NOT fire boot greeting if user clicked directly on a voice control button
      const target = ev.target as HTMLElement | null;
      if (target?.closest('.ws-voice-pill-wrap, .ws-voice-popover, .ws-voice-greeting')) {
        return;
      }
      if (!this.greetingDismissed && this.audio.getSettings().greetingEnabled && !this.audio.isSpeaking()) {
        void this.audio.speak(spokenText, { priority: 'urgent' });
        this.autoHideGreeting(8000);
      }
    };
    this.gestureUnlockFn = unlock;
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  }

  public dispose(): void {
    this.disposed = true;
    this.disarmFirstGestureGreeting();
    if (this.greetingTimer !== null) window.clearTimeout(this.greetingTimer);
    if (this.transcriptTimer !== null) window.clearTimeout(this.transcriptTimer);
    for (const u of this.unsubs) u();
    this.unsubs = [];
  }
}
