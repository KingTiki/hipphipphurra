import { $, state, t } from './state.js';
import { createOverview, filterEmployees } from './view-model.js';
import { birthdayDate, localeFor, monthNames } from './i18n.js';
const colors = ['lavender', 'sage', 'peach', 'butter'];
export const counted = (key, count) => t(`${key}_${count === 1 ? 'one' : 'other'}`, { count });
const escapeHtml = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const initials = (name) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((_, i, list) => i === 0 || i === list.length - 1)
    .map((part) => [...part][0])
    .join('')
    .toLocaleUpperCase(localeFor(state.language))
    .slice(0, 2);
const color = (name) => colors[[...name].reduce((sum, char) => sum + char.codePointAt(0), 0) % colors.length];
const avatar = (person) =>
  `<span class="avatar ${color(person.name)}" aria-hidden="true">${escapeHtml(initials(person.name))}</span>`;
const countdown = (days) =>
  days === 0 ? t('today') : days === 1 ? t('tomorrow') : t('inDays', { count: days });
const ageLabel = (person) =>
  person.turningAge === null
    ? ''
    : ` · ${t(person.isToday ? 'ageToday' : 'ageUpcoming', { age: person.turningAge })}`;

export function toast(key) {
  clearTimeout(state.toastTimer);
  state.toastKey = key;
  $('#toast').textContent = t(key);
  $('#toast').hidden = false;
  state.toastTimer = setTimeout(() => {
    $('#toast').hidden = true;
  }, 5000);
}

export function message(selector, error) {
  state.errors[selector] = error;
  const element = $(selector);
  const key = `error.${error?.code || 'internal'}`;
  const text = t(key, error?.params);
  element.textContent = error ? (text === key ? t('error.internal') : text) : '';
  element.hidden = !error;
  element.classList.toggle('error', Boolean(error));
}

let lastDirectoryHtml;

export function render() {
  const months = monthNames(state.language);
  const currentMonth = state.config
    ? Number(state.config.today.split('-')[1])
    : Number(
        new Intl.DateTimeFormat('en', { timeZone: 'Europe/Berlin', month: 'numeric' }).format(new Date()),
      );
  const overview = createOverview(state.people, currentMonth, localeFor(state.language));
  const { next, cohort } = overview;
  $('#next-name').textContent = next?.name || t('emptyName');
  $('#next-name').title = next?.name || '';
  $('#next-status').textContent = t(next ? (next.isToday ? 'todayStatus' : 'soonStatus') : 'emptyStatus');
  $('#next-date').textContent = next
    ? birthdayDate(state.language, new Date(next.nextDate)) + ageLabel(next)
    : t('emptyDate');
  $('#next-days').textContent = next?.daysUntil ?? '–';
  $('#next-days-label').textContent = t(
    next ? (next.isToday ? 'birthdayToday' : next.daysUntil === 1 ? 'dayUntil' : 'days') : 'noDate',
  );
  $('#next-peers').hidden = cohort.length < 2;
  $('#next-peers').textContent =
    cohort.length > 1
      ? t('peers', {
          names: cohort
            .filter((person) => person.id !== next.id)
            .map((person) => person.name)
            .join(', '),
        })
      : '';
  $('.hero').classList.toggle('is-today', Boolean(next?.isToday));
  for (const button of document.querySelectorAll('[data-month]')) {
    const month = Number(button.dataset.month);
    const selectedMonth = state.filter === 'current' ? currentMonth : Number(state.filter);
    const selected = month ? month === selectedMonth : button.dataset.month === state.filter;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
    if (month) {
      const count = overview.monthCounts[month - 1];
      button.classList.toggle('has-birthdays', count > 0);
      button.classList.toggle('is-current', month === currentMonth);
      const label = `${months[month - 1]}: ${counted('birthday', count)}${month === currentMonth ? t('currentMonthSuffix') : ''}`;
      button.setAttribute('aria-label', label);
      button.title = label;
    }
  }
  $('#year-summary').textContent = t('yearSummary', {
    birthdays: counted('birthday', overview.total),
    detail: overview.currentMonthCount
      ? t('birthdaysThisMonth', { count: overview.currentMonthCount, month: months[currentMonth - 1] })
      : t('noBirthdaysThisMonth'),
  });
  const filtered = filterEmployees(state.people, {
    month: state.filter,
    currentMonth,
    search: state.search,
    locale: localeFor(state.language),
  });
  $('#directory-count').textContent = counted('employee', filtered.length);
  const html = filtered.length
    ? months
        .map((month, index) => {
          const people = filtered
            .filter((person) => person.month === index + 1)
            .sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, localeFor(state.language)));
          if (!people.length) return '';
          return `<section class="month-group" aria-label="${escapeHtml(t('birthdaysIn', { month }))}"><h3 class="month-heading">${month}<span>· ${counted('birthday', people.length)}</span></h3>${people
            .map(
              (person) => `
      <div class="employee-row">${avatar(person)}<div class="employee-details"><span class="employee-name">${escapeHtml(person.name)}</span>
      <span class="employee-date">${birthdayDate(state.language, person)}${ageLabel(person)}</span></div>
      <span class="employee-countdown${person.isToday ? ' today' : person.id === next?.id ? ' is-next' : ''}">${countdown(person.daysUntil)}</span>
      <div class="row-actions"><button class="icon-button" data-edit="${person.id}" aria-label="${escapeHtml(t('editPerson', { name: person.name }))}" title="${t('edit')}">${icon('edit')}</button><button class="icon-button delete-button" data-delete="${person.id}" aria-label="${escapeHtml(t('deletePerson', { name: person.name }))}" title="${t('remove')}">${icon('trash')}</button></div></div>`,
            )
            .join('')}</section>`;
        })
        .join('')
    : `<div class="directory-empty">${icon(state.search ? 'search' : 'calendar')}<strong>${t(state.search ? 'noSearchResults' : state.people.length ? 'noMonthResults' : 'noEmployees')}</strong>${t(state.search ? 'searchHint' : state.people.length ? 'monthHint' : 'emptyHint')}</div>`;
  if (html === lastDirectoryHtml) return;
  const directory = $('#directory');
  const focused = directory.contains(document.activeElement) ? document.activeElement : null;
  directory.innerHTML = html;
  lastDirectoryHtml = html;
  if (focused) {
    const action = focused.dataset.edit ? 'edit' : 'delete';
    const button = directory.querySelector(`[data-${action}="${focused.dataset[action]}"]`);
    (button || $('#search')).focus({ preventScroll: true });
  }
}

export function renderChannels() {
  const { config } = state;
  if (!config) return;
  const calendarUrl = new URL(config.calendarUrl);
  calendarUrl.searchParams.set('lang', state.language);
  $('#calendar-url').value = calendarUrl.href;
  $('#download-calendar').href = `/calendar.ics?lang=${state.language}`;
  $('#teams-status').textContent = t(config.teamsEnabled ? 'teamsActive' : 'teamsInactive');
  $('#teams-status').classList.toggle('unavailable', !config.teamsEnabled);
  $('#teams-hint').hidden = config.teamsEnabled;
  $('#teams-sidebar-status').textContent = t(
    config.teamsEnabled ? 'teamsSidebarActive' : 'teamsSidebarInactive',
  );
}

export function renderLoadState() {
  $('#load-error').hidden = !state.loadFailed;
  if (state.config) render();
  else if (state.loadFailed) {
    $('#next-name').textContent = t('connectionName');
    $('#next-status').textContent = t('connectionStatus');
    $('#next-date').textContent = t('connectionRetry');
    $('#directory').textContent = t('employeesLoadError');
  }
}
