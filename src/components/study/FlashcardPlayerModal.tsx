import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Eye,
  CheckCircle2,
  Sparkles,
  RefreshCcw,
  Volume2,
  Flag,
  Lightbulb,
  BookOpen,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import { Flashcard, FlashcardDeck, FlashcardRating } from '../../types/studyManagement';
import { ReportItemModal } from './ReportItemModal';
import { useAuth } from '../../context/AuthContext';
import {
  fetchDeckCards,
  startFlashcardSession,
  recordCardReview,
  restartDifficultFlashcardSession,
} from '../../services/studyService';

export type SessionSyncStatus = 'idle' | 'initializing' | 'active' | 'failed' | 'offline_guest';

interface FlashcardPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  deck: FlashcardDeck;
  initialCards?: Flashcard[];
  learnerProfileId?: string;
  onSessionComplete?: () => void;
}

export const FlashcardPlayerModal: React.FC<FlashcardPlayerModalProps> = ({
  isOpen,
  onClose,
  deck,
  initialCards,
  learnerProfileId: propLearnerProfileId,
  onSessionComplete,
}) => {
  const { user, sessionToken, activeProfile } = useAuth();
  const learnerProfileId = propLearnerProfileId || activeProfile?.id;

  const [cards, setCards] = useState<Flashcard[]>(initialCards || []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [accessibleFlatMode, setAccessibleFlatMode] = useState(false);
  const [ratings, setRatings] = useState<Record<string, FlashcardRating>>({});
  const [isCompleted, setIsCompleted] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingFailedRating, setPendingFailedRating] = useState<{
    cardId: string;
    rating: FlashcardRating;
  } | null>(null);
  const [isSavingRating, setIsSavingRating] = useState(false);
  
  // Explicit session synchronization status and initialization error tracking
  const [sessionSyncStatus, setSessionSyncStatus] = useState<SessionSyncStatus>('idle');
  const [sessionInitError, setSessionInitError] = useState<string | null>(null);
  const [isRetryingSessionInit, setIsRetryingSessionInit] = useState(false);
  const [isRestartingDifficult, setIsRestartingDifficult] = useState(false);

  // Track unsaved ratings per card ID to prevent skipping/bypassing failed saves
  const [unsavedCardReviews, setUnsavedCardReviews] = useState<Record<string, FlashcardRating>>({});
  const [isAbandonConfirmOpen, setIsAbandonConfirmOpen] = useState(false);

  // Completion dispatch guard
  const completedDispatchedRef = useRef(false);

  // Guard against race conditions and stale in-flight responses on profile switch
  const currentContextRef = useRef<{
    deckId: string;
    learnerProfileId?: string;
    sessionToken?: string | null;
    version: number;
  }>({
    deckId: '',
    learnerProfileId: undefined,
    sessionToken: undefined,
    version: 0,
  });

  // Strict Mode & double-invocation guard
  const sessionInitRef = useRef<{
    deckId: string;
    learnerProfileId?: string;
    sessionToken?: string | null;
    status: 'idle' | 'pending' | 'completed' | 'failed';
  }>({
    deckId: '',
    learnerProfileId: undefined,
    sessionToken: undefined,
    status: 'idle',
  });

  // Initialize or fetch deck cards & session
  useEffect(() => {
    if (!isOpen) {
      currentContextRef.current.version++;
      sessionInitRef.current = {
        deckId: '',
        learnerProfileId: undefined,
        sessionToken: undefined,
        status: 'idle',
      };
      setSessionId(null);
      setSessionSyncStatus('idle');
      setSessionInitError(null);
      setSaveError(null);
      setPendingFailedRating(null);
      setUnsavedCardReviews({});
      setIsAbandonConfirmOpen(false);
      setIsSavingRating(false);
      setIsRetryingSessionInit(false);
      setIsRestartingDifficult(false);
      completedDispatchedRef.current = false;
      return;
    }

    const currentGuard = sessionInitRef.current;
    const isSameContext =
      currentGuard.deckId === deck.id &&
      currentGuard.learnerProfileId === learnerProfileId &&
      currentGuard.sessionToken === sessionToken;

    if (isSameContext && (currentGuard.status === 'pending' || currentGuard.status === 'completed')) {
      return;
    }

    const requestVersion = ++currentContextRef.current.version;
    currentContextRef.current.deckId = deck.id;
    currentContextRef.current.learnerProfileId = learnerProfileId;
    currentContextRef.current.sessionToken = sessionToken;

    sessionInitRef.current = {
      deckId: deck.id,
      learnerProfileId,
      sessionToken,
      status: 'pending',
    };

    const initDeck = async () => {
      setIsLoading(true);
      setErrorMessage(null);
      setSaveError(null);
      setPendingFailedRating(null);
      setUnsavedCardReviews({});
      setSessionInitError(null);
      // Async work from the previous deck/profile context is stale now. Reset
      // its UI locks here; stale finally blocks are deliberately prevented
      // from mutating the newly active context by the version guard.
      setIsSavingRating(false);
      setIsRetryingSessionInit(false);
      setIsRestartingDifficult(false);
      completedDispatchedRef.current = false;

      try {
        let loadedCards = initialCards || [];
        if (loadedCards.length === 0) {
          const { cards: fetchedCards, error } = await fetchDeckCards(deck.id, sessionToken);
          
          // Verify request is still fresh before committing state
          if (currentContextRef.current.version !== requestVersion) {
            return;
          }

          if (error) {
            setErrorMessage(error.message);
            sessionInitRef.current.status = 'failed';
            setSessionSyncStatus('failed');
            setIsLoading(false);
            return;
          }
          loadedCards = fetchedCards;
        }

        if (currentContextRef.current.version !== requestVersion) {
          return;
        }

        setCards(loadedCards);
        setCurrentIndex(0);
        setIsFlipped(false);
        setRatings({});
        setIsCompleted(loadedCards.length === 0);

        // Start session on server if learner profile and session token exist
        if (learnerProfileId && sessionToken && loadedCards.length > 0) {
          setSessionSyncStatus('initializing');
          const { sessionId: newSessionId, error: sessionErr } = await startFlashcardSession(
            deck.id,
            learnerProfileId,
            sessionToken
          );

          // Verify request is still fresh before committing session
          if (currentContextRef.current.version !== requestVersion) {
            return;
          }

          if (sessionErr) {
            console.warn('Could not initialize server study session:', sessionErr.message);
            setSessionSyncStatus('failed');
            setSessionInitError(
              sessionErr.isSessionExpired
                ? 'Your session has expired. Please sign in again to track progress.'
                : sessionErr.message || 'Unable to establish server study session.'
            );
            sessionInitRef.current.status = 'failed';
          } else if (newSessionId) {
            setSessionId(newSessionId);
            setSessionSyncStatus('active');
            setSessionInitError(null);
            sessionInitRef.current.status = 'completed';
          }
        } else if (!learnerProfileId && user) {
          setErrorMessage('No active learner profile selected. Please choose a learner profile to track your study progress.');
          setSessionSyncStatus('failed');
          sessionInitRef.current.status = 'completed';
        } else {
          // Unauthenticated guest user
          setSessionSyncStatus('offline_guest');
          sessionInitRef.current.status = 'completed';
        }
      } catch (err: any) {
        if (currentContextRef.current.version !== requestVersion) return;
        console.error('Error initializing flashcards:', err);
        setErrorMessage(err.message || 'Unable to load flashcards.');
        setSessionSyncStatus('failed');
        sessionInitRef.current.status = 'failed';
      } finally {
        if (currentContextRef.current.version === requestVersion) {
          setIsLoading(false);
        }
      }
    };

    initDeck();
  }, [isOpen, deck.id, initialCards, learnerProfileId, sessionToken, user]);

  // Completion refresh effect: fires when completed with 0 unsaved reviews
  useEffect(() => {
    if (isCompleted && Object.keys(unsavedCardReviews).length === 0 && !completedDispatchedRef.current) {
      completedDispatchedRef.current = true;
      if (onSessionComplete) {
        onSessionComplete();
      }
    }
  }, [isCompleted, unsavedCardReviews, onSessionComplete]);

  const currentCard = cards[currentIndex];
  const hasUnsavedCurrentCard = Boolean(currentCard && unsavedCardReviews[currentCard.id]);
  const hasAnyUnsavedReviews = Object.keys(unsavedCardReviews).length > 0;
  const isRatingDisabled =
    isSavingRating ||
    sessionSyncStatus === 'initializing' ||
    sessionSyncStatus === 'failed';

  const handleRetrySessionStart = async () => {
    if (!learnerProfileId || !sessionToken) return;
    const requestVersion = ++currentContextRef.current.version;
    currentContextRef.current.deckId = deck.id;
    currentContextRef.current.learnerProfileId = learnerProfileId;
    currentContextRef.current.sessionToken = sessionToken;

    setIsRetryingSessionInit(true);
    setSessionInitError(null);
    setSessionSyncStatus('initializing');
    try {
      const { sessionId: newSessionId, error: sessionErr } = await startFlashcardSession(
        deck.id,
        learnerProfileId,
        sessionToken
      );

      if (currentContextRef.current.version !== requestVersion) {
        return; // Stale retry response from previous profile context
      }

      if (sessionErr) {
        setSessionSyncStatus('failed');
        setSessionInitError(sessionErr.message || 'Could not start study session on server.');
      } else if (newSessionId) {
        setSessionId(newSessionId);
        setSessionSyncStatus('active');
        setSessionInitError(null);
      }
    } catch (err: any) {
      if (currentContextRef.current.version !== requestVersion) return;
      setSessionSyncStatus('failed');
      setSessionInitError(err.message || 'Could not start study session on server.');
    } finally {
      if (currentContextRef.current.version === requestVersion) {
        setIsRetryingSessionInit(false);
      }
    }
  };

  const handleContinueOffline = () => {
    setSessionSyncStatus('offline_guest');
    setSessionInitError(null);
  };

  const handleRate = useCallback(
    async (rating: FlashcardRating) => {
      if (!currentCard || isRatingDisabled) return;

      const requestVersion = ++currentContextRef.current.version;
      const capturedDeckId = deck.id;
      const capturedProfileId = learnerProfileId;
      const capturedSessionId = sessionId;
      const capturedCardId = currentCard.id;

      const isContextValid = () =>
        currentContextRef.current.version === requestVersion &&
        currentContextRef.current.deckId === capturedDeckId &&
        currentContextRef.current.learnerProfileId === capturedProfileId &&
        (capturedSessionId ? sessionId === capturedSessionId : true);

      setSaveError(null);
      setPendingFailedRating(null);

      // Record on server if session is active and authenticated
      if (sessionSyncStatus === 'active' && sessionId && sessionToken) {
        setIsSavingRating(true);
        try {
          const { success, error } = await recordCardReview(
            sessionId,
            capturedCardId,
            rating,
            6,
            sessionToken
          );

          if (!isContextValid()) {
            return; // Context changed while in-flight
          }

          if (!success) {
            // Keep pupil on current card and track unsaved card review
            setSaveError(error?.message || 'Progress was not saved to the server. Please check your connection.');
            setPendingFailedRating({ cardId: capturedCardId, rating });
            setUnsavedCardReviews((prev) => ({ ...prev, [capturedCardId]: rating }));
            setIsSavingRating(false);
            return;
          }
        } catch (err: any) {
          if (!isContextValid()) return;
          console.error('Error recording review:', err);
          setSaveError('Progress was not saved to the server. Please check your connection.');
          setPendingFailedRating({ cardId: capturedCardId, rating });
          setUnsavedCardReviews((prev) => ({ ...prev, [capturedCardId]: rating }));
          setIsSavingRating(false);
          return;
        } finally {
          if (isContextValid()) {
            setIsSavingRating(false);
          }
        }
      }

      if (!isContextValid()) {
        return; // Stale review response
      }

      // Compute remaining unsaved reviews synchronously
      const nextUnsaved = { ...unsavedCardReviews };
      delete nextUnsaved[capturedCardId];
      setUnsavedCardReviews(nextUnsaved);

      setSaveError(null);
      setPendingFailedRating(null);
      setRatings((prev) => ({ ...prev, [capturedCardId]: rating }));

      if (currentIndex + 1 < cards.length) {
        setCurrentIndex((i) => i + 1);
        setIsFlipped(false);
      } else {
        setIsCompleted(true);
        if (onSessionComplete && Object.keys(nextUnsaved).length === 0 && !completedDispatchedRef.current) {
          completedDispatchedRef.current = true;
          onSessionComplete();
        }
      }
    },
    [
      currentCard,
      currentIndex,
      cards.length,
      sessionId,
      sessionToken,
      sessionSyncStatus,
      onSessionComplete,
      isRatingDisabled,
      unsavedCardReviews,
      deck.id,
      learnerProfileId,
    ]
  );

  const handleRetrySaveRating = useCallback(async () => {
    if (!pendingFailedRating) return;
    await handleRate(pendingFailedRating.rating);
  }, [pendingFailedRating, handleRate]);

  const handleConfirmAbandonRating = useCallback(() => {
    if (currentCard) {
      setUnsavedCardReviews((prev) => {
        const next = { ...prev };
        delete next[currentCard.id];
        return next;
      });
    }
    setSaveError(null);
    setPendingFailedRating(null);
    setIsAbandonConfirmOpen(false);
  }, [currentCard]);

  const handleFlip = useCallback(() => {
    setIsFlipped((f) => !f);
  }, []);

  const handleNext = useCallback(() => {
    if (hasUnsavedCurrentCard) return;
    if (currentIndex + 1 < cards.length) {
      setCurrentIndex((i) => i + 1);
      setIsFlipped(false);
    }
  }, [currentIndex, cards.length, hasUnsavedCurrentCard]);

  const handlePrev = useCallback(() => {
    if (hasUnsavedCurrentCard) return;
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setIsFlipped(false);
    }
  }, [currentIndex, hasUnsavedCurrentCard]);

  const handleShuffle = () => {
    if (hasUnsavedCurrentCard) return;
    setCards((prev) => [...prev].sort(() => Math.random() - 0.5));
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleRestartAll = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setRatings({});
    setIsCompleted(false);
    setSaveError(null);
    setPendingFailedRating(null);
    setUnsavedCardReviews({});
    completedDispatchedRef.current = false;
  };

  const handleRestartDifficult = async () => {
    const difficult = cards.filter(
      (c) => ratings[c.id] === 'again' || ratings[c.id] === 'hard'
    );
    if (difficult.length === 0) {
      handleRestartAll();
      return;
    }

    // If active server study session, call POST /flashcards/sessions/:sessionId/restart-difficult
    if (sessionSyncStatus === 'active' && sessionId && sessionToken) {
      const requestVersion = ++currentContextRef.current.version;
      currentContextRef.current.deckId = deck.id;
      currentContextRef.current.learnerProfileId = learnerProfileId;
      currentContextRef.current.sessionToken = sessionToken;

      setIsRestartingDifficult(true);
      setErrorMessage(null);
      try {
        const { session: newSession, cards: newCards, error: restartErr } =
          await restartDifficultFlashcardSession(sessionId, sessionToken);

        if (currentContextRef.current.version !== requestVersion) {
          return; // Profile switched while restart was in-flight
        }

        if (restartErr || !newSession) {
          setErrorMessage(restartErr?.message || 'Unable to restart difficult cards on server.');
          return;
        }

        // Install the new server session ID and loaded cards
        setSessionId(newSession.id);
        setCards(newCards && newCards.length > 0 ? newCards : difficult);
        setCurrentIndex(0);
        setIsFlipped(false);
        setRatings({});
        setIsCompleted(false);
        setSaveError(null);
        setPendingFailedRating(null);
        setUnsavedCardReviews({});
        completedDispatchedRef.current = false;
        setSessionSyncStatus('active');
      } catch (err: any) {
        if (currentContextRef.current.version !== requestVersion) return;
        setErrorMessage(err.message || 'Error restarting difficult cards.');
      } finally {
        if (currentContextRef.current.version === requestVersion) {
          setIsRestartingDifficult(false);
        }
      }
      return;
    }

    // Offline guest mode
    setCards(difficult);
    setCurrentIndex(0);
    setIsFlipped(false);
    setRatings({});
    setIsCompleted(false);
    setSaveError(null);
    setPendingFailedRating(null);
    setUnsavedCardReviews({});
    completedDispatchedRef.current = false;
  };

  const handleClose = () => {
    if (onSessionComplete && !hasAnyUnsavedReviews && !completedDispatchedRef.current && isCompleted) {
      completedDispatchedRef.current = true;
      onSessionComplete();
    }
    onClose();
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (!isOpen || isCompleted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (!hasUnsavedCurrentCard) handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (!hasUnsavedCurrentCard) handlePrev();
      } else if ((isFlipped || accessibleFlatMode) && !isRatingDisabled) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isOpen,
    isCompleted,
    isFlipped,
    accessibleFlatMode,
    handleFlip,
    handleNext,
    handlePrev,
    handleRate,
    hasUnsavedCurrentCard,
    isRatingDisabled,
  ]);

  if (!isOpen) return null;

  const totalCards = cards.length;
  const progressPercent = totalCards > 0 ? Math.round(((currentIndex + 1) / totalCards) * 100) : 0;
  const showRatings = isFlipped || accessibleFlatMode;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full flex flex-col max-h-[92vh] shadow-2xl overflow-hidden text-slate-100">
        
        {/* Header Bar */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 bg-slate-900/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-violet-600/20 border border-violet-500/30 text-violet-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-white text-base truncate">{deck.title}</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  {deck.difficulty} Tier
                </span>
                {sessionSyncStatus === 'offline_guest' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                    <WifiOff className="w-3 h-3" />
                    <span>Offline</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate">
                Card {currentIndex + 1} of {totalCards} • Spaced Repetition (SM-2)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setAccessibleFlatMode((v) => !v)}
              title={accessibleFlatMode ? 'Switch to 3D Flip Card' : 'Switch to Accessible Flat View'}
              className={`p-2 rounded-xl border transition ${
                accessibleFlatMode
                  ? 'bg-violet-600/30 border-violet-500/50 text-violet-300'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>
            <button
              onClick={() => setReportModalOpen(true)}
              title="Report content issue to educator"
              className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 hover:text-rose-400 transition"
            >
              <Flag className="w-4 h-4" />
            </button>
            <button
              onClick={handleClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-800/80 h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-violet-500 to-emerald-400 h-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* General Error Banner */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3.5 rounded-xl bg-red-950/60 border border-red-800/80 text-red-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-red-300">Notice</p>
              <p className="mt-0.5 text-red-200">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Session Initialization Failure Banner */}
        {sessionSyncStatus === 'failed' && sessionInitError && (
          <div className="mx-6 mt-3 p-3.5 rounded-2xl bg-rose-950/80 border border-rose-700/80 text-rose-100 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-fade-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <div className="min-w-0">
                <span className="font-bold block">Study Session Not Connected</span>
                <span className="text-rose-200/90 text-[11px] block truncate">{sessionInitError}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
              <button
                onClick={handleRetrySessionStart}
                disabled={isRetryingSessionInit}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRetryingSessionInit ? 'animate-spin' : ''}`} />
                <span>Retry Connection</span>
              </button>
              <button
                onClick={handleContinueOffline}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition"
              >
                Continue Offline
              </button>
            </div>
          </div>
        )}

        {/* Unsaved Rating Alert Banner with Retry & Explicit Abandon */}
        {saveError && (
          <div className="mx-6 mt-2 p-3.5 rounded-xl bg-amber-950/70 border border-amber-700/80 text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <div>
                <span className="font-bold block">Rating save failed</span>
                <span className="font-normal text-amber-300/90">{saveError}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto flex-shrink-0">
              {pendingFailedRating && (
                <button
                  onClick={handleRetrySaveRating}
                  disabled={isSavingRating}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSavingRating ? 'animate-spin' : ''}`} />
                  <span>Retry Save</span>
                </button>
              )}
              <button
                onClick={() => setIsAbandonConfirmOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 text-[11px] font-semibold transition"
              >
                Abandon Rating
              </button>
            </div>
          </div>
        )}

        {/* Abandon Rating Confirmation Dialog */}
        {isAbandonConfirmOpen && (
          <div className="mx-6 mt-2 p-3 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-100 text-xs flex flex-col gap-2 shadow-lg animate-fade-in">
            <p className="font-semibold">
              Abandon unsaved rating for this card? This recall rating will not be saved to your spaced repetition schedule.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setIsAbandonConfirmOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium"
              >
                Cancel (Keep Retrying)
              </button>
              <button
                onClick={handleConfirmAbandonRating}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold"
              >
                Confirm Abandon
              </button>
            </div>
          </div>
        )}

        {/* Main Card View / Completion View */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-center items-center">
          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-violet-400 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-300">Loading flashcards...</p>
            </div>
          ) : isCompleted ? (
            <div className="py-8 text-center space-y-6 max-w-md w-full">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">Deck Completed! 🎉</h2>
                <p className="text-sm text-slate-400">
                  Great session! Your recall ratings have been processed with the SM-2 algorithm to schedule your next review interval.
                </p>
              </div>

              {/* Session Stats Breakdown */}
              <div className="grid grid-cols-4 gap-2 bg-slate-800/50 p-4 rounded-2xl border border-slate-700/60">
                <div className="text-center">
                  <span className="text-[10px] text-red-400 uppercase font-bold block">Again</span>
                  <span className="text-lg font-black text-red-400 font-mono">
                    {Object.values(ratings).filter((r) => r === 'again').length}
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-amber-400 uppercase font-bold block">Hard</span>
                  <span className="text-lg font-black text-amber-400 font-mono">
                    {Object.values(ratings).filter((r) => r === 'hard').length}
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-emerald-400 uppercase font-bold block">Good</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">
                    {Object.values(ratings).filter((r) => r === 'good').length}
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-cyan-400 uppercase font-bold block">Easy</span>
                  <span className="text-lg font-black text-cyan-400 font-mono">
                    {Object.values(ratings).filter((r) => r === 'easy').length}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={handleRestartDifficult}
                  disabled={isRestartingDifficult}
                  className="flex-1 py-3 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg transition flex items-center justify-center gap-2"
                >
                  <RefreshCcw className={`w-4 h-4 ${isRestartingDifficult ? 'animate-spin' : ''}`} />
                  <span>{isRestartingDifficult ? 'Restarting...' : 'Review Difficult Cards'}</span>
                </button>
                <button
                  onClick={handleClose}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition"
                >
                  Done
                </button>
              </div>
            </div>
          ) : currentCard ? (
            <div className="w-full max-w-lg space-y-4">
              
              {/* Card Surface */}
              {accessibleFlatMode ? (
                /* Flat Accessible Mode */
                <div className="space-y-3">
                  <div className="p-6 rounded-2xl bg-slate-800/90 border border-slate-700 shadow-md">
                    <span className="text-[11px] font-bold text-violet-400 uppercase tracking-wider block mb-2">Question / Front</span>
                    <p className="text-base text-white font-medium leading-relaxed">{currentCard.front}</p>
                    {currentCard.hint && (
                      <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-700/60 text-xs text-indigo-300">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                        <span>Hint: {currentCard.hint}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-800/90 border border-emerald-500/40 shadow-md">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block mb-2">Answer / Explanation</span>
                    <p className="text-base text-white font-medium leading-relaxed">{currentCard.back}</p>
                    {currentCard.explanation && (
                      <p className="mt-3 text-xs text-slate-300 border-t border-slate-700/60 pt-2">{currentCard.explanation}</p>
                    )}
                  </div>
                </div>
              ) : (
                /* 3D Interactive Flip Card */
                <div
                  onClick={handleFlip}
                  role="button"
                  tabIndex={0}
                  aria-label={`Flashcard: ${isFlipped ? 'Showing answer' : 'Showing question'}. Click to flip.`}
                  className="min-h-[260px] cursor-pointer rounded-3xl p-8 bg-gradient-to-b from-slate-800 to-slate-800/80 border border-slate-700/80 hover:border-violet-500/50 shadow-xl flex flex-col justify-between transition-all duration-200 hover:shadow-2xl group focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-900/60 text-slate-400 border border-slate-700/50">
                      {isFlipped ? 'Answer' : 'Question'}
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition">
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Flip</span>
                    </span>
                  </div>

                  <div className="py-4 my-auto text-center">
                    <p className="text-lg sm:text-xl font-medium text-white leading-relaxed">
                      {isFlipped ? currentCard.back : currentCard.front}
                    </p>
                    {isFlipped && currentCard.explanation && (
                      <p className="mt-3 text-xs text-slate-400 font-normal leading-normal max-w-md mx-auto border-t border-slate-700/50 pt-3">
                        {currentCard.explanation}
                      </p>
                    )}

                    {!isFlipped && currentCard.hint && (
                      <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/60 border border-indigo-700/60 text-xs text-indigo-300">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                        <span>Hint: {currentCard.hint}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Bottom Hint */}
                  <div className="text-center text-[11px] text-slate-400 font-medium">
                    {isFlipped ? (
                      <span className="text-emerald-400 font-semibold">Rate your recall below to schedule spaced repetition</span>
                    ) : (
                      <span>Click card or press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono text-[10px]">Space</kbd> to reveal answer</span>
                    )}
                  </div>
                </div>
              )}

              {/* SM-2 Rating Controls: Only displayed once the answer is revealed */}
              {showRatings ? (
                <div className="space-y-2 pt-2 animate-fade-in">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 font-semibold">
                    <span>How well did you recall this fact?</span>
                    <span>Keys: 1 (Again) • 2 (Hard) • 3 (Good) • 4 (Easy)</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => handleRate('again')}
                      disabled={isRatingDisabled}
                      className="py-3 px-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 disabled:opacity-40 disabled:cursor-not-allowed text-red-300 border border-red-500/40 font-bold text-xs transition flex flex-col items-center gap-0.5 shadow-sm"
                    >
                      <span>1 • Again</span>
                      <span className="text-[10px] text-red-400/80 font-normal">Reset (1d)</span>
                    </button>
                    <button
                      onClick={() => handleRate('hard')}
                      disabled={isRatingDisabled}
                      className="py-3 px-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 disabled:opacity-40 disabled:cursor-not-allowed text-amber-300 border border-amber-500/40 font-bold text-xs transition flex flex-col items-center gap-0.5 shadow-sm"
                    >
                      <span>2 • Hard</span>
                      <span className="text-[10px] text-amber-400/80 font-normal">Slow (+1.2x)</span>
                    </button>
                    <button
                      onClick={() => handleRate('good')}
                      disabled={isRatingDisabled}
                      className="py-3 px-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 disabled:cursor-not-allowed text-emerald-300 border border-emerald-500/40 font-bold text-xs transition flex flex-col items-center gap-0.5 shadow-sm"
                    >
                      <span>3 • Good</span>
                      <span className="text-[10px] text-emerald-400/80 font-normal">Advance (+3d)</span>
                    </button>
                    <button
                      onClick={() => handleRate('easy')}
                      disabled={isRatingDisabled}
                      className="py-3 px-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 disabled:opacity-40 disabled:cursor-not-allowed text-cyan-300 border border-cyan-500/40 font-bold text-xs transition flex flex-col items-center gap-0.5 shadow-sm"
                    >
                      <span>4 • Easy</span>
                      <span className="text-[10px] text-cyan-400/80 font-normal">Master (+7d)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 text-center">
                  <button
                    onClick={handleFlip}
                    className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs shadow-lg transition flex items-center justify-center gap-2"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Reveal Answer (Press Space)</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="text-slate-400 text-sm">No flashcards found in this deck.</p>
            </div>
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="px-6 py-4 border-t border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-2">
            <button
              onClick={handleShuffle}
              disabled={isCompleted || totalCards <= 1 || isRatingDisabled || hasUnsavedCurrentCard}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-300 font-semibold text-xs transition flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Shuffle</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0 || isCompleted || isRatingDisabled || hasUnsavedCurrentCard}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-300 transition"
              title="Previous card"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex + 1 >= totalCards || isCompleted || isRatingDisabled || hasUnsavedCurrentCard}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-300 transition"
              title="Next card"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content Reporting Modal */}
      {currentCard && (
        <ReportItemModal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          itemType="flashcard"
          itemId={currentCard.id}
          moduleId={currentCard.moduleId}
          deckId={deck.id}
          learnerProfileId={learnerProfileId}
        />
      )}
    </div>
  );
};
