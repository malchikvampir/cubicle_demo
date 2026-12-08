import { useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { gsap } from "gsap";
import { Group } from "three";
import CubeletWithControllers from "./CubeletWithControllers";

const FACE_INDICES = { XPOS: 0, XNEG: 1, YPOS: 2, YNEG: 3, ZPOS: 4, ZNEG: 5 };
const FACE_COLORS = ["white", "yellow", "blue", "lightgreen", "red", "orange"];
const AXES = ["x", "y", "z"];
const SCRAMBLE_MOVES = 20;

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

const turnLayer = (cubeState, axis, layer, angle) => {
  const axisIndex = AXES.indexOf(axis);
  const sin = Math.round(Math.sin(angle));
  const cos = Math.round(Math.cos(angle));

  return cubeState.map((cubelet) => {
    if (cubelet.logicalPos[axisIndex] !== layer) return cubelet;

    const [x, y, z] = cubelet.logicalPos;
    let logicalPos = cubelet.logicalPos;
    if (axis === "x") logicalPos = [x, cos * y - sin * z, sin * y + cos * z];
    if (axis === "y") logicalPos = [cos * x + sin * z, y, -sin * x + cos * z];
    if (axis === "z") logicalPos = [cos * x - sin * y, sin * x + cos * y, z];

    return { ...cubelet, logicalPos, colors: rotateColors(cubelet, axis, angle) };
  });
};

const isCubeSolved = (cubeState) =>
  Object.values(FACE_INDICES).every((faceIndex) => {
    const stickers = cubeState.map(({ colors }) => colors[faceIndex]).filter((color) => color !== "gray");
    return stickers.length === 9 && stickers.every((color) => color === stickers[0]);
  });

export default function App() {
  const groupRef = useRef();
  const cubeRefs = useRef([]);
  const [cubeState, setCubeState] = useState(createCubeState);
  const [hasScrambled, setHasScrambled] = useState(false);
  const isAnimating = useRef(false);
  const [rotationInProgress, setRotationInProgress] = useState(false);
  const hasWon = hasScrambled && !rotationInProgress && isCubeSolved(cubeState);

  const releaseRotation = () => {
    isAnimating.current = false;
    setRotationInProgress(false);
  };

  const rotateLayer = (axis, layer, angle) => {
    if (isAnimating.current) return;
    isAnimating.current = true;
    setRotationInProgress(true);

    const axisIndex = AXES.indexOf(axis);
    const selectedCubes = cubeState
      .filter((c) => c.logicalPos[axisIndex] === layer)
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

          setCubeState((prev) => turnLayer(prev, axis, layer, angle));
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

  const scramble = () => {
    if (isAnimating.current) return;

    let previousAxis;
    const nextMove = () => {
      const availableAxes = AXES.filter((axis) => axis !== previousAxis);
      const axis = availableAxes[Math.floor(Math.random() * availableAxes.length)];
      const layer = Math.random() < 0.5 ? -1 : 1;
      const angle = Math.random() < 0.5 ? -Math.PI / 2 : Math.PI / 2;
      previousAxis = axis;
      return { axis, layer, angle };
    };

    const moves = Array.from({ length: SCRAMBLE_MOVES - 1 }, nextMove);
    const lastMove = nextMove();
    setCubeState((prev) => {
      const beforeLastMove = moves.reduce(
        (state, { axis, layer, angle }) => turnLayer(state, axis, layer, angle),
        prev
      );
      const { axis, layer, angle } = lastMove;
      const scrambled = turnLayer(beforeLastMove, axis, layer, angle);
      return isCubeSolved(scrambled) ? turnLayer(beforeLastMove, axis, layer, -angle) : scrambled;
    });
    setHasScrambled(true);
  };

  return (
    <div style={{ height: "100vh", width: "100vw", background: "#111" }}>
      <header className="cube-header">
        <h1>Rubik's Cube</h1>
        <button type="button" onClick={scramble} disabled={rotationInProgress}>Scramble</button>
        <p className="cube-result" role="status">{hasWon ? "You won!" : ""}</p>
      </header>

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
