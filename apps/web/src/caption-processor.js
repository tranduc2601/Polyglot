class CaptionProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.buffer = new Float32Array(sampleRate * 4);
    this.offset = 0;
    this.energy = 0;
  }
  process(inputs) {
    const channels = inputs[0];
    if (!channels?.length) return true;
    for (let frame = 0; frame < channels[0].length; frame++) {
      let value = 0;
      for (const channel of channels) value += channel[frame] / channels.length;
      this.buffer[this.offset++] = value;
      this.energy += value * value;
      if (this.offset === this.buffer.length) {
        if (Math.sqrt(this.energy / this.offset) >= 0.003) this.port.postMessage(this.buffer);
        this.offset = 0;
        this.energy = 0;
      }
    }
    return true;
  }
}
registerProcessor("polyglot-captions", CaptionProcessor);
