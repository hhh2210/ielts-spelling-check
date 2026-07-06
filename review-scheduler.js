window.ReviewScheduler = (() => {
  function wrongDelay(misses) {
    if (misses <= 1) return 8;
    if (misses === 2) return 4;
    return 2;
  }

  function successDelay(correctStreak) {
    if (correctStreak <= 1) return 10;
    if (correctStreak === 2) return 20;
    return 40;
  }

  function masteryTarget(misses) {
    if (misses <= 1) return 1;
    if (misses === 2) return 2;
    return 3;
  }

  function markWrong(entry, step) {
    const next = entry || { misses: 0, correctStreak: 0, dueAt: 0 };
    next.misses += 1;
    next.correctStreak = 0;
    next.marked = false;
    next.dueAt = step + wrongDelay(next.misses);
    return next;
  }

  function markUncertain(entry, step) {
    const next = entry || { misses: 0, correctStreak: 0, dueAt: 0 };
    next.marked = true;
    next.dueAt = Math.min(next.dueAt || Number.POSITIVE_INFINITY, step + 6);
    return next;
  }

  function markCorrect(entry, step) {
    if (!entry) return { mastered: false, entry: null };
    entry.correctStreak += 1;
    if (entry.correctStreak >= masteryTarget(entry.misses)) {
      return { mastered: true, entry };
    }
    entry.dueAt = step + successDelay(entry.correctStreak);
    return { mastered: false, entry };
  }

  function dueEntry(entries, step, currentEn) {
    return entries
      .filter((entry) => entry.en !== currentEn && entry.dueAt <= step)
      .sort((a, b) => a.dueAt - b.dueAt || b.misses - a.misses)[0] || null;
  }

  function label(entry, step) {
    const left = Math.max(0, entry.dueAt - step);
    if (entry.marked && entry.misses === 0) {
      return `标记复习 · 还差 ${left} 题 · 答对 1 次移出`;
    }
    const cadence = entry.misses >= 3 ? "高频回滚" : entry.misses === 2 ? "加速回滚" : "稍后回滚";
    return `${cadence} · 还差 ${left} 题 · 已稳 ${entry.correctStreak}/${masteryTarget(entry.misses)}`;
  }

  return { markWrong, markUncertain, markCorrect, dueEntry, label };
})();
