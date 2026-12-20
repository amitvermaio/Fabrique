"use client";
import { Canvas } from "@react-three/fiber";
import { Bounds, OrbitControls, useGLTF } from "@react-three/drei";
import { Suspense } from "react";
function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return (
    <Bounds fit clip observe margin={1.25}>
      <primitive object={scene} />
    </Bounds>
  );
}
export default function Garment({ url }: { url: string }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      fallback={<p>3D is unavailable on this device.</p>}
    >
      <hemisphereLight intensity={2} />
      <directionalLight position={[3, 5, 2]} intensity={2} />
      <Suspense fallback={null}>
        <Model url={url} />
      </Suspense>
      <OrbitControls makeDefault enablePan={false} enableDamping={false} />
    </Canvas>
  );
}
