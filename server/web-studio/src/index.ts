import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import {
  CreateProjectInputSchema,
  DepartmentIdSchema,
  GateDecisionInputSchema,
  ReviseProjectInputSchema,
  RollbackInputSchema,
  SecretKeyNameSchema,
  StudioSettingsSchema,
  TestConnectionInputSchema,
  TierSchema,
  type SecretKeyName,
} from './types/schemas.js';
import { applyGlobalPreset, getMaskedSecretsStatus, loadSettings, saveSecrets, saveSettings } from './config/settingsStore.js';
import { deleteCustomSkill, importSkillFromGithub, loadSkillsRegistry, toggleSkillEnabled } from './skills/skillLoader.js';
import { testProviderConnection } from './llm/providerClient.js';
import { WsHub } from './ws/wsHub.js';
import { MAX_QA_LOOPS, WebStudioOrchestrator, WORKSPACES_ROOT } from './orchestrator/stateMachine.js';
import { exportVersionAsZip } from './tools/exporter.js';
import { ZaloSecretary } from './integrations/zaloSecretary.js';
import { deleteStagedUpload, listProjectUploads, listStagedUploads, saveProjectUpload, saveStagedUpload } from './tools/uploadManager.js';
import {
  closeTtsClients,
  DEFAULT_TTS_VOICE_ID,
  synthesizeVietnamese,
  TTS_VOICES,
  warmUpCommonPhrases,
} from './tools/ttsService.js';
import {
  getPayrollState,
  paySalary,
  resetPayrollCycle,
  topUpTreasury,
} from './tools/payrollStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const PORT = Number(process.env.PORT || process.env.WEB_STUDIO_PORT || 5173);
const HOST = process.env.WEB_STUDIO_HOST || '127.0.0.1';
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.use(cors());
app.use(express.json({ limit: '25mb' }));

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

app.use(
  '/web-studio-builds',
  express.static(WORKSPACES_ROOT, {
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-store');
    },
  })
);

const server = http.createServer(app);
const wsHub = new WsHub(server);
const orchestrator = new WebStudioOrchestrator(wsHub, `http://${HOST}:${PORT}`);
const zaloSecretary = new ZaloSecretary(orchestrator, wsHub, `http://${HOST}:${PORT}`);
orchestrator.setEventObserver((kind, project, detail) => {
  void zaloSecretary.notifyProjectEvent(kind, project, detail);
});

function wrap(fn: (req: express.Request, res: express.Response) => Promise<void> | void) {
  return (req: express.Request, res: express.Response) => {
    Promise.resolve(fn(req, res)).catch((err) => {
      if (err instanceof z.ZodError) {
        const msg = err.issues.map((i) => `Dữ liệu không hợp lệ (${i.path.join('.') || 'input'}): ${i.message}`).join(' · ');
        res.status(400).json({ ok: false, error: msg });
        return;
      }
      const code =
        typeof (err as { statusCode?: unknown })?.statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : 400;
      res.status(code).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    });
  };
}

app.get('/api/web-studio/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'tt-group-unified-server',
    mode: IS_PROD ? 'production' : 'development',
    port: PORT,
    wsPath: '/ws/web-studio',
    maxQaLoops: MAX_QA_LOOPS,
    skillsCount: loadSkillsRegistry().length,
    projectsCount: orchestrator.listProjects(true).length,
    agents: wsHub.getSnapshot(),
  });
});

app.get('/api/web-studio/skills', (_req, res) => {
  res.json({ ok: true, skills: loadSkillsRegistry() });
});

app.patch(
  '/api/web-studio/skills/:id',
  wrap((req, res) => {
    const body = z.object({ enabled: z.boolean() }).parse(req.body);
    const updated = toggleSkillEnabled(String(req.params.id), body.enabled);
    if (!updated) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy skill.' });
      return;
    }
    res.json({ ok: true, skill: updated });
  })
);

app.post(
  '/api/web-studio/skills/import-github',
  wrap(async (req, res) => {
    const body = z
      .object({
        url: z.string().trim().url(),
        department: DepartmentIdSchema,
        tier: TierSchema.default('medium'),
        name: z.string().trim().max(64).optional(),
      })
      .parse(req.body);
    const skill = await importSkillFromGithub(body);
    res.status(201).json({ ok: true, skill, skills: loadSkillsRegistry() });
  })
);

app.delete(
  '/api/web-studio/skills/:id',
  wrap((req, res) => {
    const ok = deleteCustomSkill(String(req.params.id));
    if (!ok) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy skill để gỡ.' });
      return;
    }
    res.json({ ok: true, skills: loadSkillsRegistry() });
  })
);

// Zalo Bot AI Secretary API
app.get(
  '/api/web-studio/zalo/status',
  wrap(async (req, res) => {
    const force = req.query.refresh === 'true';
    res.json(await zaloSecretary.getStatus(force));
  })
);

app.put(
  '/api/web-studio/zalo/config',
  wrap(async (req, res) => {
    const body = z
      .object({
        enabled: z.boolean().optional(),
        pollingEnabled: z.boolean().optional(),
        autoReportEvents: z
          .object({
            onCreate: z.boolean().optional(),
            onGate: z.boolean().optional(),
            onRelease: z.boolean().optional(),
            onRevision: z.boolean().optional(),
            onAlert: z.boolean().optional(),
          })
          .optional(),
        addChatId: z.object({ id: z.string().trim().min(1), displayName: z.string().trim().optional() }).optional(),
        removeChatId: z.string().trim().optional(),
      })
      .parse(req.body);
    zaloSecretary.updateConfig(body);
    res.json(await zaloSecretary.getStatus(false));
  })
);

app.post(
  '/api/web-studio/zalo/send-report',
  wrap(async (req, res) => {
    const body = z
      .object({
        chatId: z.string().trim().optional(),
        projectId: z.string().trim().optional(),
      })
      .parse(req.body ?? {});
    const result = await zaloSecretary.sendReportNow(body);
    res.json(result);
  })
);

app.post(
  '/api/web-studio/zalo/poll-now',
  wrap(async (_req, res) => {
    const poll = await zaloSecretary.pollOnce(6);
    const status = await zaloSecretary.getStatus(false);
    res.json({ ...poll, status });
  })
);

app.post(
  '/api/web-studio/zalo/webhook',
  wrap(async (req, res) => {
    const payload = req.body?.result ?? req.body;
    const stats = await zaloSecretary.handleIncomingUpdate(payload);
    res.json({ ok: true, ...stats });
  })
);

app.get('/api/web-studio/settings', (_req, res) => {
  res.json({ ok: true, settings: loadSettings(), secrets: getMaskedSecretsStatus() });
});

app.put(
  '/api/web-studio/settings',
  wrap((req, res) => {
    const saved = saveSettings(StudioSettingsSchema.parse(req.body));
    res.json({ ok: true, settings: saved, secrets: getMaskedSecretsStatus() });
  })
);

app.post(
  '/api/web-studio/settings/preset',
  wrap((req, res) => {
    const body = z.object({ tier: TierSchema }).parse(req.body);
    const saved = applyGlobalPreset(body.tier);
    res.json({ ok: true, settings: saved, secrets: getMaskedSecretsStatus() });
  })
);

app.put(
  '/api/web-studio/settings/keys',
  wrap((req, res) => {
    const body = z.object({ keys: z.record(z.string(), z.string()) }).parse(req.body);
    const filtered: Partial<Record<SecretKeyName, string>> = {};
    for (const [k, v] of Object.entries(body.keys)) {
      const p = SecretKeyNameSchema.safeParse(k);
      if (p.success) filtered[p.data] = v;
    }
    saveSecrets(filtered);
    res.json({ ok: true, secrets: getMaskedSecretsStatus() });
  })
);

app.post(
  '/api/web-studio/settings/test-connection',
  wrap(async (req, res) => {
    const result = await testProviderConnection(TestConnectionInputSchema.parse(req.body));
    res.json(result);
  })
);

app.get('/api/web-studio/projects', (req, res) => {
  const includeTrashed = req.query.includeTrashed !== 'false';
  res.json({ ok: true, projects: orchestrator.listProjects(includeTrashed) });
});

app.post(
  '/api/web-studio/uploads',
  express.raw({ type: '*/*', limit: '60mb' }),
  wrap((req, res) => {
    const batchId = String(req.query.batchId || 'default');
    const filename = decodeURIComponent(String(req.query.filename || 'file.bin'));
    const mimeType = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'].split(';')[0] : undefined;
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const file = saveStagedUpload({ batchId, filename, buffer: buf, mimeType });
    res.status(201).json({ ok: true, file, files: listStagedUploads(batchId) });
  })
);

app.get(
  '/api/web-studio/uploads/:batchId',
  wrap((req, res) => {
    res.json({ ok: true, files: listStagedUploads(String(req.params.batchId)) });
  })
);

app.delete(
  '/api/web-studio/uploads/:batchId/:filename',
  wrap((req, res) => {
    const batchId = String(req.params.batchId);
    const filename = decodeURIComponent(String(req.params.filename));
    deleteStagedUpload(batchId, filename);
    res.json({ ok: true, files: listStagedUploads(batchId) });
  })
);

app.post(
  '/api/web-studio/projects/:id/uploads',
  express.raw({ type: '*/*', limit: '60mb' }),
  wrap((req, res) => {
    const project = orchestrator.getProject(String(req.params.id));
    if (!project) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy dự án.' });
      return;
    }
    const verDir = orchestrator.getVersionDir(project.id, project.activeVersion);
    const filename = decodeURIComponent(String(req.query.filename || 'file.bin'));
    const mimeType = typeof req.headers['content-type'] === 'string' ? req.headers['content-type'].split(';')[0] : undefined;
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const file = saveProjectUpload({
      versionDir: verDir,
      projectId: project.id,
      version: project.activeVersion,
      filename,
      buffer: buf,
      mimeType,
    });
    const files = listProjectUploads(verDir, project.id, project.activeVersion);
    project.uploadedFiles = files;
    wsHub.emitProjectsChanged(project.id);
    res.status(201).json({ ok: true, file, files });
  })
);

app.post(
  '/api/web-studio/projects',
  wrap(async (req, res) => {
    const project = await orchestrator.createProject(CreateProjectInputSchema.parse(req.body));
    wsHub.emitProjectsChanged(project.id);
    res.status(201).json({ ok: true, project, artifacts: orchestrator.getProjectArtifacts(project.id) });
  })
);

app.get('/api/web-studio/projects/:id', (req, res) => {
  const project = orchestrator.getProject(String(req.params.id));
  if (!project) {
    res.status(404).json({ ok: false, error: 'Không tìm thấy dự án.' });
    return;
  }
  const ver = typeof req.query.version === 'string' ? req.query.version : undefined;
  res.json({ ok: true, project, artifacts: orchestrator.getProjectArtifacts(project.id, ver) });
});

app.post(
  '/api/web-studio/projects/:id/gate',
  wrap(async (req, res) => {
    const project = await orchestrator.handleGateDecision(String(req.params.id), GateDecisionInputSchema.parse(req.body));
    wsHub.emitProjectsChanged(project.id);
    res.json({ ok: true, project, artifacts: orchestrator.getProjectArtifacts(project.id) });
  })
);

app.post(
  '/api/web-studio/projects/:id/revise',
  wrap(async (req, res) => {
    const input = ReviseProjectInputSchema.parse(req.body);
    const project = await orchestrator.reviseProject(String(req.params.id), input.instruction, input.forceDepartments);
    wsHub.emitProjectsChanged(project.id);
    res.json({ ok: true, project, artifacts: orchestrator.getProjectArtifacts(project.id) });
  })
);

app.post(
  '/api/web-studio/projects/:id/rollback',
  wrap((req, res) => {
    const input = RollbackInputSchema.parse(req.body);
    const project = orchestrator.rollbackProject(String(req.params.id), input.version);
    wsHub.emitProjectsChanged(project.id);
    res.json({ ok: true, project, artifacts: orchestrator.getProjectArtifacts(project.id) });
  })
);

app.delete(
  '/api/web-studio/projects/:id',
  wrap((req, res) => {
    const permanent = req.query.permanent === 'true';
    const saveAssetsToLibrary = req.query.saveAssetsToLibrary === 'true' || Boolean(req.body?.saveAssetsToLibrary);
    const id = String(req.params.id);
    const result = orchestrator.deleteProject(id, { permanent, saveAssetsToLibrary });
    wsHub.emitProjectsChanged(id);
    res.json({ ok: true, ...result });
  })
);

app.post(
  '/api/web-studio/projects/:id/restore',
  wrap((req, res) => {
    const project = orchestrator.restoreProject(String(req.params.id));
    wsHub.emitProjectsChanged(project.id);
    res.json({ ok: true, project });
  })
);

app.get(
  '/api/web-studio/projects/:id/export',
  wrap(async (req, res) => {
    const project = orchestrator.getProject(String(req.params.id));
    if (!project) {
      res.status(404).json({ ok: false, error: 'Không tìm thấy dự án.' });
      return;
    }
    const ver = typeof req.query.version === 'string' ? req.query.version : project.activeVersion;
    const dir = orchestrator.getVersionDir(project.id, ver);
    if (!fs.existsSync(path.join(dir, 'dist'))) {
      res.status(400).json({ ok: false, error: 'Chưa có bản build dist/ để xuất ZIP.' });
      return;
    }
    const zipBuf = await exportVersionAsZip(dir);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${project.id}-${ver}.zip"`);
    res.send(zipBuf);
  })
);

app.get('/api/web-studio/company-assets', (_req, res) => {
  res.json({ ok: true, assets: orchestrator.listCompanyAssets() });
});

app.post('/api/web-studio/ws/simulate', (_req, res) => {
  const active = orchestrator.listProjects(false)[0];
  const projectId = active?.id ?? 'demo-web-twin';
  const projectTitle = active?.title ?? 'TT Digital Portal';
  wsHub.runDigitalTwinChoreography(projectId, projectTitle);
  res.json({ ok: true, started: true, projectId, projectTitle });
});

app.get('/api/web-studio/tts/voices', (_req, res) => {
  res.json({
    ok: true,
    defaultVoiceId: DEFAULT_TTS_VOICE_ID,
    voices: TTS_VOICES,
  });
});

const TtsSpeakSchema = z.object({
  text: z.string().trim().min(1).max(450),
  voiceId: z.string().trim().max(64).optional(),
  rate: z.coerce.number().min(0.75).max(1.5).optional(),
});

app.post(
  '/api/web-studio/tts/speak',
  wrap(async (req, res) => {
    const body = TtsSpeakSchema.parse(req.body);
    const result = await synthesizeVietnamese(body.text, body.voiceId, body.rate ?? 1.0);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Cache', result.cacheHit ? 'HIT' : 'MISS');
    res.setHeader('X-TTS-Voice', result.voice.id);
    res.setHeader('X-TTS-Engine', result.engine);
    res.send(result.buffer);
  })
);

app.get(
  '/api/web-studio/tts/speak',
  wrap(async (req, res) => {
    const body = TtsSpeakSchema.parse({
      text: req.query.text,
      voiceId: req.query.voiceId,
      rate: req.query.rate,
    });
    const result = await synthesizeVietnamese(body.text, body.voiceId, body.rate ?? 1.0);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Cache', result.cacheHit ? 'HIT' : 'MISS');
    res.setHeader('X-TTS-Voice', result.voice.id);
    res.setHeader('X-TTS-Engine', result.engine);
    res.send(result.buffer);
  })
);

app.get('/api/web-studio/payroll', (_req, res) => {
  res.json({ ok: true, payroll: getPayrollState() });
});

app.post(
  '/api/web-studio/payroll/pay',
  wrap((req, res) => {
    const body = z
      .object({
        department: DepartmentIdSchema.optional(),
        payAll: z.boolean().optional(),
        bonusVnd: z.coerce.number().min(0).max(200_000_000).optional(),
        note: z.string().trim().max(120).optional(),
      })
      .parse(req.body);
    const { state, entry } = paySalary(body);
    wsHub.broadcastPayrollPaid({
      departments: entry.departments,
      employeeNames: entry.employeeNames,
      baseTotalVnd: entry.baseTotalVnd,
      bonusTotalVnd: entry.bonusTotalVnd,
      totalVnd: entry.totalVnd,
      note: entry.note,
      timestamp: entry.timestamp,
    });
    res.json({ ok: true, payroll: state, entry });
  })
);

app.post(
  '/api/web-studio/payroll/topup',
  wrap((req, res) => {
    const body = z.object({ amountVnd: z.coerce.number().min(1_000_000).max(5_000_000_000).default(200_000_000) }).parse(req.body ?? {});
    const state = topUpTreasury(body.amountVnd);
    res.json({ ok: true, payroll: state });
  })
);

app.post('/api/web-studio/payroll/reset-cycle', (_req, res) => {
  const state = resetPayrollCycle();
  res.json({ ok: true, payroll: state });
});

interface ViteLikeServer {
  middlewares: express.RequestHandler;
  close: () => Promise<void>;
}

async function bootstrap() {
  let viteServer: ViteLikeServer | null = null;

  if (!IS_PROD) {
    // Load root Vite dynamically so server/web-studio typechecks without duplicating Vite deps
    const dynamicImport = new Function('specifier', 'return import(specifier)') as (
      specifier: string
    ) => Promise<{ createServer: (opts: Record<string, unknown>) => Promise<ViteLikeServer> }>;
    const viteEntryUrl = path.join(REPO_ROOT, 'node_modules', 'vite', 'dist', 'node', 'index.js');
    const viteMod = await dynamicImport(
      viteEntryUrl.startsWith('/') ? `file://${viteEntryUrl}` : `file:///${viteEntryUrl.replace(/\\/g, '/')}`
    );
    viteServer = await viteMod.createServer({
      root: REPO_ROOT,
      configFile: path.join(REPO_ROOT, 'vite.config.ts'),
      server: {
        middlewareMode: true,
        hmr: { server },
      },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.join(REPO_ROOT, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/web-studio-builds/')) {
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, HOST, () => {
    console.log(`[TT GROUP Unified Server] HTTP + Web + API + WS listening on http://${HOST}:${PORT}`);
    console.log(`[TT GROUP Unified Server] Mode: ${IS_PROD ? 'production' : 'development (Vite middleware)'}`);
    console.log(`[TT GROUP Unified Server] WebSocket path: ws://${HOST}:${PORT}/ws/web-studio`);
    zaloSecretary.startPolling();
    void warmUpCommonPhrases();
  });

  const shutdown = () => {
    zaloSecretary.stopPolling();
    closeTtsClients();
    wsHub.close();
    void Promise.resolve(viteServer?.close()).finally(() => {
      server.close(() => process.exit(0));
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((err) => {
  console.error('[TT GROUP Unified Server] Fatal startup error:', err);
  process.exit(1);
});
