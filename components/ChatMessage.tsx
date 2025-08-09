
import React from 'react';
import { BotIcon } from './icons';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isModel = message.role === 'model';

  return (
    <div className={`flex items-start gap-2.5 max-w-lg lg:max-w-xl transition-all animate-in fade-in slide-in-from-bottom-2 duration-500 ${isModel ? 'self-start' : 'self-end'}`}>
      {isModel && (
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-cyan-300">
           <BotIcon className="w-5 h-5" />
        </div>
      )}
      <div 
        className={`flex flex-col p-3 rounded-lg ${isModel ? 'bg-gray-800/80 rounded-tl-none' : 'bg-cyan-600/70 rounded-br-none'}`}
      >
        <p className="text-white/90 whitespace-pre-wrap">{message.text}</p>
      </div>
    </div>
  );
};

export default ChatMessage;
