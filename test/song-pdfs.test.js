import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { resolveSongPdf } from '../src/core/song-pdfs.js';

test('PDF mapping resolves exact song names, pages and live manual edits', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'setpilot-pdf-'));
  const path = join(dir, 'song-pdfs.json');
  try {
    await writeFile(path, JSON.stringify({ 'Song A': { source: 'scores/book.pdf', page: 4 } }));
    assert.deepEqual(await resolveSongPdf('Song A', path), { source: join(dir, 'scores/book.pdf'), page: 4 });
    assert.equal(await resolveSongPdf('Song B', path), null);
    assert.equal(await resolveSongPdf('toString', path), null);
    await writeFile(path, JSON.stringify({ 'Song A': { source: '/tmp/other.pdf', page: 8 } }));
    assert.deepEqual(await resolveSongPdf('Song A', path), { source: '/tmp/other.pdf', page: 8 });
    for (const page of [0, -1, 1.5, '2']) {
      await writeFile(path, JSON.stringify({ 'Song A': { source: 'book.pdf', page } }));
      await assert.rejects(resolveSongPdf('Song A', path), /Ungültige/);
    }
    await writeFile(path, '{');
    await assert.rejects(resolveSongPdf('Song A', path), SyntaxError);
  } finally { await rm(dir, { recursive: true }); }
});
