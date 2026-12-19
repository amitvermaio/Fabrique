"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { DoubleSide, Vector2, type ShaderMaterial } from "three";
import { useEffect, useState, useRef, type RefObject } from "react";

const vertexShader = `
 uniform float time;
 uniform vec2 cursor;
 varying vec3 silkNormal;
 varying vec2 thread;
 vec3 drape(vec2 p){
   float t=time*.47;
   float fold=p.x*13.0+p.y*2.8+sin(p.x*9.0-t)*1.2;
   float z=.095*sin(fold-t)+.04*cos(fold*2.25+t)+.017*sin(fold*4.0-t);
   float x=p.x*2.2-1.12 + cursor.x*.048;
   float y=p.y*1.3 - 1.54 - 1.24*p.x
     +.18*sin(7.5*p.x-t) +.12*cos(fold*.54-t) + cursor.y*.12;
   return vec3(x,y+z*.55,z);
 }
 void main(){
   vec3 surface=drape(uv);
   vec3 warp=drape(uv+vec2(.001,0.))-surface;
   vec3 weft=drape(uv+vec2(0.,.001))-surface;
   silkNormal=normalize(cross(warp,weft));
   thread=uv;
   gl_Position=vec4(surface,1.);
 }`;
const fragmentShader = `
 varying vec3 silkNormal;
 varying vec2 thread;
 void main(){
   vec3 n=normalize(silkNormal);
   float light=clamp(dot(n,normalize(vec3(-.5,.8,.48))),0.,1.);
   float sheen=pow(1.-abs(n.z),2.);
   vec3 silk=mix(vec3(.19,.30,.39),vec3(.76,.85,.91),light);
   silk+=.17*sheen + .012*sin(thread.y*500.);
   gl_FragColor=vec4(silk,.9);
 }`;
function Silk({ hero }: { hero: RefObject<HTMLElement | null> }) {
  const photo = useRef<HTMLImageElement | null>(null);
  const material = useRef<ShaderMaterial>(null);
  const [uniforms] = useState(() => ({
    time: { value: 0 },
    cursor: { value: new Vector2() },
  }));
  const [target] = useState(() => new Vector2());
  useEffect(() => {
    const parent = hero.current;
    if (!parent) return;
    photo.current = parent.querySelector("img");
    function move(event: PointerEvent) {
      const box = parent!.getBoundingClientRect();
      target.set(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      );
    }
    const center = () => target.set(0, 0);
    parent.addEventListener("pointermove", move);
    parent.addEventListener("pointerleave", center);
    return () => {
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", center);
    };
  }, [hero, target]);
  useFrame((_, delta) => {
    if (!material.current) return;
    const shader = material.current.uniforms;
    shader.time.value += Math.min(delta, 0.07);
    const cursor: Vector2 = shader.cursor.value;
    cursor.lerp(target, 0.09);
    const image = photo.current;
    if (image)
      image.style.transform = `scale(1.025) translate3d(${cursor.x * -0.65}%,${cursor.y * 0.65}%,0)`;
  });
  return (
    <mesh>
      <planeGeometry args={[2, 2, 160, 32]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        side={DoubleSide}
      />
    </mesh>
  );
}
export default function Cloth({
  hero,
}: {
  hero: RefObject<HTMLElement | null>;
}) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 2], zoom: 1 }}
      dpr={[1, 1.25]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
    >
      <Silk hero={hero} />
    </Canvas>
  );
}
