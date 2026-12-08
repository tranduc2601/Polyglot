const DEG2RAD = Math.PI / 180;

export function latLngToXYZ(
  latDeg: number,
  lngDeg: number,
  radius: number,
): [number, number, number] {
  const phi = (lngDeg + 180) * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  const cosLat = Math.cos(lat);
  return [
    -radius * cosLat * Math.cos(phi),
    radius * Math.sin(lat),
    radius * cosLat * Math.sin(phi),
  ];
}

export function buildBorderPositions(
  worldSegments: readonly number[],
  ringGroups: readonly (readonly [number, number][][])[],
  radius: number,
): Float32Array {
  let ringSegmentCoords = 0;
  for (const rings of ringGroups) {
    for (const ring of rings) {
      if (ring.length >= 2) ringSegmentCoords += (ring.length - 1) * 6;
    }
  }
  const worldSegmentCoords = Math.floor(worldSegments.length / 4) * 6;
  const positions = new Float32Array(worldSegmentCoords + ringSegmentCoords);
  let cursor = 0;

  const writePoint = (lngDeg: number, latDeg: number) => {
    const phi = (lngDeg + 180) * DEG2RAD;
    const lat = latDeg * DEG2RAD;
    const cosLat = Math.cos(lat);
    positions[cursor++] = -radius * cosLat * Math.cos(phi);
    positions[cursor++] = radius * Math.sin(lat);
    positions[cursor++] = radius * cosLat * Math.sin(phi);
  };

  for (let i = 0; i + 3 < worldSegments.length; i += 4) {
    writePoint(worldSegments[i]!, worldSegments[i + 1]!);
    writePoint(worldSegments[i + 2]!, worldSegments[i + 3]!);
  }
  for (const rings of ringGroups) {
    for (const ring of rings) {
      for (let i = 0; i + 1 < ring.length; i++) {
        writePoint(ring[i]![0], ring[i]![1]);
        writePoint(ring[i + 1]![0], ring[i + 1]![1]);
      }
    }
  }
  return positions;
}

export function fitGlobeDistance(
  width: number,
  height: number,
  fovDeg = 45,
  radius = 160,
): number {
  const safeW = Math.max(width, 240);
  const safeH = Math.max(height, 240);
  const vFov = fovDeg * DEG2RAD;
  const aspect = Math.max(safeW / safeH, 0.3);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  return Math.max(
    (radius / Math.sin(vFov / 2)) * 1.24,
    (radius / Math.sin(hFov / 2)) * 1.18,
    410,
  );
}
