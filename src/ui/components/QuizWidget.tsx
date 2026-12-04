import { Check, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { gradeQuizAnswer } from '../../domain/memory/memoryEngine.ts';
import type { QuizQuestion } from '../../domain/schemas/index.ts';
import { labelVi, QUIZ_FORMAT_VI, QUIZ_SKILL_VI } from '../utils/labelsVi.ts';

interface QuizWidgetProps {
  question: QuizQuestion;
  onAnswered?: (question: QuizQuestion, isCorrect: boolean) => void;
}

export function QuizWidget({ question, onAnswered }: QuizWidgetProps) {
  const [selected, setSelected] = useState('');
  const [textInput, setTextInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const options =
    question.format === 'true_false'
      ? ['Đúng', 'Sai']
      : question.options ?? [];

  const handleCheck = () => {
    const rawAnswer = question.format === 'fill_blank' ? textInput : selected;
    if (!rawAnswer.trim()) return;
    const ok = gradeQuizAnswer(question, rawAnswer);
    setIsCorrect(ok);
    setSubmitted(true);
    onAnswered?.(question, ok);
  };

  const handleReset = () => {
    setSelected('');
    setTextInput('');
    setSubmitted(false);
    setIsCorrect(false);
  };

  return (
    <div className="surface-panel" style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
        <span className="badge">{labelVi(QUIZ_SKILL_VI, question.skillTested)}</span>
        <span className="badge">{labelVi(QUIZ_FORMAT_VI, question.format)}</span>
      </div>
      <p style={{ margin: '0 0 0.75rem 0', fontWeight: 500 }}>{question.prompt}</p>

      {question.format === 'fill_blank' ? (
        <input
          type="text"
          className="input"
          value={textInput}
          disabled={submitted}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder="Nhập câu trả lời ngắn..."
          aria-label="Câu trả lời điền từ"
        />
      ) : (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          {options.map((opt) => {
            const active = selected === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={submitted}
                onClick={() => setSelected(opt)}
                style={{
                  textAlign: 'left',
                  padding: '0.7rem 0.9rem',
                  minHeight: '44px',
                  borderRadius: 'var(--radius-sm)',
                  border: active ? '2px solid var(--accent-primary)' : '1px solid var(--border-strong)',
                  background: active ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                  color: 'var(--ink-primary)',
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', alignItems: 'center' }}>
        {!submitted ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCheck}
            disabled={question.format === 'fill_blank' ? !textInput.trim() : !selected}
          >
            Kiểm tra đáp án
          </button>
        ) : (
          <button type="button" className="btn btn-sm" onClick={handleReset}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Thử lại</span>
          </button>
        )}
      </div>

      {submitted && (
        <div
          role="status"
          style={{
            marginTop: '0.85rem',
            padding: '0.75rem',
            borderRadius: 'var(--radius-sm)',
            background: isCorrect ? 'var(--status-success-bg)' : 'var(--status-danger-bg)',
            border: `1px solid ${isCorrect ? 'var(--status-success)' : 'var(--status-danger)'}`,
            fontSize: '0.9rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, marginBottom: '4px' }}>
            {isCorrect ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
            <span>{isCorrect ? 'Chính xác' : `Chưa đúng. Đáp án đúng: ${question.correctAnswer}`}</span>
          </div>
          <p style={{ margin: '0 0 0.4rem 0' }}>{question.explanation}</p>
          {!isCorrect && question.distractorRationales[selected] && (
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
              <strong>Vì sao phương án bạn chọn chưa đúng:</strong> {question.distractorRationales[selected]}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
