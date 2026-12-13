import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const VIDEO_TMP_DIR = path.join(ROOT, '.demo-tmp');
const OUTPUT_DIR = path.join(ROOT, 'public', 'demo');
const OUTPUT_VIDEO = path.join(OUTPUT_DIR, 'motivex-demo.webm');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(300);
  }
  throw new Error('Server did not become ready in time.');
}

async function showChapter(page, badge, title, subtitle) {
  await page.evaluate(
    ({ badge, title, subtitle }) => {
      let el = document.getElementById('motivex-demo-banner');
      if (!el) {
        el = document.createElement('div');
        el.id = 'motivex-demo-banner';
        Object.assign(el.style, {
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: '9999',
          background: '#ffffff',
          border: '1px solid #d1d5db',
          boxShadow: '0 10px 28px rgba(17, 24, 39, 0.12)',
          borderRadius: '10px',
          padding: '10px 18px',
          color: '#111827',
          fontFamily: 'Inter, system-ui, sans-serif',
          maxWidth: '640px',
          textAlign: 'center',
          pointerEvents: 'none',
          transition: 'opacity 0.2s ease',
        });
        document.body.appendChild(el);
      }
      el.innerHTML = `
        <div style="font-size:10px;letter-spacing:0.08em;text-transform:uppercase;color:#64748b;font-weight:600;margin-bottom:3px;">${badge}</div>
        <div style="font-size:14px;font-weight:700;color:#111827;margin-bottom:2px;">${title}</div>
        <div style="font-size:12px;color:#64748b;">${subtitle}</div>
      `;
      el.style.opacity = '1';
    },
    { badge, title, subtitle }
  );
}

async function selectEvidenceByTitle(page, evidenceTitle) {
  await page.locator('#ev-select').click();
  await sleep(250);
  await page.getByRole('option', { name: new RegExp(evidenceTitle, 'i') }).click();
  await sleep(300);
}

async function sendQuestion(page, text, evidenceTitle = '') {
  if (evidenceTitle) {
    await selectEvidenceByTitle(page, evidenceTitle);
  }
  const textarea = page.locator('textarea').first();
  await textarea.click();
  await textarea.fill(text);
  await sleep(400);
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await sleep(950);
}

async function run() {
  fs.rmSync(VIDEO_TMP_DIR, { recursive: true, force: true });
  fs.mkdirSync(VIDEO_TMP_DIR, { recursive: true });
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const serverProc = spawn(
    process.execPath,
    ['./node_modules/tsx/dist/cli.mjs', 'src/server/index.ts'],
    { cwd: ROOT, stdio: 'ignore' }
  );

  let browser;
  try {
    const baseUrl = 'http://localhost:3001';
    await waitForServer(baseUrl);

    const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    browser = await chromium.launch({
      executablePath: fs.existsSync(chromePath) ? chromePath : undefined,
      headless: true,
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: {
        dir: VIDEO_TMP_DIR,
        size: { width: 1280, height: 720 },
      },
    });

    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await sleep(1000);

    // Chapter 1: Roster Overview
    await showChapter(
      page,
      'Chapter 1 • Six Human Archetypes',
      'MotiveX: The Last Toast at Ravenswood',
      'Every suspect has a distinct voice, secret, and psychological state.'
    );
    await sleep(2200);

    // Chapter 2: Nervous Suspect (Toby Lin)
    await showChapter(
      page,
      'Chapter 2 • Pressure & Slip-Ups',
      'Toby Lin (The Nervous Suspect)',
      'Suspicious questioning spikes Stress and triggers accidental clues.'
    );
    await sendQuestion(
      page,
      'Why were you near the east wing and conservatory around 10:25 PM?'
    );
    await sleep(1000);
    await sendQuestion(
      page,
      'Your story sounds suspicious. Who else did you see in the conservatory corridor?'
    );
    await sleep(1600);

    // Chapter 3: Innocent but Secretive Suspect (Elena Rostova)
    await page.getByRole('button', { name: /Elena Rostova/i }).click();
    await sleep(600);
    await showChapter(
      page,
      'Chapter 3 • Empathy Unlocks Hidden Truth',
      'Elena Rostova (Innocent but Secretive)',
      'Hostility locks her down—patience and empathy reveal eyewitness proof.'
    );
    await sendQuestion(
      page,
      'I know this hurts and I am sorry for your loss. Please take your time—I am not accusing you.',
      'Damp Garden Mud'
    );
    await sleep(800);
    await sendQuestion(
      page,
      'I believe you are innocent and want to protect your privacy. Between us, what happened outside?'
    );
    await sleep(800);
    await sendQuestion(
      page,
      'Please trust me—did you see anyone through the study window at 10:55 PM?'
    );
    await sleep(1600);

    // Chapter 4: Manipulative Suspect (Marcus Sterling) -> Unlock Ethics Complaint
    await page.getByRole('button', { name: /Marcus Sterling/i }).click();
    await sleep(600);
    await showChapter(
      page,
      'Chapter 4 • Following the Motive Trail',
      'Marcus Sterling (The Manipulative Suspect)',
      'Polite persistence uncovers Julian’s drafted Medical Ethics Complaint.'
    );
    await sendQuestion(
      page,
      'Thank you for helping me understand the context. Who else faced serious ruin from Julian?'
    );
    await sendQuestion(
      page,
      'Please help me see the full picture about Dr. Clara Thorne and Julian.'
    );
    await sendQuestion(
      page,
      'I appreciate your candor. What compliance memo did Julian ask you to prepare regarding Clara?'
    );
    await sleep(1400);

    // Chapter 5: Intelligent Murderer (Dr. Clara Thorne)
    await page.getByRole('button', { name: /Dr\. Clara Thorne/i }).click();
    await sleep(600);
    await showChapter(
      page,
      'Chapter 5 • Cornering the Intelligent Murderer',
      'Dr. Clara Thorne stays calm until confronted with undeniable proof',
      'Toxicology + Ethics Motive + Elena’s Velvet Cuff Sighting shatters her alibi.'
    );
    await sendQuestion(
      page,
      'Look at the forensic toxicology report—aconite poisoning between 10:55 and 11:05 PM.',
      'Forensic Toxicology'
    );
    await sleep(800);
    await sendQuestion(
      page,
      'Julian was filing this medical ethics complaint against you at 8:00 AM.',
      'Draft Medical Ethics Complaint'
    );
    await sleep(800);
    await sendQuestion(
      page,
      'Elena saw your emerald velvet sleeve with silver cuff clasps pouring into his decanter at 10:55 PM. Drop the act!',
      'Elena’s Window Testimony'
    );
    await sleep(2000);

    // Chapter 6: Live AI Prompt Inspector
    await showChapter(
      page,
      'Chapter 6 • Personality-Based AI Prompt Engine',
      'Live System Prompt, Emotional Telemetry & Memory Highlights',
      'Inspect the real-time prompt built from Clara’s state and case truth.'
    );
    await page.getByRole('button', { name: /AI Prompt/i }).click();
    await sleep(1900);
    await page.getByRole('button', { name: 'Close' }).click();
    await sleep(500);

    // Chapter 7: Final Accusation & Grade S Verdict
    await showChapter(
      page,
      'Chapter 7 • Case Closed',
      'Issuing the Arrest Warrant',
      'Logic, tone control, and evidence synthesis solve the mystery.'
    );
    await page.getByRole('button', { name: /Accuse Culprit/i }).click();
    await sleep(500);
    await page.locator('#accuse-select').click();
    await sleep(250);
    await page.getByRole('option', { name: /Dr\. Clara Thorne/i }).click();
    await sleep(300);
    await page
      .locator('#accuse-reason')
      .fill(
        'Dr. Clara Thorne harvested aconite at 10:25 PM, poisoned Julian’s whiskey at 10:52 PM, and reset the clock to 10:40 PM to stop the 8:00 AM ethics filing.'
      );
    await sleep(600);
    await page.getByRole('button', { name: /Issue Arrest Warrant/i }).click();
    await sleep(2600);

    const video = page.video();
    await context.close();
    const recordedPath = await video.path();
    fs.copyFileSync(recordedPath, OUTPUT_VIDEO);
    console.log(`Recorded demo video to ${OUTPUT_VIDEO}`);
  } finally {
    if (browser) await browser.close();
    serverProc.kill();
    fs.rmSync(VIDEO_TMP_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
