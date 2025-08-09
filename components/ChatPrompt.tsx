
import React from 'react';
import { SendIcon, MicIcon } from './icons';

interface ChatPromptProps {
  inputValue: string;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  isListening: boolean;
  onToggleListening: () => void;
}

const ChatPrompt: React.FC<ChatPromptProps> = ({ 
  inputValue, 
  onInputChange, 
  onSubmit, 
  isSubmitting,
  isListening,
  onToggleListening
}) => {
  return (
    <form onSubmit={onSubmit} className="flex items-center gap-2">
      <button
        type="button"
        aria-label={isListening ? "Stop listening" : "Start listening"}
        className={`p-3 rounded-lg transition-colors duration-300 flex items-center justify-center shrink-0 text-white ${isListening ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-700 hover:bg-gray-600'} disabled:bg-gray-800 disabled:cursor-not-allowed`}
        onClick={onToggleListening}
        disabled={isSubmitting}
      >
        <MicIcon className="w-5 h-5" />
      </button>
      <input
        type="text"
        value={inputValue}
        onChange={onInputChange}
        placeholder={isListening ? 'Listening...' : "Type or click mic to talk..."}
        className="flex-grow bg-gray-900/70 border border-gray-600 rounded-lg py-2 px-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-300"
        disabled={isSubmitting}
        autoComplete="off"
      />
      <button
        type="submit"
        aria-label="Send message"
        className="bg-cyan-500 hover:bg-cyan-600 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white font-bold p-3 rounded-lg transition-colors duration-300 flex items-center justify-center shrink-0"
        disabled={isSubmitting || !inputValue.trim()}
      >
        <SendIcon className="w-5 h-5" />
      </button>
    </form>
  );
};

export default ChatPrompt;
