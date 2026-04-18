export function getList(key) {
  const rawEntry = localStorage.getItem(key);

  if (!rawEntry) return [];
  try {
    const parsedEntry = JSON.parse(rawEntry);
    return Array.isArray(parsedEntry) ? parsedEntry : [];
  } catch {
    return [];
  }
}

export function storeList(key, list) {
  const rawList = JSON.stringify(list);
  localStorage.setItem(key, rawList);
}

export function storeItemInList(key, item) {
  const list = getList(key);

  if (!item || list.includes(item)) return;

  list.push(item);

  storeList(key, list);
}
