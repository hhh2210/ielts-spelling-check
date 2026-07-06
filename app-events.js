window.AppEvents = (() => {
  function bind(app) {
    const { els } = app;

    els.form.addEventListener("submit", (event) => {
      event.preventDefault();
      app.submitAnswer(els.input.value);
    });

    els.reveal.addEventListener("click", app.peekAnswer);
    els.next.addEventListener("click", app.goNext);
    els.speak.addEventListener("click", app.speak);
    els.mark.addEventListener("click", app.mark);
    els.shuffle.addEventListener("click", app.shuffleAll);
    els.reset.addEventListener("click", app.resetAll);
    els.review.addEventListener("click", app.reviewQueue);

    document.addEventListener("keydown", (event) => {
      if (event.code !== "Space" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (document.activeElement === els.input && els.input.value.length > 0) return;
      event.preventDefault();
      app.mark();
    });
  }

  return { bind };
})();
