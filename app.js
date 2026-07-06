const { words, patterns } = window.IELTSSpellingData;
const wordByEn = new Map(words.map((word) => [word.en, word]));
const wordByAnswer = new Map(words.map((word) => [window.SpellingVariants.normalize(word.en), word]));
const { answerShape, hideAnswerInHint, escapeHtml, includeNewWords, knownDifferentWord } = window.AppHelpers;

const els = {
  form: document.querySelector("#answerForm"),
  input: document.querySelector("#answerInput"),
  zh: document.querySelector("#zhPrompt"),
  feedback: document.querySelector("#feedback"),
  reveal: document.querySelector("#answerReveal"),
  done: document.querySelector("#doneCount"),
  correct: document.querySelector("#correctCount"),
  streak: document.querySelector("#streakCount"),
  miss: document.querySelector("#missCount"),
  progress: document.querySelector("#progressBar"),
  position: document.querySelector("#positionLabel"),
  mode: document.querySelector("#modeLabel"),
  mistakes: document.querySelector("#mistakes"),
  instincts: document.querySelector("#instinctList"),
  next: document.querySelector("#nextBtn"),
  review: document.querySelector("#reviewMistakesBtn"),
  reset: document.querySelector("#resetBtn"),
  shuffle: document.querySelector("#shuffleBtn"),
  mark: document.querySelector("#markBtn"),
  speak: document.querySelector("#speakBtn"),
  autoSpeak: document.querySelector("#autoSpeakToggle"),
  speechStatus: document.querySelector("#speechStatus")
};

const restoredState = window.AppHelpers.restoreState(words, wordByEn, shuffle);
let deck = restoredState.deck;
let index = restoredState.index;
let done = restoredState.done;
let correct = restoredState.correct;
let streak = restoredState.streak;
let mistakes = restoredState.mistakes;
let mode = restoredState.mode, hasUserInteracted = false;
if (mode === "all") deck = includeNewWords(deck, words, shuffle);

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function current() {
  if (index >= deck.length) index = 0;
  return deck[index];
}

function render() {
  const item = current();
  els.zh.textContent = item.zh;
  els.position.textContent = `${Math.min(index + 1, deck.length)} / ${deck.length}`;
  els.mode.textContent = mode === "mistakes" ? "错词复习" : "全量练习";
  els.done.textContent = done;
  els.correct.textContent = correct;
  els.streak.textContent = streak;
  els.miss.textContent = mistakes.length;
  els.progress.style.width = `${roundProgress()}%`;
  window.AppRender.markButton(els, mistakes, item.en);
  els.input.value = "";
  els.input.focus();
  window.AppRender.mistakes(els, mistakes, wordByEn, done);
  if (els.autoSpeak.checked && hasUserInteracted) speakCurrent();
}

function checkAnswer(value) {
  const item = current();
  const answer = window.SpellingVariants.normalize(value);
  const ok = window.SpellingVariants.equivalent(answer, item.en);
  done += 1;

  if (ok) {
    correct += 1;
    streak += 1;
    markCorrectIfTracked(item.en);
    setFeedback("good", `正确：${item.en}`);
    els.reveal.hidden = false;
    els.reveal.innerHTML = `记忆点：<code>${escapeHtml(item.instinct)}</code>`;
    saveState();
    setTimeout(nextCard, 520);
  } else {
    streak = 0;
    addMistake(item.en, done);
    const nearMiss = knownDifferentWord(answer, item, wordByAnswer);
    setFeedback("bad", "不对，再听一遍，按提示重拼。");
    els.reveal.hidden = false;
    els.reveal.innerHTML = `
      ${nearMiss ? `<div>你写的是另一个词：${escapeHtml(nearMiss.zh)}。</div>` : ""}
      <div>自然拼读提示：先听发音，再按字母结构回忆。</div>
      <div class="hintChips">
        <code>${escapeHtml(answerShape(item.en))}</code>
        <code>${escapeHtml(hideAnswerInHint(item.instinct, item.en))}</code>
      </div>
      <button class="answerPeek" type="button" data-answer="${escapeHtml(item.en)}">实在想不起来再看答案</button>
    `;
    speakCurrent();
    els.input.select();
  }
  updateStatsOnly();
  saveState();
}

function setFeedback(kind, text) {
  els.feedback.className = `feedback ${kind}`;
  els.feedback.textContent = text;
}

function speakCurrent() {
  const item = current();
  window.SpeechCoach.speak(item.en, {
    onUnsupported: () => { els.speechStatus.textContent = "当前浏览器不支持自动发音。"; },
    onStart: (lang) => {
      els.speak.classList.add("speaking");
      els.speechStatus.textContent = `正在播放：${lang}`;
    },
    onEnd: () => {
      els.speak.classList.remove("speaking");
      els.speechStatus.textContent = "发音来自浏览器语音合成；优先使用 en-GB / en-US 声音。";
    },
    onError: () => {
      els.speak.classList.remove("speaking");
      els.speechStatus.textContent = "这次发音没有播放成功，可以再点一次喇叭。";
    }
  });
}

function updateStatsOnly() {
  els.done.textContent = done;
  els.correct.textContent = correct;
  els.streak.textContent = streak;
  els.miss.textContent = mistakes.length;
  els.progress.style.width = `${roundProgress()}%`;
  window.AppRender.mistakes(els, mistakes, wordByEn, done);
}

function addMistake(en, step) {
  const existing = mistakes.find((entry) => entry.en === en);
  if (existing) {
    window.ReviewScheduler.markWrong(existing, step);
    return;
  }
  const entry = window.ReviewScheduler.markWrong({ en, misses: 0, correctStreak: 0, dueAt: 0 }, step);
  mistakes.push(entry);
}

function removeMistake(en) {
  mistakes = mistakes.filter((entry) => entry.en !== en);
}

function markUncertain(en) {
  const existing = mistakes.find((entry) => entry.en === en);
  if (existing) {
    window.ReviewScheduler.markUncertain(existing, done);
  } else {
    mistakes.push(window.ReviewScheduler.markUncertain({ en, misses: 0, correctStreak: 0, dueAt: 0 }, done));
  }
  setFeedback("idle", "已标记：这题会按滚动队列稍后回来。");
  updateStatsOnly();
  window.AppRender.markButton(els, mistakes, en);
  saveState();
}

function markCorrectIfTracked(en) {
  const entry = mistakes.find((item) => item.en === en);
  if (!entry) return;
    const result = window.ReviewScheduler.markCorrect(entry, done);
  if (result.mastered) removeMistake(en);
}

function roundProgress() {
  return Math.min(100, Math.round(((index + 1) / deck.length) * 100));
}

function nextCard() {
  const due = window.ReviewScheduler.dueEntry(mistakes, done, current().en);
  if (due) {
    const item = wordByEn.get(due.en);
    if (item) {
      deck.splice(index + 1, 0, item);
      index += 1;
      mode = "mistakes";
      els.reveal.hidden = true;
      setFeedback("idle", "滚动复习：这题按遗忘曲线提前回来了。");
      render();
      saveState();
      return;
    }
  }

  if (index >= deck.length - 1) {
    completeRound();
    return;
  }
  index += 1;
  els.reveal.hidden = true;
  setFeedback("idle", "按 Enter 检查；正确后自动进入下一题。");
  render();
  saveState();
}

function resetSession(nextDeck = shuffle([...words]), nextMode = "all") {
  deck = nextDeck.length ? nextDeck : shuffle([...words]);
  index = 0;
  done = 0;
  correct = 0;
  streak = 0;
  mode = nextMode;
  els.reveal.hidden = true;
  setFeedback("idle", "按 Enter 检查；正确后自动进入下一题。");
  render();
  saveState();
}

function completeRound() {
  const remainingMistakes = mistakes
    .map((entry) => wordByEn.get(entry.en))
    .filter(Boolean);
  index = 0;
  els.reveal.hidden = true;

  if (remainingMistakes.length > 0) {
    deck = shuffle(remainingMistakes);
    mode = "mistakes";
    setFeedback("idle", `本轮结束：下一轮只练 ${remainingMistakes.length} 个错词。`);
  } else {
    deck = shuffle([...words]);
    mode = "all";
    setFeedback("good", "本轮清空：没有错词，已开始新一轮全量练习。");
  }

  render();
  saveState();
}

function saveState() {
  window.AppHelpers.saveState({
    deck,
    index,
    done,
    correct,
    streak,
    mode,
    mistakes
  });
}

function setInteracted() {
  hasUserInteracted = true;
}

function peekAnswer(event) {
  const button = event.target.closest(".answerPeek");
  if (!button) return;
  button.replaceWith(Object.assign(document.createElement("span"), {
    className: "peekedAnswer",
    innerHTML: `答案：<code>${escapeHtml(button.dataset.answer)}</code>`
  }));
}

function shuffleAll() {
  setInteracted();
  resetSession(shuffle([...words]), "all");
}

function resetAll() {
  setInteracted();
  mistakes = [];
  window.SpellingStorage.clear();
  resetSession(shuffle([...words]), "all");
}

function reviewQueue() {
  setInteracted();
  const mistakeDeck = mistakes.map((entry) => wordByEn.get(entry.en)).filter(Boolean);
  resetSession(shuffle(mistakeDeck), mistakeDeck.length ? "mistakes" : "all");
}

window.AppEvents.bind({
  els,
  submitAnswer: (value) => { setInteracted(); checkAnswer(value); },
  peekAnswer,
  goNext: () => { setInteracted(); nextCard(); },
  speak: () => { setInteracted(); speakCurrent(); },
  mark: () => { setInteracted(); markUncertain(current().en); },
  shuffleAll,
  resetAll,
  reviewQueue
});

window.AppRender.patterns(els, patterns);
render();
saveState();
