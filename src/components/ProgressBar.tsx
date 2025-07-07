import React from 'react';
import { OCRProgress } from '../types/ocr';

interface ProgressBarProps {
  progress: OCRProgress;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress, className = '' }) => {
  return (
    <div className={`w-full ${className}`}>
      <div className="flex justify-between items-center mb-2">
        <span className="text-sm font-medium text-gray-700">{progress.status}</span>
        <span className="text-sm text-gray-500">{Math.round(progress.progress * 100)}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress.progress * 100}%` }}
        />
      </div>
    </div>
  );
};