import express from 'express';
import multer from 'multer';
import Tesseract from 'tesseract.js';
import { parse } from 'mrz';
import cors from 'cors';
import fs from 'fs';
import sharp from 'sharp';
import { execFile, execSync } from 'child_process';
import path from 'path';
import nspell from 'nspell';
import { franc } from 'franc-min';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';
import { getRelevantCharacterSet } from './ocr_integration_example.mjs';
import fetch from 'node-fetch';
import dotenv from 'dotenv';
import helmet from 'helmet';
dotenv.config();

const app = express();
const upload = multer({ dest: 'uploads/' });
app.use(cors());

const MIN_WIDTH = 300; // Minimum width for reliable OCR/MRZ
const MIN_HEIGHT = 60; // Minimum height for crop
const MAX_SCALE = 6; // Don't upscale more than 6x

let __dirname = path.dirname(decodeURIComponent(fileURLToPath(import.meta.url)));
if (__dirname[0] === '\\' && __dirname[2] === ':') {
  __dirname = __dirname.slice(1);
}
const popplerBin = path.resolve(__dirname, '../poppler/poppler-24.08.0/Library/bin');

let spell;
const dictModule = await import('dictionary-en');
const dict = dictModule.default;
spell = nspell(dict.aff, dict.dic);

// In-memory job queue for batch/async processing
const jobs = {};

// Add a global flag to force image-based OCR for PDFs
const FORCE_IMAGE_OCR = true; // Set to false to restore normal behavior

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'OCR/MRZ microservice', time: new Date().toISOString() });
});

// Status endpoint
app.get('/api/status', (req, res) => {
  res.json({ jobs: Object.keys(jobs).length, running: Object.values(jobs).filter(j => j.status === 'processing').length });
});

const batchUpload = multer({ dest: 'uploads/' }).array('files', 20);
app.post('/api/batch-ocr', batchUpload, async (req, res) => {
  const jobId = uuidv4();
  jobs[jobId] = { status: 'processing', results: [], submitted: new Date().toISOString() };
  const files = req.files || [];
  const params = req.body || {};
  process.nextTick(async () => {
    for (const file of files) {
      let result = { fileName: file.originalname };
      try {
        if (file.mimetype === 'application/pdf' || file.originalname.endsWith('.pdf')) {
          result = await batchPdfAutoText(file.path, params);
        } else {
          result = await batchImageOcr(file.path, params);
        }
        if (params.ai === 'gemini') {
          try {
            result.processed = await postProcessWithGemini(result.text);
            result.aiModel = 'gemini';
          } catch (e) {
            result.aiError = e.message;
          }
        }
      } catch (err) {
        result.error = err.message;
      }
      jobs[jobId].results.push(result);
    }
    jobs[jobId].status = 'done';
  });
  res.json({ jobId });
});

app.get('/api/batch-status/:jobId', (req, res) => {
  const job = jobs[req.params.jobId];
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

async function batchPdfAutoText(pdfPath, params) {
  return new Promise((resolve) => {
    if (FORCE_IMAGE_OCR) {
      const logs = ['FORCE_IMAGE_OCR is enabled, skipping pdftotext and using image OCR'];
      batchPdfImagesOCR(pdfPath, params, logs).then(resolve);
      return;
    }
    execFile(path.join(popplerBin, 'pdftotext.exe'), [pdfPath, '-'], async (err, stdout, stderr) => {
      let logs = [];
      let detectedLang = params.language || 'eng';
      if (err) {
        logs.push('pdftotext failed, falling back to image OCR');
        const ocrResult = await batchPdfImagesOCR(pdfPath, params, logs);
        resolve(ocrResult);
        return;
      }
      const text = stdout.trim();
      if (!params.language && text) {
        const francLang = franc(text);
        logs.push(`Detected language: ${francLang}`);
        if (francLang !== 'und') detectedLang = francLang;
      }
      if (!text || text.replace(/\s/g, '').length < 10) {
        logs.push('pdftotext output empty, falling back to image OCR');
        const ocrResult = await batchPdfImagesOCR(pdfPath, params, logs);
        resolve(ocrResult);
        return;
      }
      fs.unlinkSync(pdfPath);
      let checked = text;
      if (spell && (detectedLang === 'eng' || detectedLang === 'en')) {
        checked = spellText(text);
        logs.push('Spellcheck applied');
      }
      const post = advancedPostprocessing(checked);
      resolve({ text: checked, method: 'pdftotext', detectedLang, logs, ...post });
    });
  });
}

async function batchPdfImagesOCR(pdfPath, params, logs = []) {
  const outputDir = path.join('uploads', `pdfimages_${Date.now()}`);
  fs.mkdirSync(outputDir, { recursive: true });
  try {
    const pdfimagesExe = path.resolve(popplerBin, 'pdfimages.exe').replace(/\//g, '\\');
    const absPdfPath = path.resolve(pdfPath).replace(/\//g, '\\');
    const absOutputDir = path.resolve(outputDir, 'img').replace(/\//g, '\\');
    console.log('Poppler command:', `"${pdfimagesExe}" -png "${absPdfPath}" "${absOutputDir}"`);
    console.log('pdfimagesExe exists:', fs.existsSync(pdfimagesExe));
    console.log('absPdfPath exists:', fs.existsSync(absPdfPath));
    console.log('absOutputDir (parent) exists:', fs.existsSync(path.dirname(absOutputDir)));
    execSync(`"${pdfimagesExe}" -png "${absPdfPath}" "${absOutputDir}"`);
    const images = fs.readdirSync(outputDir).filter(f => f.endsWith('.png'));
    let results = [];
    let detectedLang = params.language || 'eng';
    for (const img of images) {
      const imgPath = path.join(outputDir, img);
      let image = sharp(imgPath).grayscale().linear(1.2, -20);
      if (params.sharpen) image = image.sharpen(Number(params.sharpen));
      if (params.blur) image = image.blur(Number(params.blur));
      image = image.threshold(Number(params.threshold) || 180);
      await image.toFile(imgPath + '-pre.png');
      // Fetch relevant character set
      const chars = await getRelevantCharacterSet(detectedLang, 'book');
      if (chars) logs.push(`Using character set from DB for language=${detectedLang}, type=book, length=${chars.length}`);
      else logs.push('No character set found in DB, using default or params.whitelist');
      const tesseractOptions = {
        tessedit_pageseg_mode: params.psm || 6,
        tessedit_ocr_engine_mode: params.oem || 1,
        tessedit_char_whitelist: chars || params.whitelist || undefined
      };
      const { data: { text } } = await Tesseract.recognize(imgPath + '-pre.png', detectedLang, tesseractOptions);
      if (!params.language && text) {
        const francLang = franc(text);
        logs.push(`Detected language for image: ${francLang}`);
        if (francLang !== 'und') detectedLang = francLang;
      }
      let checked = text;
      if (spell && (detectedLang === 'eng' || detectedLang === 'en')) {
        checked = spellText(text);
        logs.push('Spellcheck applied');
      }
      results.push(checked);
      fs.unlinkSync(imgPath + '-pre.png');
      logs.push(`OCR result for image: ${text}`);
    }
    fs.rmSync(outputDir, { recursive: true, force: true });
    fs.unlinkSync(pdfPath);
    const joined = results.join('\n\n');
    const post = advancedPostprocessing(joined);
    return { text: joined, method: 'pdfimages+ocr', detectedLang, logs, ...post };
  } catch (err) {
    fs.rmSync(outputDir, { recursive: true, force: true });
    fs.unlinkSync(pdfPath);
    return { error: err.message, logs };
  }
}

async function batchImageOcr(imagePath, params) {
  let logs = [];
  let processedFullPath = imagePath + '-full.png';
  let image = sharp(imagePath).grayscale().linear(1.2, -20);
  if (params.sharpen) image = image.sharpen(Number(params.sharpen));
  if (params.blur) image = image.blur(Number(params.blur));
  image = image.threshold(Number(params.threshold) || 180);
  await image.toFile(processedFullPath);
  // Fetch relevant character set
  const chars = await getRelevantCharacterSet(params.language || 'eng', 'book');
  if (chars) logs.push(`Using character set from DB for language=${params.language || 'eng'}, type=book, length=${chars.length}`);
  else logs.push('No character set found in DB, using default or params.whitelist');
  const tesseractOptions = {
    tessedit_pageseg_mode: params.psm || 6,
    tessedit_ocr_engine_mode: params.oem || 1,
    tessedit_char_whitelist: chars || params.whitelist || undefined
  };
  const { data: { text, confidence } } = await Tesseract.recognize(processedFullPath, params.language || 'eng', tesseractOptions);
  let detectedLang = params.language || 'eng';
  if (!params.language && text) {
    const francLang = franc(text);
    logs.push(`Detected language: ${francLang}`);
    if (francLang !== 'und') detectedLang = francLang;
  }
  let checked = text;
  if (spell && (detectedLang === 'eng' || detectedLang === 'en')) {
    checked = spellText(text);
    logs.push('Spellcheck applied');
  }
  fs.unlinkSync(imagePath);
  if (fs.existsSync(processedFullPath)) fs.unlinkSync(processedFullPath);
  const post = advancedPostprocessing(checked);
  logs.push(`OCR result: ${text}`);
  return { text: checked, confidence, detectedLang, logs, ...post };
}

function advancedPostprocessing(text) {
  const emails = Array.from(text.matchAll(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)).map(m => m[0]);
  const dates = Array.from(text.matchAll(/\b\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}\b/g)).map(m => m[0]);
  const phones = Array.from(text.matchAll(/\b\+?\d{1,3}[\s-]?\(?\d{1,4}\)?[\s-]?\d{1,4}[\s-]?\d{1,9}\b/g)).map(m => m[0]);
  return { emails, dates, phones };
}

function spellText(text) {
  return text.split(/\b/).map(word => {
    if (/^[a-zA-Z]+$/.test(word) && !spell.correct(word)) {
      const suggestions = spell.suggest(word);
      return suggestions[0] || word;
    }
    return word;
  }).join('');
}

async function postProcessWithGemini(ocrText, prompt = 'You are an OCR post-processor. Correct common OCR errors and return the cleaned text.') {
  if (!process.env.GEMINI_API_KEY) throw new Error('Gemini API key not set in .env');
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=' + process.env.GEMINI_API_KEY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: prompt + '\n\n' + ocrText }] }
      ]
    })
  });
  const data = await response.json();
  if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) throw new Error('Invalid response from Gemini API');
  return data.candidates[0].content.parts.map(p => p.text).join('\n');
}

app.post('/api/ocr-mrz', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });
    const image = sharp(file.path).grayscale().linear(1.2, -20).threshold(180);
    await image.toFile(file.path + '-mrz.png');
    const { data: { text } } = await Tesseract.recognize(file.path + '-mrz.png', 'ocrb', { tessedit_pageseg_mode: 6 });
    let mrz = null;
    try {
      mrz = parse(text);
    } catch (e) {}
    fs.unlinkSync(file.path);
    if (fs.existsSync(file.path + '-mrz.png')) fs.unlinkSync(file.path + '-mrz.png');
    res.json({ text, mrz });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/pdf-auto-text', upload.single('pdf'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });
    const params = req.body || {};
    const result = await batchPdfAutoText(file.path, params);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/pdf-to-text', upload.single('pdf'), (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });
  execFile(path.join(popplerBin, 'pdftotext.exe'), [file.path, '-'], (err, stdout, stderr) => {
    if (err) return res.status(500).json({ error: err.message });
    fs.unlinkSync(file.path);
    res.json({ text: stdout.trim() });
  });
});

app.post('/api/pdf-to-images', upload.single('pdf'), (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'No file uploaded' });
  const outputDir = path.join('uploads', `pdfimages_${Date.now()}`);
  fs.mkdirSync(outputDir, { recursive: true });
  execFile(path.join(popplerBin, 'pdfimages.exe'), ['-png', file.path, path.join(outputDir, 'img')], (err, stdout, stderr) => {
    if (err) {
      fs.rmSync(outputDir, { recursive: true, force: true });
      fs.unlinkSync(file.path);
      return res.status(500).json({ error: err.message });
    }
    const images = fs.readdirSync(outputDir).filter(f => f.endsWith('.png'));
    fs.unlinkSync(file.path);
    res.json({ images: images.map(img => path.join(outputDir, img)) });
  });
});

app.post('/api/image-ocr', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });
    const params = req.body || {};
    const result = await batchImageOcr(file.path, params);
    let processedText = result.text;
    if (params.ai === 'gemini') {
      try {
        processedText = await postProcessWithGemini(result.text);
        result.processed = processedText;
        result.aiModel = 'gemini';
      } catch (e) {
        result.aiError = e.message;
      }
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/feedback', async (req, res) => {
  const { text, correction } = req.body;
  if (!text || !correction) return res.status(400).json({ error: 'No text or correction provided' });
  // Log the feedback for future improvement
  console.log('Feedback received:', { text, correction });
  res.json({ status: 'success', message: 'Feedback logged successfully' });
});

const PORT = 3001;
app.listen(PORT, () => console.log(`OCR/MRZ microservice running on port ${PORT}`)); 