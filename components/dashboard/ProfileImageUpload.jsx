"use client";

import { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';

export default function ProfileImageUpload({ kind, currentUrl, onUploaded, dark = true }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage('');
    setBusy(true);
    try {
      const form = new FormData();
      form.append('kind', kind);
      form.append('file', file);
      const response = await fetch('/api/profile/media', { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed');
      setMessage('Image updated');
      onUploaded?.(data.imageUrl);
    } catch (error) {
      setMessage(error.message || 'Upload failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-white/5 flex items-center justify-center">
        {currentUrl ? <img src={currentUrl} alt="Current profile image" className="h-full w-full object-cover" /> : <ImagePlus size={18} className="text-white/45" />}
      </div>
      <div className="min-w-0">
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
          className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition hover:bg-white/10 disabled:opacity-60 ${dark ? 'border-white/15 text-white' : 'border-black/15 text-black'}`}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
          {busy ? 'Uploading…' : kind === 'avatar' ? 'Update photo' : 'Update logo'}
        </button>
        <p aria-live="polite" className={`mt-1 text-[11px] ${message.includes('updated') ? 'text-emerald-500' : 'text-red-400'}`}>
          {message || 'JPG, PNG or WebP · up to 5 MB'}
        </p>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
    </div>
  );
}
