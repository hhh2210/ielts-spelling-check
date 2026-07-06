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
    els.drop.addEventListener("click", app.exclude);
    els.shuffle.addEventListener("click", app.shuffleAll);
    els.reset.addEventListener("click", app.resetAll);
    els.review.addEventListener("click", app.reviewQueue);

    document.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Escape") {
        event.preventDefault();
        app.exclude();
      } else if (event.code === "Space") {
        if (document.activeElement === els.input && els.input.value.length > 0) return;
        event.preventDefault();
        app.mark();
      }
    });
  }

  return { bind };
})();
