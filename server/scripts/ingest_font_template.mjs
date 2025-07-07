import * as fontkit from 'fontkit';
import { MongoClient } from 'mongodb';
import fs from 'fs';

// TODO: Set the path to your font file
const FONT_PATH = './uploads/OCRB.ttf';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

async function ingestFont(fontPath) {
  try {
    if (!fs.existsSync(fontPath)) {
      console.error('Font file not found:', fontPath);
      return;
    }
    const font = fontkit.openSync(fontPath);
    const uniqueChars = Array.from(font.characterSet).map(c => String.fromCharCode(c)).sort().join('');
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(DB_NAME);
    const result = await db.collection('character_sets').insertOne({
      source: fontPath,
      uniqueChars,
      type: 'font',
      date: new Date(),
    });
    await client.close();
    console.log(`Inserted font character set from ${fontPath} (_id: ${result.insertedId})`);
    return uniqueChars;
  } catch (err) {
    console.error('Error ingesting font:', err);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  ingestFont(FONT_PATH).then((uniqueChars) => {
    if (uniqueChars) {
      console.log('Unique characters:', uniqueChars);
    } else {
      console.warn('No unique characters found after ingestion');
      process.exit(1);
    }
  });
} 