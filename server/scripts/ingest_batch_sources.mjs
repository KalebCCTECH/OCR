import fetch from 'node-fetch';
import { MongoClient } from 'mongodb';
import { franc } from 'franc-min';

const SOURCES = [
  {
    url: 'https://www.gutenberg.org/files/1342/1342-0.txt',
    type: 'book',
  },
  {
    url: 'https://www.gutenberg.org/files/11/11-0.txt', // Alice in Wonderland
    type: 'book',
  },
  {
    url: 'https://www.gutenberg.org/files/98/98-0.txt', // A Tale of Two Cities
    type: 'book',
  },
];

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

async function ingestSources(sources) {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    const collection = db.collection('character_sets');
    for (const source of sources) {
      try {
        console.log(`Fetching: ${source.url}`);
        const response = await fetch(source.url);
        if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);
        const text = await response.text();
        const uniqueChars = Array.from(new Set(text)).sort().join('');
        const lang = franc(text.slice(0, 10000)); // Use first 10k chars for detection
        const doc = {
          source: source.url,
          uniqueChars,
          language: lang,
          type: source.type,
          date: new Date(),
        };
        const result = await collection.insertOne(doc);
        console.log(`Inserted: ${source.url} (lang: ${lang}, chars: ${uniqueChars.length}, _id: ${result.insertedId})`);
      } catch (err) {
        console.error(`Error processing ${source.url}:`, err);
      }
    }
  } catch (err) {
    console.error('DB connection error:', err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

ingestSources(SOURCES).then(() => {
  console.log('Batch ingestion complete.');
}); 