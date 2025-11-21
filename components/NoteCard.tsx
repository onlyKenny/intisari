'use client';

import { useState } from 'react';
import { Note } from '@/types';
import { ChevronDown, ChevronUp, FileText, Sparkles, Trash2, Edit2, Save, X, Loader2, Download } from 'lucide-react';
import { regenerateSummary } from '@/app/reprocess';

interface NoteCardProps {
    note: Note;
    onDelete: (id: string) => void;
    onUpdate: (updatedNote: Note) => void;
}

export default function NoteCard({ note, onDelete, onUpdate }: NoteCardProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [selectedLang, setSelectedLang] = useState<'id' | 'en' | 'zh'>('id');
    const [isEditing, setIsEditing] = useState(false);
    const [editedTranscript, setEditedTranscript] = useState(note.transcript);
    const [editedTitle, setEditedTitle] = useState(note.title || 'Untitled Note');
    const [isRegenerating, setIsRegenerating] = useState(false);

    const handleSave = async () => {
        setIsRegenerating(true);
        try {
            const result = await regenerateSummary(editedTranscript);

            const updatedNote: Note = {
                ...note,
                title: editedTitle,
                transcript: editedTranscript,
                summary: result.summary,
                translations: result.translations
            };

            onUpdate(updatedNote);
            setIsEditing(false);
        } catch (error) {
            console.error('Failed to regenerate:', error);
            alert('Failed to regenerate summary. Please try again.');
        } finally {
            setIsRegenerating(false);
        }
    };

    const handleExport = () => {
        const content = `
Title: ${note.title}
Date: ${note.date}

=== SUMMARY (${selectedLang.toUpperCase()}) ===
${note.translations ? note.translations[selectedLang] : note.summary}

=== TRANSCRIPT ===
${note.transcript}
        `.trim();

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${note.id}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="glass-panel rounded-xl p-6 transition-all duration-300 hover:bg-slate-800/50 group/card">
            <div className="flex flex-col gap-4">
                {/* Header */}
                <div className="flex justify-between items-start gap-4">
                    <div className="flex flex-col gap-1 flex-1">
                        {!isEditing ? (
                            <h3 className="text-lg font-semibold text-slate-200">{note.title || 'Untitled Note'}</h3>
                        ) : (
                            <input
                                type="text"
                                value={editedTitle}
                                onChange={(e) => setEditedTitle(e.target.value)}
                                className="bg-slate-900/50 border border-blue-500/30 rounded px-2 py-1 text-slate-200 text-lg font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500/50 w-full"
                            />
                        )}
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-400 uppercase tracking-wider">
                            <span className="px-2 py-1 rounded-full bg-slate-700/50 border border-slate-600/50">
                                {note.date}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover/card:opacity-100 transition-opacity">
                        <button
                            onClick={handleExport}
                            className="p-2 text-slate-500 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                            title="Export to TXT"
                        >
                            <Download className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => {
                                setIsEditing(!isEditing);
                                if (!isEditing) {
                                    setIsExpanded(true);
                                    setEditedTranscript(note.transcript);
                                    setEditedTitle(note.title || 'Untitled Note');
                                }
                            }}
                            className="p-2 text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                            title="Edit Note"
                        >
                            <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => onDelete(note.id)}
                            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Delete Note"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Audio Player */}
                <div className="w-full bg-slate-900/50 rounded-lg p-2 border border-slate-700/30">
                    <audio
                        controls
                        src={note.audioBase64}
                        className="w-full h-8 [&::-webkit-media-controls-panel]:bg-transparent"
                    />
                </div>

                {/* AI Summary */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-purple-400 text-sm font-semibold">
                            <Sparkles className="w-4 h-4" />
                            <h3>AI Summary</h3>
                        </div>
                        {note.translations && (
                            <div className="flex gap-1">
                                {(['id', 'en', 'zh'] as const).map((lang) => (
                                    <button
                                        key={lang}
                                        onClick={() => setSelectedLang(lang)}
                                        className={`
                                            px-2 py-1 text-xs rounded-md transition-colors uppercase font-medium
                                            ${selectedLang === lang
                                                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
                                            }
                                        `}
                                    >
                                        {lang}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="relative">
                        {isRegenerating && (
                            <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center rounded-lg z-10">
                                <div className="flex items-center gap-2 text-purple-400 text-sm">
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Regenerating summary...</span>
                                </div>
                            </div>
                        )}
                        <p className="text-slate-200 leading-relaxed text-sm md:text-base min-h-[3rem]">
                            {note.translations ? note.translations[selectedLang] : note.summary}
                        </p>
                    </div>
                </div>

                {/* Transcript Section */}
                <div className="pt-2 border-t border-slate-700/30">
                    {!isEditing ? (
                        <>
                            <button
                                onClick={() => setIsExpanded(!isExpanded)}
                                className="flex items-center gap-2 text-sm text-slate-400 hover:text-blue-400 transition-colors w-full"
                            >
                                <FileText className="w-4 h-4" />
                                <span>{isExpanded ? 'Hide Transcript' : 'Show Full Transcript'}</span>
                                {isExpanded ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
                            </button>

                            {isExpanded && (
                                <div className="mt-3 p-4 rounded-lg bg-slate-900/30 border border-slate-800 text-slate-300 text-sm leading-relaxed animate-in fade-in slide-in-from-top-2 duration-200">
                                    {note.transcript}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-blue-400 font-medium">Editing Note</span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setIsEditing(false)}
                                        className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-md transition-colors"
                                        title="Cancel"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={handleSave}
                                        disabled={isRegenerating}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-md text-xs font-medium transition-colors disabled:opacity-50"
                                    >
                                        {isRegenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                        Save & Regenerate
                                    </button>
                                </div>
                            </div>
                            <textarea
                                value={editedTranscript}
                                onChange={(e) => setEditedTranscript(e.target.value)}
                                className="w-full h-48 bg-slate-900/50 border border-blue-500/30 rounded-lg p-4 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-y"
                                placeholder="Edit transcript here..."
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
