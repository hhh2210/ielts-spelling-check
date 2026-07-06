window.AppHelpers = (() => {
  function answerShape(answer) {
    const parts = answer.split(" ");
    if (parts.length > 1) {
      return `${parts.length} words, lengths ${parts.map((part) => part.length).join(" + ")}`;
    }
    return `${answer.length} letters, starts "${answer[0]}", ends "${answer.at(-1)}"`;
  }

  function hideAnswerInHint(hint, answer) {
    return hint.replace(new RegExp(escapeRegExp(answer), "gi"), "target word");
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function restoreState(words, wordByEn, shuffle) {
    const fallback = {
      deck: shuffle([...words]),
      index: 0,
      done: 0,
      correct: 0,
      streak: 0,
      mistakes: [],
      mode: "all"
    };
    const state = window.SpellingStorage.load();
    if (!state || state.v !== 1) return fallback;
    const restoredDeck = restoreDeck(state.deck, wordByEn);
    return {
      deck: restoredDeck.length ? restoredDeck : fallback.deck,
      index: clampInteger(state.index, 0, Math.max(0, restoredDeck.length - 1)),
      done: clampInteger(state.done, 0, 100000),
      correct: clampInteger(state.correct, 0, 100000),
      streak: clampInteger(state.streak, 0, 100000),
      mistakes: restoreMistakes(state.mistakes, wordByEn),
      mode: state.mode === "mistakes" ? "mistakes" : "all"
    };
  }

  function restoreDeck(entries, wordByEn) {
    if (!Array.isArray(entries)) return [];
    return entries.map((en) => wordByEn.get(en)).filter(Boolean);
  }

  function restoreMistakes(entries, wordByEn) {
    if (!Array.isArray(entries)) return [];
    const seen = new Set();
    return entries.reduce((acc, entry) => {
      if (!entry || !wordByEn.has(entry.en) || seen.has(entry.en)) return acc;
      seen.add(entry.en);
      acc.push({
        en: entry.en,
        misses: clampInteger(entry.misses, 0, 999),
        dueAt: clampInteger(entry.dueAt, 0, 100000),
        correctStreak: clampInteger(entry.correctStreak, 0, 999),
        marked: Boolean(entry.marked)
      });
      return acc;
    }, []);
  }

  function saveState(state) {
    window.SpellingStorage.save({
      v: 1,
      deck: state.deck.map((item) => item.en),
      index: state.index,
      done: state.done,
      correct: state.correct,
      streak: state.streak,
      mode: state.mode,
      mistakes: state.mistakes
    });
  }

  function includeNewWords(items, words, shuffle) {
    const seen = new Set(items.map((item) => item.en));
    return [...items, ...shuffle(words.filter((item) => !seen.has(item.en)))];
  }

  function knownDifferentWord(answer, item, wordByAnswer) {
    const known = wordByAnswer.get(answer);
    return known && known.en !== item.en ? known : null;
  }

  function clampInteger(value, min, max) {
    const number = Number.isInteger(value) ? value : min;
    return Math.max(min, Math.min(max, number));
  }

  return { answerShape, hideAnswerInHint, escapeHtml, restoreState, saveState, includeNewWords, knownDifferentWord };
})();
