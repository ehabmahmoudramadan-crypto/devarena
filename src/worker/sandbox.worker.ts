/// <reference lib="webworker" />

/**
 * The judge. This file runs inside a dedicated Worker, which is the isolation
 * boundary this build can honestly offer: a separate thread with no DOM, no
 * document, no window, and no access to the page's storage. The main thread
 * terminates the worker when the time limit expires, which is a real kill, not
 * a cooperative stop.
 *
 * Anything reachable from a worker that could leave the sandbox is removed
 * before the candidate's code is evaluated.
 */

const BLOCKED = [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'importScripts',
  'indexedDB',
  'caches',
  'BroadcastChannel',
  'Notification',
  'Worker',
  'SharedWorker',
];

for (const name of BLOCKED) {
  try {
    // Deleting the binding is the point: the candidate's code then gets a
    // ReferenceError instead of a network primitive.
    delete (self as unknown as Record<string, unknown>)[name];
  } catch {
    /* some engines make these non-configurable; the guard below still applies */
  }
}

self.addEventListener('message', (event: MessageEvent) => {
  const { code, functionName, args, id } = event.data as {
    code: string;
    functionName: string;
    args: unknown[];
    id: string;
  };

  const reply = (payload: Record<string, unknown>) => {
    (self as unknown as Worker).postMessage({ id, ...payload });
  };

  try {
    // Strict mode, no implicit globals, no arguments object leaks.
    const factory = new Function(
      '"use strict";\n' +
        'const window = undefined, document = undefined, self = undefined, globalThis = undefined;\n' +
        `${code}\n` +
        `if (typeof ${functionName} !== 'function') { throw new Error('Define a function named ${functionName}.'); }\n` +
        `return ${functionName};`,
    );
    const fn = factory() as (...input: unknown[]) => unknown;
    const value = fn(...args);
    let serialised: string;
    try {
      serialised = JSON.stringify(value === undefined ? null : value);
    } catch {
      serialised = JSON.stringify(String(value));
    }
    reply({ ok: true, value: serialised });
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    reply({ ok: false, error: message });
  }
});
