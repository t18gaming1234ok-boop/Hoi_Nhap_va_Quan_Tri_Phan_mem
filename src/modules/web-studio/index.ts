import './styles.css';
import type { BlenderApp } from '../../scene/BlenderApp';
import { webStudioApi } from './apiClient';
import { WebStudioWsClient } from './wsClient';
import { WebStudio3DBridge } from './bridge/WebStudio3DBridge';
import { CeoCommandCenter } from './components/CeoCommandCenter';
import { LiveMiniTwin } from './components/LiveMiniTwin';
import { GATE_BADGE_TEXT, type GateId } from './types';
import { VoiceAudioEngine } from './voice/voiceAudioEngine';
import { VoiceCommandRouter } from './voice/voiceCommandRouter';
import { WebStudioNarrator } from './voice/webStudioNarrator';
import { VoiceControlPanel } from './voice/VoiceControlPanel';
import { launchScreenMoneyBurst, uiSoundEngine } from './audio/uiSoundEngine';

export interface WebStudioModuleHandle {
  dispose: () => void;
}

export function mountWebStudioModule(app: BlenderApp): WebStudioModuleHandle {
  const root = document.createElement('div');
  root.className = 'ws-root';
  root.id = 'ai-web-studio-root';
  document.body.appendChild(root);

  let toastTimer: number | null = null;
  const toastEl = document.createElement('div');
  toastEl.className = 'ws-toast';
  toastEl.style.display = 'none';
  root.appendChild(toastEl);

  const showToast = (msg: string) => {
    toastEl.textContent = msg;
    toastEl.style.display = 'block';
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.style.display = 'none';
      toastTimer = null;
    }, 3400);
  };

  // Top-right launch pills (clear of bottom dock tabs)
  const pillCluster = document.createElement('div');
  pillCluster.className = 'ws-top-pills';

  const twinPill = document.createElement('button');
  twinPill.type = 'button';
  twinPill.className = 'ws-pill';
  twinPill.textContent = 'Mini-Twin';

  const launchPill = document.createElement('button');
  launchPill.type = 'button';
  launchPill.className = 'ws-pill ws-pill--gold';

  const launchDot = document.createElement('span');
  launchDot.className = 'ws-dot ws-dot--offline';
  const launchText = document.createElement('span');
  launchText.textContent = 'AI Web Studio';
  const launchGateChip = document.createElement('span');
  launchGateChip.className = 'ws-gate-chip';
  launchGateChip.style.display = 'none';

  launchPill.append(launchDot, launchText, launchGateChip);
  pillCluster.append(twinPill, launchPill);
  root.appendChild(pillCluster);

  let currentGate: GateId | null = null;
  const syncGateChips = (gate: GateId | null) => {
    currentGate = gate;
    if (gate) {
      launchGateChip.textContent = GATE_BADGE_TEXT[gate];
      launchGateChip.style.display = 'inline-block';
    } else {
      launchGateChip.style.display = 'none';
    }
    bridge.setActiveGate(gate);
    floatTwin.setActiveGate(gate);
  };

  const modal = new CeoCommandCenter({
    wsConnected: false,
    onActiveGateChange: syncGateChips,
    onToast: showToast,
    onClose: () => {},
    onWatch3DMoney: () => {
      void app.switchScene('TT_WebStudio');
      showToast('🎥 Đang chuyển tới Khu Web Studio — sẵn sàng xem bắn tiền 3D!');
    },
  });
  root.appendChild(modal.el);

  // Attach global non-destructive Liquid Glass UI SFX + button ripples across the entire app
  uiSoundEngine.attachGlobalUiSounds(app);

  const openReviewForGate = () => {
    modal.open('review', true);
  };

  const bridge = new WebStudio3DBridge(app, root, openReviewForGate);

  // Floating Mini-Twin widget (top-right, below launch pills)
  const floatTwinBox = document.createElement('div');
  floatTwinBox.className = 'ws-minitwin-float';
  floatTwinBox.style.display = 'none';
  const floatHead = document.createElement('div');
  floatHead.className = 'ws-minitwin-float__head';
  floatHead.innerHTML = `<span>Web Studio Digital Twin</span><button type="button" class="ws-btn ws-btn--sm" id="ws-ft-close">Đóng</button>`;
  floatTwinBox.appendChild(floatHead);
  const floatTwin = new LiveMiniTwin({
    onOpenCeoGate: openReviewForGate,
    onSimulateDone: () => showToast('Đang phát luồng 7 phòng Web Studio + Penthouse...'),
  });
  floatTwinBox.appendChild(floatTwin.el);
  root.appendChild(floatTwinBox);

  floatHead.querySelector('#ws-ft-close')?.addEventListener('click', () => {
    floatTwinBox.style.display = 'none';
  });

  twinPill.addEventListener('click', () => {
    floatTwinBox.style.display = floatTwinBox.style.display === 'none' ? 'block' : 'none';
  });

  launchPill.addEventListener('click', () => {
    modal.open(currentGate ? 'review' : 'command');
  });

  // WebSocket client
  const ws = new WebStudioWsClient();

  // Voice Control + Real-time Greeting + 7-Department Narrator
  const voiceAudio = new VoiceAudioEngine();
  let voicePanelRef: VoiceControlPanel | null = null;
  const voiceRouter = new VoiceCommandRouter({
    app,
    audio: voiceAudio,
    openModal: (tab) => modal.open(tab, tab === 'review'),
    closeModal: () => modal.close(),
    toggleMiniTwin: () => {
      floatTwinBox.style.display = floatTwinBox.style.display === 'none' ? 'block' : 'none';
    },
    setMiniTwinOpen: (open) => {
      floatTwinBox.style.display = open ? 'block' : 'none';
    },
    openHelpTab: () => {
      voicePanelRef?.openCommandsTab();
    },
    getWsSnapshot: () => ws.getSnapshot(),
    onToast: showToast,
  });
  const narrator = new WebStudioNarrator(voiceAudio, showToast);
  const voicePanel = new VoiceControlPanel(voiceAudio, voiceRouter);
  voicePanelRef = voicePanel;

  pillCluster.insertBefore(voicePanel.pillWrap, twinPill);
  root.append(voicePanel.popoverEl, voicePanel.greetingEl, voicePanel.transcriptEl);

  const offConn = ws.onConnection((ok) => {
    launchDot.className = `ws-dot ${ok ? 'ws-dot--online' : 'ws-dot--offline'}`;
    modal.setWsConnected(ok);
  });
  const offEv = ws.onEvent((ev) => {
    bridge.applyWsEvent(ev);
    floatTwin.pushEvent(ev);
    modal.pushWsEvent(ev);
    narrator.handleWsEvent(ev);
    if (ev.activeGate) {
      syncGateChips(ev.activeGate);
    }
  });
  const offProj = ws.onProjectsChanged(() => {
    void modal.handleRemoteProjectsChanged();
  });
  const offPayroll = ws.onPayrollPaid((ev) => {
    const isAll = ev.departments.length >= 4;
    const totalMil = (ev.totalVnd / 1_000_000).toFixed(ev.totalVnd % 1_000_000 === 0 ? 0 : 1);
    const perLabel = isAll
      ? `+${Math.round(ev.totalVnd / ev.departments.length / 1_000_000)}tr`
      : `+${totalMil}tr`;

    // 1. Synchronized Ka-Ching + coin shower SFX
    uiSoundEngine.playCashShower(isAll ? 'all' : 'single');
    // 2. Screen confetti burst (visible when modal is open or on any scene)
    launchScreenMoneyBurst(isAll ? 54 : 30);
    // 3. Real 3D Money Fountain + Poly Molly celebration animations on paid rooms
    bridge.triggerMoneyBurst(ev.departments, perLabel);
    // 4. Urgent Vietnamese voice announcement
    const speech = isAll
      ? `Ting ting! Giám đốc Thành vừa phát lương cho cả ${ev.departments.length} phòng ban, tổng cộng ${totalMil} triệu đồng! Chúc đội ngũ AI Web Studio làm việc thật bùng nổ!`
      : `Ting ting! Đã chuyển khoản lương cho ${ev.employeeNames[0]}, số tiền ${totalMil} triệu đồng!`;
    showToast(`💸 ${speech}`);
    void voiceAudio.speak(speech, { priority: 'urgent', force: true });
  });
  ws.connect();

  // Trigger real-time greeting smoothly after initial HUD paints
  const greetBootTimer = window.setTimeout(() => {
    voicePanel.triggerGreeting(false);
  }, 650);

  // Initial silent check for pending CEO gates
  void webStudioApi
    .listProjects(false)
    .then((res) => {
      const pending = res.projects.find((p) => p.pendingGate);
      syncGateChips(pending?.pendingGate ?? null);
      floatTwin.updateFromMap(ws.getSnapshot(), pending?.pendingGate ?? null);
    })
    .catch(() => {
      // Backend might still be starting; WS auto-reconnects
    });

  // Close modal / voice popover with Escape
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      voicePanel.setPopoverOpen(false);
      if (modal.isOpened()) modal.close();
    }
  };
  window.addEventListener('keydown', onKey);

  // Support direct /web-studio route
  if (window.location.pathname === '/web-studio') {
    modal.open('command');
  }

  return {
    dispose: () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(greetBootTimer);
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      offConn();
      offEv();
      offProj();
      offPayroll();
      uiSoundEngine.dispose();
      voicePanel.dispose();
      narrator.dispose();
      voiceRouter.dispose();
      voiceAudio.dispose();
      ws.dispose();
      bridge.dispose();
      modal.dispose();
      root.remove();
    },
  };
}
