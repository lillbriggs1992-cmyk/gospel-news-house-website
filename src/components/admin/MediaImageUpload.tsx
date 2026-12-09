import React, { useEffect, useId, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  deleteMediaImageByUrl,
  MediaFolder,
  uploadMediaImage,
} from '../../services/supabaseStorageService';

interface MediaImageUploadProps {
  label: string;
  folder: MediaFolder;
  value: string;
  onChange: (nextUrl: string) => void;
  required?: boolean;
  allowRemove?: boolean;
  helperText?: string;
  previewAspectClass?: string;
}

export const MediaImageUpload: React.FC<MediaImageUploadProps> = ({
  label,
  folder,
  value,
  onChange,
  required = false,
  allowRemove = true,
  helperText = 'JPG, JPEG, PNG, or WebP · Max 5 MB',
  previewAspectClass = 'aspect-[16/9]',
}) => {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const activePreview = localPreviewUrl || value;
  const isArtworkPlaceholder = Boolean(activePreview && activePreview.startsWith('artwork:'));

  const handleOpenPicker = () => {
    if (uploading || removing) return;
    fileInputRef.current?.click();
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setStatusMessage(null);

    const objectUrl = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });

    setUploading(true);
    setProgress(10);

    const result = await uploadMediaImage(file, folder, setProgress);

    setUploading(false);

    if (result.error || !result.publicUrl) {
      setLocalPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setProgress(0);
      setStatusMessage({
        type: 'error',
        text: result.error || 'Failed to upload image.',
      });
      return;
    }

    onChange(result.publicUrl);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setStatusMessage({
      type: 'success',
      text: result.deduplicated
        ? `Reused existing image in gnh-media/${folder}.`
        : `Uploaded to gnh-media/${folder}.`,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void handleFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (uploading || removing) return;
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleRemove = async () => {
    if (!value || uploading || removing) return;
    setStatusMessage(null);
    setRemoving(true);

    const res = await deleteMediaImageByUrl(value);
    setRemoving(false);

    if (res.error) {
      setStatusMessage({
        type: 'error',
        text: res.error,
      });
      return;
    }

    onChange('');
    setProgress(0);
    setStatusMessage({
      type: 'success',
      text: res.removedFromStorage
        ? 'Image deleted from gnh-media storage.'
        : 'Image cleared.',
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513]"
        >
          {label} {required ? '*' : ''}
        </label>
        <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#5C5852]">
          {helperText}
        </span>
      </div>

      <input
        id={inputId}
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="border border-[#E4E0D8] bg-[#FAF8F4] p-3 space-y-3"
      >
        {/* Preview Frame */}
        <div
          className={`relative w-full overflow-hidden border border-[#E4E0D8] bg-[#ECE7DD] ${previewAspectClass}`}
        >
          {activePreview && !isArtworkPlaceholder ? (
            <img
              src={activePreview}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-[#5C5852]">
              <ImageIcon className="w-6 h-6 mb-1.5 text-[#8B1E2D]" />
              <p className="text-xs font-medium text-[#161513]">
                {isArtworkPlaceholder
                  ? 'Editorial plate active — upload a photo to replace'
                  : 'No image selected'}
              </p>
              <p className="text-[11px] text-[#5C5852] mt-0.5">
                Click Upload Image or drop a file here
              </p>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 bg-[#161513]/75 text-white flex flex-col items-center justify-center px-6">
              <Loader2 className="w-5 h-5 animate-spin mb-2 text-[#D7B36A]" />
              <p className="text-[11px] font-mono uppercase tracking-[0.14em]">
                Uploading to gnh-media · {progress}%
              </p>
              <div className="mt-2 w-full max-w-xs h-1.5 bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-[#8B1E2D] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOpenPicker}
              disabled={uploading || removing}
              className="inline-flex items-center gap-1.5 bg-[#8B1E2D] text-white px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#6E1522] transition-colors disabled:opacity-50"
            >
              {value ? <RefreshCw className="w-3.5 h-3.5" /> : <Upload className="w-3.5 h-3.5" />}
              <span>{value ? 'Replace Image' : 'Upload Image'}</span>
            </button>

            {allowRemove && value && (
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={uploading || removing}
                className="inline-flex items-center gap-1.5 border border-[#E4E0D8] bg-white px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#8B1E2D] hover:border-[#8B1E2D] transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{removing ? 'Removing...' : 'Remove'}</span>
              </button>
            )}
          </div>

          <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#5C5852]">
            Bucket: gnh-media/{folder}
          </span>
        </div>

        {/* Inline Upload Feedback */}
        {statusMessage && (
          <p
            role={statusMessage.type === 'error' ? 'alert' : 'status'}
            className={`text-xs px-3 py-2 border ${
              statusMessage.type === 'error'
                ? 'bg-[#FFF5F5] border-[#8B1E2D] text-[#8B1E2D]'
                : 'bg-white border-[#161513] text-[#161513]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>
    </div>
  );
};
