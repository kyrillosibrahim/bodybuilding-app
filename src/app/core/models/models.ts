export type Muscle = 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'abs' | 'forearms';

export const MUSCLE_LABELS_AR: Record<Muscle, string> = {
  chest: 'الصدر',
  back: 'الظهر',
  shoulders: 'الأكتاف',
  biceps: 'البايسبس',
  triceps: 'التراي',
  abs: 'البطن',
  forearms: 'الساعد',
};

export type BodyPart = 'arms' | 'back' | 'abs' | 'shoulders' | 'chest' | 'biceps' | 'triceps';
export const BODY_PART_LABELS_AR: Record<BodyPart, string> = {
  arms: 'الذراع',
  back: 'الظهر',
  abs: 'البطن',
  shoulders: 'الأكتاف',
  chest: 'الصدر',
  biceps: 'البايسبس',
  triceps: 'التراي',
};

export interface Profile {
  id: 1;
  name: string;
  age: number;
  weight: number;
  height: number;
  homeFoods: string[];
  gymTime: string; // "HH:mm"
  apiKey?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Food {
  id?: number;
  name: string;
  calories?: number;
  protein?: number;
  addedAt: number;
}

export interface MealItem { name: string; qty?: string; }

export interface DayPlan {
  date: string; // YYYY-MM-DD
  breakfast: MealItem[];
  lunch: MealItem[];
  dinner: MealItem[];
  snacks: MealItem[];
  workoutMuscle?: Muscle;
  exerciseIds: number[];
  gymTime?: string;
  completed: boolean;
  notes?: string;
}

export interface Exercise {
  id?: number;
  muscle: Muscle;
  name: string;
  sets: number;
  reps: string; // "8-12"
  notes?: string;
  link?: string; // رابط شرح/فيديو للتمرين
}

export interface Supplement {
  id?: number;
  name: string;
  price: number;
  benefits: string;
  harms: string;
  purchased: boolean;
}

export interface ProgressPhoto {
  id?: number;
  monthYear: string; // YYYY-MM
  bodyPart: BodyPart;
  blob: Blob;
  takenAt: number;
}

export interface AiEvaluation {
  id?: number;
  monthYear: string;
  percentageGain: number;
  summary: string;
  suggestions: string[];
  evaluatedAt: number;
}
