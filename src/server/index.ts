import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { InterrogateRequest } from '../shared/types.js';
import {
  createSession,
  getOrCreateSession,
  getSessionSnapshot,
  inspectSuspectPrompt,
  processAccusation,
  processInterrogation,
} from './sessionStore.js';

function loadDotEnv(): void {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const app = express();
const port = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    engineMode: process.env.GEMINI_API_KEY?.trim()
      ? 'gemini'
      : 'local-simulation',
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
  });
});

app.post('/api/session', (req, res) => {
  const forceNew = Boolean(req.body?.forceNew);
  const session = forceNew
    ? createSession()
    : getOrCreateSession(req.body?.sessionId);
  res.json(getSessionSnapshot(session));
});

app.get('/api/session/:sessionId', (req, res) => {
  const session = getOrCreateSession(req.params.sessionId);
  res.json(getSessionSnapshot(session));
});

app.post('/api/interrogate', async (req, res) => {
  try {
    const body = req.body as Partial<InterrogateRequest>;
    if (!body.sessionId || !body.suspectId || !body.message?.trim()) {
      res.status(400).json({
        error: 'sessionId, suspectId, and non-empty message are required.',
      });
      return;
    }

    const result = await processInterrogation({
      sessionId: body.sessionId,
      suspectId: body.suspectId,
      message: body.message,
      evidenceId: body.evidenceId,
      reopenApproach: body.reopenApproach,
    });
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Interrogation failed.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/accuse', (req, res) => {
  try {
    const { sessionId, suspectId, reasoning } = req.body as {
      sessionId?: string;
      suspectId?: string;
      reasoning?: string;
    };
    if (!sessionId || !suspectId) {
      res
        .status(400)
        .json({ error: 'sessionId and suspectId are required.' });
      return;
    }
    const result = processAccusation(
      sessionId,
      suspectId,
      reasoning?.trim() || 'Based on interrogation behaviour and case evidence.'
    );
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Accusation failed.';
    res.status(400).json({ error: message });
  }
});

app.get('/api/session/:sessionId/prompt/:suspectId', (req, res) => {
  try {
    const data = inspectSuspectPrompt(req.params.sessionId, req.params.suspectId);
    res.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lookup failed.';
    res.status(404).json({ error: message });
  }
});

// Serve built client assets when running in production
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(port, () => {
  const mode = process.env.GEMINI_API_KEY?.trim()
    ? `Gemini (${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})`
    : 'Local Simulation Mode (set GEMINI_API_KEY in .env for live Gemini)';
  console.log(`MotiveX API listening on http://localhost:${port} [${mode}]`);
});
