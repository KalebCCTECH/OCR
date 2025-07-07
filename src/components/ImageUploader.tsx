import React, { useCallback, useState } from 'react';
import { Upload, FileImage, X } from 'lucide-react';

interface ImageUploaderProps {
  onImageSelect: (file: File) => void;
  disabled?: boolean;
  multiple?: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageSelect, disabled, multiple = false }) => {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [batchCount, setBatchCount] = useState<number>(0);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFilesSelect(Array.from(files));
    }
  }, [disabled]);

  const handleFilesSelect = (files: File[]) => {
    if (files.length > 1) {
      setBatchCount(files.length);
      setPreview(null);
    } else {
      setBatchCount(0);
    }
    files.forEach((file) => {
      if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
      } else if (file.type === 'application/pdf') {
        setPreview(null);
      } else {
        alert('Please select an image or PDF file');
        return;
      }
    onImageSelect(file);
    });
  };

  const handleFileSelect = (file: File) => {
    handleFilesSelect([file]);
  };

  const clearPreview = () => {
    setPreview(null);
  };

  return (
    <div className="w-full">
      {preview ? (
        <div className="relative group">
          <img
            src={preview}
            alt="Preview"
            className="w-full h-64 object-contain bg-gray-50 rounded-xl border-2 border-gray-200"
          />
          <button
            onClick={clearPreview}
            className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-red-600"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div
          className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 ${
            dragActive
              ? 'border-blue-500 bg-blue-50'
              : disabled
              ? 'border-gray-300 bg-gray-50'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <div className="flex flex-col items-center space-y-4">
            <div className={`p-4 rounded-full ${dragActive ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-400'}`}>
              {dragActive ? <Upload size={32} /> : <FileImage size={32} />}
            </div>
            <div>
              <p className="text-lg font-medium text-gray-700">
                {dragActive ? 'Drop your image here' : 'Drag & drop an image'}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                or{' '}
                <label className="text-blue-600 hover:text-blue-700 cursor-pointer font-medium">
                  browse files
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*,application/pdf"
                    disabled={disabled}
                    multiple={multiple}
                    onChange={(e) => {
                      const files = e.target.files ? Array.from(e.target.files) : [];
                      if (files.length > 0) handleFilesSelect(files);
                    }}
                  />
                </label>
              </p>
            </div>
          </div>
        </div>
      )}
      {batchCount > 1 && (
        <div className="mt-2 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded p-2">
          Batch mode: {batchCount} files selected
        </div>
      )}
    </div>
  );
};