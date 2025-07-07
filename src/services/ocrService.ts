import { createWorker } from 'tesseract.js';
import { OCRResult, OCRProgress, OCRSettings } from '../types/ocr';

class OCRService {
  private worker: any = null;
  private isInitialized = false;

  async initialize(language: string = 'eng'): Promise<void> {
    if (this.isInitialized && this.worker) {
      return;
    }

    this.worker = await createWorker(language);
    this.isInitialized = true;
  }

  // async processImage(
  //   imageFile: File,
  //   settings: OCRSettings,
  //   onProgress?: (progress: OCRProgress) => void
  // ): Promise<OCRResult> {
  //   if (!this.isInitialized) {
  //     await this.initialize(settings.language);
  //   }
  //
  //   if (this.worker.options.langPath !== settings.language) {
  //     await this.worker.reinitialize(settings.language);
  //   }
  //
  //   const { data } = await this.worker.recognize(imageFile, {
  //     logger: (m: any) => {
  //       if (onProgress) {
  //         onProgress({
  //           status: m.status,
  //           progress: m.progress || 0
  //         });
  //       }
  //     }
  //   });
  //
  //   return {
  //     id: crypto.randomUUID(),
  //     text: data.text,
  //     confidence: data.confidence,
  //     language: settings.language,
  //     timestamp: new Date(),
  //     fileName: imageFile.name,
  //     fileSize: imageFile.size
  //   };
  // }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
      this.isInitialized = false;
    }
  }

  formatOutput(result: OCRResult, settings: OCRSettings): string {
    switch (settings.outputFormat) {
      case 'json':
        return JSON.stringify(result, null, 2);
      case 'csv':
        return `"${result.fileName}","${result.text.replace(/"/g, '""')}","${result.confidence}","${result.language}","${result.timestamp.toISOString()}"`;
      default:
        return result.text;
    }
  }
}

export const ocrService = new OCRService();