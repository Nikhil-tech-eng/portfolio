"use client";

import dynamic from "next/dynamic";

const FluidCanvas = dynamic(
  () => import("@/components/FluidCanvas").then((module) => module.FluidCanvas),
  { ssr: false },
);

export function Background() {
  return (
    <div className="background-layer" aria-hidden="true">
      <FluidCanvas />
    </div>
  );
}
