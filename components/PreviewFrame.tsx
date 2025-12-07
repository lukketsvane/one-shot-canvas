import React, { useEffect, useState } from 'react';
import { AppStatus } from '../types';

interface PreviewFrameProps {
  code: string | null;
  status: AppStatus;
}

const PreviewFrame: React.FC<PreviewFrameProps> = ({ code, status }) => {
  const [key, setKey] = useState(0);

  // Reset iframe when code changes significantly or status resets
  useEffect(() => {
    if (status === AppStatus.COMPLETED && code) {
      setKey(prev => prev + 1);
    }
  }, [code, status]);

  if (!code && status !== AppStatus.COMPLETED) return null;

  return (
    <div className="absolute inset-0 w-full h-full bg-background flex items-center justify-center animate-fade-in">
      {code ? (
        <iframe
          key={key}
          srcDoc={code}
          title="App Preview"
          className="w-full h-full border-none"
          sandbox="allow-scripts allow-forms allow-popups allow-modals allow-same-origin"
        />
      ) : (
        <div className="text-neutral-500">No output generated yet.</div>
      )}
    </div>
  );
};

export default PreviewFrame;
