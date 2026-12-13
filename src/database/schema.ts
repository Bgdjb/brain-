import Dexie, { type Table } from 'dexie';

export type Workspace = 'teacher' | 'personal';
interface Base { id?: number; createdAt: number; updatedAt: number; }

export interface Student extends Base {
  workspace: 'teacher'; name: string; grade: string; phone: string; archived: boolean;
}
export interface Subject extends Base {
  workspace: 'personal'; name: string; archived: boolean;
}
export interface Flashcard extends Base {
  workspace: 'personal'; subjectId: number | null; front: string; back: string;
  ease: number; intervalDays: number; reps: number; lapses: number; due: number; suspended: boolean;
}
export interface ReviewRecord {
  id?: number; cardId: number; rating: 'again' | 'hard' | 'good' | 'easy';
  reviewedAt: number; intervalDays: number;
}
export interface Task extends Base {
  title: string; details: string; dueDate: string;
  priority: 'low' | 'normal' | 'high'; completed: boolean;
  repeatDaily?: boolean; completedOn?: string; completionDates?: string[]; dailyKey?: string;
}
export interface StudyPlan extends Base {
  title: string; subjectId: number | null; plannedDate: string;
  minutes: number; notes: string; completed: boolean;
}
export interface FocusSession {
  id?: number; label: string; startedAt: number; endedAt: number;
  durationMinutes: number; completed: boolean;
}
export interface StudyGroup extends Base { name: string; grade: string; notes: string; }
export interface AttendanceRecord extends Base {
  groupId: number; studentId: number; date: string;
  status: 'present' | 'absent' | 'late' | 'excused'; note: string;
}
export interface Exam extends Base {
  title: string; subjectId: number | null; examDate: string;
  maxScore: number; score: number | null; notes: string;
}
export interface FinanceEntry extends Base {
  type: 'income' | 'expense'; title: string; category: string;
  amount: number; entryDate: string; notes: string;
}

class MemoDB extends Dexie {
  students!: Table<Student, number>;
  subjects!: Table<Subject, number>;
  flashcards!: Table<Flashcard, number>;
  reviews!: Table<ReviewRecord, number>;
  tasks!: Table<Task, number>;
  studyPlans!: Table<StudyPlan, number>;
  focusSessions!: Table<FocusSession, number>;
  groups!: Table<StudyGroup, number>;
  attendance!: Table<AttendanceRecord, number>;
  exams!: Table<Exam, number>;
  finance!: Table<FinanceEntry, number>;

  constructor() {
    super('memo');
    this.version(1).stores({
      students: '++id, name, grade, archived, updatedAt',
      subjects: '++id, name, archived, updatedAt',
      flashcards: '++id, subjectId, due, suspended',
      reviews: '++id, cardId, reviewedAt',
    });
    this.version(2).stores({
      students: '++id, name, grade, archived, updatedAt',
      subjects: '++id, name, archived, updatedAt',
      flashcards: '++id, subjectId, due, suspended',
      reviews: '++id, cardId, reviewedAt',
      tasks: '++id, dueDate, completed, priority, updatedAt',
    });
    this.version(3).stores({
      students: '++id, name, grade, archived, updatedAt',
      subjects: '++id, name, archived, updatedAt',
      flashcards: '++id, subjectId, due, suspended',
      reviews: '++id, cardId, reviewedAt',
      tasks: '++id, dueDate, completed, priority, updatedAt',
      studyPlans: '++id, plannedDate, subjectId, completed, updatedAt',
      focusSessions: '++id, startedAt, endedAt, completed',
    });
    this.version(4).stores({
      students: '++id, name, grade, archived, updatedAt',
      subjects: '++id, name, archived, updatedAt',
      flashcards: '++id, subjectId, due, suspended',
      reviews: '++id, cardId, reviewedAt',
      tasks: '++id, dueDate, completed, priority, updatedAt',
      studyPlans: '++id, plannedDate, subjectId, completed, updatedAt',
      focusSessions: '++id, startedAt, endedAt, completed',
      groups: '++id, name, grade, updatedAt',
      attendance: '++id, groupId, studentId, date, status, updatedAt, [groupId+date+studentId]',
      exams: '++id, examDate, subjectId, updatedAt',
      finance: '++id, type, entryDate, category, updatedAt',
    });
  }
}
export const db = new MemoDB();


let academySyncTimer: ReturnType<typeof setTimeout> | undefined;
let academySyncBusy = false;
let academyHooksReady = false;
function academySyncRequest(action: 'load' | 'save', payload?: unknown): Promise<any> {
  return new Promise((resolve, reject) => {
    if (window.parent === window) return reject(new Error('open-in-academy'));
    const requestId = 'mind-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    const timer = window.setTimeout(() => { window.removeEventListener('message', receive); reject(new Error('cloud-timeout')); }, 12000);
    function receive(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const msg = event.data;
      if (!msg || msg.type !== 'ADEL_APP_SYNC_RESULT' || msg.requestId !== requestId) return;
      clearTimeout(timer); window.removeEventListener('message', receive);
      msg.ok ? resolve(msg.payload) : reject(new Error(msg.error || 'cloud-error'));
    }
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: 'ADEL_APP_SYNC', appKey: 'mind-os', action, requestId, payload }, window.location.origin);
  });
}
async function academySnapshot() {
  const stores: Record<string, unknown[]> = {};
  for (const table of db.tables) stores[table.name] = await table.toArray();
  return { schema: 1, stores };
}
function scheduleAcademySync() {
  if (academySyncBusy || window.parent === window) return;
  if (academySyncTimer) clearTimeout(academySyncTimer);
  academySyncTimer = setTimeout(async () => {
    academySyncBusy = true;
    try { await academySyncRequest('save', await academySnapshot()); }
    catch (error) { console.info('Academy cloud sync unavailable:', error); }
    finally { academySyncBusy = false; }
  }, 1500);
}
export async function syncAcademyWorkspace() {
  if (window.parent === window) return;
  if (!academyHooksReady) {
    academyHooksReady = true;
    for (const table of db.tables) {
      table.hook('creating').subscribe(() => { scheduleAcademySync(); });
      table.hook('updating').subscribe(() => { scheduleAcademySync(); });
      table.hook('deleting').subscribe(() => { scheduleAcademySync(); });
    }
  }
  try {
    const remote = await academySyncRequest('load');
    if (!remote || remote.schema !== 1 || !remote.stores) {
      academySyncBusy = true;
      await academySyncRequest('save', await academySnapshot());
      return;
    }
    academySyncBusy = true;
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        const local = await table.toArray();
        const cloud = Array.isArray(remote.stores[table.name]) ? remote.stores[table.name] : [];
        const merged = new Map<number, any>(cloud.filter((row: any) => Number.isInteger(row.id)).map((row: any) => [row.id, row]));
        for (const row of local) if (!merged.has(row.id!)) merged.set(row.id!, row);
        await table.clear();
        if (merged.size) await table.bulkPut([...merged.values()]);
      }
    });
  } catch (error) {
    console.info('Academy cloud sync not ready:', error);
  } finally { academySyncBusy = false; }
}
