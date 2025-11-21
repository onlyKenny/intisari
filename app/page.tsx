'use client';

import { useState, useEffect } from 'react';
import VoiceRecorder from '@/components/VoiceRecorder';
import NoteList from '@/components/NoteList';
import { Note } from '@/types';
import { Mic2 } from 'lucide-react';

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const savedNotes = localStorage.getItem('voice_notes');
    if (savedNotes) {
      try {
        setNotes(JSON.parse(savedNotes));
      } catch (e) {
        console.error('Failed to parse notes', e);
      }
    }
    setMounted(true);
  }, []);

  const handleNoteCreated = (newNote: Note) => {
    const updatedNotes = [newNote, ...notes];
    setNotes(updatedNotes);
    localStorage.setItem('voice_notes', JSON.stringify(updatedNotes));
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const filteredNotes = notes.filter(note => {
    const query = searchQuery.toLowerCase();
    const matchTitle = note.title?.toLowerCase().includes(query);
    const matchTranscript = note.transcript.toLowerCase().includes(query);
    const matchSummary = note.summary.toLowerCase().includes(query);
    const matchTranslations = note.translations && Object.values(note.translations).some(t => t.toLowerCase().includes(query));

    const matchesSearch = matchTitle || matchTranscript || matchSummary || matchTranslations;

    if (dateFilter) {
      const noteDate = new Date(note.date).toLocaleDateString();
      const filterDate = new Date(dateFilter).toLocaleDateString();
      return matchesSearch && noteDate === filterDate;
    }

    return matchesSearch;
  });

  const handleNoteDeleted = (id: string) => {
    const updatedNotes = notes.filter(note => note.id !== id);
    setNotes(updatedNotes);
    localStorage.setItem('voice_notes', JSON.stringify(updatedNotes));
  };

  const handleNoteUpdated = (updatedNote: Note) => {
    const updatedNotes = notes.map(note =>
      note.id === updatedNote.id ? updatedNote : note
    );
    setNotes(updatedNotes);
    localStorage.setItem('voice_notes', JSON.stringify(updatedNotes));
  };

  if (!mounted) return null; // Prevent hydration mismatch

  return (
    <main className="min-h-screen p-4 md:p-8 max-w-4xl mx-auto">
      {/* Header */}
      <header className="flex flex-col items-center justify-center mb-12 pt-8 space-y-4">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-600/20 border border-white/10 backdrop-blur-xl shadow-2xl">
          <Mic2 className="w-12 h-12 text-blue-400" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
            Intisari
          </h1>
          <p className="text-slate-400 text-lg">
            Record, Transcribe, and Summarize with AI
          </p>
        </div>
      </header>

      {/* Recorder Section */}
      <section className="mb-16">
        <div className="glass-panel rounded-3xl p-8 shadow-2xl border-t border-white/10">
          <VoiceRecorder onNoteCreated={handleNoteCreated} />
        </div>
      </section>

      {/* Notes List Section */}
      <section>
        <div className="flex flex-col gap-4 mb-8">
          <div className="flex flex-col md:flex-row items-center gap-4 justify-between">
            <div className="flex items-center gap-4 w-full md:w-auto">
              <h2 className="text-2xl font-semibold text-slate-200 whitespace-nowrap">Your Notes</h2>
              <div className="h-px flex-1 bg-gradient-to-r from-slate-800 to-transparent md:hidden" />
              <span className="text-sm text-slate-500 font-mono whitespace-nowrap">
                {filteredNotes.length} {filteredNotes.length === 1 ? 'Note' : 'Notes'}
              </span>
            </div>

            {/* Search Input */}
            <div className="relative w-full md:w-64 group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-slate-500 group-focus-within:text-blue-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border border-slate-700 rounded-xl leading-5 bg-slate-900/50 text-slate-300 placeholder-slate-500 focus:outline-none focus:bg-slate-900 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 sm:text-sm transition-all duration-200"
                placeholder="Search notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Date Filter */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-400">Filter by date:</label>
            <input
              type="date"
              className="px-3 py-2 border border-slate-700 rounded-xl bg-slate-900/50 text-slate-300 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 text-sm"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="text-xs text-slate-500 hover:text-slate-300 underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <NoteList notes={filteredNotes} onDelete={handleNoteDeleted} onUpdate={handleNoteUpdated} />
      </section>
    </main>
  );
}
