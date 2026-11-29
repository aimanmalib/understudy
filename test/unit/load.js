// Test helper: load the content files the same way the browser bundle does, without a bundler.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export function readJson(rel) {
  return JSON.parse(readFileSync(path.join(root, rel), 'utf8'));
}

export function readText(rel) {
  return readFileSync(path.join(root, rel), 'utf8');
}

export function contentData() {
  return {
    routes: readJson('content/routes.json').routes,
    synonyms: readJson('content/synonyms.json'),
    bots: readJson('content/bots.json').probes,
    absent: readJson('content/absent.json').words,
    blocked: readJson('content/blocked.json').words,
  };
}

export { root };
