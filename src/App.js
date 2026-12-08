import { useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { gsap } from "gsap";
import { Group } from "three";
import CubeletWithControllers from "./CubeletWithControllers";

const FACE_INDICES = { XPOS: 0, XNEG: 1, YPOS: 2, YNEG: 3, ZPOS: 4, ZNEG: 5 };
const FACE_COLORS = ["white", "yellow", "blue", "lightgreen", "red", "orange"];

const createCubeState = () => {
  const arr = [];
  let idx = 0;
  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        const colors = Array(6).fill("gray");
        if (x === 1) colors[FACE_INDICES.XPOS] = FACE_COLORS[0];
        if (x === -1) colors[FACE_INDICES.XNEG] = FACE_COLORS[1];
        if (y === 1) colors[FACE_INDICES.YPOS] = FACE_COLORS[2];
        if (y === -1) colors[FACE_INDICES.YNEG] = FACE_COLORS[3];
        if (z === 1) colors[FACE_INDICES.ZPOS] = FACE_COLORS[4];
        if (z === -1) colors[FACE_INDICES.ZNEG] = FACE_COLORS[5];

        arr.push({ index: idx, logicalPos: [x, y, z], colors });
        idx++;
      }
    }
  }
  return arr;
};

const rotateColors = (c, axis, angle) => {
  const newColors = [...c.colors];
  const cw = angle > 0;

  if (axis === "x") {
    [newColors[FACE_INDICES.YPOS], newColors[FACE_INDICES.ZPOS], newColors[FACE_INDICES.YNEG], newColors[FACE_INDICES.ZNEG]] =
      cw
        ? [c.colors[FACE_INDICES.ZNEG], c.colors[FACE_INDICES.YPOS], c.colors[FACE_INDICES.ZPOS], c.colors[FACE_INDICES.YNEG]]
        : [c.colors[FACE_INDICES.ZPOS], c.colors[FACE_INDICES.YNEG], c.colors[FACE_INDICES.ZNEG], c.colors[FACE_INDICES.YPOS]];
  }

  if (axis === "y") {
    [newColors[FACE_INDICES.XPOS], newColors[FACE_INDICES.ZPOS], newColors[FACE_INDICES.XNEG], newColors[FACE_INDICES.ZNEG]] =
      cw
        ? [c.colors[FACE_INDICES.ZPOS], c.colors[FACE_INDICES.XNEG], c.colors[FACE_INDICES.ZNEG], c.colors[FACE_INDICES.XPOS]]
        : [c.colors[FACE_INDICES.ZNEG], c.colors[FACE_INDICES.XPOS], c.colors[FACE_INDICES.ZPOS], c.colors[FACE_INDICES.XNEG]];
  }

  if (axis === "z") {
    [newColors[FACE_INDICES.XPOS], newColors[FACE_INDICES.YPOS], newColors[FACE_INDICES.XNEG], newColors[FACE_INDICES.YNEG]] =
      cw
        ? [c.colors[FACE_INDICES.YNEG], c.colors[FACE_INDICES.XPOS], c.colors[FACE_INDICES.YPOS], c.colors[FACE_INDICES.XNEG]]
        : [c.colors[FACE_INDICES.YPOS], c.colors[FACE_INDICES.XNEG], c.colors[FACE_INDICES.YNEG], c.colors[FACE_INDICES.XPOS]];
  }

  return newColors;
};

export default function App() {
  const groupRef = useRef();
  const cubeRefs = useRef([]);
  const [cubeState, setCubeState] = useState(createCubeState());
  const isAnimating = useRef(false);
  const [rotationInProgress, setRotationInProgress] = useState(false);

  const releaseRotation = () => {
    isAnimating.current = false;
    setRotationInProgress(false);
  };

  const rotateLayer = (axis, layer, angle) => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setRotationInProgress(true);

    const selectedCubes = cubeState
      .filter((c) => {
        const [x, y, z] = c.logicalPos;
        if (axis === "x") return x === layer;
        if (axis === "y") return y === layer;
        if (axis === "z") return z === layer;
        return null;
      })
      .map((c) => cubeRefs.current[c.index]);

    const tempGroup = new Group();
    selectedCubes.forEach((c) => tempGroup.add(c));
    groupRef.current.add(tempGroup);

    gsap.to(tempGroup.rotation, {
      [axis]: "+=" + angle,
      duration: 0.2,
      ease: "power2.inOut",
      onComplete: () => {
        try {
          selectedCubes.forEach((c) => groupRef.current.add(c));
          groupRef.current.remove(tempGroup);

          setCubeState((prev) =>
            prev.map((c) => {
              if (!selectedCubes.includes(cubeRefs.current[c.index])) return c;

              let [x, y, z] = c.logicalPos;
              const s = Math.round(Math.sin(angle));
              const cA = Math.round(Math.cos(angle));
              let newLogical = [x, y, z];

              if (axis === "x") newLogical = [x, cA * y - s * z, s * y + cA * z];
              if (axis === "y") newLogical = [cA * x + s * z, y, -s * x + cA * z];
              if (axis === "z") newLogical = [cA * x - s * y, s * x + cA * y, z];

              const newColors = rotateColors(c, axis, angle);
              const [lx, ly, lz] = newLogical.map(Math.round);

              const visualColors = newColors.map((color, i) => {
                if (i === FACE_INDICES.XPOS && lx !== 1) return "gray";
                if (i === FACE_INDICES.XNEG && lx !== -1) return "gray";
                if (i === FACE_INDICES.YPOS && ly !== 1) return "gray";
                if (i === FACE_INDICES.YNEG && ly !== -1) return "gray";
                if (i === FACE_INDICES.ZPOS && lz !== 1) return "gray";
                if (i === FACE_INDICES.ZNEG && lz !== -1) return "gray";
                return color;
              });

              return { ...c, logicalPos: newLogical, colors: visualColors };
            })
          );
        } finally {
          releaseRotation();
        }
      },
      onInterrupt: () => {
        try {
          selectedCubes.forEach((c) => groupRef.current.add(c));
          groupRef.current.remove(tempGroup);
        } finally {
          releaseRotation();
        }
      },
    });
  };

  return (
    <div style={{ height: "100vh", width: "100vw", background: "#111" }}>
      <div style={{ position: "absolute", top: 20, left: 20, color: "#fff", fontSize: 20, fontWeight: "bold", zIndex: 1 }}>
        Rubik's Cube with Controllers
      </div>

      <Canvas camera={{ position: [6, 6, 6], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={1.2} />
        <directionalLight position={[-5, -8, -5]} intensity={0.4} />

        <group ref={groupRef}>
          {cubeState.map((c) => (
            <CubeletWithControllers
              key={c.index}
              position={c.logicalPos}
              logicalPos={c.logicalPos}
              colors={c.colors}
              cubeRef={(el) => (cubeRefs.current[c.index] = el)}
              onRotate={rotateLayer}
              controllersDisabled={rotationInProgress}
            />
          ))}
        </group>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}
