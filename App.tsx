import React, { useState, useCallback, useEffect } from 'react';
import { generateSpeech } from './services/geminiService';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { SpeakerWaveIcon, PlayCircleIcon, StopCircleIcon, SparklesIcon, LoadingSpinnerIcon, DownloadIcon } from './components/icons';
import { createWavBlob } from './utils/audio';
import { decode } from './utils/audio';

type VoiceOption = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
const AVAILABLE_VOICES: VoiceOption[] = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

const App: React.FC = () => {
  const [text, setText] = useState<string>(
    () => localStorage.getItem('ghostStoryText') || 'เมื่อคืน… ผมสะดุ้งตื่น เพราะเห็น ‘ใครสักคน’ ยืนอยู่ปลายเตียง… ทั้งที่ผมอยู่ห้องคนเดียว'
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVoice, setSelectedVoice] = useState<VoiceOption>(
    () => (localStorage.getItem('ghostStoryVoice') as VoiceOption) || 'Kore'
  );
  const [speakingRate, setSpeakingRate] = useState<number>(
    () => parseFloat(localStorage.getItem('ghostStoryRate') || '1.0')
  );
  const [pitch, setPitch] = useState<number>(
    () => parseFloat(localStorage.getItem('ghostStoryPitch') || '0')
  );
  const [audioData, setAudioData] = useState<string | null>(
    () => localStorage.getItem('ghostStoryAudio')
  );
  const [volume, setVolume] = useState<number>(
    () => parseFloat(localStorage.getItem('ghostStoryVolume') || '1.0')
  );

  const { play, stop, isPlaying, setVolume: setAudioPlayerVolume } = useAudioPlayer(audioData);

  useEffect(() => {
    localStorage.setItem('ghostStoryText', text);
  }, [text]);

  useEffect(() => {
    localStorage.setItem('ghostStoryVoice', selectedVoice);
  }, [selectedVoice]);

  useEffect(() => {
    localStorage.setItem('ghostStoryRate', String(speakingRate));
  }, [speakingRate]);

  useEffect(() => {
    localStorage.setItem('ghostStoryPitch', String(pitch));
  }, [pitch]);

  useEffect(() => {
    if (audioData) {
      localStorage.setItem('ghostStoryAudio', audioData);
    } else {
      localStorage.removeItem('ghostStoryAudio');
    }
  }, [audioData]);

  useEffect(() => {
    localStorage.setItem('ghostStoryVolume', String(volume));
    setAudioPlayerVolume(volume);
  }, [volume, setAudioPlayerVolume]);

  const handleGenerateSpeech = useCallback(async () => {
    if (!text.trim()) {
      setError('Please enter some text to generate speech.');
      return;
    }
    setIsLoading(true);
    setError(null);
    if (isPlaying) {
      stop();
    }

    try {
      const audioBase64 = await generateSpeech(text, selectedVoice, speakingRate, pitch);
      setAudioData(audioBase64);
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to generate speech: ${errorMessage}`);
      setAudioData(null);
    } finally {
      setIsLoading(false);
    }
  }, [text, isPlaying, stop, selectedVoice, speakingRate, pitch]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      stop();
    } else if (audioData) {
      play();
    }
  };

  const handleDownload = () => {
    if (!audioData) return;

    try {
        const pcmData = decode(audioData);
        const wavBlob = createWavBlob(pcmData);
        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `ghost-story-${selectedVoice}.wav`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    } catch (e) {
        console.error("Failed to prepare audio for download", e);
        setError("Could not prepare the audio file for download.");
    }
  };


  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-2xl mx-auto space-y-8">
        <header className="text-center">
          <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500 flex items-center justify-center gap-3">
            <SpeakerWaveIcon className="w-10 h-10" />
            Ghost Story Narrator
          </h1>
          <p className="text-gray-400 mt-2">
            Bring your spooky stories to life with Gemini's voice.
          </p>
        </header>

        <main className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-2xl shadow-indigo-500/10 border border-gray-700">
          <div className="space-y-8">
            <div className="flex flex-col space-y-2">
              <label htmlFor="story-text" className="text-sm font-medium text-gray-300">
                Your Spooky Story
              </label>
              <textarea
                id="story-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter your story here..."
                className="w-full h-40 p-4 bg-gray-900/70 border border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-300 resize-none text-gray-200 placeholder-gray-500"
                disabled={isLoading}
              />
            </div>

            <div className="flex flex-col space-y-2">
              <label htmlFor="voice-select" className="text-sm font-medium text-gray-300">
                Choose a Voice
              </label>
              <select
                id="voice-select"
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value as VoiceOption)}
                disabled={isLoading}
                className="w-full p-3 bg-gray-900/70 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-300 text-gray-200 appearance-none bg-no-repeat bg-right-in-select"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%239ca3af' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                  backgroundPosition: 'right 0.75rem center',
                  backgroundSize: '1.5em 1.5em',
                  paddingRight: '2.5rem',
                }}
              >
                {AVAILABLE_VOICES.map((voice) => (
                  <option key={voice} value={voice} className="bg-gray-800">
                    {voice}
                  </option>
                ))}
              </select>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
              <div className="flex flex-col space-y-3">
                <div className="flex justify-between items-center">
                  <label htmlFor="rate-slider" className="text-sm font-medium text-gray-300">
                    Speaking Rate
                  </label>
                  <span className="text-sm font-mono text-purple-300 bg-gray-900/50 px-2 py-0.5 rounded">
                    {speakingRate.toFixed(2)}
                  </span>
                </div>
                <input
                  id="rate-slider"
                  type="range"
                  min="0.25"
                  max="4.0"
                  step="0.05"
                  value={speakingRate}
                  onChange={(e) => setSpeakingRate(parseFloat(e.target.value))}
                  disabled={isLoading}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>

              <div className="flex flex-col space-y-3">
                <div className="flex justify-between items-center">
                  <label htmlFor="pitch-slider" className="text-sm font-medium text-gray-300">
                    Pitch
                  </label>
                  <span className="text-sm font-mono text-indigo-300 bg-gray-900/50 px-2 py-0.5 rounded">
                    {pitch.toFixed(1)}
                  </span>
                </div>
                <input
                  id="pitch-slider"
                  type="range"
                  min="-20.0"
                  max="20.0"
                  step="0.5"
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  disabled={isLoading}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>
            </div>

            {error && <p className="text-red-400 text-sm text-center">{error}</p>}

            <div className="flex flex-col items-center justify-center gap-4 pt-2">
              <button
                onClick={handleGenerateSpeech}
                disabled={isLoading || !text.trim()}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:bg-indigo-900/50 disabled:text-gray-400 disabled:cursor-not-allowed transition-all duration-300 shadow-lg shadow-indigo-500/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinnerIcon className="w-5 h-5" />
                    Generating...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-5 h-5" />
                    Generate Speech
                  </>
                )}
              </button>

              {audioData && !isLoading && (
                <div className="w-full bg-gray-800/20 border border-gray-700 rounded-xl p-4 mt-4 space-y-4 shadow-inner">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <button
                      onClick={handlePlayToggle}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-all duration-300 shadow-lg shadow-purple-500/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500"
                    >
                      {isPlaying ? (
                        <>
                          <StopCircleIcon className="w-6 h-6" />
                          Stop
                        </>
                      ) : (
                        <>
                          <PlayCircleIcon className="w-6 h-6" />
                          Play Audio
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleDownload}
                      className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-teal-600 rounded-lg hover:bg-teal-700 transition-all duration-300 shadow-lg shadow-teal-500/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-teal-500"
                    >
                      <DownloadIcon className="w-6 h-6" />
                      Download WAV
                    </button>
                  </div>
                   <div className="w-full flex items-center gap-3 pt-2">
                      <SpeakerWaveIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                      <input
                          id="volume-slider"
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={volume}
                          onChange={(e) => setVolume(parseFloat(e.target.value))}
                          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                          aria-label="Volume control"
                      />
                      <span className="text-sm w-16 text-center font-mono text-teal-300 bg-gray-700/50 px-2 py-0.5 rounded">
                          {`${Math.round(volume * 100)}%`}
                      </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;