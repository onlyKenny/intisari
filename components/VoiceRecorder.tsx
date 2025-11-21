'use client';

import { useState, useRef, useEffect } from 'react';
import { Mic, Square, Loader2, AlertCircle } from 'lucide-react';
import { processAudio } from '@/app/actions';
import { Note } from '@/types';

interface VoiceRecorderProps {
    onNoteCreated: (note: Note) => void;
}

// Add type definition for Web Speech API
declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

export default function VoiceRecorder({ onNoteCreated }: VoiceRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [duration, setDuration] = useState(0);
    const [liveTranscript, setLiveTranscript] = useState('');

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const recognitionRef = useRef<any>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (recognitionRef.current) recognitionRef.current.stop();
        };
    }, []);

    const startRecording = async () => {
        try {
            setError(null);
            setLiveTranscript('');

            // 1. Setup Audio Recording
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);

            mediaRecorderRef.current = mediaRecorder;
            chunksRef.current = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorder.onstop = async () => {
                const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });

                // Stop recognition if it's still running
                if (recognitionRef.current) {
                    recognitionRef.current.stop();
                }

                await handleProcessing(audioBlob);

                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };

            // 2. Setup Speech Recognition for Live Subtitles
            if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
                const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
                const recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'id-ID'; // Set to Indonesian

                recognition.onresult = (event: any) => {
                    let interimTranscript = '';
                    let finalTranscript = '';

                    for (let i = event.resultIndex; i < event.results.length; ++i) {
                        if (event.results[i].isFinal) {
                            finalTranscript += event.results[i][0].transcript;
                        } else {
                            interimTranscript += event.results[i][0].transcript;
                        }
                    }
                    // Update live transcript with the latest interim result
                    // We append it to any previous final text if we were tracking it, 
                    // but for "subtitle" style, just showing the current active phrase is often enough.
                    // However, let's show the accumulating text for better context.
                    setLiveTranscript(prev => {
                        // A simple approach: just show what the API gives us for the current session
                        // The API accumulates results in `results` list if continuous=true
                        const currentText = Array.from(event.results)
                            .map((result: any) => result[0].transcript)
                            .join('');
                        return currentText;
                    });
                };

                recognition.onerror = (event: any) => {
                    console.error('Speech recognition error', event.error);
                    // Don't stop the main recording, just log the error
                };

                recognitionRef.current = recognition;
                recognition.start();
            } else {
                console.warn('Web Speech API not supported in this browser');
            }

            mediaRecorder.start();
            setIsRecording(true);

            // Start timer
            setDuration(0);
            timerRef.current = setInterval(() => {
                setDuration(prev => prev + 1);
            }, 1000);

        } catch (err) {
            console.error('Error accessing microphone:', err);
            setError('Could not access microphone. Please ensure permissions are granted.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            // Request final data chunk before stopping
            if (mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.requestData();
                mediaRecorderRef.current.stop();
            }
            setIsRecording(false);
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        }
    };

    const handleProcessing = async (audioBlob: Blob) => {
        setIsProcessing(true);
        try {
            const formData = new FormData();
            formData.append('audio', audioBlob, 'recording.webm');

            if (audioBlob.size === 0) {
                throw new Error('Recording failed: Audio data is empty.');
            }

            const result = await processAudio(formData);

            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = () => {
                const base64Audio = reader.result as string;

                const newNote: Note = {
                    id: Date.now().toString(),
                    date: new Date().toLocaleString(),
                    title: result.title || 'Untitled Note',
                    transcript: result.transcript,
                    summary: result.summary,
                    translations: result.translations,
                    audioBase64: base64Audio
                };

                onNoteCreated(newNote);
                setIsProcessing(false);
                setDuration(0);
                setLiveTranscript(''); // Clear subtitles
            };

        } catch (err) {
            console.error('Processing error:', err);
            setError('Failed to process audio. Please try again.');
            setIsProcessing(false);
        }
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="flex flex-col items-center justify-center p-8 w-full max-w-md mx-auto">
            <div className="relative mb-8 group">
                {/* Pulse Effects */}
                {isRecording && (
                    <>
                        <div className="absolute inset-0 rounded-full bg-red-500 opacity-20 recording-pulse" />
                        <div className="absolute inset-0 rounded-full bg-red-500 opacity-20 recording-pulse" style={{ animationDelay: '0.5s' }} />
                    </>
                )}

                {/* Main Button */}
                <button
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={isProcessing}
                    className={`
            relative z-10 flex items-center justify-center w-24 h-24 rounded-full 
            transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105
            ${isRecording
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-gradient-to-br from-blue-500 to-purple-600 text-white'
                        }
            ${isProcessing ? 'opacity-70 cursor-not-allowed' : ''}
          `}
                >
                    {isProcessing ? (
                        <Loader2 className="w-10 h-10 animate-spin" />
                    ) : isRecording ? (
                        <Square className="w-8 h-8 fill-current" />
                    ) : (
                        <Mic className="w-10 h-10" />
                    )}
                </button>
            </div>

            {/* Live Subtitles - Now closer to the button */}
            {isRecording && liveTranscript && (
                <div className="absolute top-full mt-4 left-0 right-0 px-4 pointer-events-none flex justify-center z-30">
                    <div className="bg-black/60 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-center max-w-lg animate-in fade-in slide-in-from-top-2">
                        <p className="text-lg font-medium leading-relaxed">
                            {liveTranscript.slice(-100)}
                        </p>
                    </div>
                </div>
            )}

            {/* Status Text */}
            <div className="text-center space-y-2 h-16 relative z-20">
                {isProcessing ? (
                    <p className="text-blue-400 font-medium animate-pulse">
                        Processing with Gemini AI...
                    </p>
                ) : isRecording ? (
                    <div className="space-y-1">
                        <p className="text-red-400 font-medium tracking-wide">RECORDING</p>
                        <p className="text-2xl font-mono font-bold text-slate-200">{formatTime(duration)}</p>
                    </div>
                ) : (
                    <p className="text-slate-400">Tap microphone to start recording</p>
                )}
            </div>

            {/* Error Message */}
            {error && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-2 text-red-400 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
}
