import React from 'react';
import { CloseIcon, DownloadIcon } from './icons';

interface SummaryModalProps {
    summary: string;
    onClose: () => void;
    onDownload: () => void;
}

const SummaryModal: React.FC<SummaryModalProps> = ({ summary, onClose, onDownload }) => {
    // Prevent background scroll when modal is open
    React.useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, []);

    return (
        <div 
            role="dialog"
            aria-modal="true"
            aria-labelledby="summary-modal-title"
            className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-300"
        >
            <div className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[80vh]">
                <div className="flex items-center justify-between p-4 border-b border-gray-700">
                    <h2 id="summary-modal-title" className="text-lg font-semibold text-white">Session Summary</h2>
                    <button onClick={onClose} aria-label="Close summary" className="text-gray-400 hover:text-white transition-colors">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </div>
                <div className="p-6 overflow-y-auto text-gray-300 whitespace-pre-wrap">
                    {summary ? summary : "No summary content available."}
                </div>
                <div className="flex justify-end p-4 border-t border-gray-700">
                    <button 
                        onClick={onDownload} 
                        className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors disabled:bg-cyan-800 disabled:cursor-not-allowed"
                        disabled={!summary}
                    >
                        <DownloadIcon className="w-5 h-5" />
                        Download
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SummaryModal;
