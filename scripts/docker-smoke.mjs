import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';

const suffix = randomUUID().slice(0, 8);
const container = `hipphipphurra-smoke-${suffix}`;
const volume = `${container}-data`;
const image = process.argv[2] || 'hipphipphurra:local';
const docker = (args) =>
  execFileSync('docker', args, {
    encoding: 'utf8',
    timeout: 60000,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let containerCreated = false;
let volumeCreated = false;

try {
  docker(['volume', 'create', volume]);
  volumeCreated = true;
  function startContainer() {
    docker(['run', '-d', '--name', container, '-p', '127.0.0.1::3000', '-v', `${volume}:/data`, image]);
    containerCreated = true;
  }
  startContainer();
  const containerUrl = () => `http://${docker(['port', container, '3000/tcp']).split('\n')[0]}`;
  let base = containerUrl();
  async function ready() {
    for (let attempt = 0; attempt < 40; attempt++) {
      try {
        const response = await fetch(`${base}/health`, { signal: AbortSignal.timeout(1000) });
        if (response.ok) return;
      } catch {
        /* Startup may take a moment. */
      }
      await delay(250);
    }
    throw new Error(`Container did not become ready. Logs: ${docker(['logs', container])}`);
  }
  await ready();
  assert.match(await (await fetch(base + '/api')).text(), /swagger-ui-bundle.js/);
  assert.equal((await fetch(base + '/api/docs/swagger-ui-bundle.js', { method: 'HEAD' })).status, 200);
  const spec = await (await fetch(base + '/api/openapi.json')).json();
  assert.equal(spec.openapi, '3.1.0');
  if (process.argv[3]) assert.equal(spec.info.version, process.argv[3]);
  assert.ok(spec.paths['/api/teams/test'].post);
  assert.deepEqual(await (await fetch(`${base}/api/employees`)).json(), []);
  const created = await fetch(`${base}/api/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hipphipphurra': '1' },
    body: JSON.stringify({ name: 'Docker Test', day: 17, month: 5, year: null }),
  });
  assert.equal(created.status, 201);
  const person = await created.json();
  docker(['restart', container]);
  base = containerUrl();
  await ready();
  assert.equal((await (await fetch(base + '/api/employees')).json())[0].id, person.id);
  docker(['rm', '-f', container]);
  containerCreated = false;
  startContainer();
  base = containerUrl();
  await ready();
  const people = await (await fetch(`${base}/api/employees`)).json();
  assert.equal(people.length, 1);
  assert.equal(people[0].id, person.id);
  assert.match(await (await fetch(`${base}/calendar.ics`)).text(), /Docker Test/);
  assert.match(await (await fetch(base)).text(), /Team birthdays/);
  assert.equal((await fetch(`${base}/i18n.js`)).status, 200);
  assert.match(await (await fetch(`${base}/calendar.ics?lang=de`)).text(), /hat Geburtstag/);
  assert.match(await (await fetch(`${base}/calendar.ics?lang=en`)).text(), /birthday/);
  assert.equal(docker(['exec', container, 'id', '-u']), '1000');
  assert.match(docker(['exec', container, 'cat', '/app/LICENSE']), /MIT License/);
  assert.match(docker(['exec', container, 'cat', '/app/THIRD_PARTY_NOTICES.md']), /SIL Open Font License/);
  for (const font of ['bricolage-grotesque', 'dm-sans']) {
    const response = await fetch(`${base}/fonts/${font}-OFL.txt`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /SIL OPEN FONT LICENSE Version 1.1/);
  }
  const url = base + '/api/employees/' + person.id;
  const headers = { 'Content-Type': 'application/json', 'X-Hipphipphurra': '1' };
  const changed = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ ...person, name: 'Updated' }),
  });
  assert.equal(changed.status, 200);
  assert.match(await (await fetch(base + '/calendar.ics')).text(), /Updated/);
  assert.equal((await fetch(url, { method: 'DELETE', headers })).status, 200);
  assert.deepEqual(await (await fetch(base + '/api/employees')).json(), []);
  console.log(
    'Docker smoke test passed: HTTP, CRUD, localized calendars, licenses, non-root execution and persistent data after restart and recreation.',
  );
} finally {
  if (containerCreated) docker(['rm', '-f', container]);
  if (volumeCreated) docker(['volume', 'rm', volume]);
}
