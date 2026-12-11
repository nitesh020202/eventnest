import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Loader2 } from 'lucide-react';
import { uploadFile } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import { cn } from './ui.jsx';

const MAX_MB = 5;

// Uploads the picked image straight away and hands back its URL.
export default function ImageInput({ value, onChange, label = 'Upload image', aspect = 'aspect-[3/1]', className }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const toast = useToast();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file');
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image must be under ${MAX_MB} MB`);

    setUploading(true);
    try {
      onChange(await uploadFile(file));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={cn('relative overflow-hidden rounded-lg border-2 border-dashed border-slate-300 bg-slate-50', aspect, className)}>
      {value ? (
        <>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <div className="absolute top-2 right-2 flex gap-1">
            <button
              type="button"
              onClick={() => inputRef.current.click()}
              className="rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-slate-700 shadow hover:bg-white"
            >
              Change
            </button>
            <button
              type="button"
              onClick={() => onChange(null)}
              className="rounded-md bg-white/90 p-1 text-red-600 shadow hover:bg-white"
              aria-label="Remove image"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current.click()}
          disabled={uploading}
          className="flex h-full w-full flex-col items-center justify-center gap-1 text-sm text-slate-500 hover:bg-slate-100"
        >
          <ImagePlus className="h-6 w-6" />
          <span>{label}</span>
          <span className="text-xs text-slate-400">JPG, PNG, WEBP · max {MAX_MB} MB</span>
        </button>
      )}
      {uploading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={handleFile} />
    </div>
  );
}

export function ImageListInput({ value = [], onChange, max = 12 }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {value.map((url, i) => (
        <ImageInput key={url + i} value={url} aspect="aspect-square" onChange={(next) => onChange(next ? value.map((u, j) => (j === i ? next : u)) : value.filter((_, j) => j !== i))} />
      ))}
      {value.length < max && <ImageInput value={null} aspect="aspect-square" label="Add" onChange={(url) => url && onChange([...value, url])} />}
    </div>
  );
}
