'use client';

import { Note } from '@/types';
import NoteCard from './NoteCard';
import { ScrollText } from 'lucide-react';

interface NoteListProps {
    notes: Note[];
    onDelete: (id: string) => void;
    onUpdate: (updatedNote: Note) => void;
}

export default function NoteList({ notes, onDelete, onUpdate }: NoteListProps) {
    if (notes.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 opacity-60">
                <ScrollText className="w-16 h-16 mb-4 stroke-1" />
                <p className="text-lg">No recordings yet</p>
                <p className="text-sm">Start recording to create your first smart note</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-6 w-full max-w-2xl mx-auto pb-20">
            {notes.map((note) => (
                <NoteCard key={note.id} note={note} onDelete={onDelete} onUpdate={onUpdate} />
            ))}
        </div>
    );
}
