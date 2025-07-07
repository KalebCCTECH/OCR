# Data Ingestion Scripts

## Ingest Project Gutenberg Text

This script downloads a public domain text from Project Gutenberg, extracts unique characters, and stores them in the `character_sets` collection in MongoDB.

### Prerequisites
- Node.js 18+
- MongoDB running locally or accessible via URI

### Install Dependencies
```
npm install node-fetch mongodb
```

### Set Environment Variables (optional)
- `MONGODB_URI` (default: `mongodb://localhost:27017`)
- `DB_NAME` (default: `ocr`)

### Run the Script
```
node --experimental-modules server/scripts/ingest_gutenberg.mjs
```

The script will log the number of unique characters extracted and the MongoDB document ID. 