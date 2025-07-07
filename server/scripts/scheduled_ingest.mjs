import cron from 'node-cron';
import { exec } from 'child_process';

console.log('Scheduled ingestion service started.');

cron.schedule('0 0 * * *', () => {
  console.log(`[${new Date().toISOString()}] Running batch ingestion...`);
  exec('node server/scripts/ingest_batch_sources.mjs', (error, stdout, stderr) => {
    if (error) {
      console.error(`Ingestion error: ${error.message}`);
      return;
    }
    if (stderr) {
      console.error(`Ingestion stderr: ${stderr}`);
    }
    console.log(`Ingestion output:\n${stdout}`);
    console.log(`[${new Date().toISOString()}] Batch ingestion complete.`);
  });
}); 