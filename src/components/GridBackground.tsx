"use client";

import { GridDistortion } from "./GridDistortion";
import { Particles } from "./Particles";

export function GridBackground() {
  return (
    <>
      {/* Grid distortion — bottom layer */}
      <div className="fixed inset-0 -z-10">
        <GridDistortion
          imageSrc="/grid-dark.svg"
          grid={12}
          mouse={0.12}
          strength={0.1}
          relaxation={0.9}
        />
      </div>

      {/* Particles — above grid, behind content */}
      <div className="pointer-events-none fixed inset-0 -z-[5]">
        <Particles
          particleCount={200}
          particleSpread={10}
          speed={0.3}
          particleColors={["#ffffff", "#aaaacc", "#6666aa"]}
          alphaParticles
          particleBaseSize={80}
          sizeRandomness={1}
          cameraDistance={20}
          disableRotation={false}
        />
      </div>
    </>
  );
}
