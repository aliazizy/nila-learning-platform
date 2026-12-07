import { FC, useState, useEffect } from 'react';
import { StudentModel, ExamBoard, Tier, NarratorVoice, AiProvider, AiModelId } from '../types';
import { DEFAULT_STUDENT_MODEL, saveStudentModel } from '../data/defaultStudent';
import { X, Save, RotateCcw, Volume2, Square, Laptop, Sliders, Sparkles, Info, Bot } from 'lucide-react';
import { 
  previewVoice, 
  cancelSpeech, 
  getDetectedPlatform, 
  isCloudVoice, 
  getInstalledVoices, 
  subscribeVoicesChanged, 
  InstalledVoiceInfo 
} from '../utils/speech';
import confetti from 'canvas-confetti';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentModel;
  onUpdateStudent: (updated: StudentModel) => void;
}

export const SettingsModal: FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  student,
  onUpdateStudent,
}) => {
  const [name, setName] = useState(student.name);
  const [examBoard, setExamBoard] = useState<ExamBoard>(student.examBoard);
  const [tier, setTier] = useState<Tier>(student.tier);
  const [targetGrade, setTargetGrade] = useState<number>(student.targetGrade);
  const [aiProvider, setAiProvider] = useState<AiProvider>(student.aiProvider || 'mistral');
  const [aiModel, setAiModel] = useState<AiModelId>(student.aiModel || 'mistral-medium-3.5');
  const [narratorVoice, setNarratorVoice] = useState<NarratorVoice>(student.narratorVoice || 'InstantUK');
  const [voicePitch, setVoicePitch] = useState<number>(student.voicePitch ?? 1.05);
  const [voiceRate, setVoiceRate] = useState<number>(student.voiceRate ?? 1.02);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [detectedPlatform, setDetectedPlatform] = useState<'mac' | 'windows' | 'other'>('mac');
  const [installedVoices, setInstalledVoices] = useState<InstalledVoiceInfo[]>([]);

  useEffect(() => {
    setDetectedPlatform(getDetectedPlatform());
    setInstalledVoices(getInstalledVoices());

    const unsubscribe = subscribeVoicesChanged((voices) => {
      setInstalledVoices(voices);
    });

    return () => {
      unsubscribe();
      cancelSpeech();
    };
  }, []);

  if (!isOpen) return null;

  const handleProviderChange = (provider: AiProvider) => {
    setAiProvider(provider);
    if (provider === 'mistral') {
      setAiModel('mistral-medium-3.5');
    } else if (provider === 'ollama') {
      setAiModel('gemma3');
    } else {
      setAiModel('gemini-3.5-flash-lite');
    }
  };

  const handleTestVoice = () => {
    if (isPreviewing) {
      cancelSpeech();
      setIsPreviewing(false);
      return;
    }
    setIsPreviewing(true);
    previewVoice(
      narratorVoice,
      voicePitch,
      voiceRate,
      () => setIsPreviewing(true),
      () => setIsPreviewing(false)
    );
  };

  const applyPreset = (preset: 'warm' | 'energetic' | 'examiner' | 'calm') => {
    if (preset === 'warm') {
      setVoicePitch(1.05);
      setVoiceRate(1.02);
    } else if (preset === 'energetic') {
      setVoicePitch(1.15);
      setVoiceRate(1.10);
    } else if (preset === 'examiner') {
      setVoicePitch(0.94);
      setVoiceRate(0.96);
    } else if (preset === 'calm') {
      setVoicePitch(1.00);
      setVoiceRate(0.92);
    }
  };

  const handleSave = () => {
    cancelSpeech();
    const updated: StudentModel = {
      ...student,
      name,
      examBoard,
      tier,
      targetGrade,
      aiProvider,
      aiModel,
      narratorVoice,
      voicePitch,
      voiceRate,
    };
    onUpdateStudent(updated);
    saveStudentModel(updated);
    confetti({ particleCount: 30, spread: 40 });
    onClose();
  };

  const handleResetToDefault = () => {
    if (window.confirm('Reset student profile and mastery data back to defaults?')) {
      cancelSpeech();
      onUpdateStudent(DEFAULT_STUDENT_MODEL);
      saveStudentModel(DEFAULT_STUDENT_MODEL);
      onClose();
    }
  };

  // Group installed voices
  const appleVoices = installedVoices.filter(v => v.platformCategory === 'Apple (macOS/iOS)');
  const googleVoices = installedVoices.filter(v => v.platformCategory === 'Google Chrome');
  const msVoices = installedVoices.filter(v => v.platformCategory === 'Microsoft Windows');
  const otherInstalled = installedVoices.filter(v => v.platformCategory === 'Standard / Other');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-7 max-w-lg w-full shadow-xl space-y-5 text-gray-900 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚙️</span>
            <h3 className="text-base font-extrabold text-gray-900">Student & AI Engine Settings</h3>
          </div>
          <button
            onClick={() => {
              cancelSpeech();
              onClose();
            }}
            className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Fields */}
        <div className="space-y-4 text-xs">
          <div>
            <label className="text-gray-700 font-semibold block mb-1">Student Name:</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-gray-900 focus:outline-none transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-gray-700 font-semibold block mb-1">Exam Board:</label>
              <select
                value={examBoard}
                onChange={(e) => setExamBoard(e.target.value as ExamBoard)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:border-emerald-500"
              >
                <option value="AQA">AQA</option>
                <option value="Edexcel">Edexcel</option>
                <option value="OCR">OCR (Gateway / 21st C)</option>
                <option value="Eduqas">Eduqas / WJEC</option>
              </select>
            </div>

            <div>
              <label className="text-gray-700 font-semibold block mb-1">Exam Tier:</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as Tier)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:border-emerald-500"
              >
                <option value="Higher">Higher (Grades 4-9)</option>
                <option value="Foundation">Foundation (Grades 1-5)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-gray-700 font-semibold block mb-1">Target Grade (1 to 9):</label>
            <select
              value={targetGrade}
              onChange={(e) => setTargetGrade(Number(e.target.value))}
              className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:border-emerald-500"
            >
              {[9, 8, 7, 6, 5, 4].map((g) => (
                <option key={g} value={g}>
                  Grade {g} {g === 9 ? '(Top 3% Exceptional)' : g === 8 ? '(A* Equivalent)' : g === 7 ? '(A Equivalent)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* AI Provider & Intelligence Model */}
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-gray-900 font-bold flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-600" />
                <span>AI Tutor Intelligence Engine</span>
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200/60">
                Multi-AI Engine
              </span>
            </div>

            {/* Provider selector tabs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleProviderChange('mistral')}
                className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                  aiProvider === 'mistral'
                    ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/20 text-amber-950'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="text-base mt-0.5">🌪️</span>
                <div>
                  <div className="font-extrabold text-xs flex items-center gap-1">
                    <span>Mistral AI</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-amber-200/70 text-amber-900 rounded-md font-bold">Medium 3.5</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-0.5">Analytical fluency & deep GCSE Socratic reasoning</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleProviderChange('gemini')}
                className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                  aiProvider === 'gemini'
                    ? 'bg-blue-50/80 border-blue-300 ring-2 ring-blue-400/20 text-blue-950'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="text-base mt-0.5">✨</span>
                <div>
                  <div className="font-extrabold text-xs flex items-center gap-1">
                    <span>Google Gemini</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-blue-200/70 text-blue-900 rounded-md font-bold">Flash 3.5</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-0.5">Ultra-fast response speed & multimodal support</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleProviderChange('ollama')}
                className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                  aiProvider === 'ollama'
                    ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400/20 text-emerald-950'
                    : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <span className="text-base mt-0.5">🦙</span>
                <div>
                  <div className="font-extrabold text-xs flex items-center gap-1">
                    <span>Local Ollama</span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-emerald-200/70 text-emerald-900 rounded-md font-bold">Gemma 3</span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-0.5">Private local inference with Gemini fallback</p>
                </div>
              </button>
            </div>

            {/* Model Selector Dropdown */}
            <div>
              <label className="text-[11px] font-semibold text-gray-700 block mb-1">Active Model Identifier:</label>
              <select
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value as AiModelId)}
                className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:border-indigo-500"
              >
                {aiProvider === 'mistral' ? (
                  <>
                    <option value="mistral-medium-3.5">🌪️ Mistral Medium 3.5 (Recommended — Elite Socratic Tutor)</option>
                    <option value="mistral-large-latest">🌪️ Mistral Large (Complex 6-Marker Marking & Reasoning)</option>
                    <option value="mistral-small-latest">🌪️ Mistral Small (Rapid Low-Latency Feedback)</option>
                  </>
                ) : aiProvider === 'ollama' ? (
                  <option value="gemma3">🦙 Gemma 3 via Ollama (Local)</option>
                ) : (
                  <>
                    <option value="gemini-3.5-flash-lite">✨ Gemini 3.5 Flash Lite (Recommended — Fast & Responsive)</option>
                    <option value="gemini-3.1-flash">✨ Gemini 3.1 Flash (High Reasoning & Accuracy)</option>
                    <option value="gemini-3.7-flash">✨ Gemini 3.7 Flash (Deep Socratic Interventions)</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Voice Selector Section */}
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-gray-900 font-bold flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-emerald-600" />
                <span>Nila Voice & Persona</span>
              </label>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold flex items-center gap-1 border border-emerald-200/60">
                <Laptop className="w-3 h-3" />
                <span>{detectedPlatform === 'mac' ? 'macOS / Apple Device' : detectedPlatform === 'windows' ? 'Windows / Edge' : 'Web Browser'}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={narratorVoice}
                onChange={(e) => setNarratorVoice(e.target.value as NarratorVoice)}
                className="flex-1 bg-gray-50 border border-gray-300 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:border-emerald-500"
              >
                <optgroup label="⚡ Instant British Voice (0ms Latency - Recommended)">
                  <option value="InstantUK">⚡ Auto Best British Voice (Fastest)</option>
                </optgroup>

                {/* Show Live Detected Browser Voices if available */}
                {googleVoices.length > 0 && (
                  <optgroup label="🌐 Google Chrome Voices (Distinct Accents)">
                    {googleVoices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}

                {appleVoices.length > 0 && (
                  <optgroup label="🍎 macOS / iOS Installed Voices">
                    {appleVoices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}

                {msVoices.length > 0 && (
                  <optgroup label="🪟 Windows / Edge Installed Voices">
                    {msVoices.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}

                {otherInstalled.length > 0 && (
                  <optgroup label="🎙️ Other System Voices">
                    {otherInstalled.slice(0, 10).map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </optgroup>
                )}

                {/* Fallback Static List if voices have not yet loaded */}
                {installedVoices.length === 0 && (
                  <>
                    <optgroup label="🍎 macOS / iOS British Voices">
                      <option value="Daniel">Daniel (Apple British Male)</option>
                      <option value="Oliver">Oliver (Apple British Male)</option>
                      <option value="Serena">Serena (Apple British Female)</option>
                      <option value="Siri">Apple Siri (British)</option>
                      <option value="Kate">Kate (Apple British Female)</option>
                    </optgroup>

                    <optgroup label="🌐 Google Chrome Voices">
                      <option value="Google UK English Female">Google UK English Female (Chrome)</option>
                      <option value="Google UK English Male">Google UK English Male (Chrome)</option>
                    </optgroup>

                    <optgroup label="🪟 Windows & Microsoft Edge Voices">
                      <option value="Microsoft George">Microsoft George (Windows UK Male)</option>
                      <option value="Microsoft Hazel">Microsoft Hazel (Windows UK Female)</option>
                      <option value="Microsoft Susan">Microsoft Susan (Windows UK Female)</option>
                    </optgroup>
                  </>
                )}

                <optgroup label="☁️ Gemini Cloud Neural Voices (Streaming)">
                  <option value="Achird">Achird — Gemini Cloud (Warm & Friendly)</option>
                  <option value="Sulafat">Sulafat — Gemini Cloud (Reassuring)</option>
                  <option value="Leda">Leda — Gemini Cloud (Youthful & Clear)</option>
                </optgroup>
              </select>

              <button
                type="button"
                onClick={handleTestVoice}
                title={isPreviewing ? "Stop Preview" : "Listen to Voice Preview"}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs flex-shrink-0 ${
                  isPreviewing
                    ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                }`}
              >
                {isPreviewing ? <Square className="w-3.5 h-3.5 fill-current" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isPreviewing ? 'Stop' : 'Test'}</span>
              </button>
            </div>

            {/* Voice Persona Presets */}
            <div className="bg-gray-50 border border-gray-200/80 rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-gray-700 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Tutor Tone Presets:</span>
                </span>
                <span className="text-gray-500">Quickly customize persona</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset('warm')}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition text-left flex flex-col ${
                    Math.abs(voicePitch - 1.05) < 0.03 && Math.abs(voiceRate - 1.02) < 0.03
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold'
                      : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span>🌟 Warm Tutor</span>
                  <span className="text-[9px] text-gray-500">Natural & Engaging</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('energetic')}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition text-left flex flex-col ${
                    Math.abs(voicePitch - 1.15) < 0.03 && Math.abs(voiceRate - 1.10) < 0.03
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold'
                      : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span>⚡ Energetic</span>
                  <span className="text-[9px] text-gray-500">Dynamic & Upbeat</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('examiner')}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition text-left flex flex-col ${
                    Math.abs(voicePitch - 0.94) < 0.03 && Math.abs(voiceRate - 0.96) < 0.03
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold'
                      : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span>🎯 Examiner</span>
                  <span className="text-[9px] text-gray-500">Sharp & Focused</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('calm')}
                  className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition text-left flex flex-col ${
                    Math.abs(voicePitch - 1.00) < 0.03 && Math.abs(voiceRate - 0.92) < 0.03
                      ? 'bg-emerald-100 border-emerald-300 text-emerald-900 font-bold'
                      : 'bg-white border-gray-200 hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span>🌿 Calm Pace</span>
                  <span className="text-[9px] text-gray-500">Relaxed & Steady</span>
                </button>
              </div>

              {/* Pitch & Speed Sliders */}
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-gray-200/60">
                <div>
                  <div className="flex justify-between text-[10px] text-gray-600 mb-1">
                    <span className="font-semibold">Voice Pitch</span>
                    <span>{voicePitch.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={voicePitch}
                    onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-gray-600 mb-1">
                    <span className="font-semibold">Speaking Pace</span>
                    <span>{voiceRate.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={voiceRate}
                    onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                </div>
              </div>
            </div>

            {/* Note on macOS voices */}
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-100 text-[11px] text-blue-800 flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="leading-snug">
                <span className="font-semibold">Tip for macOS & Chrome:</span> In Google Chrome, try <strong>Google UK English Female</strong> vs <strong>Google UK English Male</strong> for distinct accents. On Mac/Safari, extra Apple voices (Oliver, Serena) can be enabled in <em>macOS System Settings → Accessibility → Spoken Content</em>.
              </div>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-2 flex items-center justify-between gap-3 border-t border-gray-100">
          <button
            onClick={handleResetToDefault}
            className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 border border-gray-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Data</span>
          </button>

          <button
            onClick={handleSave}
            className="flex-1 py-2 px-4 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile & Voice</span>
          </button>
        </div>
      </div>
    </div>
  );
};
