import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from './app.js';

const port = Number(process.env.PORT || 3001);

// Serve built client assets when running locally in production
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
