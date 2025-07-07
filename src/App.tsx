import React, { useState, useEffect } from 'react';
import { Scan, Settings, BookOpen, Github, Zap } from 'lucide-react';
import { ImageUploader } from './components/ImageUploader';
import { ProgressBar } from './components/ProgressBar';
import { ResultsPanel } from './components/ResultsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { APIDocumentation } from './components/APIDocumentation';
import { useOCR, OCRMRZResult } from './hooks/useOCR';
import { OCRSettings } from './types/ocr';

function App() {
  const [settings, setSettings] = useState<OCRSettings>({
    language: 'eng',
    outputFormat: 'text',
    includeConfidence: true,
    preserveFormatting: true,
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showAPI, setShowAPI] = useState(false);

  const {
    isProcessing,
    progress,
    results,
    error,
    processImage,
    processFiles,
    cancelProcessing,
    clearResults,
    removeResult,
  } = useOCR();

  const handleImageSelect = async (fileOrFiles: File | File[]) => {
    const files = Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles];
    await processFiles(files, settings);
  };

  useEffect(() => {
    document.title = 'OCR Integration App - Universal Text Extraction';
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg">
                <Scan size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">OCR Integration</h1>
                <p className="text-sm text-gray-500">Universal Text Extraction API</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Zap size={16} className="text-yellow-500" />
                <span>Powered by Tesseract.js</span>
              </div>
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <Github size={20} />
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Upload & Settings */}
          <div className="lg:col-span-1 space-y-6">
            {/* Upload Section */}
            <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <BookOpen size={20} className="text-blue-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-800">Upload Image, PDF, or Batch</h2>
              </div>

              <ImageUploader
                onImageSelect={handleImageSelect}
                disabled={isProcessing}
                multiple={true}
              />

              {isProcessing && (
                <div className="mt-6 space-y-4">
                  <ProgressBar progress={progress} />
                  <button
                    onClick={cancelProcessing}
                    className="w-full px-4 py-2 text-sm font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                  >
                    Cancel Processing
                  </button>
                </div>
              )}

              {error && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}
            </div>

            {/* Settings Panel */}
            <SettingsPanel
              settings={settings}
              onSettingsChange={setSettings}
              isOpen={showSettings}
              onToggle={() => setShowSettings(!showSettings)}
            />

            {/* API Documentation */}
            <APIDocumentation
              isOpen={showAPI}
              onToggle={() => setShowAPI(!showAPI)}
            />
          </div>

          {/* Right Column - Results */}
          <div className="lg:col-span-2">
            <div className="bg-white/80 backdrop-blur-sm border border-gray-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center space-x-3 mb-6">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Settings size={20} className="text-green-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-800">Extraction Results</h2>
              </div>

              <ResultsPanel
                results={results as OCRMRZResult[]}
                settings={settings}
                onRemoveResult={removeResult}
                onClearAll={clearResults}
              />
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center mb-4">
              <Scan size={24} className="text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Multi-Language Support</h3>
            <p className="text-gray-600">Support for 13+ languages including English, Spanish, Chinese, Japanese, and more.</p>
          </div>

          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-r from-green-500 to-teal-600 rounded-xl flex items-center justify-center mb-4">
              <BookOpen size={24} className="text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">RESTful API</h3>
            <p className="text-gray-600">Easy integration with your applications using our comprehensive REST API.</p>
          </div>

          <div className="text-center">
            <div className="mx-auto w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mb-4">
              <Settings size={24} className="text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Flexible Output</h3>
            <p className="text-gray-600">Export results in multiple formats: plain text, JSON, or CSV with confidence scores.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;