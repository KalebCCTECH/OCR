import React, { useState } from 'react';
import { Copy, Download, Trash2, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { OCRSettings } from '../types/ocr';
import { OCRMRZResult } from '../hooks/useOCR';
import { apiService } from '../services/apiService';

interface ResultsPanelProps {
  results: OCRMRZResult[];
  settings: OCRSettings;
  onRemoveResult: (id: string) => void;
  onClearAll: () => void;
}

export const ResultsPanel: React.FC<ResultsPanelProps> = ({
  results,
  settings,
  onRemoveResult,
  onClearAll
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(text);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const downloadResult = (text: string, fileName: string) => {
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ocr-${fileName}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  if (results.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <Eye size={48} className="mx-auto" />
        </div>
        <p className="text-gray-500">No OCR results yet. Upload an image to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold text-gray-800">
          Results ({results.length})
        </h3>
        <button
          onClick={onClearAll}
          className="px-3 py-1 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
        >
          Clear All
        </button>
      </div>

      <div className="space-y-3">
        {results.map((result) => (
          <div
            key={result.id}
            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex justify-between items-start mb-3">
              <div className="flex-1">
                <h4 className="font-medium text-gray-800 truncate">
                  {result.fileName}
                </h4>
                <div className="flex items-center space-x-4 text-sm text-gray-500 mt-1">
                  <span>Language: {result.language}</span>
                  <span>{new Date(result.timestamp).toLocaleString()}</span>
                </div>
                {result.upscaleWarning && (
                  <div className="mt-2 text-xs text-yellow-700 bg-yellow-100 border border-yellow-300 rounded p-2">
                    <strong>Warning:</strong> {result.upscaleWarning}
                  </div>
                )}
                {result.error && (
                  <div className="mt-2 text-xs text-red-700 bg-red-100 border border-red-300 rounded p-2">
                    <strong>Error:</strong> {result.error}
                  </div>
                )}
              </div>
              <div className="flex items-center space-x-2 ml-4">
                <button
                  onClick={() => toggleExpand(result.id)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                  title={expandedId === result.id ? 'Collapse' : 'Expand'}
                >
                  {expandedId === result.id ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
                <button
                  onClick={() => copyToClipboard(result.ocr_full)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                  title="Copy full OCR to clipboard"
                >
                  {copiedId === result.ocr_full ? (
                    <CheckCircle size={16} className="text-green-500" />
                  ) : (
                    <Copy size={16} />
                  )}
                </button>
                <button
                  onClick={() => downloadResult(result.ocr_full, result.fileName)}
                  className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                  title="Download full OCR result"
                >
                  <Download size={16} />
                </button>
                <button
                  onClick={() => onRemoveResult(result.id)}
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  title="Remove result"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            <div className={`transition-all duration-200 ${expandedId === result.id ? 'max-h-[1000px]' : 'max-h-20'} overflow-hidden`}>
              <div className="bg-gray-50 rounded-md p-3 space-y-6">
                {/* Full Image OCR & MRZ */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Full Image OCR</span>
                    {result.valid_mrz === 'full' && (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full flex items-center"><CheckCircle size={12} className="mr-1" />Valid MRZ</span>
                    )}
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono leading-relaxed border border-gray-200 rounded p-2 bg-white">
                    {result.ocr_full || 'No text detected'}
                  </pre>
                  {result.mrz_full && result.mrz_full.fields && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                      <h5 className="font-semibold text-blue-700 mb-1 text-xs">MRZ (Full Image)</h5>
                      <pre className="text-xs text-blue-900 whitespace-pre-wrap font-mono">
                        {JSON.stringify(result.mrz_full, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
                {/* Cropped MRZ OCR & MRZ */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Bottom 25% OCR</span>
                    {result.valid_mrz === 'crop' && (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full flex items-center"><CheckCircle size={12} className="mr-1" />Valid MRZ</span>
                    )}
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono leading-relaxed border border-gray-200 rounded p-2 bg-white">
                    {result.ocr_crop || 'No text detected'}
                  </pre>
                  {result.mrz_crop && result.mrz_crop.fields && (
                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                      <h5 className="font-semibold text-blue-700 mb-1 text-xs">MRZ (Bottom 25%)</h5>
                      <pre className="text-xs text-blue-900 whitespace-pre-wrap font-mono">
                        {JSON.stringify(result.mrz_crop, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
                {/* Raw Text */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Raw Text</span>
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono leading-relaxed border border-gray-200 rounded p-2 bg-white">
                    {result.rawText || 'No raw text detected'}
                  </pre>
                </div>
                {/* AI Text */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">AI Text</span>
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono leading-relaxed border border-gray-200 rounded p-2 bg-white">
                    {result.aiText || 'No AI text detected'}
                  </pre>
                </div>
                {/* Logs */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Logs</span>
                  </div>
                  <pre className="text-xs text-gray-700 whitespace-pre-wrap font-mono leading-relaxed border border-gray-200 rounded p-2 bg-white">
                    {result.logs || 'No logs available'}
                  </pre>
                </div>
                {/* Confidence */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Confidence</span>
                  </div>
                  <span className="text-xs text-gray-700">
                    {result.confidence ? `${result.confidence.toFixed(2)}%` : 'No confidence data'}
                  </span>
                </div>
                {/* Used Character Set */}
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-semibold text-gray-700">Used Character Set</span>
                  </div>
                  <span className="text-xs text-gray-700">
                    {result.usedCharSet || 'No character set used'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <form onSubmit={async (e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const correction = (form.elements.namedItem('correction') as HTMLInputElement).value;
                if (!correction) return;
                await apiService.sendFeedback({ text: result.rawText || result.ocr_full, correction });
                form.reset();
                setCopiedId(result.id + '-feedback');
                setTimeout(() => setCopiedId(null), 2000);
              }} className="flex items-center space-x-2">
                <input
                  type="text"
                  name="correction"
                  placeholder="Suggest a correction..."
                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                />
                <button type="submit" className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors">
                  Submit Feedback
                </button>
                {copiedId === result.id + '-feedback' && (
                  <span className="text-green-600 text-xs ml-2">Thank you for your feedback!</span>
                )}
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};