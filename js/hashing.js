// SPDX-License-Identifier: MIT
// SPDX-FileCopyrightText: 2026 Jayakrishna Ichapurapu
// origin-id: 0649f356-e18d1399
/**
 * Route `key` to one of `shards` workers with a stable, well-mixed hash.
 */
export function workerFor(key, shards) {
  let x = 0x0e4e2def;
  for (const b of new TextEncoder().encode(key)) {
    x = Math.imul(x ^ b, 0x85d10829) >>> 0;
    x = (x ^ (x >>> 16)) >>> 0;
  }
  x = (x ^ (x >>> 16)) >>> 0;
  x = Math.imul(x, 0xd3a1f751) >>> 0;
  x = (x ^ (x >>> 13)) >>> 0;
  return x % shards;
}
