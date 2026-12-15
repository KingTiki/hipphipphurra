import { $, state, t, storage } from './state.js';
import { detectLanguage, monthNames, saveLanguage } from './i18n.js';
import { api } from './api.js';
import { counted, render, renderLoadState, renderChannels, message, toast } from './render.js';
import { bindDialogs, renderDialogs, openPerson } from './dialogs.js';
function applyLanguage() {
  document.documentElement.lang = state.language;
  document.title = t('pageTitle');
  $('meta[name="description"]').content = t('pageDescription');
  for (const element of document.querySelectorAll('[data-i18n]'))
    element.textContent = t(element.dataset.i18n);
  for (const attribute of ['aria-label', 'placeholder']) {
    for (const element of document.querySelectorAll(`[data-i18n-${attribute}]`)) {
      element.setAttribute(attribute, t(element.getAttribute(`data-i18n-${attribute}`)));
    }
  }
  $('#language').value = state.preference;
  if (!state.config) $('#directory-count').textContent = counted('employee', 0);
  const selectedMonth = $('#person-month').value;
  $('#person-month').replaceChildren(
    new Option(t('chooseMonth'), ''),
    ...monthNames(state.language).map((name, i) => new Option(name, String(i + 1))),
  );
  $('#person-month').value = selectedMonth;
  monthNames(state.language, 'short').forEach((name, i) => {
    $(`#month-grid [data-month="${i + 1}"]`).textContent = name;
  });
  if (state.toastKey) $('#toast').textContent = t(state.toastKey);
  renderLoadState();
  renderChannels();
  renderDialogs();
}

let generation = 0;
async function load() {
  const request = ++generation;
  try {
    const [people, config] = await Promise.all([api('/api/employees'), api('/api/config')]);
    if (request !== generation) return false;
    state.people = people;
    state.config = config;
    $('#person-year').max = config.today.slice(0, 4);
    state.loadFailed = false;
    renderLoadState();
    renderChannels();
    return true;
  } catch {
    if (request !== generation) return false;
    state.loadFailed = true;
    renderLoadState();
    return false;
  }
}

bindDialogs(load);
for (let i = 0; i < 12; i++) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'month-button';
  button.dataset.month = String(i + 1);
  button.setAttribute('aria-pressed', 'false');
  $('#month-grid').append(button);
}
applyLanguage();
$('#language').addEventListener('change', (event) => {
  state.preference = event.target.value;
  state.language =
    state.preference === 'auto'
      ? detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language])
      : state.preference;
  saveLanguage(state.preference, storage);
  applyLanguage();
});
window.addEventListener('languagechange', () => {
  if (state.preference === 'auto') {
    state.language = detectLanguage(navigator.languages?.length ? navigator.languages : [navigator.language]);
    applyLanguage();
  }
});

document.addEventListener('click', async (event) => {
  const close = event.target.closest('[data-close]');
  if (close) close.closest('dialog').close();
  const actionButton = event.target.closest('[data-action]');
  const action = actionButton?.dataset.action;
  if (action === 'add') openPerson();
  if (action === 'reload') await load();
  if (action === 'subscribe') {
    if (!state.config && !(await load())) return toast('connectionError');
    $('#subscribe-dialog').showModal();
    const channel = actionButton.dataset.channel;
    if (channel) $(`#${channel}-option`).focus();
  }
  const edit = event.target.closest('[data-edit]');
  if (edit) openPerson(edit.dataset.edit);
  const remove = event.target.closest('[data-delete]');
  if (remove) {
    state.deleting = state.people.find((person) => person.id === remove.dataset.delete);
    message('#delete-error', null);
    renderDialogs();
    $('#delete-dialog').showModal();
  }
  const tab = event.target.closest('[data-month]');
  if (tab && state.config) {
    state.filter =
      tab.dataset.month === state.filter && tab.classList.contains('month-button')
        ? 'all'
        : tab.dataset.month;
    render();
  }
});

$('#search').addEventListener('input', (event) => {
  state.search = event.target.value.trim();
  if (state.config) render();
});
function updateNavigation() {
  document
    .querySelectorAll('.site-header nav a')
    .forEach((link) => link.classList.toggle('nav-active', link.hash === (location.hash || '#overview')));
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) load();
});
setInterval(() => {
  if (!document.hidden && !document.querySelector('dialog[open]')) load();
}, 60000);
load();
