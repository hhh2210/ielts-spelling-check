window.AppRender = (() => {
  const { answerShape, escapeHtml } = window.AppHelpers;

  function mistakes(els, entries, wordByEn, step) {
    if (entries.length === 0) {
      els.mistakes.className = "mistakes empty";
      els.mistakes.textContent = "还没有队列词。";
      return;
    }
    els.mistakes.className = "mistakes";
    els.mistakes.innerHTML = entries.map((entry) => {
      const item = wordByEn.get(entry.en);
      if (!item) return "";
      return `
        <div class="mistakeItem">
          <strong>${escapeHtml(item.zh)}</strong>
          <span>${escapeHtml(answerShape(item.en))} · ${escapeHtml(queueKind(entry))} · ${escapeHtml(window.ReviewScheduler.label(entry, step))}</span>
        </div>
      `;
    }).join("");
  }

  function patterns(els, entries) {
    els.instincts.innerHTML = entries.map(([title, body]) => `
      <li><strong>${escapeHtml(title)}</strong>${escapeHtml(body)}</li>
    `).join("");
  }

  function markButton(els, queue, en) {
    const entry = queue.find((item) => item.en === en);
    const active = Boolean(entry?.marked && entry.misses === 0);
    els.mark.classList.toggle("marked", active);
    els.mark.textContent = active ? "已标记 Space" : "Space 标记";
  }

  function queueKind(entry) {
    return entry.marked && entry.misses === 0 ? "待确认" : `错 ${entry.misses} 次`;
  }

  return { mistakes, patterns, markButton };
})();
