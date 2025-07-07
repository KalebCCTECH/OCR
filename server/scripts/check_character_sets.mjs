console.log('DEBUG: Script started');
import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

async function checkCharacterSets() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    const collection = db.collection('character_sets');
    const count = await collection.countDocuments();
    console.log(`Total documents in 'character_sets': ${count}`);
    if (count > 0) {
      const sample = await collection.find().limit(3).toArray();
      console.log('Sample documents:');
      sample.forEach((doc, idx) => {
        console.log(`--- Document ${idx + 1} ---`);
        console.log({
          _id: doc._id,
          source: doc.source,
          uniqueCharsLength: doc.uniqueChars.length,
          date: doc.date,
        });
      });
    }
  } catch (err) {
    console.error('Error checking character_sets:', err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

checkCharacterSets(); 