import { FC, useState } from 'react';
import { StudentModel, SpacedCard } from '../types';
import { RotateCw, Flame, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

interface TestMeModeProps {
  student: StudentModel;
  onUpdateStudent: (updated: StudentModel) => void;
}

export const TestMeMode: FC<TestMeModeProps> = ({ student, onUpdateStudent }) => {
  const [cards, setCards] = useState<SpacedCard[]>(student.spacedCards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [userTypedAnswer, setUserTypedAnswer] = useState('');

  const activeCard = cards[currentIndex] || cards[0];

  const handleReviewCard = (rating: 'again' | 'hard' | 'good' | 'easy') => {
    if (!activeCard) return;

    let newBox = activeCard.box;
    let newInterval = activeCard.intervalDays;
    let newStreak = activeCard.streak;

    if (rating === 'again') {
      newBox = 1;
      newInterval = 1;
      newStreak = 0;
    } else if (rating === 'hard') {
      newBox = Math.max(1, newBox);
      newInterval = Math.max(1, Math.round(newInterval * 1.2));
    } else if (rating === 'good') {
      newBox = Math.min(5, newBox + 1);
      newInterval = Math.round(newInterval * 2.5);
      newStreak += 1;
    } else if (rating === 'easy') {
      newBox = Math.min(5, newBox + 2);
      newInterval = Math.round(newInterval * 4);
      newStreak += 1;
      confetti({ particleCount: 30, spread: 45, origin: { y: 0.7 } });
    }

    const nextDueDate = new Date(Date.now() + newInterval * 86400000).toISOString();

    const updatedCard: SpacedCard = {
      ...activeCard,
      box: newBox,
      intervalDays: newInterval,
      streak: newStreak,
      lastReviewed: new Date().toISOString(),
      nextReviewDue: nextDueDate,
    };

    const updatedCards = [...cards];
    updatedCards[currentIndex] = updatedCard;
    setCards(updatedCards);

    // Update student model
    const updatedStudent: StudentModel = {
      ...student,
      spacedCards: updatedCards,
      examSkills: {
        ...student.examSkills,
        recall: Math.min(100, student.examSkills.recall + (rating === 'again' ? 0 : 2)),
      },
    };
    onUpdateStudent(updatedStudent);

    setIsFlipped(false);
    setUserTypedAnswer('');

    // Advance to next card
    if (currentIndex < cards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  // Box counts for Leitner distribution
  const boxCounts = [1, 2, 3, 4, 5].map(
    (b) => cards.filter((c) => c.box === b).length
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🧠</span>
            <h2 className="text-xl font-extrabold text-gray-900">Test Me: Spaced Retrieval Engine</h2>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Active recall intervals based on the Ebbinghaus forgetting curve. Mastery is cemented into Box 5.
          </p>
        </div>

        {/* Leitner Box Visualiser */}
        <div className="flex items-center gap-1.5 p-1.5 bg-gray-100 rounded-xl border border-gray-200 text-xs">
          <span className="text-gray-500 mr-1 font-semibold">Leitner:</span>
          {boxCounts.map((count, i) => (
            <div
              key={i}
              className={`px-2 py-0.5 rounded-lg font-mono text-[11px] font-bold ${
                activeCard?.box === i + 1
                  ? 'bg-gray-900 text-white shadow-xs'
                  : 'bg-white text-gray-600 border border-gray-200'
              }`}
              title={`Box ${i + 1}: ${count} cards`}
            >
              B{i + 1}: {count}
            </div>
          ))}
        </div>
      </div>

      {/* Main Flashcard Arena */}
      {activeCard ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          {/* Card Header */}
          <div className="flex items-center justify-between text-xs pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold uppercase tracking-wider text-[11px]">
                {activeCard.topicId.replace('_', ' ')}
              </span>
              <span className="text-gray-500">Box {activeCard.box} ({activeCard.intervalDays}d interval)</span>
            </div>

            <div className="flex items-center gap-1 text-amber-700 font-bold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{activeCard.streak} Streak</span>
            </div>
          </div>

          {/* Question Prompt */}
          <div className="py-3 text-center">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">Active Recall Prompt</span>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900 max-w-2xl mx-auto leading-relaxed">
              {activeCard.prompt}
            </h3>
          </div>

          {/* Input field for typing before flip */}
          {!isFlipped && (
            <div className="space-y-4">
              <textarea
                value={userTypedAnswer}
                onChange={(e) => setUserTypedAnswer(e.target.value)}
                placeholder="Type your GCSE response here to test active recall before checking the mark scheme..."
                rows={3}
                className="w-full bg-gray-50 border border-gray-300 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl p-4 text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none transition"
              />

              <button
                onClick={() => setIsFlipped(true)}
                className="w-full py-3 rounded-xl bg-gray-900 hover:bg-gray-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition"
              >
                <RotateCw className="w-4 h-4" />
                <span>Reveal GCSE Mark Scheme & Key Terms</span>
              </button>
            </div>
          )}

          {/* Flipped Answer Deck */}
          {isFlipped && (
            <div className="space-y-5">
              {/* User Answer vs Official Answer */}
              {userTypedAnswer.trim() && (
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 text-xs space-y-1">
                  <span className="text-gray-500 font-semibold block">Your Draft Answer:</span>
                  <p className="text-gray-900">{userTypedAnswer}</p>
                </div>
              )}

              <div className="p-5 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-3">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest block">
                  Official GCSE Mark Scheme
                </span>
                <p className="text-sm sm:text-base text-gray-900 leading-relaxed font-medium">
                  {activeCard.answer}
                </p>

                {/* Key Terminology Pills */}
                <div className="pt-2 border-t border-emerald-200/60">
                  <span className="text-[11px] text-emerald-800 font-semibold block mb-1.5">
                    Essential Examiner Keywords:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCard.keyTerminology.map((term, i) => {
                      const isFound = userTypedAnswer.toLowerCase().includes(term.toLowerCase());
                      return (
                        <span
                          key={i}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                            isFound
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-white text-gray-700 border border-gray-200'
                          }`}
                        >
                          {isFound ? '✓ ' : '• '} {term}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Self-Rating Leitner Buttons */}
              <div className="pt-2 space-y-2">
                <span className="text-xs text-center block text-gray-500 font-medium">
                  How accurately did you recall the required key terms?
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    onClick={() => handleReviewCard('again')}
                    className="p-3 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-red-800 text-xs font-bold transition flex flex-col items-center gap-0.5"
                  >
                    <span>Again</span>
                    <span className="text-[10px] font-normal text-red-600">Reset to Box 1</span>
                  </button>

                  <button
                    onClick={() => handleReviewCard('hard')}
                    className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold transition flex flex-col items-center gap-0.5"
                  >
                    <span>Hard</span>
                    <span className="text-[10px] font-normal text-amber-600">Keep in Box {activeCard.box}</span>
                  </button>

                  <button
                    onClick={() => handleReviewCard('good')}
                    className="p-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold transition flex flex-col items-center gap-0.5"
                  >
                    <span>Good</span>
                    <span className="text-[10px] font-normal text-indigo-600">+1 Box ({activeCard.intervalDays * 2}d)</span>
                  </button>

                  <button
                    onClick={() => handleReviewCard('easy')}
                    className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold transition flex flex-col items-center gap-0.5"
                  >
                    <span>Easy</span>
                    <span className="text-[10px] font-normal text-emerald-600">+2 Boxes ({activeCard.intervalDays * 4}d)</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
          <Award className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-xl font-bold text-gray-900">All Due Cards Reviewed!</h3>
          <p className="text-gray-500 text-sm">You have completed your spaced recall session for today.</p>
        </div>
      )}
    </div>
  );
};
