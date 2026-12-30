export type Person = 'A' | 'B';
export type Profile = Person | 'both';
export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Page = 'today' | 'history' | 'measure' | 'library' | 'info' | 'progression' | 'calendar' | 'account';
export type Prescription = [name: string, sets: number, target: number | string];
export type TrainingPlans = Record<Day, Record<Person, Prescription[]>>;
export type ExerciseLibrary = Record<string, [muscles: string, execution: string, avoid: string, easier: string, progression: string]>;
export type Feel = 'Facile' | 'Adapté' | 'Difficile' | 'Inconfort';
export type Technique = 'Propre' | 'À améliorer';
export type ExerciseFeedback = { feel?: Feel; technique?: Technique };
export type ProgressionChange = { p: Person; name: string; from: string; offset: number; evidence: string[]; reason: 'increase' | 'reduce' };
export type ActualExercise = { prescribed?: { sets: number; target: number | string }; name: string; sets: (number | null)[]; feedback?: ExerciseFeedback; skipped?: number[]; completedSets?: boolean[] };
export type CompletedSession = { date: string; p: Person; day: Day; feel: string; done: number; total: number; actual?: ActualExercise[] };
export type Measurement = { date: string; p: Person; w: string | number; waist: string | number };
/** Schema compatible with DUO 0.1–0.3; unknown top-level fields preserved. */
export type DuoData = {
  sessions: Record<string, (boolean | null)[]>;
  actual: Record<string, number>;
  completed: Record<string, CompletedSession>;
  skipped?: Record<string, true>;
  exerciseFeedback?: Record<string, ExerciseFeedback>;
  sessionFeels?: Record<string, Feel>;
  schedule?: Record<string, '2027-v1'>;
  prescriptions?: Record<string, Prescription[]>;
  progressionChanges?: ProgressionChange[];
  measures: Measurement[];
  [key: string]: unknown;
};
