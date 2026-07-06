window.SpellingStorage = (() => {
  const cookieName = "ielts_spelling_state";
  const localName = "ielts_spelling_state_v1";
  const backupName = "ielts_spelling_state_backups_v1";
  const maxAgeSeconds = 60 * 60 * 24 * 30;

  function load() {
    const local = readLocal(localName);
    if (local) return local;
    const entry = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${cookieName}=`));
    if (!entry) return latestBackup()?.state || null;
    try {
      return JSON.parse(decodeURIComponent(entry.slice(cookieName.length + 1)));
    } catch {
      clear();
      return latestBackup()?.state || null;
    }
  }

  function save(state) {
    writeLocal(localName, state);
    writeBackup(state);
    const payload = encodeURIComponent(JSON.stringify(state));
    document.cookie = `${cookieName}=${payload}; max-age=${maxAgeSeconds}; path=/; SameSite=Lax`;
  }

  function clear() {
    localStorage.removeItem(localName);
    document.cookie = `${cookieName}=; max-age=0; path=/; SameSite=Lax`;
  }

  function backups() {
    return readLocal(backupName) || [];
  }

  function latestBackup() {
    return backups()[0] || null;
  }

  function readLocal(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Cookie fallback still runs when localStorage quota is unavailable.
    }
  }

  function writeBackup(state) {
    const snapshot = { savedAt: new Date().toISOString(), state };
    const list = [snapshot, ...backups()].slice(0, 20);
    writeLocal(backupName, list);
  }

  return { load, save, clear, backups, latestBackup };
})();
