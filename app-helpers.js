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

  function collectElements() {
    const selectors = {
      form: "#answerForm",
      input: "#answerInput",
      zh: "#zhPrompt",
      feedback: "#feedback",
      reveal: "#answerReveal",
      done: "#doneCount",
      correct: "#correctCount",
      streak: "#streakCount",
      miss: "#missCount",
      progress: "#progressBar",
      position: "#positionLabel",
      mode: "#modeLabel",
      mistakes: "#mistakes",
      instincts: "#instinctList",
      next: "#nextBtn",
      review: "#reviewMistakesBtn",
      reset: "#resetBtn",
      shuffle: "#shuffleBtn",
      mark: "#markBtn",
      drop: "#deleteBtn",
      speak: "#speakBtn",
      autoSpeak: "#autoSpeakToggle",
      speechStatus: "#speechStatus"
    };
    return Object.fromEntries(
      Object.entries(selectors).map(([key, selector]) => [key, document.querySelector(selector)])
    );
  }

  function restoreState(words, wordByEn, shuffle) {
    const fallback = {
      deck: shuffle([...words]),
      index: 0,
      done: 0,
      correct: 0,
      streak: 0,
      mistakes: [],
      excluded: new Set(),
      mode: "all"
    };
    const state = window.SpellingStorage.load();
    if (!state || state.v !== 1) return fallback;
    const excluded = restoreExcluded(state.excluded, wordByEn);
    const restoredDeck = restoreDeck(state.deck, wordByEn);
    return {
      deck: filterExcluded(restoredDeck.length ? restoredDeck : fallback.deck, excluded),
      index: clampInteger(state.index, 0, Math.max(0, restoredDeck.length - 1)),
      done: clampInteger(state.done, 0, 100000),
      correct: clampInteger(state.correct, 0, 100000),
      streak: clampInteger(state.streak, 0, 100000),
      mistakes: restoreMistakes(state.mistakes, wordByEn).filter((entry) => !excluded.has(entry.en)),
      excluded,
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

  function restoreExcluded(entries, wordByEn) {
    if (!Array.isArray(entries)) return new Set();
    return new Set(entries.filter((en) => wordByEn.has(en)));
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
      mistakes: state.mistakes,
      excluded: [...state.excluded]
    });
  }

  function includeNewWords(items, words, shuffle, excluded = new Set()) {
    const seen = new Set(items.map((item) => item.en));
    return [
      ...filterExcluded(items, excluded),
      ...shuffle(words.filter((item) => !seen.has(item.en) && !excluded.has(item.en)))
    ];
  }

  function filterExcluded(items, excluded) {
    return items.filter((item) => !excluded.has(item.en));
  }

  function knownDifferentWord(answer, item, wordByAnswer) {
    const known = wordByAnswer.get(answer);
    return known && known.en !== item.en ? known : null;
  }

  function clampInteger(value, min, max) {
    const number = Number.isInteger(value) ? value : min;
    return Math.max(min, Math.min(max, number));
  }

  return { answerShape, hideAnswerInHint, escapeHtml, collectElements, restoreState, saveState, includeNewWords, filterExcluded, knownDifferentWord };
})();
