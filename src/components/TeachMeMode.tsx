import { FC, useState, useEffect, useRef } from 'react';
import { StudentModel, TopicId, AppView } from '../types';
import { GCSE_TOPICS } from '../data/curriculum';
import { MISCONCEPTIONS_DATABASE } from '../data/misconceptions';
import { DiagramVisualizer, DiagramType } from './DiagramVisualizer';
import { 
  GraduationCap, 
  Send, 
  Sparkles, 
  AlertTriangle, 
  BookOpen, 
  CheckCircle2, 
  HelpCircle, 
  ArrowRight, 
  ArrowUpRight,
  RotateCcw,
  Layers,
  ChevronDown,
  ChevronUp,
  Film,
  Play,
  Video,
  Mic,
  MicOff,
  Volume2,
  ExternalLink,
  Clock,
  Award,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  cancelSpeech,
  unlockAudio,
  subscribeAutoplayBlocked,
  isCloudVoice,
  isSpeechRecognitionSupported,
} from '../utils/speech';
import { NilaAvatar, NilaSpark } from './NilaBrand';
import { useAuth } from '../context/AuthContext';
import { FlashcardDeck } from '../types/studyManagement';
import { FlashcardPlayerModal } from './study/FlashcardPlayerModal';
import { fetchDecksForTopic, fetchDeckProgress, DeckLearnerProgress } from '../services/studyService';

interface TeachMeModeProps {
  student: StudentModel;
  initialTopicId?: TopicId;
  initialMisconceptionId?: string;
  onNavigate: (view: AppView, metadata?: any) => void;
  onUpdateStudent: (updated: StudentModel) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'tutor';
  content: string;
  timestamp: string;
  isVoice?: boolean;
}

interface ClassroomLessonStep {
  type: 'diagnostic' | 'teach' | 'guided_practice' | 'exit_check';
  title: string;
  minutes: number;
  boardHeading: string;
  boardPoints: string[];
  tutorPrompt: string;
  checkQuestion: string;
  evidenceCitationIds: string[];
}

interface ClassroomLessonPlan {
  id: string;
  title: string;
  objective: string;
  durationMinutes: number;
  topicId: string;
  subtopicId: string;
  steps: ClassroomLessonStep[];
  currentStepIndex: number;
  status: 'active' | 'paused' | 'completed' | 'ended';
  masteryAfter: number;
  educatorMessage?: string;
}

export const TeachMeMode: FC<TeachMeModeProps> = ({
  student,
  initialTopicId = 'cell_biology',
  initialMisconceptionId,
  onNavigate,
  onUpdateStudent,
}) => {
  const { user, sessionToken, activeProfile } = useAuth();

  const [selectedTopicId, setSelectedTopicId] = useState<TopicId>(initialTopicId);
  const [selectedSubtopicId, setSelectedSubtopicId] = useState<string>(() => {
    const topic = GCSE_TOPICS.find((t) => t.id === initialTopicId) || GCSE_TOPICS[0];
    const subWithVid = topic.subtopics.find((s) => s.youtubeVideoId && s.youtubeVideoId !== 'none');
    return subWithVid ? subWithVid.id : topic.subtopics[0]?.id || '';
  });
  const [showSpecDrawer, setShowSpecDrawer] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Flashcards Section State
  const [topicDecks, setTopicDecks] = useState<FlashcardDeck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>('');
  const [deckProgressMap, setDeckProgressMap] = useState<Record<string, DeckLearnerProgress>>({});
  const [isDecksLoading, setIsDecksLoading] = useState(false);
  const [decksError, setDecksError] = useState<string | null>(null);
  const [activeModalDeck, setActiveModalDeck] = useState<FlashcardDeck | null>(null);

  // Voice & Typing States
  const [isListening, setIsListening] = useState(false);
  const [isAutoplayBlocked, setIsAutoplayBlocked] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  const [typingLength, setTypingLength] = useState<number>(0);
  const [voiceBannerDismissed, setVoiceBannerDismissed] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [lessonPlan, setLessonPlan] = useState<ClassroomLessonPlan | null>(null);
  const [activeLessonStep, setActiveLessonStep] = useState(0);
  const [isLessonLoading, setIsLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionToken || !activeProfile?.id) return;
    const refreshSession = () => fetch(`/api/v1/classroom/sessions/current?learnerProfileId=${encodeURIComponent(activeProfile.id)}`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      }).then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (data.session) {
          setLessonPlan(data.session);
          setActiveLessonStep(data.session.currentStepIndex || 0);
        }
      }).catch(() => undefined);
    void refreshSession();
    const interval = window.setInterval(refreshSession, 5000);
    return () => window.clearInterval(interval);
  }, [sessionToken, activeProfile?.id]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const tutorMessageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const typingTimerRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const pageIntroductionStartedRef = useRef(false);

  useEffect(() => {
    const unsub = subscribeAutoplayBlocked((blocked) => {
      setIsAutoplayBlocked(blocked);
    });
    return unsub;
  }, []);

  const currentTopic = GCSE_TOPICS.find((t) => t.id === selectedTopicId) || GCSE_TOPICS[0];
  const activeSubtopic = currentTopic.subtopics.find((s) => s.id === selectedSubtopicId) || currentTopic.subtopics[0];

  // Load Decks & learner-specific due counts for the selected topic
  const loadTopicDecks = async (tId: string) => {
    setIsDecksLoading(true);
    setDecksError(null);
    try {
      const { decks, error } = await fetchDecksForTopic(tId, sessionToken);
      if (error) {
        setDecksError(error.message);
        setTopicDecks([]);
        setSelectedDeckId('');
        setDeckProgressMap({});
      } else {
        setTopicDecks(decks);
        if (decks.length > 0) {
          setSelectedDeckId((prev) => (decks.some((d) => d.id === prev) ? prev : decks[0].id));

          // Fetch learner-specific spaced repetition progress & due count
          if (activeProfile?.id && sessionToken) {
            const progressResults = await Promise.all(
              decks.map(async (d) => {
                const { progress } = await fetchDeckProgress(d.id, activeProfile.id, sessionToken);
                return { deckId: d.id, progress };
              })
            );
            const newMap: Record<string, DeckLearnerProgress> = {};
            for (const item of progressResults) {
              if (item.progress) {
                newMap[item.deckId] = item.progress;
              }
            }
            setDeckProgressMap(newMap);
          }
        } else {
          setSelectedDeckId('');
          setDeckProgressMap({});
        }
      }
    } catch (err: any) {
      setDecksError(err.message || 'Unable to load topic flashcards.');
      setTopicDecks([]);
      setSelectedDeckId('');
      setDeckProgressMap({});
    } finally {
      setIsDecksLoading(false);
    }
  };

  useEffect(() => {
    loadTopicDecks(selectedTopicId);
  }, [selectedTopicId, sessionToken, activeProfile?.id]);

  // Map topic to default diagram
  const getDiagramForTopic = (tId: TopicId): DiagramType => {
    switch (tId) {
      case 'cell_biology': return 'osmosis';
      case 'organisation': return 'enzymes';
      case 'bioenergetics': return 'photosynthesis';
      case 'homeostasis_response': return 'reflex_arc';
      case 'inheritance_evolution': return 'genetic_cross';
      default: return 'cell_structure';
    }
  };

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const defaultMisconception = initialMisconceptionId 
      ? MISCONCEPTIONS_DATABASE.find((m) => m.id === initialMisconceptionId)
      : null;

    if (defaultMisconception) {
      return [
        {
          id: 'm1',
          role: 'tutor',
          content: `Welcome! Let's clear up **${defaultMisconception.title}** for your ${student.examBoard} GCSE exam.\n\nHere is your diagnostic check to test your core understanding:\n\n👉 **${defaultMisconception.diagnosticQuestion}**`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ];
    }

    return [
      {
        id: 'm1',
        role: 'tutor',
        content: `Hi ${student.name}! I’m Nila, your AI tutor for **${currentTopic.title.replace(/^\d+\.\s*/, '')}**.\n\nThis page brings together everything you need to learn, practise and revise the topic:\n\n- Start with the **Topic Video Overview** for a clear introduction to the key ideas.\n- Ask me a question or choose **Teach Me** for a guided explanation.\n- Use the **Interactive GCSE Biology Visualiser** to explore important structures and processes.\n- Review the **${student.examBoard || 'AQA'} Specification**, learning objectives, key facts and examiner alerts so you know exactly what the exam requires.\n- Use the **Flashcards** section on this page to review essential terms and concepts using spaced repetition.\n- Take a **Quiz** to check your understanding and identify areas that need more practice.\n- Try exam-style questions and compare your response with feedback and model answers.\n- Review your progress and continue from where you previously stopped.\n\nYou can begin anywhere, pause whenever you need to, and ask me for a simpler explanation, another example or help with an exam question.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ];
  });

  // Keep the newest completed Nila response selected. This clears any older
  // browser selection and lets selection-aware accessibility tools read it.
  useEffect(() => {
    const latestTutorMessage = [...messages].reverse().find((message) => message.role === 'tutor');
    if (!latestTutorMessage || typingMessageId === latestTutorMessage.id) return;

    const frameId = window.requestAnimationFrame(() => {
      const messageElement = tutorMessageRefs.current[latestTutorMessage.id];
      const selection = window.getSelection();
      if (!messageElement || !selection) return;

      const range = document.createRange();
      range.selectNodeContents(messageElement);
      selection.removeAllRanges();
      selection.addRange(range);
      messageElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      // The Chrome extension listens for mouseup after a selection. Dispatching
      // it here hands narration to the extension without using Nila's TTS.
      document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [messages, typingMessageId]);

  // Stop active speech and typing
  const handleInterruptSpeech = () => {
    cancelSpeech();
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setTypingMessageId(null);
  };

  // Synchronized typing and speech with zero-delay start
  const speakAndType = (messageId: string, fullText: string, forceLocalVoice = false) => {
    handleInterruptSpeech();

    setTypingMessageId(messageId);
    setTypingLength(1);

    const totalChars = fullText.length;
    let charsShown = 1;
    let typingStarted = false;

    const startTyping = () => {
      if (typingStarted) return;
      typingStarted = true;
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
      typingTimerRef.current = setInterval(() => {
        charsShown += Math.max(1, Math.ceil(totalChars / 140));
        if (charsShown >= totalChars) {
          setTypingLength(totalChars);
          setTypingMessageId(null);
          if (typingTimerRef.current) {
            clearInterval(typingTimerRef.current);
            typingTimerRef.current = null;
          }
        } else {
          setTypingLength(charsShown);
        }
      }, 16);
    };

    startTyping();
  };

  const handleReplayMessage = (messageId: string) => {
    unlockAudio();
    const messageElement = tutorMessageRefs.current[messageId];
    const selection = window.getSelection();
    if (!messageElement || !selection) return;

    const range = document.createRange();
    range.selectNodeContents(messageElement);
    selection.removeAllRanges();
    selection.addRange(range);
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  };

  // Web Speech API Voice Recognition (Voice Input Mode)
  const toggleListening = () => {
    unlockAudio();
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      alert('Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    handleInterruptSpeech();

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-GB';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.resultIndex >= 0 && event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      setInterimTranscript(interim);

      // Barge-in: the first detected pupil speech immediately stops narration.
      if (interim || final) {
        handleInterruptSpeech();
      }

      if (final) {
        setIsListening(false);
        setInterimTranscript('');
        handleSendMessage(final, true);
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.start();
  };

  const generateShortLesson = async () => {
    if (!sessionToken || isLessonLoading) return;
    setIsLessonLoading(true);
    setLessonError(null);
    try {
      const response = await fetch('/api/tutor/lesson-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionToken}` },
        body: JSON.stringify({
          topicId: selectedTopicId,
          subtopicId: activeSubtopic?.id,
          learnerProfileId: activeProfile?.id,
          topicTitle: currentTopic.title,
          subtopicTitle: activeSubtopic?.name || currentTopic.title,
          examBoard: student.examBoard,
          tier: student.tier,
          durationMinutes: 12,
          targetGrade: student.targetGrade,
          currentGradeEstimate: student.currentGradeEstimate,
          topicMastery: student.topicMastery[selectedTopicId],
          activeMisconceptions: student.misconceptions
            .filter((item) => item.topicId === selectedTopicId && item.status !== 'cleared')
            .map((item) => item.misconceptionId),
          aiProvider: student.aiProvider,
          aiModel: student.aiModel,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Unable to create a grounded lesson.');
      setLessonPlan(data.plan);
      setActiveLessonStep(data.plan.currentStepIndex || 0);
    } catch (error: any) {
      setLessonError(error.message || 'Unable to create a grounded lesson.');
    } finally {
      setIsLessonLoading(false);
    }
  };

  const teachLessonStep = (step: ClassroomLessonStep) => {
    const content = `${step.tutorPrompt}\n\nCheck your understanding: ${step.checkQuestion}`;
    const tutorMsg: ChatMessage = {
      id: `lesson_${Date.now()}`,
      role: 'tutor',
      content,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((previous) => [...previous, tutorMsg]);
    speakAndType(tutorMsg.id, content);
  };

  // Send message to Socratic Tutor API
  const handleSendMessage = async (textToSend?: string, isVoice = false) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || isLoading) return;

    unlockAudio();

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isVoice,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      if (lessonPlan?.status === 'active' && activeProfile?.id) {
        const lessonResponse = await fetch(`/api/v1/classroom/sessions/${lessonPlan.id}/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}) },
          body: JSON.stringify({ answer: query, stepIndex: lessonPlan.currentStepIndex }),
        });
        const lessonData = await lessonResponse.json().catch(() => ({}));
        if (!lessonResponse.ok) throw new Error(lessonData.error || 'Unable to record lesson answer.');
        setLessonPlan(lessonData.session);
        setActiveLessonStep(lessonData.session.currentStepIndex);
        onUpdateStudent({ ...student, topicMastery: { ...student.topicMastery, [selectedTopicId]: lessonData.session.masteryAfter } });
        const evaluation = lessonData.evaluation;
        const nextPrompt = evaluation.adaptation === 'advance' && lessonData.session.status === 'active'
          ? `\n\nNext: ${lessonData.session.steps[lessonData.session.currentStepIndex].tutorPrompt}`
          : evaluation.adaptation === 'remediate'
            ? '\n\nTry the same check again using the first blackboard point.'
            : '\n\nAdd one more precise biological term, then try again.';
        const reply = `${evaluation.feedback}${nextPrompt}`;
        const tutorMsg: ChatMessage = { id: `adapt_${Date.now()}`, role: 'tutor', content: reply, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setMessages((previous) => [...previous, tutorMsg]);
        speakAndType(tutorMsg.id, reply);
        return;
      }

      const response = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        },
        body: JSON.stringify({
          message: query,
          messages: [
            ...messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: query },
          ],
          topicId: selectedTopicId,
          topicTitle: currentTopic.title,
          subtopicId: selectedSubtopicId,
          examBoard: student.examBoard,
          tier: student.tier,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          aiProvider: student.aiProvider || 'mistral',
          aiModel: student.aiModel || 'mistral-medium-3.5',
          studentContext: {
            targetGrade: student.targetGrade,
            currentGradeEstimate: student.currentGradeEstimate,
          },
          studentProfile: {
            name: student.name,
            targetGrade: student.targetGrade,
            currentGradeEstimate: student.currentGradeEstimate,
            aiProvider: student.aiProvider,
            aiModel: student.aiModel,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Tutor error: ${response.statusText}`);
      }

      const data = await response.json();
      const tutorReply = data.reply || "Let's break down that biology concept step-by-step. What do you think happens first?";

      const tutorMsg: ChatMessage = {
        id: `t_${Date.now()}`,
        role: 'tutor',
        content: tutorReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, tutorMsg]);
      speakAndType(tutorMsg.id, tutorReply);
    } catch (err: any) {
      console.error('Chat error:', err);
      const fallbackReply = `In **${currentTopic.title}**, examiners award marks for specific scientific terms. Could you explain your reasoning using key biological definitions?`;
      const tutorMsg: ChatMessage = {
        id: `t_${Date.now()}`,
        role: 'tutor',
        content: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, tutorMsg]);
      speakAndType(tutorMsg.id, fallbackReply);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset to default topic
  const handleResetTopic = (topicId: TopicId) => {
    setSelectedTopicId(topicId);
    const newTopic = GCSE_TOPICS.find((t) => t.id === topicId) || GCSE_TOPICS[0];
    const subWithVid = newTopic.subtopics.find((s) => s.youtubeVideoId && s.youtubeVideoId !== 'none');
    setSelectedSubtopicId(subWithVid ? subWithVid.id : newTopic.subtopics[0]?.id || '');

    const initMsg: ChatMessage = {
      id: `init_${Date.now()}`,
      role: 'tutor',
      content: `Switched focus to **${newTopic.title}** (${student.examBoard}).\n\nTell me: what specific part of this topic do you find most challenging?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages([initMsg]);
    speakAndType(initMsg.id, initMsg.content);
  };

  const selectedDeck = topicDecks.find((d) => d.id === selectedDeckId) || topicDecks[0];
  const selectedProgress = selectedDeck ? deckProgressMap[selectedDeck.id] : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Controller Bar */}
      <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-base sm:text-lg text-gray-900">Teach Me: Socratic Diagnostic Tutor</h2>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                {student.examBoard} {student.tier}
              </span>
              <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 border ${
                student.aiProvider === 'gemini'
                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                  : student.aiProvider === 'ollama'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border-amber-200'
              }`}>
                <span>{student.aiProvider === 'gemini' ? '✨' : student.aiProvider === 'ollama' ? '🦙' : '🌪️'}</span>
                <span>{student.aiModel === 'gemma3' ? 'Ollama Gemma 3' : student.aiModel === 'mistral-large-latest' ? 'Mistral Large' : student.aiModel === 'mistral-small-latest' ? 'Mistral Small' : student.aiModel === 'gemini-3.1-flash' ? 'Gemini 3.1 Flash' : student.aiModel === 'gemini-3.7-flash' ? 'Gemini 3.7 Flash' : student.aiModel === 'gemini-3.5-flash-lite' ? 'Gemini 3.5 Flash Lite' : 'Mistral Medium 3.5'}</span>
              </span>
            </div>
            <p className="text-xs text-gray-500">
              The AI diagnoses what you think first, corrects misconceptions, and teaches with official examiner mark schemes.
            </p>
          </div>
        </div>

        {/* Topic Selector Dropdown & Practice Action */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-gray-500 font-semibold">Topic:</label>
          <select
            value={selectedTopicId}
            onChange={(e) => handleResetTopic(e.target.value as TopicId)}
            className="bg-gray-50 border border-gray-300 text-gray-900 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:border-emerald-500 focus:bg-white"
          >
            {GCSE_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} (Paper {t.paper})
              </option>
            ))}
          </select>

          <button
            onClick={() => onNavigate('exam', { topicId: selectedTopicId })}
            className="px-3.5 py-1.5 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition ml-1"
          >
            <span>Practice Questions</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Split: Left Chat Deck (7 cols) & Right Diagram & Spec Notes (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Socratic Chat Interface & Specification Drawer */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Socratic Chat Deck */}
          <div className="bg-white border border-gray-200 rounded-2xl shadow-sm flex flex-col h-[760px] overflow-hidden">
            
            {/* Chat Header with Voice Status & Controls */}
            <div className="bg-[#111827] text-white px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
                <span className="text-xs font-bold tracking-wide truncate">
                  Session: {currentTopic.title} Diagnostics
                </span>
              </div>

              {/* Voice Communication Action Controls */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Live Listening Indicator */}
                {isListening && (
                  <span className="px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold flex items-center gap-1.5 animate-pulse">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Listening...</span>
                  </span>
                )}

                {/* Voice Mode Toggle (Microphone) */}
                <button
                  onClick={toggleListening}
                  title={isListening ? 'Stop microphone' : 'Start Voice Conversation'}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm ${
                    isListening
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{isListening ? 'Stop Mic' : 'Voice Mode'}</span>
                </button>
              </div>
            </div>

            {/* Quick Starter Chips */}
            <div className="flex items-center gap-2 px-5 py-2.5 bg-gray-50 border-b border-gray-200 overflow-x-auto text-xs">
              <span className="text-gray-500 font-semibold flex-shrink-0 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Prompts:
              </span>
              {[
                `"I don't understand osmosis in cells"`,
                `"Why do enzymes denature at high temps?"`,
                `"Explain active transport vs diffusion"`,
                `"Photosynthesis limiting factors"`,
              ].map((p, i) => (
                <button
                  key={i}
                  onClick={() => handleSendMessage(p.replace(/^"|"$/g, ''))}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 hover:text-gray-900 transition whitespace-nowrap text-xs shadow-2xs font-medium"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Autoplay Blocked Notification Bar */}
            {isAutoplayBlocked && (
              <div 
                onClick={() => {
                  unlockAudio();
                  setIsAutoplayBlocked(false);
                }}
                className="mx-4 mt-3 p-3 bg-gradient-to-r from-emerald-600 to-teal-700 rounded-xl text-white shadow-sm flex items-center justify-between gap-3 cursor-pointer hover:opacity-95 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Volume2 className="w-5 h-5 flex-shrink-0 animate-bounce text-emerald-200" />
                  <div>
                    <p className="text-xs font-bold">Nila is ready to speak with you!</p>
                    <p className="text-[11px] text-emerald-100">Click anywhere on screen to enable tutor voice audio</p>
                  </div>
                </div>
                <button 
                  type="button"
                  className="px-3 py-1.5 bg-white text-emerald-800 font-extrabold text-xs rounded-lg shadow-xs flex items-center gap-1.5 flex-shrink-0 hover:bg-emerald-50 transition"
                >
                  <Play className="w-3 h-3 fill-emerald-800" />
                  <span>Listen Now</span>
                </button>
              </div>
            )}

            {/* Messages Area */}
            <div 
              onClick={() => unlockAudio()}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              {messages.map((msg) => {
                const isTutor = msg.role === 'tutor';
                const isThisTyping = typingMessageId === msg.id;
                const displayText = isThisTyping ? msg.content.slice(0, typingLength) : msg.content;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${isTutor ? 'justify-start' : 'justify-end'}`}
                  >
                    {isTutor && (
                      <NilaAvatar size="sm" variant="solid-purple" isPulse={isThisTyping} className="mt-0.5" />
                    )}

                    <div
                      className={`max-w-[85%] p-3.5 sm:p-4 text-xs sm:text-sm leading-relaxed ${
                        isTutor
                          ? 'bg-[#F3F4F6] text-gray-900 border border-gray-200/80 rounded-2xl rounded-tl-sm'
                          : 'bg-[#EEF2FF] border border-[#C7D2FE] text-[#1E1B4B] rounded-2xl rounded-tr-sm font-medium'
                      }`}
                    >
                      <div
                        ref={isTutor ? (element) => {
                          tutorMessageRefs.current[msg.id] = element;
                        } : undefined}
                        className="whitespace-pre-wrap"
                      >
                        {displayText}
                        {isThisTyping && (
                          <span className="inline-block w-2 h-4 ml-1 bg-violet-600 animate-pulse align-middle" />
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-gray-200/60 text-[10px]">
                        {isTutor ? (
                          <div className="flex items-center gap-2 text-gray-400">
                            <button
                              onClick={() => handleReplayMessage(msg.id)}
                              title="Listen to this explanation"
                              className="text-gray-400 hover:text-violet-600 transition flex items-center gap-1 font-medium"
                            >
                              <Volume2 className="w-3 h-3" />
                              <span>Listen</span>
                            </button>
                            {isThisTyping && (
                              <span className="text-violet-600 font-bold flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-ping" />
                                Speaking...
                              </span>
                            )}
                          </div>
                        ) : (
                          <div>
                            {msg.isVoice && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 font-bold text-[9px] flex items-center gap-1">
                                <Mic className="w-2.5 h-2.5" /> Voice Input
                              </span>
                            )}
                          </div>
                        )}
                        <div className={`font-mono ${isTutor ? 'text-gray-400' : 'text-indigo-400'}`}>
                          {msg.timestamp}
                        </div>
                      </div>
                    </div>

                    {!isTutor && (
                      <div className="w-7 h-7 rounded-lg bg-gray-200 border border-gray-300 flex items-center justify-center text-xs font-bold text-gray-700 flex-shrink-0 mt-0.5">
                        {student.name.charAt(0)}
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-center gap-3">
                  <NilaAvatar size="sm" variant="solid-purple" isPulse={true} />
                  <div className="bg-gray-100 border border-gray-200 rounded-2xl rounded-tl-sm p-4 text-xs text-gray-500 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-violet-600 animate-ping" />
                    <span>Nila is generating step-by-step Socratic diagnostic feedback...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Voice Input Interim Transcription Banner */}
            {isListening && (
              <div className="px-4 py-2 bg-emerald-50 border-t border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
                  <span className="font-semibold">Listening:</span>
                  <span className="italic">{interimTranscript || 'Speak your answer clearly into the microphone...'}</span>
                </div>
                <span className="text-[10px] text-emerald-600">Auto-sends upon completion</span>
              </div>
            )}

            {/* Input Form */}
            <div className="p-4 bg-gray-50 border-t border-gray-200">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                {/* Microphone Talk Button */}
                <button
                  type="button"
                  onClick={toggleListening}
                  title={isListening ? 'Stop listening' : 'Talk with Tutor (Click to speak or interrupt)'}
                  className={`p-2.5 rounded-xl transition flex items-center justify-center relative flex-shrink-0 ${
                    isListening
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-4 ring-rose-100'
                      : 'bg-white hover:bg-emerald-50 text-emerald-700 border border-gray-300 hover:border-emerald-400'
                  }`}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-600" />}
                  {isListening && (
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-400 animate-ping" />
                  )}
                </button>

                <input
                  id="teach-chat-input"
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={
                    isListening
                      ? 'Listening to you... (Speak now or type)'
                      : 'Explain using GCSE terminology or talk with mic...'
                  }
                  className="flex-1 bg-white border border-gray-300 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-gray-900 rounded-xl px-4 py-2.5 text-xs sm:text-sm focus:outline-none placeholder:text-gray-400 transition"
                />

                <button
                  type="submit"
                  disabled={!inputMessage.trim() || isLoading}
                  className="py-2.5 px-5 rounded-xl bg-[#111827] hover:bg-gray-800 disabled:opacity-40 disabled:hover:bg-[#111827] text-white font-bold text-xs sm:text-sm transition shadow-sm flex items-center gap-1.5 flex-shrink-0"
                >
                  <span>Send</span>
                  <Send className="w-3.5 h-3.5 fill-white" />
                </button>
              </form>
            </div>
          </div>

          {/* Specification Statements & Examiner Tips Drawer (Under the chat) */}
          <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm text-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 text-emerald-700 font-bold">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <span>{student.examBoard} Specification & Examiner Alerts</span>
              </div>
              <button
                onClick={() => setShowSpecDrawer(!showSpecDrawer)}
                className="text-gray-500 hover:text-gray-900 p-1"
              >
                {showSpecDrawer ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>

            <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
              <span className="font-semibold text-gray-900 block">Subtopics in {currentTopic.title}:</span>
              <div className="flex flex-wrap gap-1.5">
                {currentTopic.subtopics.map((sub) => (
                  <span
                    key={sub.id}
                    className="px-2 py-0.5 rounded bg-white text-gray-700 border border-gray-200 text-[11px] font-medium"
                  >
                    {sub.name}
                  </span>
                ))}
              </div>
            </div>

            {showSpecDrawer && (
              <div className="space-y-2.5 pt-2 border-t border-gray-100 text-gray-700">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <span className="font-bold text-amber-900 block mb-1">⚠️ Top GCSE Examiner Traps:</span>
                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-800">
                    <li>Never say enzymes "die" — they <strong>denature</strong> when bonds break.</li>
                    <li>Never say mitochondria "create" energy — they <strong>release energy from aerobic respiration</strong>.</li>
                    <li>In osmosis questions, always mention <strong>partially permeable membrane</strong> and <strong>water concentration gradient</strong>.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Structured AI Blackboard */}
          <section className="hidden rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 text-white shadow-sm" aria-hidden="true">
            <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2"><BookOpen className="w-4 h-4 text-emerald-400" />Interactive Classroom</h3>
                <p className="text-[11px] text-slate-400">Grounded 12-minute adaptive lesson</p>
              </div>
              <button
                type="button"
                onClick={generateShortLesson}
                disabled={isLessonLoading || !sessionToken || lessonPlan?.status === 'active' || lessonPlan?.status === 'paused'}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition"
              >
                {isLessonLoading ? 'Planning…' : lessonPlan?.status === 'active' ? 'Lesson active' : lessonPlan?.status === 'paused' ? 'Educator paused' : lessonPlan ? 'Build another' : 'Build lesson'}
              </button>
            </div>

            {lessonError && <div className="m-4 p-3 rounded-xl border border-rose-700 bg-rose-950/60 text-rose-200 text-xs">{lessonError}</div>}

            {!lessonPlan && !lessonError && (
              <div className="p-5 text-center text-xs text-slate-400">
                Build a source-grounded lesson with a diagnostic, concise teaching, guided practice and exit check.
              </div>
            )}

            {lessonPlan && (() => {
              const step = lessonPlan.steps[activeLessonStep];
              return (
                <div className="p-4 space-y-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-400 font-bold">Learning objective</p>
                    <p className="text-xs text-slate-200 mt-1">{lessonPlan.objective}</p>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5" aria-label="Lesson steps">
                    {lessonPlan.steps.map((item, index) => (
                      <button
                        key={`${item.type}_${index}`}
                        type="button"
                        onClick={() => setActiveLessonStep(index)}
                        className={`rounded-lg px-1.5 py-2 text-[10px] font-bold border transition ${index === activeLessonStep ? 'bg-emerald-500 text-slate-950 border-emerald-400' : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'}`}
                      >
                        {index + 1}. {item.minutes}m
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl border border-slate-700 bg-slate-900 p-4 min-h-48">
                    <div className="flex justify-between gap-3 border-b border-slate-700 pb-2 mb-3">
                      <div>
                        <p className="text-[10px] uppercase text-violet-300 font-bold">{step.type.replace('_', ' ')}</p>
                        <h4 className="font-bold text-base">{step.boardHeading}</h4>
                      </div>
                      <span className="text-xs text-slate-400">{step.minutes} min</span>
                    </div>
                    <ul className="space-y-2 text-sm text-slate-100">
                      {step.boardPoints.map((point, index) => <li key={index} className="flex gap-2"><span className="text-emerald-400">›</span><span>{point}</span></li>)}
                    </ul>
                    <div className="mt-4 pt-3 border-t border-slate-700">
                      <p className="text-[10px] uppercase text-amber-300 font-bold">Check question</p>
                      <p className="text-xs mt-1 text-slate-200">{step.checkQuestion}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {step.evidenceCitationIds.map((id) => <span key={id} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-violet-950 text-violet-300 border border-violet-800">{id}</span>)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button type="button" disabled={activeLessonStep === 0} onClick={() => setActiveLessonStep((value) => Math.max(0, value - 1))} className="px-3 py-2 rounded-lg border border-slate-700 text-xs font-bold disabled:opacity-30">Previous</button>
                    <button type="button" onClick={() => teachLessonStep(step)} className="px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold">Teach this step</button>
                    <button type="button" disabled={activeLessonStep === lessonPlan.steps.length - 1} onClick={() => setActiveLessonStep((value) => Math.min(lessonPlan.steps.length - 1, value + 1))} className="px-3 py-2 rounded-lg border border-slate-700 text-xs font-bold disabled:opacity-30">Next</button>
                  </div>
                </div>
              );
            })()}
          </section>
          
        </div>

        {/* Right: Topic Video Overview & Live Interactive Diagram */}
        <div className="lg:col-span-5 flex flex-col gap-4">

          <div className="order-1 bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm text-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center gap-2 font-bold text-gray-900 text-sm">
                <div className="p-1.5 rounded-lg bg-violet-50 text-violet-700 border border-violet-200">
                  <Film className="w-4 h-4 text-violet-600" />
                </div>
                <div>
                  <div className="leading-tight">Topic Video Overview</div>
                  <div className="text-[11px] font-normal text-gray-500">
                    {currentTopic.title}
                  </div>
                </div>
              </div>
              
              {activeSubtopic?.youtubeVideoId && activeSubtopic.youtubeVideoId !== 'none' ? (
                <span className="px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                  <Play className="w-2.5 h-2.5 fill-violet-600" />
                  YouTube Available
                </span>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 border border-gray-200 text-[11px] font-medium">
                  VIDEO_ID: none
                </span>
              )}
            </div>

            {/* Subtopic Selector Bar */}
            <div>
              <div className="text-[11px] font-semibold text-gray-500 mb-1.5 flex items-center justify-between">
                <span>Select Subtopic Video:</span>
                <span className="text-[10px] text-gray-400">Spec: {activeSubtopic?.specCode}</span>
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {currentTopic.subtopics.map((sub) => {
                  const isSubActive = sub.id === activeSubtopic?.id;
                  const hasVideo = sub.youtubeVideoId && sub.youtubeVideoId !== 'none';
                  return (
                    <button
                      key={sub.id}
                      onClick={() => setSelectedSubtopicId(sub.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                        isSubActive
                          ? 'bg-gray-900 text-white shadow-xs'
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200'
                      }`}
                    >
                      {hasVideo ? (
                        <span className={`w-1.5 h-1.5 rounded-full ${isSubActive ? 'bg-violet-400' : 'bg-violet-500'}`} />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                      )}
                      <span>{sub.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Embedded YouTube Video Player Display or Clean Fallback */}
            {activeSubtopic?.youtubeVideoId && activeSubtopic.youtubeVideoId !== 'none' ? (
              <div className="space-y-2.5">
                <div className="relative rounded-xl overflow-hidden bg-black border border-gray-800 shadow-md aspect-video">
                  <iframe
                    key={activeSubtopic.youtubeVideoId}
                    src={`https://www.youtube-nocookie.com/embed/${activeSubtopic.youtubeVideoId}?rel=0&modestbranding=1&enablejsapi=1`}
                    title={`${activeSubtopic.name} - GCSE Biology Overview`}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
                <div className="flex items-center justify-between text-xs bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  <div className="truncate pr-2">
                    <span className="font-bold text-gray-900 block truncate">{activeSubtopic.name}</span>
                    <span className="text-[11px] text-gray-500">
                      {activeSubtopic.duration ? `Duration: ${activeSubtopic.duration} • ` : ''}Core GCSE Biology Concept
                    </span>
                  </div>
                  <a
                    href={`https://youtu.be/${activeSubtopic.youtubeVideoId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-mono text-[10px] font-bold transition flex-shrink-0"
                    title="Open on YouTube"
                  >
                    <span>ID: {activeSubtopic.youtubeVideoId}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-gray-50/80 border border-gray-200/80 text-center space-y-2">
                <div className="w-9 h-9 rounded-full bg-gray-100 border border-gray-200 text-gray-400 flex items-center justify-center mx-auto">
                  <Film className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-700">No overview video assigned for this subtopic</p>
                  <p className="text-[11px] text-gray-400 font-mono mt-0.5">youtube_video_id: none</p>
                </div>
                {currentTopic.subtopics.some((s) => s.youtubeVideoId && s.youtubeVideoId !== 'none') && (
                  <button
                    onClick={() => {
                      const sWithVideo = currentTopic.subtopics.find((s) => s.youtubeVideoId && s.youtubeVideoId !== 'none');
                      if (sWithVideo) setSelectedSubtopicId(sWithVideo.id);
                    }}
                    className="text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline inline-flex items-center gap-1 mt-1"
                  >
                    <Play className="w-3 h-3 fill-violet-600" />
                    <span>Watch "{currentTopic.subtopics.find((s) => s.youtubeVideoId && s.youtubeVideoId !== 'none')?.name}" video</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Visualiser */}
          <div className="order-3 min-h-[390px]">
            <DiagramVisualizer initialDiagram={getDiagramForTopic(selectedTopicId)} />
          </div>
        </div>
      </div>

      {/* ----------------- INTEGRATED TOPIC FLASHCARDS SECTION ----------------- */}
      <section
        aria-labelledby="topic-flashcards-title"
        className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-7 shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-violet-50 text-violet-700 border border-violet-200">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 id="topic-flashcards-title" className="text-lg font-black text-gray-900 tracking-tight">
                  Flashcards: Spaced Repetition Recall
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 border border-violet-200">
                  SM-2 Powered
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Review essential definitions, equations, and examiner alerts for <strong>{currentTopic.title}</strong>.
              </p>
            </div>
          </div>

          {topicDecks.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
              <span className="text-xs font-semibold text-gray-500 mr-1 flex-shrink-0">Choose Deck:</span>
              {topicDecks.map((deck) => {
                const isDeckSelected = deck.id === (selectedDeck?.id || topicDecks[0]?.id);
                const deckProg = deckProgressMap[deck.id];
                return (
                  <button
                    key={deck.id}
                    onClick={() => setSelectedDeckId(deck.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                      isDeckSelected
                        ? 'bg-violet-700 text-white shadow-xs'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                    }`}
                  >
                    <span>{deck.title}</span>
                    {deckProg && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                          deckProg.dueCount > 0
                            ? isDeckSelected
                              ? 'bg-amber-400 text-slate-950 font-black'
                              : 'bg-amber-100 text-amber-900 font-bold'
                            : isDeckSelected
                            ? 'bg-emerald-400 text-slate-950 font-black'
                            : 'bg-gray-200 text-gray-700 font-medium'
                        }`}
                      >
                        {deckProg.dueCount} due
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Loading State */}
        {isDecksLoading ? (
          <div className="py-12 text-center space-y-3">
            <RefreshCw className="w-7 h-7 text-violet-600 animate-spin mx-auto" />
            <p className="text-xs font-semibold text-gray-500">Loading topic flashcards...</p>
          </div>
        ) : decksError ? (
          /* Error State with Retry */
          <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-red-950">Unable to load topic flashcards</h4>
                <p className="text-red-700 mt-1">{decksError}</p>
              </div>
            </div>
            <button
              onClick={() => loadTopicDecks(selectedTopicId)}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-100 text-red-900 border border-red-300 font-bold text-xs transition flex items-center gap-1.5 flex-shrink-0 shadow-2xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : topicDecks.length === 0 ? (
          /* Empty State */
          <div className="p-8 rounded-2xl bg-gray-50 border border-gray-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-gray-200/80 text-gray-400 flex items-center justify-center mx-auto">
              <Layers className="w-6 h-6" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="font-bold text-sm text-gray-800">No Flashcards Available Yet</h4>
              <p className="text-xs text-gray-500">
                There are currently no enabled flashcard decks for <strong>{currentTopic.title}</strong>. You can ask Nila questions above or practice with the Socratic tutor.
              </p>
            </div>
          </div>
        ) : selectedDeck ? (
          /* Active Deck Presentation Card */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center bg-gradient-to-br from-violet-900 via-slate-900 to-indigo-950 text-white p-6 sm:p-7 rounded-2xl border border-violet-800/60 shadow-md">
            <div className="md:col-span-8 space-y-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {selectedDeck.difficulty} Tier
                </span>
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-violet-400" />
                  <span>Est. {Math.max(3, Math.ceil(selectedDeck.cardCount * 1.5))} mins</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{selectedDeck.cardCount} cards in deck</span>
                </span>
                <span className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>
                    {selectedProgress !== undefined
                      ? selectedProgress.dueCount > 0
                        ? `${selectedProgress.dueCount} cards due for review`
                        : '0 due (Up to date)'
                      : 'Spaced repetition'}
                  </span>
                </span>
              </div>

              <div>
                <h4 className="text-xl font-bold text-white tracking-tight">{selectedDeck.title}</h4>
                <p className="text-xs sm:text-sm text-violet-200/80 mt-1 leading-relaxed max-w-2xl">
                  {selectedDeck.description}
                </p>
              </div>
            </div>

            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col items-stretch justify-center gap-3">
              <button
                onClick={() => setActiveModalDeck(selectedDeck)}
                className="w-full py-3 px-5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs sm:text-sm shadow-lg hover:shadow-violet-600/30 transition flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>
                  {selectedProgress && selectedProgress.dueCount > 0
                    ? `Start Flashcards (${selectedProgress.dueCount} Due)`
                    : 'Practice Flashcards'}
                </span>
              </button>

              <p className="text-[11px] text-center text-violet-300/70">
                Supports 3D flip, keyboard shortcuts & flat accessible mode
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {/* Flashcard Player Modal */}
      {activeModalDeck && (
        <FlashcardPlayerModal
          isOpen={Boolean(activeModalDeck)}
          onClose={() => {
            setActiveModalDeck(null);
            loadTopicDecks(selectedTopicId);
          }}
          deck={activeModalDeck}
          learnerProfileId={activeProfile?.id}
          onSessionComplete={() => {
            loadTopicDecks(selectedTopicId);
          }}
        />
      )}
    </div>
  );
};
