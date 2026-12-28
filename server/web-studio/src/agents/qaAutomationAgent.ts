import { runPlaywrightWebQa } from '../tools/playwrightWebQa.js';
import type { QaReport } from '../types/schemas.js';

export async function runQaAutomationAgent(params: {
  versionDir: string;
  previewUrl: string;
  iteration: number;
}): Promise<{ report: QaReport; promptTokens: number; completionTokens: number; costUsd: number }> {
  const report = await runPlaywrightWebQa({
    url: params.previewUrl,
    versionDir: params.versionDir,
    iteration: params.iteration,
  });
  return { report, promptTokens: 160, completionTokens: 120, costUsd: 0 };
}
