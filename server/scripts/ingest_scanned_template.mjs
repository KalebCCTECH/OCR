import Tesseract from 'tesseract.js';
import { MongoClient } from 'mongodb';
import fs from 'fs';

// TODO: Set the path to your scanned image file
const IMAGE_PATH = './uploads/sample_passport_scan.png';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

async function ingestScanned(imagePath) {
  try {
    if (!fs.existsSync(imagePath)) {
      console.error('Image file not found:', imagePath);
      return;
    }
    const { data: { text } } = await Tesseract.recognize(imagePath, 'eng');
    const uniqueChars = Array.from(new Set(text)).sort().join('');
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(DB_NAME);
    const result = await db.collection('character_sets').insertOne({
      source: imagePath,
      uniqueChars,
      type: 'scanned',
      date: new Date(),
    });
    await client.close();
    console.log(`Inserted scanned character set from ${imagePath} (_id: ${result.insertedId})`);
    return uniqueChars;
  } catch (err) {
    console.error('Error ingesting scanned document:', err);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ingestScanned(IMAGE_PATH).then((uniqueChars) => {
    if (uniqueChars) {
      console.log('Unique characters:', uniqueChars);
    } else {
      console.warn('No unique characters found after ingestion');
      process.exit(1);
    }
  });
} 