import { decompress, init as initZstd } from '@bokuweb/zstd-wasm';
import * as Lerc from 'lerc';
import lercWasm from 'lerc/lerc-wasm.wasm';

// Decoding pulls in zstd and LERC: meant for workers.

/** A decoded terrain-tiles `/elevation` tile: heights in metres, `NaN` for no data. */
export type ElevationTile = {
  /** Row-major, side × side. */
  heights: Float32Array;
  /** 256 + 2 × border. */
  side: number;
  /** Pixels beyond each tile edge. */
  border: number;
};

/**
 * The terrain-tiles `/elevation` step encoding, after zstd: `f32` step in
 * metres, `u32` side, then side² `i32` heights in steps, each row delta-coded
 * from 0; `i32::MIN` is no data.
 */
function decodeSteps(data: Uint8Array): Float32Array {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  const step = view.getFloat32(0, true);

  const side = view.getUint32(4, true);

  const heights = new Float32Array(side * side);

  let off = 8;

  for (let y = 0; y < side; y++) {
    let q = 0;

    for (let x = 0; x < side; x++) {
      q = (q + view.getInt32(off, true)) | 0;

      off += 4;

      heights[y * side + x] = q === -0x80000000 ? Number.NaN : q * step;
    }
  }

  return heights;
}

const LERC_MAGIC = 'Lerc2 ';

function isLerc(data: Uint8Array) {
  for (let i = 0; i < LERC_MAGIC.length; i++) {
    if (data[i] !== LERC_MAGIC.charCodeAt(i)) {
      return false;
    }
  }

  return true;
}

let zstdReady: Promise<void> | undefined;

let lercReady: Promise<void> | undefined;

/** Fetches the WASM itself, as Lerc keeps a failed load for good. */
async function loadLerc() {
  const res = await fetch(lercWasm);

  if (!res.ok) {
    throw new Error(`lerc-wasm.wasm: HTTP ${res.status}`);
  }

  const url = URL.createObjectURL(
    new Blob([await res.arrayBuffer()], { type: 'application/wasm' }),
  );

  try {
    await Lerc.load({ locateFile: () => url });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function decodeLerc(data: Uint8Array): Promise<Float32Array> {
  // A failure is tried again with the next tile.
  lercReady ??= loadLerc().catch((err) => {
    lercReady = undefined;

    throw err;
  });

  await lercReady;

  const { pixels, mask } = Lerc.decode(data);

  const heights = new Float32Array(
    pixels.reduce((sum, band) => sum + band.length, 0),
  );

  let offset = 0;

  for (const band of pixels) {
    heights.set(band, offset);

    offset += band.length;
  }

  if (mask) {
    for (let i = 0; i < heights.length; i++) {
      if (mask[i] === 0) {
        heights[i] = Number.NaN;
      }
    }
  }

  return heights;
}

/** An `/elevation` tile's bytes as fetched: zstd over LERC or the step encoding. */
export async function decodeElevationTile(
  compressed: Uint8Array,
): Promise<ElevationTile> {
  zstdReady ??= initZstd().catch((err) => {
    zstdReady = undefined;

    throw err;
  });

  await zstdReady;

  const data = decompress(compressed);

  const heights = isLerc(data) ? await decodeLerc(data) : decodeSteps(data);

  const side = Math.sqrt(heights.length);

  // The border the tile holds, which the server may have capped.
  const border = (side - 256) / 2;

  if (!Number.isInteger(border) || border < 0) {
    throw new Error(`elevation tile of ${heights.length} values`);
  }

  return { heights, side, border };
}
