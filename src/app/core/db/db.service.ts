import { Injectable, signal } from '@angular/core';
import { openDB, IDBPDatabase, DBSchema } from 'idb';
import {
  Profile, Food, DayPlan, Exercise, Supplement, ProgressPhoto, AiEvaluation,
} from '../models/models';

interface BBSchema extends DBSchema {
  profile: { key: number; value: Profile };
  foods: { key: number; value: Food };
  dayPlans: { key: string; value: DayPlan; indexes: { 'by-month': string } };
  exercises: { key: number; value: Exercise; indexes: { 'by-muscle': string } };
  supplements: { key: number; value: Supplement };
  progressPhotos: { key: number; value: ProgressPhoto; indexes: { 'by-month': string } };
  aiEvaluations: { key: number; value: AiEvaluation; indexes: { 'by-month': string } };
}

const DB_NAME = 'bb-tracker';
const DB_VERSION = 1;

@Injectable({ providedIn: 'root' })
export class DbService {
  private dbPromise: Promise<IDBPDatabase<BBSchema>>;
  readonly profile = signal<Profile | null>(null);
  readonly ready = signal(false);

  constructor() {
    this.dbPromise = this.open();
    this.init();
  }

  private async open() {
    return openDB<BBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('foods')) db.createObjectStore('foods', { keyPath: 'id', autoIncrement: true });
        if (!db.objectStoreNames.contains('dayPlans')) {
          const s = db.createObjectStore('dayPlans', { keyPath: 'date' });
          s.createIndex('by-month', 'date');
        }
        if (!db.objectStoreNames.contains('exercises')) {
          const s = db.createObjectStore('exercises', { keyPath: 'id', autoIncrement: true });
          s.createIndex('by-muscle', 'muscle');
        }
        if (!db.objectStoreNames.contains('supplements')) db.createObjectStore('supplements', { keyPath: 'id', autoIncrement: true });
        if (!db.objectStoreNames.contains('progressPhotos')) {
          const s = db.createObjectStore('progressPhotos', { keyPath: 'id', autoIncrement: true });
          s.createIndex('by-month', 'monthYear');
        }
        if (!db.objectStoreNames.contains('aiEvaluations')) {
          const s = db.createObjectStore('aiEvaluations', { keyPath: 'id', autoIncrement: true });
          s.createIndex('by-month', 'monthYear');
        }
      },
    });
  }

  private async init() {
    const db = await this.dbPromise;
    const p = await db.get('profile', 1);
    this.profile.set(p ?? null);
    this.ready.set(true);
  }

  // Profile
  async saveProfile(p: Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>) {
    const db = await this.dbPromise;
    const existing = await db.get('profile', 1);
    const now = Date.now();
    const record: Profile = {
      ...p, id: 1,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await db.put('profile', record);
    this.profile.set(record);
    return record;
  }

  async getProfile() {
    const db = await this.dbPromise;
    return db.get('profile', 1);
  }

  // Foods
  async addFood(f: Omit<Food, 'id'>) { const db = await this.dbPromise; return db.add('foods', f as Food); }
  async listFoods() { const db = await this.dbPromise; return db.getAll('foods'); }
  async deleteFood(id: number) { const db = await this.dbPromise; await db.delete('foods', id); }

  // Day plans
  async getDayPlan(date: string) { const db = await this.dbPromise; return db.get('dayPlans', date); }
  async saveDayPlan(plan: DayPlan) { const db = await this.dbPromise; await db.put('dayPlans', plan); }
  async listDayPlansForMonth(yearMonth: string) {
    const db = await this.dbPromise;
    const all = await db.getAll('dayPlans');
    return all.filter(p => p.date.startsWith(yearMonth));
  }

  // Exercises
  async addExercise(e: Omit<Exercise, 'id'>) { const db = await this.dbPromise; return db.add('exercises', e as Exercise); }
  async updateExercise(e: Exercise) { const db = await this.dbPromise; await db.put('exercises', e); }
  async deleteExercise(id: number) { const db = await this.dbPromise; await db.delete('exercises', id); }
  async listExercises() { const db = await this.dbPromise; return db.getAll('exercises'); }
  async listExercisesByMuscle(muscle: string) {
    const db = await this.dbPromise;
    return db.getAllFromIndex('exercises', 'by-muscle', muscle);
  }

  // Supplements
  async addSupplement(s: Omit<Supplement, 'id'>) { const db = await this.dbPromise; return db.add('supplements', s as Supplement); }
  async updateSupplement(s: Supplement) { const db = await this.dbPromise; await db.put('supplements', s); }
  async deleteSupplement(id: number) { const db = await this.dbPromise; await db.delete('supplements', id); }
  async listSupplements() { const db = await this.dbPromise; const all = await db.getAll('supplements'); return all.sort((a, b) => a.price - b.price); }

  // Progress photos
  async addPhoto(p: Omit<ProgressPhoto, 'id'>) { const db = await this.dbPromise; return db.add('progressPhotos', p as ProgressPhoto); }
  async listPhotos() { const db = await this.dbPromise; return db.getAll('progressPhotos'); }
  async listPhotosByMonth(monthYear: string) { const db = await this.dbPromise; return db.getAllFromIndex('progressPhotos', 'by-month', monthYear); }
  async deletePhoto(id: number) { const db = await this.dbPromise; await db.delete('progressPhotos', id); }

  // AI evaluations
  async addEvaluation(e: Omit<AiEvaluation, 'id'>) { const db = await this.dbPromise; return db.add('aiEvaluations', e as AiEvaluation); }
  async listEvaluations() { const db = await this.dbPromise; return db.getAll('aiEvaluations'); }
}
