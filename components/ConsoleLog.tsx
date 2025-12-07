import React, { useEffect, useRef } from 'react';
import { LogEntry, GeneratedPlan } from '../types';

interface ConsoleLogProps {
  logs: LogEntry[];
  visible: boolean;
}

const ConsoleLog: React.FC<ConsoleLogProps> = ({ logs, visible }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, visible]);

  if (!visible && logs.length === 0) return null;

  return (
    <div className={`fixed inset-x-0 bottom-24 mx-auto max-w-2xl px-4 transition-all duration-500 z-40 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
      <div className="bg-black/80 backdrop-blur-md border border-neutral-800 rounded-xl overflow-hidden shadow-2xl flex flex-col max-h-[50vh]">
        {/* Header */}
        <div className="flex items-center gap-2 px-4 py-3 bg-neutral-900/50 border-b border-neutral-800">
           <div className="flex gap-1.5">
             <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
             <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50"></div>
             <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
           </div>
           <span className="text-xs font-mono text-neutral-500 ml-2">TERMINAL</span>
        </div>

        {/* Logs */}
        <div className="p-4 overflow-y-auto font-mono text-sm space-y-4 scrollbar-hide">
          {logs.map((log) => (
            <div key={log.id} className="animate-fade-in-up">
              <div className="flex gap-3">
                <span className="text-neutral-600 shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
                
                <div className="flex-1">
                  {log.type === 'info' && <span className="text-blue-400">➜ {log.message}</span>}
                  {log.type === 'success' && <span className="text-green-400">✔ {log.message}</span>}
                  {log.type === 'error' && <span className="text-red-400">✖ {log.message}</span>}
                  
                  {log.type === 'plan' && log.details && (
                    <div className="mt-2 p-3 bg-neutral-900/80 rounded border border-neutral-800 text-xs">
                       <div className="grid grid-cols-[80px_1fr] gap-2">
                         <span className="text-neutral-500">CONCEPT:</span>
                         <span className="text-white font-bold">{log.details.concept}</span>
                         
                         <span className="text-neutral-500">UI:</span>
                         <span className="text-neutral-300">{log.details.uiStrategy}</span>
                         
                         <span className="text-neutral-500">STACK:</span>
                         <span className="text-neutral-300">{log.details.technicalStack}</span>
                       </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
};

export default ConsoleLog;
