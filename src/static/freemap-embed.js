/**
 * Freemap embed API client. Drives a Freemap map embedded in an iframe:
 *
 *   const map = FreemapEmbed.attach(document.querySelector('iframe'));
 *   await map.call('set-map-view', { lat: 48.15, lon: 17.11, zoom: 13 });
 *   map.on('selected', (selection) => console.log(selection));
 *
 * Commands and events: https://www.freemap.sk/#show=manual/embed
 * Try them: https://www.freemap.sk/embed-examples/
 */
(() => {
  const VERSION = 1;

  function attach(iframe) {
    const origin = new URL(iframe.src, window.location.href).origin;

    const pending = new Map();

    const listeners = new Map();

    let nextId = 1;

    let markReady;

    const ready = new Promise((resolve) => {
      markReady = resolve;
    });

    function emit(event, data) {
      for (const fn of listeners.get(event) ?? []) {
        fn(data);
      }

      for (const fn of listeners.get('*') ?? []) {
        fn(event, data);
      }
    }

    function onMessage(e) {
      const message = e.data?.freemap;

      if (
        e.source !== iframe.contentWindow ||
        e.origin !== origin ||
        message?.v !== VERSION
      ) {
        return;
      }

      if (message.event) {
        if (message.event === 'ready') {
          markReady();
        }

        emit(message.event, message.data);

        return;
      }

      const request = pending.get(message.id);

      if (!request) {
        return;
      }

      pending.delete(message.id);

      // Any answer proves the map listens, also when it was up before attach.
      markReady();

      if ('error' in message) {
        request.reject(new Error(message.error));
      } else {
        request.resolve(message.result);
      }
    }

    window.addEventListener('message', onMessage);

    function send(call, args) {
      const id = nextId++;

      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });

        iframe.contentWindow.postMessage(
          { freemap: { v: VERSION, id, call, args: args ?? {} } },
          origin,
        );
      });
    }

    // The map may have announced itself before this page listened.
    const probe = () => {
      send('list-commands').catch(() => {});
    };

    probe();

    const probeTimer = window.setInterval(probe, 500);

    ready.then(() => {
      window.clearInterval(probeTimer);
    });

    return {
      /** Resolves once the map answers. */
      ready,

      /** Runs a command; resolves with its result or rejects with its error. */
      call(command, args) {
        return ready.then(() => send(command, args));
      },

      /** Listens to an event, or to all of them with '*'; returns the unsubscriber. */
      on(event, fn) {
        if (!listeners.has(event)) {
          listeners.set(event, new Set());
        }

        listeners.get(event).add(fn);

        return () => listeners.get(event).delete(fn);
      },

      detach() {
        window.clearInterval(probeTimer);

        window.removeEventListener('message', onMessage);
      },
    };
  }

  window.FreemapEmbed = { attach };
})();
