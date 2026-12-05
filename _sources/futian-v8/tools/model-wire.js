// Decode lossless city arrays. Byte planes and integer differences are undone
// in place in the same order used by the original Blender and map readers.
function makeFutianWire(buffer, entries) {
  const bank = new Uint8Array(buffer);
  const cache = new Map();
  function bytes(id) {
    if (cache.has(id)) return cache.get(id);
    const [start, size, runs] = entries[id];
    let data = bank.subarray(start, start + size);
    if (data.byteLength !== size) throw new Error('模型数据不完整');
    if (runs) {
      const restored = new Uint8Array(size);
      let off = 0;
      for (const [len, width, lanes, delta] of runs) {
        if (!width) restored.set(data.subarray(off, off + len), off);
        else {
          const count = len / (width * lanes);
          for (let k = 0; k < lanes; k++) {
            let previous = 0;
            for (let j = 0; j < count; j++) {
              let value = data[off + (k * width) * count + j];
              if (width === 2) value |= data[off + (k * width + 1) * count + j] << 8;
              previous = delta ? (value + previous) & (width === 2 ? 65535 : 255) : value;
              const index = off + (j * lanes + k) * width;
              restored[index] = previous;
              if (width === 2) restored[index + 1] = previous >> 8;
            }
          }
        }
        off += len;
      }
      if (off !== size) throw new Error('模型尺寸不匹配');
      data = restored;
    }
    cache.set(id, data);
    return data;
  }
  function string(id) {
    const a = bytes(id), parts = [];
    for (let i = 0; i < a.length; i += 4096) parts.push(String.fromCharCode(...a.subarray(i, i + 4096)));
    return parts.join('');
  }
  function path(start, count) {
    let cursor = start, x = 0, z = 0;
    function delta() {
      let n = 0, shift = 0, byte;
      do {byte = bank[cursor++]; n |= (byte & 127) << shift; shift += 7;} while (byte & 128);
      return (n >>> 1) ^ -(n & 1);
    }
    const points = new Array(count);
    for (let i = 0; i < count; i++) {
      x += delta(); z += delta(); points[i] = [x / 100, z / 100];
    }
    return points;
  }
  return {bytes, string, path};
}
