import React, { useState, useCallback, useRef, useEffect } from 'react';
import { OptimizedUploadService } from '../../lib/optimizedUploadService';
import { ImageOptimizationService } from '../../lib/imageOptimizationService';
import { useAuth } from '../../contexts/AuthContext';
import { Upload, X, Image as ImageIcon, CheckCircle, AlertCircle } from 'lucide-react';

interface ImageUploadProps {
  onImagesUploaded: (images: Array<{
    original_url: string;
    webp_url: string;
    thumbnail_url: string;
    file_name: string;
  }>) => void;
  productId: string;
  maxImages?: number;
}

export const OptimizedImageUpload: React.FC<ImageUploadProps> = ({
  onImagesUploaded,
  productId,
  maxImages = 5
}) => {
  const { user } = useAuth();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Handle file selection
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    if (files.length + selectedFiles.length > maxImages) {
      setErrors([`Maximum ${maxImages} images allowed`]);
      return;
    }

    // Validate files
    const validFiles: File[] = [];
    const newErrors: string[] = [];

    files.forEach(file => {
      const validation = ImageOptimizationService.validateImage(file);
      if (validation.valid) {
        validFiles.push(file);
      } else {
        newErrors.push(`${file.name}: ${validation.error}`);
      }
    });

    if (newErrors.length > 0) {
      setErrors(newErrors);
    } else {
      setErrors([]);
    }

    // Update selected files and create previews
    const updatedFiles = [...selectedFiles, ...validFiles];
    setSelectedFiles(updatedFiles);

    // Create preview URLs
    const newPreviewUrls = validFiles.map(file => URL.createObjectURL(file));
    setPreviewUrls(prev => [...prev, ...newPreviewUrls]);
  }, [selectedFiles, maxImages]);

  // Remove selected file
  const removeFile = useCallback((index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = previewUrls.filter((_, i) => i !== index);
    
    // Revoke URL to prevent memory leaks
    URL.revokeObjectURL(previewUrls[index]);
    
    setSelectedFiles(newFiles);
    setPreviewUrls(newPreviews);
    setErrors([]);
  }, [selectedFiles, previewUrls]);

  // Upload images
  const handleUpload = useCallback(async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    setUploadProgress(0);
    setErrors([]);
    setSuccess(false);

    try {
      const result = await OptimizedUploadService.uploadProductImages(
        selectedFiles,
        productId,
        (progress) => setUploadProgress(progress),
        user?.role as 'admin' | 'vendor' | 'customer' | 'rider'
      );

      if (result.success) {
        onImagesUploaded(result.images);
        setSuccess(true);
        
        timeoutRef.current = setTimeout(() => {
          setSelectedFiles([]);
          setPreviewUrls(prev => {
            prev.forEach(url => URL.revokeObjectURL(url));
            return [];
          });
          setSuccess(false);
          timeoutRef.current = null;
        }, 2000);
      } else {
        setErrors(result.errors);
      }
    } catch (error) {
      setErrors([error instanceof Error ? error.message : 'Upload failed']);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  }, [selectedFiles, productId, onImagesUploaded]);

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    
    // Create a synthetic event to reuse existing logic
    const syntheticEvent = {
      target: { files }
    } as React.ChangeEvent<HTMLInputElement>;
    
    handleFileSelect(syntheticEvent);
  }, [handleFileSelect]);

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <div
        className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          id="image-upload"
          disabled={uploading}
        />
        
        <label htmlFor="image-upload" className="cursor-pointer">
          <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-lg font-medium text-gray-700 mb-2">
            Upload Product Images
          </p>
          <p className="text-sm text-gray-500">
            Drag & drop or click to select images (max {maxImages})
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Images will be automatically optimized and converted to WebP
          </p>
        </label>
      </div>

      {/* Preview Grid */}
      {previewUrls.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {previewUrls.map((url, index) => (
            <div key={index} className="relative group">
              <img
                src={url}
                alt={`Preview ${index + 1}`}
                className="w-full h-24 object-cover rounded-lg border"
              />
              <button
                onClick={() => removeFile(index)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                disabled={uploading}
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1 rounded">
                {selectedFiles[index]?.name.split('.').pop()?.toUpperCase()}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Optimizing and uploading images...</span>
            <span>{Math.round(uploadProgress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Success Message */}
      {success && (
        <div className="flex items-center gap-2 text-green-600 bg-green-50 p-3 rounded-lg">
          <CheckCircle className="w-5 h-5" />
          <span>Images uploaded and optimized successfully!</span>
        </div>
      )}

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="space-y-2">
          {errors.map((error, index) => (
            <div key={index} className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg">
              <AlertCircle className="w-5 h-5" />
              <span className="text-sm">{error}</span>
            </div>
          ))}
        </div>
      )}

      {/* Upload Button */}
      {selectedFiles.length > 0 && !uploading && (
        <button
          onClick={handleUpload}
          className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2"
        >
          <ImageIcon className="w-5 h-5" />
          Upload & Optimize {selectedFiles.length} Image{selectedFiles.length > 1 ? 's' : ''}
        </button>
      )}

      {/* Info */}
      <div className="text-xs text-gray-500 space-y-1">
        <p>• Images will be automatically resized and compressed</p>
        <p>• WebP format will be generated for better performance</p>
        <p>• Thumbnails will be created for faster loading</p>
        <p>• Supported formats: JPEG, PNG, WebP (max 10MB each)</p>
      </div>
    </div>
  );
};