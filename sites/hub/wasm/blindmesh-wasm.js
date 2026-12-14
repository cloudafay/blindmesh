// Zero-dependency browser & Node.js loader for blindmesh_core.wasm (Rust -> wasm32-unknown-unknown).
// Designed as a reusable Open Agentic Web building block (MIT licensed).

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * Wraps an instantiated `blindmesh_core.wasm` module with ergonomic JSON methods.
 */
export class BlindMeshWasm {
  constructor(instance) {
    this.exports = instance.exports;
  }

  /**
   * Loads `blindmesh_core.wasm` from a URL (browser) or file path/buffer (Node.js).
   *
   * @param {string | URL | ArrayBuffer | Uint8Array} source
   * @returns {Promise<BlindMeshWasm>}
   */
  static async load(source = new URL("./blindmesh_core.wasm", import.meta.url)) {
    let bytes;
    if (source instanceof Uint8Array || source instanceof ArrayBuffer) {
      bytes = source;
    } else if (typeof window === "undefined" && (source instanceof URL || typeof source === "string")) {
      const { readFile } = await import("node:fs/promises");
      bytes = await readFile(source);
    } else {
      const resp = await fetch(source);
      if (!resp.ok) {
        throw new Error(`Failed to fetch blindmesh_core.wasm (${resp.status})`);
      }
      bytes = await resp.arrayBuffer();
    }
    const { instance } = await WebAssembly.instantiate(bytes, {});
    return new BlindMeshWasm(instance);
  }

  #callUtf8(fnName, input) {
    const encoded = encoder.encode(input);
    const inPtr = this.exports.bm_alloc(encoded.length);
    try {
      new Uint8Array(this.exports.memory.buffer, inPtr, encoded.length).set(encoded);
      const packed = this.exports[fnName](inPtr, encoded.length);
      const outPtr = Number((packed >> 32n) & 0xffffffffn);
      const outLen = Number(packed & 0xffffffffn);
      try {
        const outBytes = new Uint8Array(this.exports.memory.buffer, outPtr, outLen);
        return decoder.decode(outBytes);
      } finally {
        this.exports.bm_dealloc(outPtr, outLen);
      }
    } finally {
      this.exports.bm_dealloc(inPtr, encoded.length);
    }
  }

  /**
   * Evaluates a browser-local candidate profile against an array of employer roles.
   * Never leaks candidate identity or secret salary floor in the returned JSON.
   */
  evaluateBatch(candidate, roles) {
    const raw = this.#callUtf8("bm_evaluate_batch", JSON.stringify({ candidate, roles }));
    return JSON.parse(raw);
  }

  /**
   * Deterministically redacts PII, demographic/prestige bias markers, and vault secrets.
   */
  scrubText(text, secrets = {}) {
    const raw = this.#callUtf8("bm_scrub_text", JSON.stringify({ text, secrets }));
    return JSON.parse(raw);
  }

  /**
   * Verifies a SHA-256 Blind Merit Receipt with 1-byte tamper detection.
   */
  verifyReceipt(canonicalPayload, expectedSha256) {
    const raw = this.#callUtf8(
      "bm_verify_receipt",
      JSON.stringify({
        canonical_payload: canonicalPayload,
        expected_sha256: expectedSha256,
      }),
    );
    return JSON.parse(raw);
  }

  /**
   * Computes a pure-Rust RFC 6234 SHA-256 hex digest inside WASM.
   */
  sha256(text) {
    return this.#callUtf8("bm_sha256", String(text));
  }
}
