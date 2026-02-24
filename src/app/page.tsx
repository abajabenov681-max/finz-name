"use client";

import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

// ─── Animated number hook ────────────────────────────────────────────────────

function useAnimatedNumber(target: number, duration = 700) {
  const [displayed, setDisplayed] = useState(target);
  const startRef = useRef(target);
  const rafRef   = useRef<number>(0);

  useEffect(() => {
    const from      = startRef.current;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const ease     = 1 - Math.pow(2, -10 * progress);
      setDisplayed(Math.round(from + (target - from) * ease));
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        startRef.current = target;
      }
    };

    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [target, duration]);

  return displayed;
}

function fmt(n: number) {
  return n.toLocaleString('ru-RU') + ' ₸';
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab  = 'home' | 'analytics' | 'goals';

type Goal = {
  icon:   string;
  name:   string;
  target: number;
  saved:  number;
  color:  string;
  accent: string;
};

// ─── Screen transition ────────────────────────────────────────────────────────

const SA = {
  initial:    { opacity: 0, y: 14 },
  animate:    { opacity: 1, y: 0  },
  exit:       { opacity: 0, y: -8 },
  transition: { duration: 0.25 },
} as const;

// ─── Home screen ──────────────────────────────────────────────────────────────

const EXPENSES = [
  { icon: '☕', label: 'Кофе',  amount: 1200 },
  { icon: '🚕', label: 'Такси', amount: 2500 },
];

type FlashKind = 'income' | 'expense' | null;

type HomeProps = {
  balance:         number;
  animatedBalance: number;
  flashKind:       FlashKind;
  dailyLimit:      number;
  dailySpent:      number;
  aiWarning:       string | null;
  addIncome:       () => void;
  spend:           (amount: number) => void;
};

function HomeScreen({ balance, animatedBalance, flashKind, dailyLimit, dailySpent, aiWarning, addIncome, spend }: HomeProps) {

  const remaining     = Math.max(dailyLimit - dailySpent, 0);
  const limitReached  = dailySpent >= dailyLimit;
  const limitPct      = Math.min((dailySpent / dailyLimit) * 100, 100);

  const balanceColor =
    flashKind === 'income'  ? '0 0 28px rgba(134,239,172,0.9)'  :
    flashKind === 'expense' ? '0 0 28px rgba(248,113,113,0.95)' : 'none';

  return (
    <motion.div key="home" {...SA} className="space-y-5">

      {/* Balance card */}
      <div className="bg-gradient-to-br from-purple-600 to-blue-600 p-6 rounded-3xl shadow-xl">
        <p className="text-sm text-white/70 font-medium mb-1">Твой баланс</p>
        <h2
          className="text-4xl font-extrabold mb-5 tracking-tight transition-all duration-150"
          style={{ textShadow: balanceColor }}
        >
          {fmt(animatedBalance)}
        </h2>

        {/* Daily limit block */}
        <div className={`backdrop-blur-sm px-4 py-3 rounded-2xl mb-4 ${limitReached ? 'bg-red-500/25' : 'bg-white/20'}`}>
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs text-white/70">Доступно на сегодня</p>
            <p className={`text-xs font-bold ${limitReached ? 'text-red-300' : 'text-white/60'}`}>
              {dailySpent.toLocaleString('ru-RU')} / {dailyLimit.toLocaleString('ru-RU')} ₸
            </p>
          </div>
          <p className={`text-xl font-bold mb-2 ${limitReached ? 'text-red-300' : ''}`}>
            {limitReached ? '0 ₸ — лимит исчерпан' : fmt(remaining)}
          </p>
          {/* Limit progress bar */}
          <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${limitReached ? 'bg-red-400' : 'bg-white/70'}`}
              animate={{ width: `${limitPct}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>

        <button
          onClick={addIncome}
          className="w-full flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 active:scale-[0.97] transition-all duration-150 py-3 rounded-2xl font-semibold text-sm border border-white/25"
        >
          <span>💰</span> Добавить 15 000 ₸
        </button>
      </div>

      {/* Recent expenses */}
      <div className="bg-slate-800/80 rounded-3xl p-5">
        <div className="flex items-center justify-between mb-4">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Последние траты</p>
          {limitReached && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-[10px] font-bold text-red-400 bg-red-500/15 px-2 py-1 rounded-full border border-red-500/30"
            >
              🚫 Лимит
            </motion.span>
          )}
        </div>

        <div className="space-y-3">
          {EXPENSES.map((exp) => {
            const noMoney    = balance < exp.amount;
            const overLimit  = limitReached || dailySpent + exp.amount > dailyLimit;
            const blocked    = noMoney || overLimit;

            let hint = '';
            if (limitReached)       hint = 'Лимит исчерпан';
            else if (overLimit)     hint = 'Превысит лимит';
            else if (noMoney)       hint = 'Денег не хватает';

            return (
              <div key={exp.label} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl ${blocked ? 'bg-slate-700/50' : 'bg-slate-700'}`}>
                    {exp.icon}
                  </div>
                  <div>
                    <p className={`text-sm font-semibold ${blocked ? 'text-slate-500' : 'text-white'}`}>{exp.label}</p>
                    <p className={`text-xs font-medium ${blocked ? 'text-slate-600' : 'text-red-400'}`}>
                      {hint || `−${exp.amount.toLocaleString('ru-RU')} ₸`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => spend(exp.amount)}
                  disabled={blocked}
                  className={`w-9 h-9 rounded-full text-lg font-bold flex items-center justify-center transition-all duration-150 ${
                    blocked
                      ? 'bg-slate-700/40 text-slate-600 cursor-not-allowed border border-slate-700/50'
                      : 'bg-red-500/20 hover:bg-red-500/40 active:scale-90 text-red-400 border border-red-500/30'
                  }`}
                >
                  −
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI block */}
      <AnimatePresence mode="wait">
        <motion.div
          key={aiWarning ?? 'default'}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={`border p-5 rounded-3xl ${
            aiWarning
              ? 'bg-red-900/30 border-red-500/40'
              : 'bg-slate-800/80 border-purple-500/30'
          }`}
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">🤖</span>
            <span className={`font-bold text-[10px] uppercase tracking-widest ${aiWarning ? 'text-red-400' : 'text-purple-400'}`}>
              ИИ-Советник
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-300">
            {aiWarning ?? (
              <>
                Бро, ты потратил на фастфуд на 15% больше обычного.{' '}
                Если отложишь <span className="text-white font-semibold">5 000 ₸</span> сейчас, закроешь цель{' '}
                <span className="text-green-400 font-bold">"Ноутбук"</span>!
              </>
            )}
          </p>
        </motion.div>
      </AnimatePresence>

    </motion.div>
  );
}

// ─── Analytics screen ─────────────────────────────────────────────────────────

const BARS = [
  { day: 'Пн', amount: 1200 },
  { day: 'Вт', amount: 3400 },
  { day: 'Ср', amount: 900  },
  { day: 'Чт', amount: 2700 },
  { day: 'Пт', amount: 3900 },
  { day: 'Сб', amount: 2100 },
  { day: 'Вс', amount: 600  },
];
const MAX_BAR   = Math.max(...BARS.map((b) => b.amount));
const WEEK_TOTAL = BARS.reduce((s, b) => s + b.amount, 0);

const CATEGORIES = [
  { icon: '🍔', label: 'Еда и кафе',  amount: 5800, pct: 40, grad: 'from-orange-500 to-amber-400'   },
  { icon: '🚗', label: 'Транспорт',   amount: 3200, pct: 22, grad: 'from-blue-500   to-cyan-400'    },
  { icon: '🛍️', label: 'Покупки',     amount: 2900, pct: 20, grad: 'from-pink-500   to-rose-400'    },
  { icon: '🎮', label: 'Развлечения', amount: 2400, pct: 18, grad: 'from-purple-500 to-violet-400'  },
];

function AnalyticsScreen() {
  return (
    <motion.div key="analytics" {...SA} className="space-y-5">

      {/* Title */}
      <div>
        <h2 className="text-xl font-bold">Твои расходы</h2>
        <p className="text-slate-400 text-sm mt-0.5">Неделя · Февраль 2026</p>
      </div>

      {/* Bar chart */}
      <div className="bg-slate-800/80 rounded-3xl p-5">

        {/* Weekly total */}
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider font-medium">Итого за неделю</p>
            <p className="text-2xl font-extrabold text-white mt-0.5">{fmt(WEEK_TOTAL)}</p>
          </div>
          <span className="bg-red-500/15 text-red-400 text-xs font-semibold px-3 py-1 rounded-full">
            +12% к пр. нед.
          </span>
        </div>

        {/* Bars */}
        {(() => {
          const CHART_H = 140;
          return (
            <>
              {/* Chart area: relative container, bars grow from absolute bottom */}
              <div className="relative flex gap-2" style={{ height: CHART_H }}>
                {BARS.map((bar, i) => {
                  const barH    = Math.round((bar.amount / MAX_BAR) * CHART_H);
                  const isToday = bar.day === 'Пт';
                  return (
                    <div key={bar.day} className="relative flex-1">
                      {/* Bar pinned to bottom */}
                      <motion.div
                        className={`absolute bottom-0 left-0 right-0 rounded-xl ${
                          isToday
                            ? 'bg-gradient-to-t from-purple-500 to-blue-400 shadow-lg shadow-purple-500/40'
                            : 'bg-gradient-to-t from-purple-800/80 to-blue-700/60'
                        }`}
                        initial={{ height: 0 }}
                        animate={{ height: barH }}
                        transition={{ duration: 0.55, delay: i * 0.07, ease: [0.34, 1.56, 0.64, 1] }}
                      />
                      {/* Amount label floating above bar */}
                      <motion.span
                        className={`absolute left-0 right-0 text-center text-[9px] font-semibold leading-none ${
                          isToday ? 'text-blue-300' : 'text-slate-500'
                        }`}
                        style={{ bottom: barH + 6 }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: i * 0.07 + 0.45 }}
                      >
                        {(bar.amount / 1000).toFixed(1)}к
                      </motion.span>
                    </div>
                  );
                })}
              </div>

              {/* Day labels row */}
              <div className="flex gap-2 mt-2">
                {BARS.map((bar) => (
                  <div key={bar.day} className="flex-1 text-center">
                    <span className={`text-[10px] font-semibold ${bar.day === 'Пт' ? 'text-purple-400' : 'text-slate-500'}`}>
                      {bar.day}
                    </span>
                  </div>
                ))}
              </div>
            </>
          );
        })()}

        <p className="text-[10px] text-slate-600 mt-3 text-center">Пятница — самый дорогой день</p>
      </div>

      {/* Categories */}
      <div className="bg-slate-800/80 rounded-3xl p-5 space-y-4">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">По категориям</p>
        {CATEGORIES.map((cat, i) => (
          <div key={cat.label} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm">
                <span>{cat.icon}</span>
                <span className="font-medium text-slate-200">{cat.label}</span>
              </div>
              <span className="text-sm font-semibold text-white">{cat.amount.toLocaleString('ru-RU')} ₸</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className={`h-full rounded-full bg-gradient-to-r ${cat.grad}`}
                initial={{ width: 0 }}
                animate={{ width: `${cat.pct}%` }}
                transition={{ duration: 0.65, delay: i * 0.1, ease: 'easeOut' }}
              />
            </div>
          </div>
        ))}
      </div>

    </motion.div>
  );
}

// ─── Goals screen ─────────────────────────────────────────────────────────────

const GOAL_PALETTES = [
  { color: 'from-violet-600 to-purple-500',  accent: 'text-violet-400'  },
  { color: 'from-amber-500  to-orange-400',  accent: 'text-amber-400'   },
  { color: 'from-cyan-500   to-blue-400',    accent: 'text-cyan-400'    },
  { color: 'from-fuchsia-500 to-pink-400',   accent: 'text-fuchsia-400' },
  { color: 'from-lime-500   to-green-400',   accent: 'text-lime-400'    },
];

const EMOJI_OPTIONS = ['🏠','🚗','📚','💪','🎵','🌿','🎯','🍕','💎','🎁','✈️','💻'];

type GoalsProps = {
  goals:      Goal[];
  onAdd:      (name: string, icon: string, target: number) => void;
  onComplete: (name: string) => void;
};

function GoalCard({ goal, index, onComplete }: { goal: Goal; index: number; onComplete: () => void }) {
  const pct  = Math.min(Math.round((goal.saved / goal.target) * 100), 100);
  const done = pct >= 100;

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onComplete, 1800);
    return () => clearTimeout(t);
  }, [done, onComplete]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.35 } }}
      transition={{ duration: 0.3, delay: index * 0.07 }}
      className={`relative rounded-3xl p-5 overflow-hidden ${done ? 'bg-emerald-900/40 border border-emerald-500/40' : 'bg-slate-800/80'}`}
    >
      {/* Done overlay */}
      {done && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center bg-emerald-900/60 backdrop-blur-sm rounded-3xl z-10"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            className="flex flex-col items-center gap-2"
          >
            <span className="text-5xl">✅</span>
            <p className="text-emerald-300 font-bold text-sm">Цель достигнута!</p>
          </motion.div>
        </motion.div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 bg-gradient-to-br ${goal.color} rounded-2xl flex items-center justify-center text-xl shadow-lg`}>
            {goal.icon}
          </div>
          <div>
            <p className="font-semibold text-white">{goal.name}</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {goal.saved.toLocaleString('ru-RU')} / {goal.target.toLocaleString('ru-RU')} ₸
            </p>
          </div>
        </div>
        <span className={`text-sm font-extrabold px-3 py-1 rounded-full bg-gradient-to-r ${goal.color} text-white shadow`}>
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden">
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${goal.color}`}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      </div>

      {/* Footer */}
      <div className="flex justify-between items-center mt-3 text-xs text-slate-500">
        <span>Осталось накопить</span>
        <span className={`font-semibold ${goal.accent}`}>
          {Math.max(goal.target - goal.saved, 0).toLocaleString('ru-RU')} ₸
        </span>
      </div>
    </motion.div>
  );
}

function GoalsScreen({ goals, onAdd, onComplete }: GoalsProps) {
  const [showForm, setShowForm]   = useState(false);
  const [name,     setName]       = useState('');
  const [amount,   setAmount]     = useState('');
  const [icon,     setIcon]       = useState('🎯');
  const [shake,    setShake]      = useState(false);

  const submit = () => {
    const target = parseInt(amount.replace(/\D/g, ''), 10);
    if (!name.trim() || !target) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      return;
    }
    onAdd(name.trim(), icon, target);
    setName(''); setAmount(''); setIcon('🎯');
    setShowForm(false);
  };

  return (
    <motion.div key="goals" {...SA} className="space-y-5">

      {/* Title */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Твои цели</h2>
          <p className="text-slate-400 text-sm mt-0.5">{goals.length} активных цели</p>
        </div>
        <motion.button
          onClick={() => setShowForm((v) => !v)}
          animate={{ rotate: showForm ? 45 : 0 }}
          transition={{ duration: 0.2 }}
          className="w-9 h-9 bg-purple-600 hover:bg-purple-500 active:scale-95 transition-colors rounded-full text-xl font-bold flex items-center justify-center shadow-lg shadow-purple-500/30"
        >
          +
        </motion.button>
      </div>

      {/* Add form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28 }}
            className="overflow-hidden"
          >
            <motion.div
              animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
              transition={{ duration: 0.4 }}
              className="bg-slate-800/90 border border-slate-700 rounded-3xl p-5 space-y-4"
            >
              <p className="text-sm font-bold text-slate-300">Новая цель</p>

              {/* Emoji picker */}
              <div className="flex flex-wrap gap-2">
                {EMOJI_OPTIONS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setIcon(e)}
                    className={`w-9 h-9 rounded-xl text-lg transition-all ${
                      icon === e
                        ? 'bg-purple-600 scale-110 shadow-lg shadow-purple-500/30'
                        : 'bg-slate-700 hover:bg-slate-600'
                    }`}
                  >
                    {e}
                  </button>
                ))}
              </div>

              {/* Name input */}
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder="Название цели"
                className="w-full bg-slate-700/80 rounded-2xl px-4 py-3 text-sm placeholder-slate-500 outline-none focus:ring-2 focus:ring-purple-500/60 transition"
              />

              {/* Amount input */}
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder="Сумма цели (₸)"
                type="number"
                className="w-full bg-slate-700/80 rounded-2xl px-4 py-3 text-sm placeholder-slate-500 outline-none focus:ring-2 focus:ring-purple-500/60 transition"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => setShowForm(false)}
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-slate-700 hover:bg-slate-600 active:scale-95 transition-all"
                >
                  Отмена
                </button>
                <button
                  onClick={submit}
                  className="flex-1 py-3 rounded-2xl text-sm font-semibold bg-purple-600 hover:bg-purple-500 active:scale-95 transition-all shadow-lg shadow-purple-500/20"
                >
                  Добавить
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Goal cards */}
      <AnimatePresence mode="popLayout">
        {goals.map((goal, i) => (
          <GoalCard
            key={goal.name}
            goal={goal}
            index={i}
            onComplete={() => onComplete(goal.name)}
          />
        ))}
      </AnimatePresence>

    </motion.div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home',      label: 'Главная',   icon: '🏠' },
  { id: 'analytics', label: 'Аналитика', icon: '📊' },
  { id: 'goals',     label: 'Цели',      icon: '🎯' },
];

// ─── Root ─────────────────────────────────────────────────────────────────────

const INITIAL_GOALS: Goal[] = [
  { icon: '💻', name: 'Ноутбук',       target: 120000, saved: 78000,  color: 'from-purple-600 to-blue-500',   accent: 'text-blue-400'    },
  { icon: '✈️', name: 'Отпуск',        target: 200000, saved: 40000,  color: 'from-emerald-500 to-teal-400',  accent: 'text-emerald-400' },
  { icon: '🎁', name: 'Подарок маме',  target:  15000, saved: 13500,  color: 'from-pink-500 to-rose-400',     accent: 'text-pink-400'    },
];

export default function Home() {
  const [balance,    setBalance]    = useState(0);
  const [dailyLimit]                = useState(5000);
  const [dailySpent, setDailySpent] = useState(0);
  const [flashKind,  setFlashKind]  = useState<FlashKind>(null);
  const [aiWarning,  setAiWarning]  = useState<string | null>(null);
  const [activeTab,  setActiveTab]  = useState<Tab>('home');
  const [goals,      setGoals]      = useState<Goal[]>(INITIAL_GOALS);

  const animatedBalance = useAnimatedNumber(balance);

  const triggerFlash = (kind: FlashKind) => {
    setFlashKind(kind);
    setTimeout(() => setFlashKind(null), 650);
  };

  const showWarning = (msg: string) => {
    setAiWarning(msg);
    setTimeout(() => setAiWarning(null), 4000);
  };

  const addIncome = () => {
    setBalance((prev) => prev + 15000);
    triggerFlash('income');
    setAiWarning(null);
    setGoals((prev) =>
      prev.map((g) => ({
        ...g,
        saved: Math.min(g.saved + Math.round(15000 * 0.08), g.target),
      }))
    );
  };

  const spend = (amount: number) => {
    // Проверка 1: лимит дня исчерпан
    if (dailySpent >= dailyLimit) {
      showWarning('Стоп! Ты дошёл уже до своего лимита. Извини, на сегодня хватит 🛑');
      triggerFlash('expense');
      return;
    }
    // Проверка 2: трата превысит дневной лимит
    if (dailySpent + amount > dailyLimit) {
      showWarning(`Стоп! Ты дошёл уже до своего лимита. Извини, на сегодня хватит 🛑`);
      triggerFlash('expense');
      return;
    }
    // Проверка 3: денег не хватает на балансе
    if (balance < amount) {
      const expName = EXPENSES.find((e) => e.amount === amount)?.label ?? 'это';
      showWarning(`Денег не хватает на ${expName.toLowerCase()} 😔 Пополни баланс 👆`);
      triggerFlash('expense');
      return;
    }
    setBalance((prev) => prev - amount);
    setDailySpent((prev) => prev + amount);
    triggerFlash('expense');
  };

  const addGoal = (name: string, icon: string, target: number) => {
    const palette = GOAL_PALETTES[goals.length % GOAL_PALETTES.length];
    setGoals((prev) => [...prev, { icon, name, target, saved: 0, ...palette }]);
  };

  const removeGoal = (name: string) => {
    setGoals((prev) => prev.filter((g) => g.name !== name));
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex justify-center px-4 pt-4 pb-28">
      <div className="w-full max-w-[450px]">

        {/* Header */}
        <div className="flex justify-between items-center py-4 mb-4">
          <h1 className="text-2xl font-bold tracking-tight">FinZ</h1>
          <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-xl shadow-lg shadow-purple-500/30">
            🚀
          </div>
        </div>

        {/* Screens */}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <HomeScreen
              balance={balance}
              animatedBalance={animatedBalance}
              flashKind={flashKind}
              dailyLimit={dailyLimit}
              dailySpent={dailySpent}
              aiWarning={aiWarning}
              addIncome={addIncome}
              spend={spend}
            />
          )}
          {activeTab === 'analytics' && <AnalyticsScreen />}
          {activeTab === 'goals'     && <GoalsScreen goals={goals} onAdd={addGoal} onComplete={removeGoal} />}
        </AnimatePresence>

      </div>

      {/* Tab bar */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-[400px] bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 px-3 py-2.5 rounded-full flex justify-around shadow-2xl shadow-black/40">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold transition-all duration-200 ${
                active ? 'bg-purple-600/30 text-purple-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="text-base leading-none">{tab.icon}</span>
              {active && (
                <motion.span
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: 'auto' }}
                  exit={{ opacity: 0, width: 0 }}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.label}
                </motion.span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
