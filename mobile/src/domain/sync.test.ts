import assert from 'node:assert/strict';
import { test } from 'node:test';

import { batches, fingerprint, pendingChanges, reconcile, type Collections } from './sync.ts';

const empty = (): Collections => ({
  rides: [], motorcycles: [], maintenance: [], tires: [], reminders: [], circuits: [], zones: [],
});
const bike = { id: 'm1', brand: 'A' };
const edited = { id: 'm1', brand: 'B' };
const theirs = { id: 'm1', brand: 'C' };
const known = { v: 1, h: fingerprint(bike) };

test('la huella no depende del orden de las claves', () => {
  assert.equal(fingerprint({ a: 1, b: [{ c: 2, d: 3 }] }), fingerprint({ b: [{ d: 3, c: 2 }], a: 1 }));
  assert.notEqual(fingerprint(bike), fingerprint(edited));
});

test('detecta altas, cambios y borrados pendientes', () => {
  const data = { ...empty(), motorcycles: [bike] };
  assert.deepEqual(pendingChanges(data, {}), [{ type: 'motorcycle', id: 'm1', baseVersion: 0, deleted: false, data: bike }]);
  assert.deepEqual(pendingChanges(data, { 'motorcycle:m1': known }), []);
  assert.equal(pendingChanges({ ...empty(), motorcycles: [edited] }, { 'motorcycle:m1': known })[0].baseVersion, 1);
  assert.deepEqual(pendingChanges(empty(), { 'motorcycle:m1': known }), [
    { type: 'motorcycle', id: 'm1', baseVersion: 1, deleted: true },
  ]);
});

test('aplica lo remoto cuando aquí no hubo cambios', () => {
  assert.equal(reconcile(undefined, undefined, { version: 1, deleted: false, data: bike }).action, 'apply');
  assert.equal(reconcile(bike, known, { version: 2, deleted: false, data: theirs }).action, 'apply');
  assert.equal(reconcile(bike, known, { version: 2, deleted: true, data: null }).action, 'remove');
});

test('ignora versiones ya vistas y contenido idéntico', () => {
  assert.deepEqual(reconcile(edited, known, { version: 1, deleted: false, data: bike }), { action: 'keep', entry: known, conflict: false });
  const same = reconcile(edited, known, { version: 2, deleted: false, data: edited });
  assert.deepEqual([same.action, same.conflict, same.entry?.v], ['keep', false, 2]);
  assert.equal(reconcile(undefined, undefined, { version: 3, deleted: true, data: null }).entry, null);
});

test('conflicto entre ediciones: se conserva la local y queda pendiente de envío', () => {
  const d = reconcile(edited, known, { version: 2, deleted: false, data: theirs });
  assert.deepEqual([d.action, d.conflict], ['keep', true]);
  const pending = pendingChanges({ ...empty(), motorcycles: [edited] }, { 'motorcycle:m1': d.entry! });
  assert.equal(pending[0].baseVersion, 2);
});

test('un borrado gana en cualquiera de los dos sentidos', () => {
  assert.equal(reconcile(edited, known, { version: 2, deleted: true, data: null }).action, 'remove');
  const d = reconcile(undefined, known, { version: 2, deleted: false, data: theirs });
  assert.equal(d.action, 'keep');
  assert.deepEqual(pendingChanges(empty(), { 'motorcycle:m1': d.entry! }), [
    { type: 'motorcycle', id: 'm1', baseVersion: 2, deleted: true },
  ]);
});

test('un registro creado en los dos lados con el mismo identificador es un conflicto', () => {
  assert.equal(reconcile(edited, undefined, { version: 1, deleted: false, data: theirs }).conflict, true);
});

test('los envíos se parten por cantidad y por tamaño', () => {
  const many = Array.from({ length: 120 }, (_, i) => ({ type: 'zone' as const, id: `z${i}`, baseVersion: 0, deleted: true }));
  assert.deepEqual(batches(many).map((b) => b.length), [50, 50, 20]);
  assert.equal(batches(many.slice(0, 3), 50, 10).length, 3);
});
