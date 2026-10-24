export function pcm16WavDuration(encoded: string, maxSeconds: number) {
  if (
    typeof encoded !== "string" ||
    encoded.length > Math.ceil((44 + maxSeconds * 32000) / 3) * 4
  )
    throw new Error("Invalid PCM16 WAV");
  const b = Buffer.from(encoded, "base64");
  if (
    b.toString("base64") !== encoded ||
    b.length < 16044 ||
    b.length > 44 + maxSeconds * 32000 ||
    b.toString("ascii", 0, 4) !== "RIFF" ||
    b.readUInt32LE(4) !== b.length - 8 ||
    b.toString("ascii", 8, 16) !== "WAVEfmt " ||
    b.readUInt32LE(16) !== 16 ||
    b.readUInt16LE(20) !== 1 ||
    b.readUInt16LE(22) !== 1 ||
    b.readUInt32LE(24) !== 16000 ||
    b.readUInt32LE(28) !== 32000 ||
    b.readUInt16LE(32) !== 2 ||
    b.readUInt16LE(34) !== 16 ||
    b.toString("ascii", 36, 40) !== "data" ||
    b.readUInt32LE(40) !== b.length - 44 ||
    (b.length - 44) % 2 !== 0
  )
    throw new Error("Invalid PCM16 WAV");
  return (b.length - 44) / 32000;
}
