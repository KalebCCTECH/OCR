import React, { useState } from 'react';
import { Code, Copy, Book, CheckCircle, ExternalLink } from 'lucide-react';

interface APIDocumentationProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const APIDocumentation: React.FC<APIDocumentationProps> = ({ isOpen, onToggle }) => {
  const [copiedEndpoint, setCopiedEndpoint] = useState<string | null>(null);

  const copyToClipboard = async (text: string, endpoint: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedEndpoint(endpoint);
    setTimeout(() => setCopiedEndpoint(null), 2000);
  };

  const codeExamples = {
    curl: `curl -X POST http://localhost:5173/api/ocr/process \\
  -F "image=@/path/to/image.jpg" \\
  -F "settings={\\"language\\":\\"eng\\",\\"outputFormat\\":\\"text\\"}"`,
    
    javascript: `const formData = new FormData();
formData.append('image', imageFile);
formData.append('settings', JSON.stringify({
  language: 'eng',
  outputFormat: 'text',
  includeConfidence: true
}));

const response = await fetch('/api/ocr/process', {
  method: 'POST',
  body: formData
});

const result = await response.json();`,

    python: `import requests

files = {'image': open('image.jpg', 'rb')}
data = {
    'settings': '{"language":"eng","outputFormat":"text"}'
}

response = requests.post(
    'http://localhost:5173/api/ocr/process',
    files=files,
    data=data
)

result = response.json()`,

    curl_mrz: `curl -X POST http://localhost:3001/api/ocr-mrz \
  -F "image=@/path/to/image.jpg" \
  -F "language=eng"`,
    
    javascript_mrz: `const formData = new FormData();
formData.append('image', imageFile);
formData.append('language', 'eng');

const response = await fetch('http://localhost:3001/api/ocr-mrz', {
  method: 'POST',
  body: formData
});

const result = await response.json();`,

    python_mrz: `import requests

files = {'image': open('image.jpg', 'rb')}
data = {'language': 'eng'}

response = requests.post(
    'http://localhost:3001/api/ocr-mrz',
    files=files,
    data=data
)

result = response.json()`
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-200 flex items-center justify-center space-x-2"
      >
        <Book size={20} />
        <span>View API Documentation</span>
      </button>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-200"
        onClick={onToggle}
      >
        <div className="flex items-center space-x-3">
          <Book size={20} className="text-gray-600" />
          <h3 className="font-semibold text-gray-800">API Documentation</h3>
        </div>
        <ExternalLink size={16} className="text-gray-400" />
      </div>

      <div className="p-6 space-y-6">
        {/* Endpoints */}
        <div>
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Available Endpoints</h4>
          
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">POST</span>
                  <code className="text-sm font-mono">/api/ocr/process</code>
                </div>
                <button
                  onClick={() => copyToClipboard('/api/ocr/process', 'process')}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {copiedEndpoint === 'process' ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
              </div>
              <p className="text-sm text-gray-600 mb-3">Process an image and extract text using OCR</p>
              
              <div className="text-sm space-y-2">
                <div>
                  <span className="font-medium">Parameters:</span>
                  <ul className="ml-4 mt-1 space-y-1 text-gray-600">
                    <li>• <code>image</code> (file): Image file to process</li>
                    <li>• <code>settings</code> (JSON): OCR configuration</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded">GET</span>
                  <code className="text-sm font-mono">/api/ocr/history</code>
                </div>
                <button
                  onClick={() => copyToClipboard('/api/ocr/history', 'history')}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {copiedEndpoint === 'history' ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
              </div>
              <p className="text-sm text-gray-600">Retrieve processing history</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">POST</span>
                  <code className="text-sm font-mono">/api/ocr/export</code>
                </div>
                <button
                  onClick={() => copyToClipboard('/api/ocr/export', 'export')}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {copiedEndpoint === 'export' ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
              </div>
              <p className="text-sm text-gray-600">Export multiple results in various formats</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded">POST</span>
                  <code className="text-sm font-mono">/api/ocr-mrz</code>
                </div>
                <button
                  onClick={() => copyToClipboard('/api/ocr-mrz', 'mrz')}
                  className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {copiedEndpoint === 'mrz' ? <CheckCircle size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
              </div>
              <p className="text-sm text-gray-600">Process an image and extract MRZ text</p>
            </div>
          </div>
        </div>

        {/* Code Examples */}
        <div>
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Code Examples</h4>
          
          <div className="space-y-4">
            {Object.entries(codeExamples).map(([language, code]) => (
              <div key={language} className="bg-gray-900 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 bg-gray-800">
                  <div className="flex items-center space-x-2">
                    <Code size={16} className="text-gray-400" />
                    <span className="text-sm font-medium text-gray-300 capitalize">{language}</span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(code, language)}
                    className="p-1 text-gray-400 hover:text-gray-300 transition-colors"
                  >
                    {copiedEndpoint === language ? <CheckCircle size={16} className="text-green-400" /> : <Copy size={16} />}
                  </button>
                </div>
                <pre className="p-4 text-sm text-gray-300 overflow-x-auto">
                  <code>{code}</code>
                </pre>
              </div>
            ))}
          </div>
        </div>

        {/* Response Format */}
        <div>
          <h4 className="text-lg font-semibold text-gray-800 mb-4">Response Format</h4>
          <div className="bg-gray-900 rounded-lg p-4">
            <pre className="text-sm text-gray-300">
              <code>{`{
  "success": true,
  "data": {
    "id": "uuid",
    "text": "Extracted text content",
    "confidence": 0.95,
    "language": "eng",
    "timestamp": "2025-01-11T...",
    "fileName": "image.jpg",
    "fileSize": 1024
  },
  "message": "OCR processing completed successfully"
}`}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};