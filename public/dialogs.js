import { $, state, t } from './state.js';
import { api } from './api.js';
import { message, toast } from './render.js';
export function renderDialogs() {
  $('#person-title').textContent = t($('#person-id').value ? 'editBirthday' : 'addBirthday');
  const person = state.deleting;
  if (person) $('#delete-text').textContent = t('deleteDescription', { name: person.name });
  for (const [selector, error] of Object.entries(state.errors)) message(selector, error);
}

export function openPerson(id) {
  const person = state.people.find((person) => person.id === id);
  $('#person-form').reset();
  message('#person-error', null);
  $('#person-id').dataset.version = person?.updatedAt || '';
  $('#person-id').value = person?.id || '';
  $('#person-name').value = person?.name || '';
  $('#person-day').value = person?.day || '';
  $('#person-month').value = person?.month || '';
  $('#person-year').value = person?.year || '';
  renderDialogs();
  $('#person-dialog').showModal();
  $('#person-name').focus();
}

export function bindDialogs(load) {
  $('#person-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    message('#person-error', null);
    const id = $('#person-id').value;
    try {
      await api(id ? `/api/employees/${id}` : '/api/employees', {
        method: id ? 'PUT' : 'POST',
        expected: $('#person-id').dataset.version,
        body: {
          name: $('#person-name').value,
          day: Number($('#person-day').value),
          month: Number($('#person-month').value),
          year: $('#person-year').value ? Number($('#person-year').value) : null,
        },
      });
      $('#person-dialog').close();
      await load();
      toast(id ? 'updated' : 'saved');
    } catch (error) {
      if (['conflict', 'deleted'].includes(error.code)) await load();
      message('#person-error', error);
    } finally {
      button.disabled = false;
    }
  });

  $('#confirm-delete').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await api(`/api/employees/${state.deleting.id}`, {
        method: 'DELETE',
        expected: state.deleting.updatedAt,
      });
      $('#delete-dialog').close();
      await load();
      toast('removed');
    } catch (error) {
      if (['conflict', 'deleted'].includes(error.code)) await load();
      message('#delete-error', error);
    } finally {
      button.disabled = false;
    }
  });

  $('#copy-calendar').addEventListener('click', async () => {
    const input = $('#calendar-url');
    try {
      await navigator.clipboard.writeText(input.value);
      toast('copied');
    } catch {
      input.focus();
      input.select();
      toast('copyManually');
    }
  });

  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.addEventListener('click', (event) => {
      const rect = dialog.getBoundingClientRect();
      if (
        event.target === dialog &&
        (event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom)
      )
        dialog.close();
    });
  }
}
