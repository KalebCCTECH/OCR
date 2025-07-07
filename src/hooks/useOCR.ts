import { useState, useRef } from 'react';
import { apiService } from '../services/apiService';
import { OCRResult, OCRProgress, OCRSettings } from '../types/ocr';

export interface OCRMRZResult {
  id: string;
  ocr_full: string;
  ocr_crop: string;
  mrz_full: any;
  mrz_crop: any;
  valid_mrz: 'full' | 'crop' | null;
  fileName: string;
  fileSize: number;
  language: string;
  timestamp: Date;
  error?: string;
  upscaleWarning?: string;
  crop_error?: string;
  rawText?: string;
  aiText?: string;
  logs?: string;
  usedCharSet?: string;
  confidence?: number;
  detectedLang?: string;
}

export const useOCR = () => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<OCRProgress>({ status: '', progress: 0 });
  const [results, setResults] = useState<OCRMRZResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Single file processing (legacy)
  const processImage = async (file: File, settings: OCRSettings): Promise<OCRMRZResult | null> => {
    setIsProcessing(true);
    setError(null);
    setProgress({ status: 'Uploading...', progress: 0 });
    try {
      abortControllerRef.current = new AbortController();
      // Always use Gemini for post-processing
      settings.ai = 'gemini';
      if (file.type === 'application/pdf') {
        const response = await apiService.processPdfToText(file, settings);
        if (response.error) {
          setError(response.error);
          return null;
        }
        const result: OCRMRZResult = {
          id: crypto.randomUUID(),
          ocr_full: response.text,
          ocr_crop: '',
          mrz_full: {},
          mrz_crop: {},
          valid_mrz: null,
          fileName: file.name,
          fileSize: file.size,
          language: settings.language,
          timestamp: new Date(),
          rawText: response.text,
          aiText: response.text,
          logs: '',
          usedCharSet: '',
          confidence: 100,
          detectedLang: settings.language,
        };
        setResults(prev => [result, ...prev]);
        setProgress({ status: 'Completed', progress: 100 });
        return result;
      }
      const response = await apiService.processImageOCRMRZ(file, settings);
      if (response.error) {
        setError(response.error);
        return null;
      }
      const result: OCRMRZResult = {
        id: crypto.randomUUID(),
        ocr_full: response.ocr_full,
        ocr_crop: response.ocr_crop,
        mrz_full: response.mrz_full,
        mrz_crop: response.mrz_crop,
        valid_mrz: response.valid_mrz,
        fileName: file.name,
        fileSize: file.size,
        language: settings.language,
        timestamp: new Date(),
        error: response.error,
        upscaleWarning: response.upscaleWarning,
        crop_error: response.crop_error,
        rawText: response.ocr_full,
        aiText: response.ocr_full,
        logs: '',
        usedCharSet: '',
        confidence: 100,
        detectedLang: settings.language,
      };
      setResults(prev => [result, ...prev]);
      setProgress({ status: 'Completed', progress: 100 });
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'OCR processing failed';
      setError(errorMessage);
      return null;
    } finally {
      setIsProcessing(false);
      abortControllerRef.current = null;
    }
  };

  // NEW: Batch/multi-file processing
  const processFiles = async (files: File[], settings: OCRSettings): Promise<OCRMRZResult[] | null> => {
    setIsProcessing(true);
    setError(null);
    setProgress({ status: 'Uploading...', progress: 0 });
    try {
      abortControllerRef.current = new AbortController();
      // Always use Gemini for post-processing
      settings.ai = 'gemini';
      if (files.length === 1) {
        // Single file, use legacy logic
        const result = await processImage(files[0], settings);
        return result ? [result] : null;
      }
      // Batch endpoint
      const response = await apiService.processBatchOCR(files, settings);
      if (response.error || !response.jobId) {
        setError(response.error || 'Batch job failed');
        setIsProcessing(false);
        return null;
      }
      setProgress({ status: 'Processing batch...', progress: 10 });
      // Poll for results
      let pollCount = 0;
      let batchResults: any = null;
      while (pollCount < 60) { // up to 60s
        await new Promise(res => setTimeout(res, 1000));
        const poll = await apiService.pollBatchStatus(response.jobId);
        if (poll.status === 'done' && Array.isArray(poll.results)) {
          batchResults = poll.results;
          break;
        }
        setProgress({ status: `Processing batch... (${pollCount + 1}s)`, progress: 10 + pollCount });
        pollCount++;
      }
      if (!batchResults) {
        setError('Batch processing timed out');
        setIsProcessing(false);
        return null;
      }
      // Map results to OCRMRZResult[]
      const mapped = batchResults.map((r: any, idx: number) => ({
        id: crypto.randomUUID(),
        ocr_full: r.ocr_full || r.text || '',
        ocr_crop: r.ocr_crop || '',
        mrz_full: r.mrz_full || {},
        mrz_crop: r.mrz_crop || {},
        valid_mrz: r.valid_mrz || null,
        fileName: r.fileName || files[idx]?.name || `file${idx+1}`,
        fileSize: files[idx]?.size || 0,
        language: r.detectedLang || settings.language,
        timestamp: new Date(),
        error: r.error,
        upscaleWarning: r.upscaleWarning,
        crop_error: r.crop_error,
        rawText: r.ocr_full || '',
        aiText: r.ocr_full || '',
        logs: r.logs || '',
        usedCharSet: r.usedCharSet || '',
        confidence: r.confidence || 100,
      }));
      setResults(prev => [...mapped, ...prev]);
      setProgress({ status: 'Completed', progress: 100 });
      return mapped;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Batch OCR processing failed';
      setError(errorMessage);
      return null;
    } finally {
      setIsProcessing(false);
      abortControllerRef.current = null;
    }
  };

  const cancelProcessing = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsProcessing(false);
    setProgress({ status: 'Cancelled', progress: 0 });
  };

  const clearResults = () => {
    setResults([]);
    setError(null);
  };

  const removeResult = (id: string) => {
    setResults(prev => prev.filter(result => result.id !== id));
  };

  return {
    isProcessing,
    progress,
    results,
    error,
    processImage,
    processFiles,
    cancelProcessing,
    clearResults,
    removeResult
  };
};