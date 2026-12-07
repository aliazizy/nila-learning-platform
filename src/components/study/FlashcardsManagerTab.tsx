import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  Eye,
  CheckCircle,
  XCircle,
  Download,
  Upload,
  BookOpen,
  Sparkles,
  Layers,
} from 'lucide-react';
import { Flashcard, FlashcardDeck, FlashcardDifficulty, FlashcardStatus } from '../../types/studyManagement';
import { FlashcardPlayerModal } from './FlashcardPlayerModal';

interface FlashcardsManagerTabProps {
  moduleId: string;
  onOpenAIGenerator: () => void;
}

export const FlashcardsManagerTab: React.FC<FlashcardsManagerTabProps> = ({
  moduleId,
  onOpenAIGenerator,
}) => {
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [selectedDeck, setSelectedDeck] = useState<FlashcardDeck | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [editingCard, setEditingCard] = useState<Partial<Flashcard> | null>(null);
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const [previewDeck, setPreviewDeck] = useState<FlashcardDeck | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [newDeckTitle, setNewDeckTitle] = useState('');
  const [showNewDeckForm, setShowNewDeckForm] = useState(false);

  // Fetch decks for this module
  const fetchDecks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/modules/${moduleId}/decks`);
      if (res.ok) {
        const data = await res.json();
        setDecks(data.decks || []);
        if (data.decks && data.decks.length > 0 && !selectedDeck) {
          setSelectedDeck(data.decks[0]);
        }
      }
    } catch (err) {
      console.error('Error loading decks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDecks();
  }, [moduleId]);

  // Fetch cards when selected deck changes
  useEffect(() => {
    if (!selectedDeck) return;
    const fetchCards = async () => {
      try {
        const res = await fetch(`/api/v1/decks/${selectedDeck.id}`);
        if (res.ok) {
          const data = await res.json();
          setCards(data.cards || []);
          setSelectedCardIds([]);
        }
      } catch (err) {
        console.error('Error loading cards:', err);
      }
    };
    fetchCards();
  }, [selectedDeck?.id]);

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeckTitle.trim()) return;

    try {
      const res = await fetch(`/api/v1/modules/${moduleId}/decks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newDeckTitle.trim(),
          status: 'enabled',
          difficulty: 'Mixed',
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setDecks((prev) => [...prev, data.deck]);
        setSelectedDeck(data.deck);
        setNewDeckTitle('');
        setShowNewDeckForm(false);
      }
    } catch (err) {
      console.error('Error creating deck:', err);
    }
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeck || !editingCard || !editingCard.front || !editingCard.back) return;

    try {
      if (editingCard.id) {
        // Update
        const res = await fetch(`/api/v1/cards/${editingCard.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingCard),
        });
        if (res.ok) {
          const data = await res.json();
          setCards((prev) => prev.map((c) => (c.id === data.card.id ? data.card : c)));
          setEditingCard(null);
        }
      } else {
        // Create
        const res = await fetch(`/api/v1/decks/${selectedDeck.id}/cards`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingCard),
        });
        if (res.ok) {
          const data = await res.json();
          setCards((prev) => [...prev, data.card]);
          setEditingCard(null);
        }
      }
    } catch (err) {
      console.error('Error saving card:', err);
    }
  };

  const handleDeleteCard = async (cardId: string) => {
    if (!confirm('Are you sure you want to delete this flashcard?')) return;
    try {
      const res = await fetch(`/api/v1/cards/${cardId}`, { method: 'DELETE' });
      if (res.ok) {
        setCards((prev) => prev.filter((c) => c.id !== cardId));
      }
    } catch (err) {
      console.error('Error deleting card:', err);
    }
  };

  const handleBulkStatusChange = async (status: FlashcardStatus) => {
    if (!selectedDeck || selectedCardIds.length === 0) return;
    try {
      const res = await fetch(`/api/v1/decks/${selectedDeck.id}/cards/bulk-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cardIds: selectedCardIds, status }),
      });
      if (res.ok) {
        setCards((prev) =>
          prev.map((c) => (selectedCardIds.includes(c.id) ? { ...c, status } : c))
        );
        setSelectedCardIds([]);
      }
    } catch (err) {
      console.error('Error updating bulk status:', err);
    }
  };

  const handleExportJSON = () => {
    if (!selectedDeck) return;
    const exportData = {
      deck: selectedDeck,
      cards,
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedDeck.title.replace(/\s+/g, '_')}_flashcards.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Generation CTA */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-violet-900/40 via-purple-900/30 to-slate-900 border border-violet-700/40 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-violet-600/30 rounded-2xl text-violet-300 border border-violet-500/40">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h4 className="font-bold text-white text-base">Module Flashcards Management</h4>
            <p className="text-xs text-violet-200/80">
              Create, curate and review spaced repetition flashcards from approved module content.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAIGenerator}
          className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-violet-600/30 flex items-center gap-2 transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate Study Deck with AI</span>
        </button>
      </div>

      {/* Deck Selector & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2 overflow-x-auto">
          {decks.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDeck(d)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                selectedDeck?.id === d.id
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span>{d.title}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-slate-900/60 text-[10px]">
                {d.cardCount || 0}
              </span>
            </button>
          ))}

          <button
            onClick={() => setShowNewDeckForm(true)}
            className="px-3 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-dashed border-slate-700 text-xs font-bold flex items-center gap-1 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Deck</span>
          </button>
        </div>

        {selectedDeck && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPreviewDeck(selectedDeck)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Pupil Preview</span>
            </button>
            <button
              onClick={handleExportJSON}
              className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
              title="Export Deck to JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>
          </div>
        )}
      </div>

      {/* New Deck Form */}
      {showNewDeckForm && (
        <form onSubmit={handleCreateDeck} className="p-4 bg-slate-800/80 rounded-2xl border border-slate-700 space-y-3">
          <h5 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Create New Deck</h5>
          <div className="flex gap-2">
            <input
              type="text"
              value={newDeckTitle}
              onChange={(e) => setNewDeckTitle(e.target.value)}
              placeholder="e.g. Microscopy & Specimen Preparation Cards"
              className="flex-1 text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-900 text-white focus:outline-hidden focus:border-violet-500"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl transition"
            >
              Create Deck
            </button>
            <button
              type="button"
              onClick={() => setShowNewDeckForm(false)}
              className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold text-xs rounded-xl transition"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Bulk Action Controls */}
      {selectedCardIds.length > 0 && (
        <div className="p-3 bg-slate-800 rounded-xl border border-slate-700 flex items-center justify-between gap-3 text-xs">
          <span className="font-bold text-slate-300">{selectedCardIds.length} cards selected</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkStatusChange('enabled')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition"
            >
              Enable Selected
            </button>
            <button
              onClick={() => handleBulkStatusChange('disabled')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition"
            >
              Disable Selected
            </button>
            <button
              onClick={() => handleBulkStatusChange('archived')}
              className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg transition"
            >
              Archive Selected
            </button>
          </div>
        </div>
      )}

      {/* Cards List / Table */}
      {selectedDeck && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Flashcards in Deck ({cards.length})
            </h5>
            <button
              onClick={() =>
                setEditingCard({
                  deckId: selectedDeck.id,
                  moduleId,
                  front: '',
                  back: '',
                  difficulty: 'Mixed',
                  status: 'enabled',
                  tags: [],
                })
              }
              className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Card</span>
            </button>
          </div>

          <div className="space-y-3">
            {cards.map((c, idx) => (
              <div
                key={c.id}
                className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800 hover:border-slate-700 transition space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedCardIds.includes(c.id)}
                      onChange={(e) => {
                        setSelectedCardIds((prev) =>
                          e.target.checked ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                        );
                      }}
                      className="mt-1 rounded-sm border-slate-700 text-violet-600 focus:ring-violet-500"
                    />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                          Card #{idx + 1}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            c.status === 'enabled'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : c.status === 'draft'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {c.status}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium capitalize">
                          {c.difficulty} Tier
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-100">{c.front}</p>
                      <p className="text-xs text-slate-300 mt-1">{c.back}</p>
                      {c.explanation && (
                        <p className="text-[11px] text-slate-400 mt-1 italic">Note: {c.explanation}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => setEditingCard(c)}
                      className="p-1.5 text-slate-400 hover:text-violet-400 hover:bg-slate-700/60 rounded-lg transition"
                      title="Edit card"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteCard(c.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-700/60 rounded-lg transition"
                      title="Delete card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Card Edit Modal */}
      {editingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCard}
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 text-slate-100"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h4 className="font-bold text-sm text-white">
                {editingCard.id ? 'Edit Flashcard' : 'Create New Flashcard'}
              </h4>
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Front (Question / Concept):</label>
              <textarea
                value={editingCard.front || ''}
                onChange={(e) => setEditingCard({ ...editingCard, front: e.target.value })}
                rows={2}
                required
                className="w-full text-xs border border-slate-700 rounded-xl p-3 bg-slate-800 text-white focus:outline-hidden focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Back (Model Answer / Definition):</label>
              <textarea
                value={editingCard.back || ''}
                onChange={(e) => setEditingCard({ ...editingCard, back: e.target.value })}
                rows={3}
                required
                className="w-full text-xs border border-slate-700 rounded-xl p-3 bg-slate-800 text-white focus:outline-hidden focus:border-violet-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Difficulty:</label>
                <select
                  value={editingCard.difficulty || 'Mixed'}
                  onChange={(e) =>
                    setEditingCard({
                      ...editingCard,
                      difficulty: e.target.value as FlashcardDifficulty,
                    })
                  }
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                >
                  <option value="Foundation">Foundation</option>
                  <option value="Higher">Higher</option>
                  <option value="Mixed">Mixed</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Status:</label>
                <select
                  value={editingCard.status || 'enabled'}
                  onChange={(e) =>
                    setEditingCard({
                      ...editingCard,
                      status: e.target.value as FlashcardStatus,
                    })
                  }
                  className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white"
                >
                  <option value="enabled">Enabled</option>
                  <option value="draft">Draft (Review Required)</option>
                  <option value="disabled">Disabled</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Hint (Optional):</label>
              <input
                type="text"
                value={editingCard.hint || ''}
                onChange={(e) => setEditingCard({ ...editingCard, hint: e.target.value })}
                className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white focus:outline-hidden focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Examiner Note / Explanation:</label>
              <input
                type="text"
                value={editingCard.explanation || ''}
                onChange={(e) => setEditingCard({ ...editingCard, explanation: e.target.value })}
                className="w-full text-xs border border-slate-700 rounded-xl p-2.5 bg-slate-800 text-white focus:outline-hidden focus:border-violet-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCard(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-violet-600/30"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pupil Preview Modal */}
      {previewDeck && (
        <FlashcardPlayerModal
          isOpen={Boolean(previewDeck)}
          onClose={() => setPreviewDeck(null)}
          deck={previewDeck}
          initialCards={cards}
        />
      )}
    </div>
  );
};
