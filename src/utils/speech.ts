// Web Speech API and Gemini TTS utilities for Nila AI Tutor

// Clean markdown and exam symbols into natural spoken English
export function cleanTextForSpeech(text: string): string {
  if (!text) return '';
  
  return text
    // Replace common GCSE abbreviations and symbols
    .replace(/\b(e\.g\.|eg)\b/gi, 'for example')
    .replace(/\b(i\.e\.|ie)\b/gi, 'that is')
    .replace(/\bvs\.?\b/gi, 'versus')
    .replace(/\bCO2\b/g, 'C O 2')
    .replace(/\bO2\b/g, 'O 2')
    .replace(/\bH2O\b/g, 'H 2 O')
    .replace(/\bATP\b/g, 'A T P')
    .replace(/\bDNA\b/g, 'D N A')
    .replace(/\bRNA\b/g, 'R N A')
    .replace(/\bWBC\b/g, 'white blood cells')
    .replace(/\bRP([0-9]+)\b/gi, 'Required Practical $1')
    .replace(/°C/g, ' degrees Celsius')
    .replace(/µm/g, ' micrometres')
    .replace(/nm/g, ' nanometres')
    .replace(/1\/d²/g, 'one over distance squared')
    // Remove markdown formatting
    .replace(/#{1,6}\s+/g, '') // headers
    .replace(/\*\*([^*]+)\*\*/g, '$1') // bold
    .replace(/\*([^*]+)\*/g, '$1') // italic
    .replace(/`([^`]+)`/g, '$1') // inline code
    .replace(/👉|⚠️|✓|✗|🎬|🔬|🧬|💡|🌱|⚡|•/g, '') // icons and bullets
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // links
    .replace(/---+/g, '') // hr
    .replace(/\n+/g, ' ') // newlines to spaces
    .replace(/\s{2,}/g, ' ') // multiple spaces
    .trim();
}

// Cached voices list & listener
let cachedVoices: SpeechSynthesisVoice[] = [];
type VoicesChangedListener = (voices: InstalledVoiceInfo[]) => void;
const voicesChangedListeners: Set<VoicesChangedListener> = new Set();

export function subscribeVoicesChanged(cb: VoicesChangedListener): () => void {
  voicesChangedListeners.add(cb);
  return () => voicesChangedListeners.delete(cb);
}

function updateVoices() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    cachedVoices = window.speechSynthesis.getVoices() || [];
    const list = getInstalledVoices();
    voicesChangedListeners.forEach((cb) => cb(list));
  }
}

if (typeof window !== 'undefined' && window.speechSynthesis) {
  updateVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = updateVoices;
  }
}

export interface InstalledVoiceInfo {
  name: string;
  lang: string;
  isDefault: boolean;
  isLocal: boolean;
  platformCategory: 'Apple (macOS/iOS)' | 'Google Chrome' | 'Microsoft Windows' | 'Standard / Other';
}

export function getInstalledVoices(): InstalledVoiceInfo[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return [];

  // Filter for English voices (or all if none found)
  const englishVoices = voices.filter((v) => v.lang.startsWith('en') || v.lang.includes('GB') || v.lang.includes('US'));
  const voiceList = englishVoices.length > 0 ? englishVoices : voices;

  return voiceList.map((v) => {
    const lower = v.name.toLowerCase();
    let category: 'Apple (macOS/iOS)' | 'Google Chrome' | 'Microsoft Windows' | 'Standard / Other' = 'Standard / Other';
    if (lower.includes('google')) {
      category = 'Google Chrome';
    } else if (lower.includes('microsoft') || lower.includes('natural')) {
      category = 'Microsoft Windows';
    } else if (
      lower.includes('daniel') ||
      lower.includes('oliver') ||
      lower.includes('serena') ||
      lower.includes('siri') ||
      lower.includes('samantha') ||
      lower.includes('karen') ||
      lower.includes('arthur') ||
      lower.includes('kate') ||
      lower.includes('moira') ||
      lower.includes('fiona') ||
      lower.includes('tessa') ||
      lower.includes('alex')
    ) {
      category = 'Apple (macOS/iOS)';
    }

    return {
      name: v.name,
      lang: v.lang,
      isDefault: v.default,
      isLocal: v.localService,
      platformCategory: category,
    };
  });
}

// Select the best British English voice if available
export function getBestUkVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // Preferred British voices
  const ukVoices = voices.filter(
    (v) => v.lang === 'en-GB' || v.lang.startsWith('en_GB') || v.name.toLowerCase().includes('united kingdom') || v.name.toLowerCase().includes('uk')
  );

  if (ukVoices.length > 0) {
    // Prefer Google UK English Female, Google UK English Male, Microsoft George, Hazel, Susan, Oliver, Serena, Daniel
    const preferred = ukVoices.find(
      (v) =>
        v.name.includes('Google') ||
        v.name.includes('Natural') ||
        v.name.includes('Hazel') ||
        v.name.includes('George') ||
        v.name.includes('Susan') ||
        v.name.includes('Oliver') ||
        v.name.includes('Serena') ||
        v.name.includes('Daniel') ||
        v.name.includes('English (United Kingdom)')
    );
    return preferred || ukVoices[0];
  }

  // Fallback to any English voice
  const enVoice = voices.find((v) => v.lang.startsWith('en'));
  return enVoice || voices[0] || null;
}

export function isCloudVoice(voiceName?: string): boolean {
  return voiceName === 'Achird' || voiceName === 'Sulafat' || voiceName === 'Leda';
}

export function getDetectedPlatform(): 'mac' | 'windows' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('mac') || ua.includes('iphone') || ua.includes('ipad')) return 'mac';
  if (ua.includes('win')) return 'windows';
  return 'other';
}

export function findBrowserVoice(voiceName?: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  if (voiceName && voiceName !== 'InstantUK' && !isCloudVoice(voiceName)) {
    const target = voiceName.toLowerCase();
    // 1. Exact match on full name (e.g. "Daniel (Enhanced)" or "Google UK English Female")
    const exact = voices.find((v) => v.name.toLowerCase() === target);
    if (exact) return exact;

    // 2. Exact match on clean name
    const match = voices.find((v) => {
      const vName = v.name.toLowerCase();
      return vName === target || vName.startsWith(target + ' ') || vName.startsWith(target + ' (');
    });
    if (match) return match;

    // 3. Substring match
    const subMatch = voices.find((v) => v.name.toLowerCase().includes(target));
    if (subMatch) return subMatch;
  }

  // 4. Fallback to best UK voice
  return getBestUkVoice();
}

export function previewVoice(voiceName: string, pitch = 1.05, rate = 1.02, onStart?: () => void, onEnd?: () => void) {
  speakUtterance("Hello! I am Nila, your personal AI tutor for GCSE Biology.", {
    voiceName: voiceName as any,
    pitch,
    rate,
    onStart,
    onEnd,
  });
}

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeSpeechRequest: AbortController | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let keepAliveTimer: any = null;

// User gesture unlock and pending autoplay queue
let isUserInteracted = false;
let pendingSpeechItem: { text: string; options: SpeakOptions } | null = null;
type AutoplayBlockListener = (blocked: boolean) => void;
const autoplayBlockListeners: Set<AutoplayBlockListener> = new Set();

export function subscribeAutoplayBlocked(cb: AutoplayBlockListener): () => void {
  autoplayBlockListeners.add(cb);
  return () => autoplayBlockListeners.delete(cb);
}

function notifyAutoplayBlocked(blocked: boolean) {
  autoplayBlockListeners.forEach((cb) => cb(blocked));
}

// Unlock audio playback on first user gesture
export function unlockAudio() {
  if (isUserInteracted) return;
  isUserInteracted = true;
  notifyAutoplayBlocked(false);

  // Resume Web Speech API queue if suspended
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // ignore
    }
  }

  // If there was a pending speech waiting for user gesture, play it now
  if (pendingSpeechItem) {
    const item = pendingSpeechItem;
    pendingSpeechItem = null;
    speakUtterance(item.text, item.options);
  }
}

if (typeof window !== 'undefined') {
  const events = ['click', 'keydown', 'pointerdown', 'touchstart'];
  const handleFirstInteraction = () => {
    unlockAudio();
    events.forEach((evt) => window.removeEventListener(evt, handleFirstInteraction));
  };
  events.forEach((evt) => window.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true }));
}

export function cancelSpeech() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  activeSpeechRequest?.abort();
  activeSpeechRequest = null;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = '';
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  activeUtterance = null;
}

const audioBlobCache = new Map<string, string>();

export interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (err: any) => void;
  rate?: number;
  pitch?: number;
  voiceName?: 'InstantUK' | 'Achird' | 'Sulafat' | 'Leda' | string;
}

let clientTtsQuotaCooldown = 0;

export function isCloudTtsAvailable(): boolean {
  return Date.now() > clientTtsQuotaCooldown;
}

export function speakUtterance(text: string, options: SpeakOptions = {}): SpeechSynthesisUtterance | null {
  if (typeof window === 'undefined') return null;

  cancelSpeech();

  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return null;

  const voiceName = options.voiceName || 'InstantUK';

  // Zero-delay instant browser voice (or fallback when cloud quota is on cooldown)
  if (!isCloudVoice(voiceName) || !isCloudTtsAvailable()) {
    return speakWithBrowserVoice(cleaned, options);
  }

  // Cloud neural voice with instant memory caching
  const cacheKey = `${voiceName}:${cleaned}`;
  if (audioBlobCache.has(cacheKey)) {
    const cachedUrl = audioBlobCache.get(cacheKey)!;
    const audio = new Audio(cachedUrl);
    activeAudio = audio;
    audio.onplay = () => {
      notifyAutoplayBlocked(false);
      options.onStart?.();
    };
    audio.onended = () => {
      options.onEnd?.();
      cancelSpeech();
    };
    audio.onerror = () => {
      cancelSpeech();
      speakWithBrowserVoice(cleaned, options);
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((playErr: any) => {
        if (playErr.name === 'NotAllowedError') {
          pendingSpeechItem = { text: cleaned, options };
          notifyAutoplayBlocked(true);
        } else {
          speakWithBrowserVoice(cleaned, options);
        }
      });
    }
    return null;
  }

  const controller = new AbortController();
  activeSpeechRequest = controller;

  void fetch('/api/tutor/speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleaned, voiceName }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        if (response.status === 429) {
          clientTtsQuotaCooldown = Date.now() + 60000;
        }
        throw new Error(`Gemini speech failed with status ${response.status}`);
      }
      const audioUrl = URL.createObjectURL(await response.blob());
      if (controller.signal.aborted) {
        URL.revokeObjectURL(audioUrl);
        return;
      }

      audioBlobCache.set(cacheKey, audioUrl);
      activeSpeechRequest = null;
      activeAudioUrl = audioUrl;
      const audio = new Audio(audioUrl);
      activeAudio = audio;
      audio.onplay = () => {
        notifyAutoplayBlocked(false);
        options.onStart?.();
      };
      audio.onended = () => {
        options.onEnd?.();
        cancelSpeech();
      };
      audio.onerror = () => {
        const error = new Error('Unable to play Gemini tutor audio');
        options.onError?.(error);
        cancelSpeech();
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        return playPromise.catch((playErr: any) => {
          // If blocked by browser autoplay policy (user hasn't clicked yet)
          if (playErr.name === 'NotAllowedError') {
            console.info('Speech autoplay awaiting user gesture:', playErr.message);
            pendingSpeechItem = { text: cleaned, options };
            notifyAutoplayBlocked(true);
            return;
          }
          throw playErr;
        });
      }
    })
    .catch((error) => {
      if (controller.signal.aborted) return;
      clientTtsQuotaCooldown = Date.now() + 60000;
      activeSpeechRequest = null;
      speakWithBrowserVoice(cleaned, options);
    });

  return null;
}

function speakWithBrowserVoice(cleaned: string, options: SpeakOptions): SpeechSynthesisUtterance | null {
  if (!window.speechSynthesis) {
    options.onError?.(new Error('Speech synthesis is not supported'));
    return null;
  }

  // Unpause/resume speech synthesis queue if paused
  try {
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore
  }

  const utterance = new SpeechSynthesisUtterance(cleaned);
  activeUtterance = utterance; // Prevent garbage collection in Chrome

  const voice = findBrowserVoice(options.voiceName);
  if (voice) {
    utterance.voice = voice;
  }
  utterance.rate = options.rate || 1.02; // slightly dynamic, engaging pace
  utterance.pitch = options.pitch || 1.05; // clear, encouraging tutor pitch

  utterance.onstart = () => {
    notifyAutoplayBlocked(false);
    options.onStart?.();

    // Chrome bug workaround: keep utterance alive for long explanations
    if (keepAliveTimer) clearInterval(keepAliveTimer);
    keepAliveTimer = setInterval(() => {
      if (window.speechSynthesis && window.speechSynthesis.speaking) {
        window.speechSynthesis.pause();
        window.speechSynthesis.resume();
      } else {
        clearInterval(keepAliveTimer);
        keepAliveTimer = null;
      }
    }, 10000);
  };

  utterance.onend = () => {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
    activeUtterance = null;
    options.onEnd?.();
  };

  utterance.onerror = (e) => {
    if (keepAliveTimer) {
      clearInterval(keepAliveTimer);
      keepAliveTimer = null;
    }
    activeUtterance = null;
    if (e.error === 'not-allowed') {
      console.info('Browser speech synthesis blocked by autoplay policy.');
      pendingSpeechItem = { text: cleaned, options };
      notifyAutoplayBlocked(true);
      return;
    }
    if (e.error !== 'canceled' && e.error !== 'interrupted') {
      console.warn('Speech synthesis error:', e);
      options.onError?.(e);
    }
  };

  try {
    window.speechSynthesis.speak(utterance);
    return utterance;
  } catch (err: any) {
    if (err?.name === 'NotAllowedError') {
      pendingSpeechItem = { text: cleaned, options };
      notifyAutoplayBlocked(true);
    } else {
      console.warn('SpeechSynthesis speak failed:', err);
      options.onError?.(err);
    }
    return null;
  }
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  );
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.speechSynthesis);
}
