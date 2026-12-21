import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { UserNote } from '../../../domain/schemas/index.ts';

interface StoryNotesProps {
  notes: UserNote[];
  quote: string;
  hidden: boolean;
  onDropQuote: () => void;
  onAdd: (quote: string | undefined, text: string) => Promise<void>;
  onEdit: (note: UserNote, text: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function StoryNotes({ notes, quote, hidden, onDropQuote, onAdd, onEdit, onDelete }: StoryNotesProps) {
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  return (
    <section id="story-note-composer" className="story-notes" hidden={hidden}>
      <h2>Tô sáng và ghi chú riêng{notes.length > 0 ? ` (${notes.length})` : ''}</h2>
      <p>Bôi đen một đoạn trong bài để tô sáng, hoặc viết suy nghĩ của bạn. Ghi chú chỉ lưu trên thiết bị này.</p>

      {quote && (
        <div className="story-note-quote">
          <blockquote>{quote}</blockquote>
          <button type="button" className="btn btn-sm" onClick={onDropQuote}>Bỏ trích</button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onAdd(quote || undefined, draft).then(() => setDraft(''));
        }}
      >
        <input
          type="text"
          className="input"
          aria-label="Viết ghi chú cá nhân cho câu chuyện này"
          placeholder="Viết cảm nghĩ hoặc điều muốn nhớ..."
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="btn" disabled={!draft.trim() && !quote}>Lưu ghi chú</button>
      </form>

      {notes.length > 0 && (
        <ul>
          {notes.map((note) => (
            <li key={note.id} className="editorial-row">
              {note.highlightText && <blockquote>{note.highlightText}</blockquote>}
              {editing?.id === note.id ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (editing.text.trim()) void onEdit(note, editing.text.trim()).then(() => setEditing(null));
                  }}
                >
                  <input
                    type="text"
                    className="input"
                    aria-label="Sửa ghi chú"
                    value={editing.text}
                    onChange={(event) => setEditing({ id: note.id, text: event.target.value })}
                  />
                  <button type="submit" className="btn btn-sm btn-primary">Lưu lại</button>
                  <button type="button" className="btn btn-sm" onClick={() => setEditing(null)}>Hủy</button>
                </form>
              ) : (
                <div className="story-note-row">
                  <p>{note.noteText}</p>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setEditing({ id: note.id, text: note.noteText })}>Sửa</button>
                  <button type="button" className="btn btn-sm btn-ghost" aria-label="Xóa ghi chú" onClick={() => void onDelete(note.id)}>
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
