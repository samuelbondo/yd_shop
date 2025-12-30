import React, { useState } from 'react';
import { Upload, Check, X } from 'lucide-react';

interface DocumentUploadProps {
  label: string;
  accept?: string;
  maxSize?: number;
  onFileSelect: (file: File | null) => void;
  required?: boolean;
}

export default function DocumentUpload({ 
  label, 
  accept = "image/*,.pdf", 
  maxSize = 5 * 1024 * 1024,
  onFileSelect,
  required = false 
}: DocumentUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setError('');

    if (!selectedFile) return;

    if (selectedFile.size > maxSize) {
      setError('File too large (max 5MB)');
      return;
    }

    setUploading(true);
    
    // Simulate upload delay
    setTimeout(() => {
      setFile(selectedFile);
      setUploading(false);
      onFileSelect(selectedFile);
    }, 1000);
  };

  const removeFile = () => {
    setFile(null);
    setError('');
    onFileSelect(null);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label} {required && '*'}
      </label>
      
      {!file ? (
        <div className="relative">
          <input
            type="file"
            accept={accept}
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            required={required}
          />
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition">
            {uploading ? (
              <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
            ) : (
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            )}
            <p className="text-sm text-gray-600">{uploading ? 'Uploading...' : 'Click to upload'}</p>
            <p className="text-xs text-gray-400">PNG, JPG, PDF up to 5MB</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <Check className="w-5 h-5 text-green-600" />
          <span className="text-sm text-green-800 flex-1">{file.name}</span>
          <button
            type="button"
            onClick={removeFile}
            className="text-red-500 hover:text-red-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      
      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}