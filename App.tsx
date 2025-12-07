import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AppStatus, GenerationState, LogEntry, HistoryItem } from './types';
import InputBar from './components/InputBar';
import PreviewFrame from './components/PreviewFrame';
import ConsoleLog from './components/ConsoleLog';
import DrawingCanvas, { DrawingCanvasHandle } from './components/DrawingCanvas';
import HistoryDrawer from './components/HistoryDrawer';
import { generatePlan, generateAppCode } from './services/gemini';

const HISTORY_KEY = 'gen0_history_v1';

const App: React.FC = () => {
  const canvasRef = useRef<DrawingCanvasHandle>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  const [state, setState] = useState<GenerationState>({
    status: AppStatus.IDLE,
    plan: null,
    code: null,
    messages: [],
    logs: []
  });

  // Load history on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      if (saved) {
        setHistory(JSON.parse(saved));
      }
    } catch (e) {
      console.warn('Failed to load history', e);
    }
  }, []);

  // Save history helper
  const saveHistory = (items: HistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
    } catch (e) {
      // If quota exceeded, we might want to pop the oldest items or remove images
      // For now, just log warning
      console.warn('Failed to save history (likely quota)', e);
    }
  };

  const addLog = (message: string, type: LogEntry['type'] = 'info', details?: any) => {
    setState(prev => ({
      ...prev,
      logs: [...prev.logs, {
        id: Date.now().toString() + Math.random(),
        type,
        message,
        details,
        timestamp: Date.now()
      }]
    }));
  };

  const handleReset = useCallback(() => {
    setState({
      status: AppStatus.IDLE,
      plan: null,
      code: null,
      messages: [],
      logs: []
    });
  }, []);

  const handleClosePreview = () => {
    // Keep the state/logs but allow drawing again
    setState(prev => ({
      ...prev,
      status: AppStatus.IDLE
    }));
  };

  const handleClearCanvas = () => {
    canvasRef.current?.clear();
  };

  const handleClearHistory = () => {
    if (confirm('Clear all history?')) {
      saveHistory([]);
    }
  };

  const handleDownload = () => {
    if (!state.code) return;
    const blob = new Blob([state.code], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gen0-app-${Date.now()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const restoreHistoryItem = (item: HistoryItem) => {
    setState({
      status: AppStatus.COMPLETED,
      plan: item.plan,
      code: item.code,
      messages: [],
      logs: [{
        id: 'restore',
        type: 'success',
        message: 'Restored from history',
        timestamp: Date.now()
      }]
    });
    // Note: We don't restore the canvas drawing because it's destructive to current work
    // but we could if we wanted to (would need a way to load image into canvas)
  };

  const handleSubmit = useCallback(async (prompt: string, uploadedImage?: string) => {
    setState(prev => ({ ...prev, status: AppStatus.PLANNING, logs: [] })); // Clear logs on new run
    
    try {
      // 1. Capture Context
      let finalImage = uploadedImage;
      const hasDrawing = canvasRef.current?.hasContent();
      
      if (!finalImage && hasDrawing) {
         finalImage = canvasRef.current?.getCanvasImage();
         addLog("Captured sketch from canvas");
      } else if (finalImage) {
         addLog("Using uploaded reference image");
      }

      addLog(`Analyzing request: "${prompt}"...`);

      // 2. Plan
      const plan = await generatePlan(prompt, finalImage);
      setState(prev => ({ ...prev, plan }));
      addLog("Blueprint generated", 'plan', plan);

      // 3. Execute
      setState(prev => ({ ...prev, status: AppStatus.EXECUTING }));
      addLog("Drafting code...", 'info');
      
      const code = await generateAppCode(plan, prompt, finalImage);
      
      setState(prev => ({ 
        ...prev, 
        code, 
        status: AppStatus.COMPLETED 
      }));
      addLog("App compiled successfully", 'success');

      // 4. Save to History
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        timestamp: Date.now(),
        prompt,
        image: finalImage,
        plan,
        code
      };
      
      // Add to front of history
      saveHistory([newItem, ...history]);

    } catch (error: any) {
      console.error(error);
      setState(prev => ({ 
        ...prev, 
        status: AppStatus.ERROR,
        error: error.message || "Something went wrong."
      }));
      addLog(`Error: ${error.message}`, 'error');
    }
  }, [history]); // history dependency for saving

  return (
    <div className="fixed inset-0 bg-black text-white font-sans overflow-hidden select-none">
      
      {/* Top Bar for History Toggle - Only visible when not in preview/loading? Or always visible? Let's make it always visible but low profile */}
      <div className={`absolute top-0 left-0 p-4 z-40 transition-opacity ${state.status === AppStatus.COMPLETED ? 'opacity-0 hover:opacity-100' : 'opacity-100'}`}>
        <button 
          onClick={() => setHistoryOpen(true)}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-neutral-900/50 hover:bg-neutral-800 border border-neutral-800 backdrop-blur-md transition-all active:scale-95"
          title="History"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </button>
      </div>

      <HistoryDrawer 
        isOpen={historyOpen} 
        onClose={() => setHistoryOpen(false)} 
        items={history}
        onSelect={restoreHistoryItem}
        onClear={handleClearHistory}
      />

      {/* Layer 1: Drawing Canvas (Always interactive when Idle) */}
      <div className={`absolute inset-0 z-0 transition-opacity duration-500 ${state.status === AppStatus.COMPLETED ? 'opacity-0' : 'opacity-100'}`}>
         <DrawingCanvas ref={canvasRef} />
      </div>

      {/* Layer 2: Console / Logs (Visible during generation) */}
      <ConsoleLog 
        logs={state.logs} 
        visible={state.status === AppStatus.PLANNING || state.status === AppStatus.EXECUTING || state.status === AppStatus.ERROR} 
      />

      {/* Layer 3: Preview (Visible when completed) */}
      {state.status === AppStatus.COMPLETED && (
        <div className="absolute inset-0 z-20 bg-black animate-fade-in">
           <PreviewFrame code={state.code} status={state.status} />
           
           {/* Floating Control Group */}
           <div className="absolute top-6 right-6 flex gap-3 z-50">
             {/* Download */}
             <button 
               onClick={handleDownload}
               className="w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white transition-all"
               title="Download HTML"
             >
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
             </button>

             {/* Close */}
             <button 
               onClick={handleClosePreview}
               className="w-10 h-10 bg-white/10 hover:bg-white/20 backdrop-blur rounded-full flex items-center justify-center text-white transition-all"
               title="Back to Canvas"
             >
               <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
             </button>
           </div>
        </div>
      )}

      {/* Layer 4: Input UI (Visible when Idle or Generating, Hidden in Preview) */}
      <div className={`relative z-30 transition-opacity duration-300 ${state.status === AppStatus.COMPLETED ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <InputBar 
          status={state.status} 
          onSubmit={handleSubmit} 
          onReset={handleReset} 
          onClearCanvas={handleClearCanvas}
          onUploadImage={() => {}} 
          hasDrawing={true} 
        />
      </div>

    </div>
  );
};

export default App;
