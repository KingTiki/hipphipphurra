import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('standalone Compose variants differ only in image source', () => {
  const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  assert.equal(read('compose.yaml').replace(/^    image: .+$/m, '    build: .'), read('compose.build.yaml'));
});
