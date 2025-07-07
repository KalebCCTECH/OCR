import React from 'react';
import { Settings, Globe, FileText, ToggleLeft, ToggleRight } from 'lucide-react';
import { OCRSettings } from '../types/ocr';

interface SettingsPanelProps {
  settings: OCRSettings;
  onSettingsChange: (settings: OCRSettings) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const LANGUAGES = [
  { code: 'eng', name: 'English' },
  { code: 'spa', name: 'Spanish' },
  { code: 'fra', name: 'French' },
  { code: 'deu', name: 'German' },
  { code: 'ita', name: 'Italian' },
  { code: 'por', name: 'Portuguese' },
  { code: 'rus', name: 'Russian' },
  { code: 'jpn', name: 'Japanese' },
  { code: 'chi_sim', name: 'Chinese (Simplified)' },
  { code: 'chi_tra', name: 'Chinese (Traditional)' },
  { code: 'kor', name: 'Korean' },
  { code: 'ara', name: 'Arabic' },
  { code: 'hin', name: 'Hindi' },
];

const OUTPUT_FORMATS = [
  { value: 'text', label: 'Plain Text', icon: FileText },
  { value: 'json', label: 'JSON', icon: FileText },
  { value: 'csv', label: 'CSV', icon: FileText },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSettingsChange,
  isOpen,
  onToggle
}) => {
  const updateSetting = <K extends keyof OCRSettings>(
    key: K,
    value: OCRSettings[K]
  ) => {
    onSettingsChange({ ...settings, [key]: value });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm">
      <div
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={onToggle}
      >
        <div className="flex items-center space-x-3">
          <Settings size={20} className="text-gray-600" />
          <h3 className="font-semibold text-gray-800">OCR Settings</h3>
        </div>
        <div className="text-gray-400">
          {isOpen ? <ToggleLeft size={20} /> : <ToggleRight size={20} />}
        </div>
      </div>

      {isOpen && (
        <div className="p-4 border-t border-gray-200 space-y-6">
          {/* Language Selection */}
          <div>
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-3">
              <Globe size={16} />
              <span>Language</span>
            </label>
            <select
              value={settings.language}
              onChange={(e) => updateSetting('language', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          {/* Output Format */}
          <div>
            <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-3">
              <FileText size={16} />
              <span>Output Format</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {OUTPUT_FORMATS.map((format) => (
                <button
                  key={format.value}
                  onClick={() => updateSetting('outputFormat', format.value as any)}
                  className={`p-3 rounded-md border text-sm font-medium transition-colors ${
                    settings.outputFormat === format.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400 text-gray-700'
                  }`}
                >
                  <format.icon size={16} className="mx-auto mb-1" />
                  {format.label}
                </button>
              ))}
            </div>
          </div>

          {/* Advanced Options */}
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-gray-700">Advanced Options</h4>
            
            <label className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Include Confidence Score</span>
              <button
                onClick={() => updateSetting('includeConfidence', !settings.includeConfidence)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.includeConfidence ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.includeConfidence ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>

            <label className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Preserve Formatting</span>
              <button
                onClick={() => updateSetting('preserveFormatting', !settings.preserveFormatting)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.preserveFormatting ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.preserveFormatting ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>

            {/* NEW: Tesseract Advanced */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs text-gray-600 mb-1">PSM</label>
                <input
                  type="number"
                  min={0}
                  max={13}
                  value={settings.psm ?? ''}
                  onChange={e => updateSetting('psm', e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="auto"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">OEM</label>
                <input
                  type="number"
                  min={0}
                  max={3}
                  value={settings.oem ?? ''}
                  onChange={e => updateSetting('oem', e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="auto"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-600 mb-1">Whitelist</label>
                <input
                  type="text"
                  value={settings.whitelist ?? ''}
                  onChange={e => updateSetting('whitelist', e.target.value || undefined)}
                  className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="e.g. ABCDEFG012345"
                />
              </div>
            </div>

            {/* NEW: Preprocessing */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Threshold</label>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={settings.threshold ?? 0}
                  onChange={e => updateSetting('threshold', Number(e.target.value))}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">{settings.threshold ?? 0}</span>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Blur</label>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.1}
                  value={settings.blur ?? 0}
                  onChange={e => updateSetting('blur', Number(e.target.value))}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">{settings.blur ?? 0}</span>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Sharpen</label>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={0.1}
                  value={settings.sharpen ?? 0}
                  onChange={e => updateSetting('sharpen', Number(e.target.value))}
                  className="w-full"
                />
                <span className="text-xs text-gray-500">{settings.sharpen ?? 0}</span>
              </div>
            </div>

            {/* NEW: AI Toggle */}
            <label className="flex items-center justify-between">
              <span className="text-sm text-gray-600">AI Postprocessing</span>
              <button
                onClick={() => updateSetting('aiPostprocessing', !settings.aiPostprocessing)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  settings.aiPostprocessing ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings.aiPostprocessing ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </label>
          </div>
        </div>
      )}
    </div>
  );
};