import { initialLanguage, translate } from './i18n.js';
export const $ = (selector) => document.querySelector(selector);
// Accessing localStorage itself can throw in restricted browser contexts.
export let storage;
try {
  storage = window.localStorage;
} catch {
  /* Use browser preferences for this visit. */
}
const initial = initialLanguage(navigator, storage);
export const state = {
  people: [],
  config: null,
  filter: 'all',
  search: '',
  deleting: null,
  toastTimer: null,
  language: initial.language,
  preference: initial.preference,
  loadFailed: false,
  errors: {},
};
export const t = (key, values) => translate(state.language, key, values);
