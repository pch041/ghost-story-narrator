import { useState, useRef, useCallback, useEffect } from 'react';
import { decode, decodeAudioData } from '../utils/audio';

const SAMPLE_RATE = 24000;

export const useAudioPlayer = (audioData: string | null) => {
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Initialize AudioContext and GainNode
  useEffect(() => {
    if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
            const context = new AudioContext({ sampleRate: SAMPLE_RATE });
            audioContextRef.current = context;
            const gainNode = context.createGain();
            gainNode.connect(context.destination);
            gainNodeRef.current = gainNode;
        } else {
            console.error("Web Audio API is not supported in this browser.");
        }
    }
    
    // Cleanup on unmount
    return () => {
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
        }
    };
  }, []);
  
  const setVolume = useCallback((newVolume: number) => {
    if (gainNodeRef.current && audioContextRef.current) {
      const clampedVolume = Math.max(0, Math.min(1, newVolume));
      gainNodeRef.current.gain.setTargetAtTime(clampedVolume, audioContextRef.current.currentTime, 0.01);
    }
  }, []);


  const stop = useCallback(() => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
    setIsPlaying(false);
  }, []);
  
  // When new audio data is set, stop any currently playing audio
  useEffect(() => {
    stop();
  }, [audioData, stop]);


  const play = useCallback(async () => {
    if (!audioData || isPlaying || !audioContextRef.current || !gainNodeRef.current) return;
    
    if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
    }

    setIsPlaying(true);
    
    try {
      const rawAudio = decode(audioData);
      const audioBuffer = await decodeAudioData(
        rawAudio,
        audioContextRef.current,
        SAMPLE_RATE,
        1
      );

      const sourceNode = audioContextRef.current.createBufferSource();
      sourceNode.buffer = audioBuffer;
      sourceNode.connect(gainNodeRef.current);
      sourceNode.onended = () => {
          setIsPlaying(false);
          sourceNodeRef.current = null;
      };
      sourceNode.start();
      sourceNodeRef.current = sourceNode;
    } catch (error) {
        console.error("Error playing audio:", error);
        setIsPlaying(false);
    }

  }, [audioData, isPlaying]);

  return { play, stop, isPlaying, setVolume };
};