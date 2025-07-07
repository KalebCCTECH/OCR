export interface OCRResult {
  id: string;
  text: string;
  confidence: number;
  language: string;
  timestamp: Date;
  fileName: string;
  fileSize: number;
}

export interface OCRProgress {
  status: string;
  progress: number;
}

export interface OCRSettings {
  language: string;
  outputFormat: 'text' | 'json' | 'csv';
  includeConfidence: boolean;
  preserveFormatting: boolean;
  // Advanced options
  psm?: number; // Page Segmentation Mode
  oem?: number; // OCR Engine Mode
  whitelist?: string; // Restrict recognized characters
  threshold?: number; // Preprocessing threshold (0-255)
  blur?: number; // Preprocessing blur (sigma)
  sharpen?: number; // Preprocessing sharpen (amount)
}

export interface APIResponse {
  success: boolean;
  data?: any;
  error?: string;
  message?: string;
}

export interface MRZResult {
  fields?: Record<string, any>;
  valid?: boolean;
  format?: string;
  raw?: string;
  [key: string]: any;
}