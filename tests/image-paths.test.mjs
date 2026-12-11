import { test } from 'node:test';
import assert from 'node:assert/strict';
import { imageFileName, scaledSize, isVaultImagePath, toExportPath, fromExportPath } from '../src/core/image-paths.ts';

test('nombre por fecha y hora local', () => {
  assert.equal(imageFileName(new Date(2026, 11, 10, 14, 32, 12), new Set()), 'captura-20261210-143212.webp');
});

test('nombres repetidos reciben sufijo', () => {
  const d = new Date(2026, 11, 10, 14, 32, 12);
  assert.equal(imageFileName(d, new Set(['captura-20261210-143212.webp'])), 'captura-20261210-143212-2.webp');
  assert.equal(imageFileName(d, new Set(['captura-20261210-143212.webp', 'captura-20261210-143212-2.webp'])), 'captura-20261210-143212-3.webp');
});

test('scaledSize reduce, no amplía', () => {
  assert.deepEqual(scaledSize(3000, 1500), { w: 1600, h: 800 });
  assert.deepEqual(scaledSize(800, 600), { w: 800, h: 600 });
  assert.deepEqual(scaledSize(1200, 4000), { w: 480, h: 1600 });
});

test('isVaultImagePath solo acepta imagenes/<nombre seguro>', () => {
  assert.equal(isVaultImagePath('imagenes/a-1.webp'), true);
  for (const bad of ['imagenes/../x.png', 'imagenes/a b.png', 'javascript:alert(1)', 'https://x.com/imagenes/a.png', 'imagenes/sub/a.png', 'otra/a.png']) {
    assert.equal(isVaultImagePath(bad), false, bad);
  }
});

test('rutas de exportación: solo cambia imagenes/ local y es reversible', () => {
  const s = '![x](imagenes/a.webp) y [l](https://s.com/imagenes/b.png)';
  const out = toExportPath(s);
  assert.equal(out, '![x](../imagenes/a.webp) y [l](https://s.com/imagenes/b.png)');
  assert.equal(fromExportPath(out), s);
});
