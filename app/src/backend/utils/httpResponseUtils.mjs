/**
 * Prevents browsers from caching fetched data. For instance, can not load chached data after logout when going back in history in browser.
 * @param {*} res
 */
export const setNoStoreHeaders = (res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
};
