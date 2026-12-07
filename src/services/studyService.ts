import { FlashcardDeck, FlashcardRating, Flashcard, PupilStudySummary, FlashcardStudySession } from '../types/studyManagement';

export interface StudyServiceError {
  status: number;
  message: string;
  isSessionExpired?: boolean;
}

export interface DeckLearnerProgress {
  deckId: string;
  totalCards: number;
  dueCount: number;
  masteredCount: number;
  reviewedTodayCount: number;
  lastReviewedAt?: string;
}

const KNOWN_TOPIC_MODULE_MAP: Record<string, string[]> = {
  cell_biology: [
    'mod_plat_microscopy_calc',
    'mod_plat_osmosis_rp2',
    'mod_plat_active_transport_diag',
    'mod_edu_eleanor_mitosis_01',
  ],
  organisation: ['mod_plat_organisation_01'],
  infection_response: ['mod_plat_infection_01'],
  bioenergetics: ['mod_plat_bioenergetics_01'],
  homeostasis_response: ['mod_plat_homeostasis_01'],
  inheritance_evolution: ['mod_plat_inheritance_01'],
  ecology: ['mod_plat_ecology_01'],
};

/**
 * Resolves all enabled module IDs associated with a specific curriculum topic.
 */
export async function resolveModulesForTopic(topicId: string): Promise<string[]> {
  try {
    const res = await fetch(`/api/v1/modules?topicId=${encodeURIComponent(topicId)}&lifecycleStatus=enabled`);
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (Array.isArray(data.modules) && data.modules.length > 0) {
        const matching = data.modules
          .filter((m: any) => m.topicId === topicId && m.lifecycleStatus === 'enabled')
          .map((m: any) => m.id);
        if (matching.length > 0) return matching;
      }
    }
  } catch {
    // Fall back to known topic map
  }

  return KNOWN_TOPIC_MODULE_MAP[topicId] || [];
}

/**
 * Fetches enabled decks for a specific module ID.
 */
export async function fetchDecksForModule(
  moduleId: string,
  sessionToken?: string | null
): Promise<{ decks: FlashcardDeck[]; error?: StudyServiceError }> {
  try {
    const headers: Record<string, string> = {};
    if (sessionToken) {
      headers.Authorization = `Bearer ${sessionToken}`;
    }

    const res = await fetch(`/api/v1/modules/${encodeURIComponent(moduleId)}/decks`, { headers });
    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      return {
        decks: [],
        error: {
          status: res.status,
          message: 'The server returned an unexpected response (non-JSON format).',
        },
      };
    }

    if (res.status === 401) {
      return {
        decks: [],
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (res.status === 403) {
      return {
        decks: [],
        error: {
          status: 403,
          message: 'Access to this study module is restricted.',
        },
      };
    }

    if (res.status === 404) {
      return {
        decks: [],
        error: {
          status: 404,
          message: 'No study materials found for this module.',
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        decks: [],
        error: {
          status: res.status,
          message: errData.error || `Unable to load study materials (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    const decks = Array.isArray(data.decks)
      ? data.decks.filter((d: FlashcardDeck) => d.status === 'enabled')
      : [];

    return { decks };
  } catch (err: any) {
    return {
      decks: [],
      error: {
        status: 0,
        message: err.message || 'Network error occurred while fetching study materials.',
      },
    };
  }
}

/**
 * Fetches all enabled decks strictly belonging to a specific topic.
 * Guarantees no cross-topic fallbacks or draft/disabled/topicless decks.
 */
export async function fetchDecksForTopic(
  topicId: string,
  sessionToken?: string | null
): Promise<{ decks: FlashcardDeck[]; error?: StudyServiceError }> {
  const moduleIds = await resolveModulesForTopic(topicId);
  if (moduleIds.length === 0) {
    return { decks: [] };
  }

  const allDecks: FlashcardDeck[] = [];
  const seenIds = new Set<string>();
  let lastError: StudyServiceError | undefined;

  for (const modId of moduleIds) {
    const { decks, error } = await fetchDecksForModule(modId, sessionToken);
    if (error) {
      lastError = error;
    }
    for (const d of decks) {
      // Strict topic isolation: deck must match requested topic exactly
      if (!seenIds.has(d.id) && d.status === 'enabled' && d.topicId === topicId) {
        seenIds.add(d.id);
        allDecks.push(d);
      }
    }
  }

  if (allDecks.length === 0 && lastError) {
    return { decks: [], error: lastError };
  }

  return { decks: allDecks };
}

/**
 * Fetches cards for a specific deck.
 */
export async function fetchDeckCards(
  deckId: string,
  sessionToken?: string | null
): Promise<{ cards: Flashcard[]; error?: StudyServiceError }> {
  try {
    const headers: Record<string, string> = {};
    if (sessionToken) {
      headers.Authorization = `Bearer ${sessionToken}`;
    }

    const res = await fetch(`/api/v1/decks/${encodeURIComponent(deckId)}`, { headers });
    const contentType = res.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
      return {
        cards: [],
        error: {
          status: res.status,
          message: 'The server returned non-JSON data.',
        },
      };
    }

    if (res.status === 401) {
      return {
        cards: [],
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        cards: [],
        error: {
          status: res.status,
          message: errData.error || `Unable to load cards (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    const cards = Array.isArray(data.cards)
      ? data.cards.filter((c: Flashcard) => c.status === 'enabled')
      : [];

    return { cards };
  } catch (err: any) {
    return {
      cards: [],
      error: {
        status: 0,
        message: err.message || 'Network error while loading flashcards.',
      },
    };
  }
}

/**
 * Fetches learner-specific spaced repetition progress & due count for a deck.
 */
export async function fetchDeckProgress(
  deckId: string,
  learnerProfileId: string,
  sessionToken: string
): Promise<{ progress?: DeckLearnerProgress; error?: StudyServiceError }> {
  try {
    const res = await fetch(
      `/api/v1/decks/${encodeURIComponent(deckId)}/progress?learnerProfileId=${encodeURIComponent(learnerProfileId)}`,
      {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      }
    );

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        error: {
          status: res.status,
          message: 'The server returned non-JSON data.',
        },
      };
    }

    if (res.status === 401) {
      return {
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        error: {
          status: res.status,
          message: errData.error || `Unable to fetch progress (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    return { progress: data.progress };
  } catch (err: any) {
    return {
      error: {
        status: 0,
        message: err.message || 'Network error fetching deck progress.',
      },
    };
  }
}

/**
 * Starts a protected study session for a deck.
 */
export async function startFlashcardSession(
  deckId: string,
  learnerProfileId: string,
  sessionToken: string
): Promise<{ sessionId: string | null; error?: StudyServiceError }> {
  try {
    const res = await fetch('/api/v1/flashcards/sessions/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({ deckId, learnerProfileId }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        sessionId: null,
        error: {
          status: res.status,
          message: 'Unexpected server response (non-JSON).',
        },
      };
    }

    if (res.status === 401) {
      return {
        sessionId: null,
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        sessionId: null,
        error: {
          status: res.status,
          message: errData.error || `Failed to start session (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    return { sessionId: data.session?.id || null };
  } catch (err: any) {
    return {
      sessionId: null,
      error: {
        status: 0,
        message: err.message || 'Network error starting study session.',
      },
    };
  }
}

/**
 * Records a card review rating in a study session.
 */
export async function recordCardReview(
  sessionId: string,
  cardId: string,
  rating: FlashcardRating,
  timeSpentSeconds: number,
  sessionToken: string
): Promise<{ success: boolean; error?: StudyServiceError }> {
  try {
    const res = await fetch(`/api/v1/flashcards/sessions/${encodeURIComponent(sessionId)}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
      body: JSON.stringify({
        cardId,
        rating,
        timeSpentSeconds,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        success: false,
        error: {
          status: res.status,
          message: 'Unexpected server response (non-JSON). Progress could not be verified.',
        },
      };
    }

    if (res.status === 401) {
      return {
        success: false,
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        success: false,
        error: {
          status: res.status,
          message: errData.error || `Failed to record review (${res.status}).`,
        },
      };
    }

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: {
        status: 0,
        message: err.message || 'Network error recording card review.',
      },
    };
  }
}

/**
 * Fetches pupil study summary statistics (due cards, streak, mastery, quiz scores)
 * for the authenticated active learner profile.
 */
export async function fetchPupilSummary(
  learnerProfileId: string,
  sessionToken: string
): Promise<{ summary?: PupilStudySummary; error?: StudyServiceError }> {
  try {
    const res = await fetch(
      `/api/v1/study-materials/analytics/pupil/${encodeURIComponent(learnerProfileId)}`,
      {
        headers: {
          Authorization: `Bearer ${sessionToken}`,
        },
      }
    );

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        error: {
          status: res.status,
          message: 'Unexpected server response (non-JSON).',
        },
      };
    }

    if (res.status === 401) {
      return {
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        error: {
          status: res.status,
          message: errData.error || `Unable to load pupil summary (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    return { summary: data.summary };
  } catch (err: any) {
    return {
      error: {
        status: 0,
        message: err.message || 'Network error while loading pupil summary.',
      },
    };
  }
}

/**
 * Restarts a study session with only difficult cards ('again' or 'hard').
 */
export async function restartDifficultFlashcardSession(
  sessionId: string,
  sessionToken: string
): Promise<{ session?: FlashcardStudySession; cards?: Flashcard[]; error?: StudyServiceError }> {
  try {
    const res = await fetch(`/api/v1/flashcards/sessions/${encodeURIComponent(sessionId)}/restart-difficult`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessionToken}`,
      },
    });

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        error: {
          status: res.status,
          message: 'The server returned non-JSON data.',
        },
      };
    }

    if (res.status === 401) {
      return {
        error: {
          status: 401,
          message: 'Your session has expired. Please sign in again.',
          isSessionExpired: true,
        },
      };
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return {
        error: {
          status: res.status,
          message: errData.error || `Failed to restart difficult cards (${res.status}).`,
        },
      };
    }

    const data = await res.json();
    return {
      session: data.session,
      cards: data.cards,
    };
  } catch (err: any) {
    return {
      error: {
        status: 0,
        message: err.message || 'Network error restarting difficult cards.',
      },
    };
  }
}
