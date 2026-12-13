import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

const ROOT = process.cwd();
const FFMPEG = ffmpegPath;
const SOURCE_VIDEO = path.join(ROOT, 'public', 'demo', 'motivex-demo.webm');
const TMP_DIR = path.join(ROOT, '.audio-tmp');

const CHAPTERS = [
  {
    id: 'ch1',
    targetMs: 500,
    en: 'Welcome to MotiveX: The Last Toast at Ravenswood. Six suspects stand before you, each with a unique AI personality, voice, and secret.',
    hi: 'मोटिव-एक्स में आपका स्वागत है। यहाँ छह संदिग्ध हैं, और हर किरदार का अपना अलग एआई व्यक्तित्व, बोलने का अंदाज़ और एक छिपा हुआ राज़ है।',
  },
  {
    id: 'ch2',
    targetMs: 4200,
    en: 'First, suspicious questioning makes Toby Lin nervous, spiking his stress until he accidentally slips up about Dr. Thorne near the conservatory.',
    hi: 'सबसे पहले, सख्त सवाल पूछने पर टोबी लिन घबरा जाता है, उसका तनाव बढ़ता है, और वह गलती से डॉक्टर क्लारा को कंजर्वेटरी के पास देखने की बात उगल देता है।',
  },
  {
    id: 'ch3',
    targetMs: 10200,
    en: 'Next, Elena Rostova shuts down under hostility, but treating her with empathy builds trust and unlocks her decisive window eyewitness testimony.',
    hi: 'इसके बाद, एलेना रोस्तोवा सख्ती से चुप हो जाती है, लेकिन सहानुभूति और भरोसे से बात करने पर वह खिड़की से देखी गई असली गवाही बता देती है।',
  },
  {
    id: 'ch4',
    targetMs: 18500,
    en: 'With manipulative attorney Marcus Sterling, polite persistence uncovers the medical ethics complaint Julian was about to file.',
    hi: 'चालाक वकील मार्कस स्टर्लिंग से विनम्र और लगातार पूछताछ करने पर डॉक्टर क्लारा के खिलाफ तैयार की गई मेडिकल एथिक्स शिकायत सामने आती है।',
  },
  {
    id: 'ch5',
    targetMs: 25800,
    en: 'Now, Dr. Clara Thorne stays calm until confronted with toxicology, ethics motive, and Elena’s velvet-cuff sighting—forcing her confession.',
    hi: 'डॉक्टर क्लारा थॉर्न पहले बिल्कुल शांत रहती हैं, लेकिन टॉक्सिकोलॉजी रिपोर्ट, एथिक्स शिकायत और एलेना की गवाही सामने आते ही वह अपना जुर्म कबूल कर लेती हैं।',
  },
  {
    id: 'ch6',
    targetMs: 34200,
    en: 'You can inspect the live AI prompt anytime to see emotional telemetry, knowledge boundaries, and conversation memory.',
    hi: 'आप किसी भी समय लाइव एआई प्रॉम्प्ट खोलकर किरदार की भावनाएँ, मेमोरी और जानकारी की सीमाएँ देख सकते हैं।',
  },
  {
    id: 'ch7',
    targetMs: 37200,
    en: 'Finally, issue the arrest warrant for Dr. Clara Thorne to close the case with a Grade S verdict.',
    hi: 'अंत में, डॉक्टर क्लारा थॉर्न के खिलाफ अरेस्ट वारंट जारी करके आप इस मर्डर मिस्ट्री को ग्रेड एस के साथ हल कर लेते हैं।',
  },
];

function getDurationMs(filePath) {
  try {
    execFileSync(FFMPEG, ['-i', filePath], { encoding: 'utf8', stdio: 'pipe' });
  } catch (err) {
    const stderr = String(err.stderr || '');
    const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    if (match) {
      const hrs = Number(match[1]);
      const mins = Number(match[2]);
      const secs = Number(match[3]);
      return Math.round((hrs * 3600 + mins * 60 + secs) * 1000);
    }
  }
  return 4000;
}

function formatVttTime(ms) {
  const totalSecs = Math.max(0, ms) / 1000;
  const hrs = String(Math.floor(totalSecs / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
  const secs = (totalSecs % 60).toFixed(3).padStart(6, '0');
  return `${hrs}:${mins}:${secs}`;
}

async function synthesizeClip(voiceName, text, outDir, fileName) {
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const clipSubDir = path.join(outDir, fileName);
  fs.mkdirSync(clipSubDir, { recursive: true });
  const { audioFilePath } = await tts.toFile(clipSubDir, text, {
    rate: '+8%',
  });
  const finalPath = path.join(outDir, `${fileName}.mp3`);
  fs.copyFileSync(audioFilePath, finalPath);
  tts.close();
  return finalPath;
}

async function buildLanguageTrack({
  lang,
  voiceName,
  videoDurationMs,
  silentVideoPath,
  outputVideoPath,
  outputVttPath,
}) {
  const langDir = path.join(TMP_DIR, lang);
  fs.mkdirSync(langDir, { recursive: true });

  const clips = [];
  let cursorMs = 0;

  for (const ch of CHAPTERS) {
    const text = ch[lang];
    const clipPath = await synthesizeClip(voiceName, text, langDir, ch.id);
    const durMs = getDurationMs(clipPath);
    const startMs = Math.max(ch.targetMs, cursorMs + 180);
    clips.push({
      id: ch.id,
      text,
      clipPath,
      durMs,
      startMs,
    });
    cursorMs = startMs + durMs;
  }

  // If total narration runs past videoDurationMs - 300ms, compress gaps proportionally
  const lastEnd = clips[clips.length - 1].startMs + clips[clips.length - 1].durMs;
  const maxAllowedMs = videoDurationMs - 250;
  let tempoFactor = 1.0;

  if (lastEnd > maxAllowedMs) {
    // Recalculate tightly packed start times first
    let packedCursor = 250;
    for (const c of clips) {
      c.startMs = packedCursor;
      packedCursor += c.durMs + 120;
    }
    const packedTotal = packedCursor;
    if (packedTotal > maxAllowedMs) {
      tempoFactor = Math.min(1.32, packedTotal / maxAllowedMs);
      let scaledCursor = 200;
      for (const c of clips) {
        c.startMs = Math.round(scaledCursor);
        c.durMs = Math.round(c.durMs / tempoFactor);
        scaledCursor += c.durMs + 100;
      }
    }
  }

  // Build ffmpeg filter_complex with atempo (if needed) + adelay + amix
  const inputArgs = ['-i', silentVideoPath];
  const filterParts = [];
  const mixInputs = [];

  clips.forEach((c, idx) => {
    inputArgs.push('-i', c.clipPath);
    const inputIdx = idx + 1;
    const label = `a${idx}`;
    const tempoChain =
      tempoFactor > 1.01 ? `atempo=${tempoFactor.toFixed(3)},` : '';
    filterParts.push(
      `[${inputIdx}:a]${tempoChain}adelay=${c.startMs}|${c.startMs}[${label}]`
    );
    mixInputs.push(`[${label}]`);
  });

  filterParts.push(
    `${mixInputs.join('')}amix=inputs=${clips.length}:duration=longest:normalize=0,volume=1.15[aout]`
  );

  execFileSync(
    FFMPEG,
    [
      '-y',
      ...inputArgs,
      '-filter_complex',
      filterParts.join(';'),
      '-map',
      '0:v',
      '-map',
      '[aout]',
      '-c:v',
      'copy',
      '-c:a',
      'libopus',
      '-b:a',
      '96k',
      '-t',
      (videoDurationMs / 1000).toFixed(2),
      outputVideoPath,
    ],
    { stdio: 'pipe' }
  );

  // Write WebVTT captions matching exact audio timings
  const vttLines = ['WEBVTT', ''];
  clips.forEach((c, idx) => {
    const endMs = Math.min(videoDurationMs, c.startMs + c.durMs);
    vttLines.push(String(idx + 1));
    vttLines.push(`${formatVttTime(c.startMs)} --> ${formatVttTime(endMs)}`);
    vttLines.push(c.text);
    vttLines.push('');
  });
  fs.writeFileSync(outputVttPath, vttLines.join('\n'), 'utf8');

  console.log(
    `Generated ${lang} audio video (${clips.length} clips, tempo=${tempoFactor.toFixed(
      2
    )}x) -> ${outputVideoPath}`
  );
}

async function main() {
  if (!fs.existsSync(FFMPEG)) {
    throw new Error(`FFmpeg not found at ${FFMPEG}`);
  }
  if (!fs.existsSync(SOURCE_VIDEO)) {
    throw new Error(`Source video not found at ${SOURCE_VIDEO}`);
  }

  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  // Strip any existing audio into a clean silent base copy first
  const silentBase = path.join(TMP_DIR, 'silent-base.webm');
  execFileSync(
    FFMPEG,
    ['-y', '-i', SOURCE_VIDEO, '-an', '-c:v', 'copy', silentBase],
    { stdio: 'pipe' }
  );
  const videoDurationMs = getDurationMs(silentBase);

  const enVideo = path.join(ROOT, 'public', 'demo', 'motivex-demo-en.webm');
  const hiVideo = path.join(ROOT, 'public', 'demo', 'motivex-demo-hi.webm');
  const enVtt = path.join(ROOT, 'public', 'demo', 'motivex-en.vtt');
  const hiVtt = path.join(ROOT, 'public', 'demo', 'motivex-hi.vtt');

  await buildLanguageTrack({
    lang: 'en',
    voiceName: 'en-US-AndrewNeural',
    videoDurationMs,
    silentVideoPath: silentBase,
    outputVideoPath: enVideo,
    outputVttPath: enVtt,
  });

  await buildLanguageTrack({
    lang: 'hi',
    voiceName: 'hi-IN-MadhurNeural',
    videoDurationMs,
    silentVideoPath: silentBase,
    outputVideoPath: hiVideo,
    outputVttPath: hiVtt,
  });

  // Update default motivex-demo.webm with English audio track as well
  fs.copyFileSync(enVideo, SOURCE_VIDEO);
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
