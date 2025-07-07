import { MongoClient } from 'mongodb';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'ocr';

export async function getRelevantCharacterSet(language = 'eng', type = 'book') {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const db = client.db(DB_NAME);
    const query = { language, type };
    const doc = await db.collection('character_sets').findOne(query, { sort: { date: -1 } });
    if (doc && doc.uniqueChars) {
      console.log(`[CharSet] Using DB set for language=${language}, type=${type}, chars=${doc.uniqueChars.length}`);
      return doc.uniqueChars;
    }
    // fallback: try by language only
    const fallback = await db.collection('character_sets').findOne({ language }, { sort: { date: -1 } });
    if (fallback && fallback.uniqueChars) {
      console.log(`[CharSet] Using fallback DB set for language=${language}, chars=${fallback.uniqueChars.length}`);
      return fallback.uniqueChars;
    }
    // fallback: try by type only
    const fallbackType = await db.collection('character_sets').findOne({ type }, { sort: { date: -1 } });
    if (fallbackType && fallbackType.uniqueChars) {
      console.log(`[CharSet] Using fallback DB set for type=${type}, chars=${fallbackType.uniqueChars.length}`);
      return fallbackType.uniqueChars;
    }
    // fallback: hardcoded
    if (language === 'eng') {
      console.log('[CharSet] Using hardcoded English charset');
      return 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    }
    console.warn(`[CharSet] No charset found for language=${language}, type=${type}`);
    return null;
  } finally {
    await client.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lang = process.argv[2] || 'eng';
  const type = process.argv[3] || 'book';
  getRelevantCharacterSet(lang, type).then(chars => {
    if (!chars) {
      console.warn(`No character set found for language=${lang}, type=${type}`);
      process.exit(1);
    }
    console.log(`Character set for language=${lang}, type=${type}:\n${chars}`);
  });
} 