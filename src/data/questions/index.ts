import type { Difficulty, Question } from '../types';
import { PYTHON_QUESTIONS } from './python';
import { SQL_QUESTIONS } from './sql';

export const QUESTIONS: Question[] = [...SQL_QUESTIONS, ...PYTHON_QUESTIONS];

export const DIFFICULTY_ORDER: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

export function questionById(id: string): Question | undefined {
  return QUESTIONS.find((q) => q.id === id);
}
