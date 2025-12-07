import React, { useState, useRef } from 'react';
import { AppStatus } from '../types';

interface InputBarProps {
  status: AppStatus;
  onSubmit: (text: string, image?: string) => void;
  onReset: () => void;
  onClearCanvas: () => void;
  onUploadImage: (file: File) => void;
  hasDrawing: boolean;
}

const InputBar: React.FC<InputBarProps> = ({ 
  status, 
  onSubmit, 
  onReset, 
  onClearCanvas,
  onUploadImage,
  hasDrawing
}) => {
  const [text, setText] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
        onUploadImage(file);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() && !hasDrawing && !previewImage) return;
    
    // We pass the preview image if it exists, otherwise the parent handles the canvas
    onSubmit(text, previewImage || undefined);
    setText('');
    setPreviewImage(null);
  };

  const isProcessing = status === AppStatus.PLANNING || status === AppStatus.EXECUTING;

  // Render simplified "New" button if Completed
  if (status === AppStatus.COMPLETED) {
    return null; // The parent handles the 'Reset/Close' button in the preview frame usually, or we render a floating button here
  }

  return (
    <div className="fixed bottom-0 left-0 w-full p-4 z-50 pt-12">
      <div className="max-w-2xl mx-auto relative">
        
        {/* Image Preview Tag */}
        {previewImage && (
          <div className="absolute -top-14 left-0 bg-surface border border-border rounded-lg p-1.5 flex items-center gap-2 animate-fade-in-up">
            <img src={previewImage} alt="Reference" className="w-8 h-8 object-cover rounded" />
            <button 
              onClick={() => setPreviewImage(null)}
              className="text-neutral-400 hover:text-white p-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
        )}
        
        <form 
          onSubmit={handleSubmit}
          className={`flex items-center gap-3 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 p-2 rounded-full shadow-2xl transition-all duration-300 ${isProcessing ? 'opacity-50 pointer-events-none grayscale' : ''}`}
        >
          {/* Canvas Clear / Tools */}
          <button
            type="button"
            onClick={onClearCanvas}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
            title="Clear Drawing"
          >
             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 3 18 18"/><path d="m18 3-18 18"/></svg>
          </button>
          
          <div className="w-px h-6 bg-neutral-800"></div>

          {/* Image Upload */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors ${previewImage ? 'text-blue-400' : 'text-neutral-400 hover:text-white'}`}
            title="Upload Reference Image"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleImageUpload}
          />

          {/* Text Input */}
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={hasDrawing ? "Describe your sketch..." : "Draw something or type an idea..."}
            className="flex-1 bg-transparent border-none outline-none text-white placeholder-neutral-500 h-10 px-2 font-medium"
            autoComplete="off"
          />

          {/* Submit */}
          <button
            type="submit"
            disabled={(!text && !hasDrawing && !previewImage) || isProcessing}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white text-black hover:bg-neutral-200 disabled:opacity-50 disabled:bg-neutral-800 disabled:text-neutral-600 transition-all active:scale-95"
          >
             <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </button>
        </form>
      </div>
    </div>
  );
};

export default InputBar;
