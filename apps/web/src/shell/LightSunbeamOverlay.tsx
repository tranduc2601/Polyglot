import React from "react";

const SOLAR_SHAFTS = [
  "light-sunbeam-ray light-sunbeam-ray-1",
  "light-sunbeam-ray light-sunbeam-ray-2",
  "light-sunbeam-ray light-sunbeam-ray-3",
  "light-sunbeam-ray light-sunbeam-ray-4",
  "light-sunbeam-ray light-sunbeam-ray-5",
] as const;

export function LightSunbeamOverlay() {
  return (
    <div
      className="light-sunbeam-overlay"
      data-testid="light-sunbeam-overlay"
      aria-hidden="true"
    >
      <div className="light-sunbeam-halo" />
      <div className="light-sunbeam-core" />
      {SOLAR_SHAFTS.map((rayClass) => (
        <div key={rayClass} className={rayClass} />
      ))}
    </div>
  );
}
