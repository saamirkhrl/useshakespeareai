const KEY_PAPERS = "shakespeare-starred-papers";
const KEY_CHATS = "shakespeare-starred-chats";

function parseIdSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function writeIdSet(key, set) {
  localStorage.setItem(key, JSON.stringify([...set]));
}

export function getStarredPaperIds() {
  return parseIdSet(KEY_PAPERS);
}

export function getStarredChatIds() {
  return parseIdSet(KEY_CHATS);
}

export function toggleStarredPaper(id) {
  const s = getStarredPaperIds();
  if (s.has(id)) s.delete(id);
  else s.add(id);
  writeIdSet(KEY_PAPERS, s);
  return s;
}

export function toggleStarredChat(id) {
  const s = getStarredChatIds();
  if (s.has(id)) s.delete(id);
  else s.add(id);
  writeIdSet(KEY_CHATS, s);
  return s;
}

export function isPaperStarred(id) {
  return getStarredPaperIds().has(id);
}

export function isChatStarred(id) {
  return getStarredChatIds().has(id);
}
