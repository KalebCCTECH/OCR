import fetch from 'node-fetch';
import { MongoClient } from 'mongodb';

// Configurable variables
const GUTENBERG_URL = 'https://www.gutenberg.org/files/1342/1342-0.txt'; // Pride and Prejudice
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

async function ingestText(url) {
  try {
    console.log(`Fetching text from: ${url}`);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`);
    const text = await response.text();

    // Extract unique characters
    const uniqueChars = Array.from(new Set(text)).sort().join('');
    console.log(`Extracted ${uniqueChars.length} unique characters.`);

    // Store in DB
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    const db = client.db(DB_NAME);
    const result = await db.collection('character_sets').insertOne({
      source: url,
      uniqueChars,
      date: new Date(),
    });
    await client.close();
    console.log(`Inserted document with _id: ${result.insertedId}`);
  } catch (err) {
    console.error('Error during ingestion:', err);
    process.exit(1);
  }
}

ingestText(GUTENBERG_URL).then(() => {
  console.log('Ingestion complete.');
}); 