// Read independent, content-named gzip parts. The original model is reproduced byte for byte.
(() => {
  'use strict';
  const entries = new Map();
  const transfers = new Map();
  const native = typeof DecompressionStream === 'function';
  const limit = navigator.connection?.saveData ? 2 : 5;

  // Byte planes improve lossless gzip compression on interleaved GLB vectors.
  // No conversion to floating point or quantization takes place here.
  function restore(data, size) {
    const view = new DataView(data.buffer);
    const count = view.getUint32(0, true);
    let offset = 4 + count * 5;
    if (offset + size !== data.length) throw Error('Bad model header');
    const bytes = new Uint8Array(size);
    let base = 0;
    for (let i = 0; i < count; i++) {
      const length = view.getUint32(4 + i * 5, true);
      const code = view.getInt8(8 + i * 5);
      const stride = Math.abs(code);
      if (base + length > size || (stride && length % stride)) throw Error('Bad model span');
      if (!stride) {
        bytes.set(data.subarray(offset, offset + length), base);
        offset += length;
      } else {
        for (let plane = 0; plane < stride; plane++) {
          let value = 0;
          if (code < 0) {
            for (let k = base + plane; k < base + length; k += stride)
              bytes[k] = value = (value + data[offset++]) & 255;
          } else {
            for (let k = base + plane; k < base + length; k += stride)
              bytes[k] = data[offset++];
          }
        }
      }
      base += length;
    }
    if (base !== size) throw Error('Incomplete model');
    return bytes.buffer;
  }

  async function readPart(url, length, destination) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const controller = new AbortController();
      let timeout;
      const watch = () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => controller.abort(), 18000);
      };
      try {
        watch();
        let response;
        if (!attempt && window.parent !== window && document.referrer.startsWith(location.origin + '/')) {
          // While the visitor was looking at the poster, the parent may
          // already have started this exact request. Reuse it once.
          try {
            response = await window.parent.prefetchedPart?.(url.href, controller.signal);
          } catch (error) {
            if (controller.signal.aborted) throw error;
          }
        }
        response ??= await fetch(url, { signal: controller.signal, cache: attempt ? 'reload' : 'default' });
        if (!response.ok || !response.body) throw Error('HTTP ' + response.status);
        const reader = response.body.pipeThrough(new DecompressionStream('gzip')).getReader();
        let cur = 0;
        for (;;) {
          const block = await reader.read();
          if (block.done) break;
          watch();
          if (cur + block.value.length > length) throw Error('Oversize model segment');
          destination.set(block.value, cur);
          cur += block.value.length;
        }
        if (cur !== length) throw Error('Incomplete model segment');
        return;
      } catch (error) {
        controller.abort();
        if (attempt === 2) throw error;
      } finally {
        clearTimeout(timeout);
      }
    }
  }

  async function assemble({ base, parts, bytes, size }) {
    const output = new Uint8Array(bytes);
    let next = 0, pos = 0, stopped = false;
    async function worker() {
      while (!stopped && next < parts.length) {
        const [path, length] = parts[next++];
        const offset = pos;
        pos += length;
        try {
          await readPart(new URL(path, base), length, output.subarray(offset, pos));
        } catch (error) {
          stopped = true;
          throw error;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(limit, parts.length) }, worker));
    if (pos !== bytes) throw Error('Bad assembled length');
    return size ? restore(output, size) : output.buffer;
  }
  function start(key) {
    if (!transfers.has(key)) {
      const task = assemble(entries.get(key));
      transfers.set(key, task);
      // A manifest can start before the viewer asks for its first model.
      task.catch(() => {});
    }
    return transfers.get(key);
  }
  window.Packed12 = {
    register(manifest, first) {
      if (!native) return;
      const base = new URL('../', document.currentScript.src);
      for (const [key, part] of Object.entries(manifest)) entries.set(key, { ...part, base });
      for (const key of first) start(key);
    },
    warm(entry) {
      if (!native || !entry) return;
      entries.set(entry, { ...entry, base: document.baseURI });
      start(entry);
    },
    async read(key, original) {
      if (!entries.has(key)) return original(key);
      try {
        return await start(key);
      } catch (error) {
        console.warn('Retrying with the original model package', error);
        return original(key);
      } finally {
        transfers.delete(key);
      }
    }
  };
})();
