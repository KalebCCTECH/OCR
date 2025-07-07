import { OCRResult, APIResponse } from '../types/ocr';

class APIService {
  private baseUrl = '/api';

  async processImageAPI(imageFile: File, settings: any): Promise<APIResponse> {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('settings', JSON.stringify(settings));

    try {
      const response = await fetch(`${this.baseUrl}/ocr/process`, {
        method: 'POST',
        body: formData,
      });

      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getHistory(): Promise<APIResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/ocr/history`);
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async exportResults(results: OCRResult[], format: string): Promise<APIResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/ocr/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ results, format }),
      });

      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async processImageOCRMRZ(imageFile: File, settings: any): Promise<any> {
    const formData = new FormData();
    formData.append('image', imageFile);
    Object.entries(settings).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    try {
      const response = await fetch('http://localhost:3001/api/ocr-mrz', {
        method: 'POST',
        body: formData,
      });
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async processPdfToText(pdfFile: File, settings: any): Promise<any> {
    const formData = new FormData();
    formData.append('pdf', pdfFile);
    Object.entries(settings).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    try {
      const response = await fetch('http://localhost:3001/api/pdf-auto-text', {
        method: 'POST',
        body: formData,
      });
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async processBatchOCR(files: File[], settings: any): Promise<any> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files[]', file);
    });
    Object.entries(settings).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });
    try {
      const response = await fetch('http://localhost:3001/api/batch-ocr', {
        method: 'POST',
        body: formData,
      });
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async pollBatchStatus(jobId: string): Promise<any> {
    try {
      const response = await fetch(`http://localhost:3001/api/batch-status/${jobId}`);
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async sendFeedback(feedback: { text: string, correction: string }): Promise<APIResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedback),
      });
      return await response.json();
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

export const apiService = new APIService();