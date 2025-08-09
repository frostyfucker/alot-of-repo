import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Chat } from "@google/genai";
import ChatPrompt from './components/ChatPrompt';
import ChatMessage from './components/ChatMessage';
import SummaryModal from './components/SummaryModal';
import { SpeakerOnIcon, SpeakerOffIcon, PauseIcon, PlayIcon, DocumentTextIcon, SpinnerIcon } from './components/icons';

interface Message {
  role: 'user' | 'model';
  text: string;
}

// Handle browser-specific SpeechRecognition API
const SpeechRecognition =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

const App: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  const ai = useRef<GoogleGenAI | null>(null);
  const chat = useRef<Chat | null>(null);

  const chatHistoryRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [isTtsEnabled, setIsTtsEnabled] = useState(true);
  const [ttsState, setTtsState] = useState<'idle' | 'speaking' | 'paused'>('idle');

  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [summaryContent, setSummaryContent] = useState('');

  // Setup GoogleGenAI instance
  useEffect(() => {
    if (!process.env.API_KEY) {
        setError("API_KEY environment variable not set.");
        return;
    }
    ai.current = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }, []);

  // Setup camera
  useEffect(() => {
    const setupCamera = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(err => {
              console.error("Video play failed:", err);
              setCameraError("Could not play video stream. Please check browser permissions.");
            });
          }
        } catch (err) {
          console.error("Error accessing webcam:", err);
          if (err instanceof Error && err.name === 'NotAllowedError') {
             setCameraError("Webcam access was denied. Please grant permission in your browser settings and refresh the page.");
          } else {
             setCameraError("Could not access webcam. Please ensure it is connected and not in use by another application.");
          }
        }
      } else {
        setCameraError("Your browser does not support webcam access.");
      }
    };
    setupCamera();
  }, []);

  // Setup Speech Recognition
  useEffect(() => {
    if (!SpeechRecognition) {
      console.warn("Speech recognition not supported in this browser.");
      return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputValue(transcript);
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'no-speech') {
        console.log("Speech recognition stopped: no speech detected.");
        return;
      }
      console.error("Speech recognition error:", event.error);
      setError(`Speech recognition error: ${event.error}`);
    };
    
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  // Auto-scroll to the latest message
  useEffect(() => {
    if (chatHistoryRef.current) {
      chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
    }
  }, [messages]);

  const speak = (text: string) => {
    if (!isTtsEnabled || !('speechSynthesis' in window)) {
      setTtsState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    utterance.onstart = () => setTtsState('speaking');
    utterance.onend = () => setTtsState('idle');
    utterance.onerror = (e) => {
      console.error("Speech synthesis error", e);
      setTtsState('idle');
    };

    window.speechSynthesis.speak(utterance);
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleToggleListening = () => {
    if (isSubmitting) return;
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setError(null);
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };
  
  const handleSpeakerClick = () => {
    if (!('speechSynthesis' in window)) return;
  
    if (ttsState === 'speaking') {
      window.speechSynthesis.pause();
      setTtsState('paused');
    } else if (ttsState === 'paused') {
      window.speechSynthesis.resume();
      setTtsState('speaking');
    } else { 
      const newTtsEnabled = !isTtsEnabled;
      setIsTtsEnabled(newTtsEnabled);
      if (!newTtsEnabled) {
        window.speechSynthesis.cancel();
      }
    }
  };

  const getSpeakerIconAndLabel = () => {
    if (ttsState === 'speaking') {
      return { icon: <PauseIcon className="w-5 h-5"/>, label: "Pause Speech" };
    }
    if (ttsState === 'paused') {
      return { icon: <PlayIcon className="w-5 h-5"/>, label: "Resume Speech" };
    }
    return isTtsEnabled
      ? { icon: <SpeakerOnIcon className="w-5 h-5"/>, label: "Disable Text-to-Speech" }
      : { icon: <SpeakerOffIcon className="w-5 h-5"/>, label: "Enable Text-to-Speech" };
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputValue.trim() || isSubmitting) return;

    if (!videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) {
        setError("Webcam feed is not ready. Please wait a moment and try again.");
        return;
    }
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');

    if (!context) {
        setError("Could not process video frame.");
        return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    const base64Data = dataUrl.split(',')[1];

    const userMessage: Message = { role: 'user', text: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsSubmitting(true);
    setError(null);

    try {
      if (!chat.current) {
        if (!ai.current) throw new Error("AI client not initialized.");
        chat.current = ai.current.chats.create({
          model: 'gemini-2.5-flash',
          config: {
            systemInstruction: "You are a helpful and creative assistant embedded in an A-Frame virtual reality scene. You can see snapshots from the user's webcam feed. Analyze the image provided with the user's prompt to answer their questions. Keep your responses concise and friendly.",
          }
        });
      }
      
      const imagePart = {
        inlineData: {
          mimeType: 'image/jpeg',
          data: base64Data,
        },
      };
      const textPart = { text: inputValue };
      
      const response = await chat.current.sendMessage({ message: [textPart, imagePart] });
      const modelMessage: Message = { role: 'model', text: response.text };
      setMessages(prev => [...prev, modelMessage]);
      speak(modelMessage.text);

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
      setError(`Failed to get response from Gemini. ${errorMessage}`);
      speak(`I'm sorry, an error occurred. ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!ai.current || messages.length < 2 || isSummarizing) return;

    setIsSummarizing(true);
    setError(null);

    const historyText = messages.map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.text}`).join('\n\n');
    const prompt = `Based on the following conversation history, where an AI is analyzing a user's webcam feed in an AR environment, please provide a concise, day-to-day style summary. Synthesize the observations into a narrative. Describe the environment, any subjects (like people or pets) and their actions, and key objects that were discussed or identified.\n\n---\n\n${historyText}`;

    try {
        const response = await ai.current.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        setSummaryContent(response.text);
        setIsSummaryModalOpen(true);
    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        setError(`Failed to generate summary. ${errorMessage}`);
    } finally {
        setIsSummarizing(false);
    }
  };

  const handleDownloadSummary = () => {
      const blob = new Blob([summaryContent], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ar-session-summary.txt';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full h-full relative bg-black">
      {/* Hidden elements for webcam and frame capture */}
      <video
        id="webcam"
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ display: 'none' }}
      ></video>
      <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
      
      {/* A-Frame Scene */}
      <a-scene 
        embedded 
        vr-mode-ui="enabled: false" 
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', visibility: cameraError ? 'hidden' : 'visible' }}
      >
        <a-videosphere src="#webcam" rotation="0 180 0"></a-videosphere>
        <a-entity light="type: ambient; color: #FFF; intensity: 0.6"></a-entity>
        <a-entity light="type: directional; color: #FFF; intensity: 0.4" position="-1 1 2"></a-entity>
        <a-entity camera="true" look-controls="true" position="0 1.6 0">
            <a-entity 
                cursor="fuse: true; fuseTimeout: 500"
                position="0 0 -1"
                geometry="primitive: ring; radiusInner: 0.02; radiusOuter: 0.03"
                material="color: white; shader: flat"
            ></a-entity>
        </a-entity>
      </a-scene>

      {/* Camera Error Display */}
      {cameraError && (
          <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="bg-red-800/80 backdrop-blur-sm border border-red-500 p-6 rounded-lg text-center max-w-md">
                  <h2 className="text-xl font-bold mb-2 text-white">Camera Error</h2>
                  <p className="text-red-200">{cameraError}</p>
              </div>
          </div>
      )}

      {/* Summary Modal */}
      {isSummaryModalOpen && (
        <SummaryModal 
            summary={summaryContent}
            onClose={() => setIsSummaryModalOpen(false)}
            onDownload={handleDownloadSummary}
        />
      )}

      {/* HUD Overlay */}
      <div className="absolute top-0 left-0 right-0 h-1/3 bg-black/40 backdrop-blur-sm pointer-events-none text-white flex flex-col">
        <div className="flex-grow p-2 sm:p-4 overflow-y-auto" ref={chatHistoryRef}>
           <div className="flex flex-col gap-2 pointer-events-auto">
             {messages.map((msg, index) => (
               <ChatMessage key={index} message={msg} />
             ))}
             {isSubmitting && !isListening && (
                <div className="self-start text-white/70 italic">
                    Gemini is thinking...
                </div>
             )}
             {isListening && (
                <div className="self-start text-white/70 italic">
                    Listening...
                </div>
             )}
             {error && (
                <div className="bg-red-500/50 p-3 rounded-lg text-white max-w-md self-start">
                    <p className="font-bold">Error</p>
                    <p>{error}</p>
                </div>
             )}
           </div>
        </div>
        <div className="w-full max-w-screen-lg mx-auto p-2 sm:p-4 pointer-events-auto">
           <ChatPrompt 
              inputValue={inputValue}
              onInputChange={handleInputChange}
              onSubmit={handleSubmit}
              isSubmitting={isSubmitting}
              isListening={isListening}
              onToggleListening={handleToggleListening}
           />
        </div>
         <button
            onClick={handleGenerateSummary}
            disabled={isSummarizing || messages.length < 2}
            aria-label={isSummarizing ? "Generating summary" : "Generate session summary"}
            className="absolute top-2 right-14 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors pointer-events-auto disabled:opacity-50 disabled:cursor-not-allowed"
          >
           {isSummarizing ? <SpinnerIcon className="w-5 h-5" /> : <DocumentTextIcon className="w-5 h-5" />}
        </button>
         <button
            onClick={handleSpeakerClick}
            aria-label={getSpeakerIconAndLabel().label}
            className="absolute top-2 right-2 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors pointer-events-auto"
          >
            {getSpeakerIconAndLabel().icon}
        </button>
      </div>
    </div>
  );
};

export default App;