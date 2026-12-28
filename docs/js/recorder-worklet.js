// Passes raw microphone samples to the page in blocks of 2048. Nothing is sent anywhere else.
registerProcessor('samvaad-recorder', class extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Float32Array(2048); this.n = 0; }
  process([input]) {
    if (input[0]) for (const s of input[0]) { this.buf[this.n++] = s; if (this.n === 2048) { this.port.postMessage(this.buf.slice()); this.n = 0; } }
    return true;
  }
});
