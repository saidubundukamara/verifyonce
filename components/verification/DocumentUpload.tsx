'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, X, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { validateFile, compressImage, formatBytes } from '@/lib/utils/file-validation';

interface DocumentUploadProps {
  documentType: 'GOVERNMENT_ID' | 'SELFIE' | 'PROOF_OF_ADDRESS';
  onUploadComplete: (documentId: string) => void;
  onUploadError: (error: string) => void;
  label?: string;
  description?: string;
  required?: boolean;
}

export function DocumentUpload({
  documentType,
  onUploadComplete,
  onUploadError,
  label,
  description,
  required = true,
}: DocumentUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const documentLabels = {
    GOVERNMENT_ID: label || 'Government ID',
    SELFIE: label || 'Selfie Photo',
    PROOF_OF_ADDRESS: label || 'Proof of Address',
  };

  const documentDescriptions = {
    GOVERNMENT_ID: description || 'Driver\'s license, passport, or national ID',
    SELFIE: description || 'Clear photo of your face',
    PROOF_OF_ADDRESS: description || 'Utility bill, bank statement (less than 3 months old)',
  };

  const handleFileSelect = async (selectedFile: File) => {
    setError(null);

    // Validate file
    const validation = await validateFile(selectedFile, {
      requireImage: documentType === 'SELFIE',
    });

    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      return;
    }

    // Show warnings if any
    if (validation.warnings && validation.warnings.length > 0) {
      console.warn('File warnings:', validation.warnings);
    }

    // Compress image if it's large
    let fileToUpload = selectedFile;
    if (
      selectedFile.type.startsWith('image/') &&
      selectedFile.size > 2 * 1024 * 1024 // > 2MB
    ) {
      try {
        console.log('Compressing image...');
        fileToUpload = await compressImage(selectedFile);
        console.log(
          `Compressed from ${formatBytes(selectedFile.size)} to ${formatBytes(fileToUpload.size)}`
        );
      } catch (err) {
        console.error('Compression failed, using original:', err);
      }
    }

    setFile(fileToUpload);

    // Generate preview for images
    if (fileToUpload.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(fileToUpload);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentType', documentType);

      const response = await fetch('/api/documents/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      const result = await response.json();
      const documentId = result.data.document.id;

      setUploaded(true);
      onUploadComplete(documentId);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Upload failed';
      setError(errorMessage);
      onUploadError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setFile(null);
    setPreview(null);
    setUploaded(false);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  return (
    <Card className={uploaded ? 'border-green-200 bg-green-50/50' : ''}>
      <CardContent className="pt-6">
        <div className="mb-2">
          <h3 className="font-semibold flex items-center gap-2">
            {documentLabels[documentType]}
            {required && <span className="text-red-500">*</span>}
            {uploaded && <CheckCircle className="h-5 w-5 text-green-600" />}
          </h3>
          <p className="text-sm text-gray-600">{documentDescriptions[documentType]}</p>
        </div>

        {!file && !uploaded && (
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-indigo-400 transition-colors cursor-pointer"
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-sm text-gray-600 mb-2">
              Drag and drop your file here, or click to browse
            </p>
            <p className="text-xs text-gray-500">
              Supported: JPG, PNG, PDF • Max 10 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => {
                const selectedFile = e.target.files?.[0];
                if (selectedFile) handleFileSelect(selectedFile);
              }}
            />
          </div>
        )}

        {file && !uploaded && (
          <div className="space-y-4">
            {/* Preview */}
            {preview ? (
              <div className="relative">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-lg"
                />
                <Button
                  size="sm"
                  variant="destructive"
                  className="absolute top-2 right-2"
                  onClick={handleRemove}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <FileText className="h-8 w-8 text-gray-400" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-gray-500">{formatBytes(file.size)}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={handleRemove}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            {/* Upload button */}
            <Button
              className="w-full"
              onClick={handleUpload}
              disabled={uploading}
            >
              {uploading ? 'Uploading...' : 'Upload Document'}
            </Button>
          </div>
        )}

        {uploaded && (
          <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
            <CheckCircle className="h-6 w-6 text-green-600" />
            <div className="flex-1">
              <p className="text-sm font-medium text-green-900">Document uploaded successfully</p>
              <p className="text-xs text-green-700">{file?.name}</p>
            </div>
            <Button size="sm" variant="ghost" onClick={handleRemove}>
              Change
            </Button>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-900 text-sm mt-4">
            <AlertCircle className="h-5 w-5" />
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
