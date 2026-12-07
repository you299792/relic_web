/** The part of the phone's storage that the copied Discover code uses, kept in the browser. */
export default {
  getItem: async (key: string) => localStorage.getItem(key),
  setItem: async (key: string, value: string) => localStorage.setItem(key, value),
}
