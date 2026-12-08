const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const filename = path.resolve(__dirname, '../src/ui/hooks/useWebMouseEvents.ts');
const { outputText } = ts.transpileModule(readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
});

function setup({ hoverOnly = false, pointerEvents = true, os = 'web' } = {}) {
  const listeners = new Map();
  const element = {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(listener);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    emit(type, event = {}) {
      for (const listener of [...(listeners.get(type) || [])]) listener({ type, ...event });
    },
    listenerCount: () => [...listeners.values()].reduce((count, set) => count + set.size, 0),
  };
  const cleanups = [];
  const react = { useEffect: (effect) => cleanups.push(effect()) };
  const module = { exports: {} };
  const context = {
    module,
    exports: module.exports,
    document: { querySelector: (selector) => (selector === '#root' ? element : null) },
    require(name) {
      if (name === 'react') return react;
      if (name === 'react-native') return { Platform: { OS: os } };
      throw new Error(`Unexpected import: ${name}`);
    },
  };
  if (pointerEvents) context.PointerEvent = function PointerEvent() {};
  vm.runInNewContext(outputText, context, { filename });
  let interactions = 0;
  let leaves = 0;
  module.exports.useWebMouseEvents(
    '#root',
    () => interactions++,
    () => leaves++,
    hoverOnly,
  );
  return {
    element,
    interactions: () => interactions,
    leaves: () => leaves,
    unmount: () => cleanups.forEach((cleanup) => cleanup?.()),
  };
}

test('reports mouse moves and clicks by default', () => {
  const hook = setup();
  hook.element.emit('mousemove');
  hook.element.emit('click');
  hook.element.emit('pointermove', { pointerType: 'mouse' });
  assert.equal(hook.interactions(), 2);
  hook.element.emit('mouseleave');
  assert.equal(hook.leaves(), 1);
});

test('reports only mouse pointer moves with hoverOnly', () => {
  const hook = setup({ hoverOnly: true });
  hook.element.emit('click');
  hook.element.emit('mousemove');
  hook.element.emit('pointermove', { pointerType: 'touch' });
  hook.element.emit('pointermove', { pointerType: 'pen' });
  assert.equal(hook.interactions(), 0);
  hook.element.emit('pointermove', { pointerType: 'mouse' });
  assert.equal(hook.interactions(), 1);
  hook.element.emit('mouseleave');
  assert.equal(hook.leaves(), 1);
});

test('falls back to mouse moves with hoverOnly without Pointer Events', () => {
  const hook = setup({ hoverOnly: true, pointerEvents: false });
  hook.element.emit('click');
  assert.equal(hook.interactions(), 0);
  hook.element.emit('mousemove');
  assert.equal(hook.interactions(), 1);
});

test('removes all listeners on unmount', () => {
  for (const hoverOnly of [false, true]) {
    const hook = setup({ hoverOnly });
    assert.ok(hook.element.listenerCount() > 0);
    hook.unmount();
    assert.equal(hook.element.listenerCount(), 0);
  }
});

test('adds no listeners outside of web', () => {
  const hook = setup({ os: 'android' });
  assert.equal(hook.element.listenerCount(), 0);
});
