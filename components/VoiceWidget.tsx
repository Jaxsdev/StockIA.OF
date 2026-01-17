
import React, { useState, useEffect, useRef } from 'react';

interface VoiceWidgetProps {
    onResult: (text: string) => void;
    isProcessing: boolean;
}

export const VoiceWidget: React.FC<VoiceWidgetProps> = ({ onResult, isProcessing }) => {
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef<any>(null);

    useEffect(() => {
        // Initialize Speech Recognition
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = 'es-ES';

            recognitionRef.current.onresult = (event: any) => {
                const text = event.results[0][0].transcript;
                onResult(text);
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
        }
    }, [onResult]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'F2' && !isListening && !isProcessing) {
                setIsListening(true);
                recognitionRef.current?.start();
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'F2' && isListening) {
                recognitionRef.current?.stop();
                setIsListening(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [isListening, isProcessing]);

    if (!isListening && !isProcessing) return null;

    return (
        <div className="fixed bottom-10 left-1/2 transform -translate-x-1/2 z-50">
            <div className={`p-6 rounded-full flex items-center gap-4 shadow-2xl transition-all ${isListening ? 'bg-red-500 scale-110' : 'bg-primary'}`}>
                <span className={`material-symbols-outlined text-white text-3xl ${isListening ? 'animate-pulse' : 'animate-spin'}`}>
                    {isListening ? 'mic' : 'sync'}
                </span>
                <span className="text-white font-black text-lg">
                    {isListening ? 'Escuchando (Suelta F2)...' : 'Procesando...'}
                </span>
            </div>
        </div>
    );
};
