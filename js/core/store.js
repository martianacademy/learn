/* Progress store — localStorage key 'mal-progress-v1'. No accounts; everything stays in this browser.

   State shape:
   {
     v: 1,
     lessons:  { [lessonId]: { done: true, at: ms } },
     blocks:   { [lessonId]: [blockIndex, …] },          // finished practice / quiz blocks
     skills:   { [skill]: { attempts, correct, streak, best, mastered, last } },
     seen:     { [generatorId]: true },                   // skills the user has met (practice hub mixed review)
     lastLesson: lessonId | null,
     days:     { last: 'YYYY-MM-DD' | null, streak, best },
   }
   Mastery: 3 correct first-try answers in a row → mastered (kept once reached). */

const KEY = 'mal-progress-v1';
export const MASTERY_STREAK = 3;

const fresh = () => ({ v: 1, lessons: {}, blocks: {}, skills: {}, seen: {}, lastLesson: null, days: { last: null, streak: 0, best: 0 } });

function load() {
  try {
    const raw = typeof localStorage !== 'undefined' && localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = JSON.parse(raw);
    return { ...fresh(), ...s, days: { ...fresh().days, ...(s.days || {}) } };
  } catch {
    return fresh();
  }
}

let state = load();
const subs = new Set();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Progress could not be saved:', e.message); }
  subs.forEach(fn => fn(state));
}

const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/* any learning activity today keeps the daily streak alive */
function touchDay() {
  const today = dayStr(new Date());
  const D = state.days;
  if (D.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  D.streak = D.last === dayStr(y) ? D.streak + 1 : 1;
  D.best = Math.max(D.best || 0, D.streak);
  D.last = today;
}

const skillRec = skill => (state.skills[skill] ||= { attempts: 0, correct: 0, streak: 0, best: 0, mastered: false, last: 0 });

export const progress = {
  get: () => state,

  /* lessons */
  isLessonDone: id => !!state.lessons[id]?.done,
  completeLesson(id) {
    if (state.lessons[id]?.done) return;
    state.lessons[id] = { done: true, at: Date.now() };
    touchDay(); save();
  },
  uncompleteLesson(id) { delete state.lessons[id]; save(); },
  visitLesson(id) { if (state.lastLesson === id) return; state.lastLesson = id; save(); },
  lastLesson: () => state.lastLesson,
  doneCount: () => Object.values(state.lessons).filter(l => l.done).length,

  /* finished interactive blocks inside a lesson */
  blocksDone: id => new Set(state.blocks[id] || []),
  markBlock(id, index) {
    const arr = state.blocks[id] ||= [];
    if (arr.includes(index)) return;
    arr.push(index); save();
  },

  /* skills */
  seeSkill(genId) { if (state.seen[genId]) return; state.seen[genId] = true; save(); },
  seenSkills: () => Object.keys(state.seen),
  skill: skill => state.skills[skill] || { attempts: 0, correct: 0, streak: 0, best: 0, mastered: false, last: 0 },
  recordAttempt(skill, correct) {
    const r = skillRec(skill);
    r.attempts++; r.last = Date.now();
    if (correct) { r.correct++; r.streak++; r.best = Math.max(r.best, r.streak); }
    else r.streak = 0;
    if (r.streak >= MASTERY_STREAK) r.mastered = true;
    touchDay(); save();
    return { ...r };
  },

  /* daily streak (0 when the last active day is older than yesterday) */
  dayStreak() {
    const D = state.days;
    if (!D.last) return 0;
    const y = new Date(); y.setDate(y.getDate() - 1);
    return D.last === dayStr(new Date()) || D.last === dayStr(y) ? D.streak : 0;
  },
  bestDayStreak: () => state.days.best || 0,

  reset() { state = fresh(); save(); },

  /* fn(state) runs after every change (also changes from other tabs); returns an unsubscribe function */
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    state = load();
    subs.forEach(fn => fn(state));
  });
}
