import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const FACE_INDICES = { XPOS: 0, XNEG: 1, YPOS: 2, YNEG: 3, ZPOS: 4, ZNEG: 5 };

// Reuse the trapezoid shape across all controllers.
const trapezoidShape = new THREE.Shape();
trapezoidShape.moveTo(-0.45, 0);
trapezoidShape.lineTo(0.45, 0);
trapezoidShape.lineTo(0.27, 0.18);
trapezoidShape.lineTo(-0.27, 0.18);

// A single interactive trapezoid.
function EdgeController({ faceIndex, edge, onClick, disabled }) {
  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);
  const flashTimeout = useRef();
  const offset = 0.452; // Lift the trapezoid off the face to prevent z-fighting.
  const shift = 0.45;   // Align its wide base with the edge of the face.

  let position = [0, 0, 0];
  let rotation = [0, 0, 0];

  // Place and orient the trapezoid on the selected face edge.
  if (faceIndex === FACE_INDICES.XPOS) {
    if (edge === "top")    { position = [offset, shift, 0]; rotation = [0, Math.PI / 2, Math.PI]; }
    if (edge === "bottom") { position = [offset, -shift, 0]; rotation = [0, Math.PI / 2, 0]; }
    if (edge === "left")   { position = [offset, 0, -shift]; rotation = [0, Math.PI / 2, Math.PI / 2]; }
    if (edge === "right")  { position = [offset, 0, shift]; rotation = [0, Math.PI / 2, -Math.PI / 2]; }
  }
  else if (faceIndex === FACE_INDICES.XNEG) {
    if (edge === "top")    { position = [-offset, shift, 0]; rotation = [0, -Math.PI / 2, Math.PI]; }
    if (edge === "bottom") { position = [-offset, -shift, 0]; rotation = [0, -Math.PI / 2, 0]; }
    if (edge === "left")   { position = [-offset, 0, shift]; rotation = [0, -Math.PI / 2, Math.PI / 2]; }
    if (edge === "right")  { position = [-offset, 0, -shift]; rotation = [0, -Math.PI / 2, -Math.PI / 2]; }
  }
  else if (faceIndex === FACE_INDICES.YPOS) {
    if (edge === "top")    { position = [0, offset, -shift]; rotation = [-Math.PI / 2, 0, Math.PI]; }
    if (edge === "bottom") { position = [0, offset, shift]; rotation = [-Math.PI / 2, 0, 0]; }
    if (edge === "left")   { position = [-shift, offset, 0]; rotation = [-Math.PI / 2, 0, -Math.PI / 2]; }
    if (edge === "right")  { position = [shift, offset, 0]; rotation = [-Math.PI / 2, 0, Math.PI / 2]; }
  }
  else if (faceIndex === FACE_INDICES.YNEG) {
    if (edge === "top")    { position = [0, -offset, shift]; rotation = [Math.PI / 2, 0, Math.PI]; }
    if (edge === "bottom") { position = [0, -offset, -shift]; rotation = [Math.PI / 2, 0, 0]; }
    if (edge === "left")   { position = [-shift, -offset, 0]; rotation = [Math.PI / 2, 0, -Math.PI / 2]; }
    if (edge === "right")  { position = [shift, -offset, 0]; rotation = [Math.PI / 2, 0, Math.PI / 2]; }
  }
  else if (faceIndex === FACE_INDICES.ZPOS) {
    if (edge === "top")    { position = [0, shift, offset]; rotation = [0, 0, Math.PI]; }
    if (edge === "bottom") { position = [0, -shift, offset]; rotation = [0, 0, 0]; }
    if (edge === "left")   { position = [-shift, 0, offset]; rotation = [0, 0, -Math.PI / 2]; }
    if (edge === "right")  { position = [shift, 0, offset]; rotation = [0, 0, Math.PI / 2]; }
  }
  else if (faceIndex === FACE_INDICES.ZNEG) {
    if (edge === "top")    { position = [0, shift, -offset]; rotation = [0, Math.PI, Math.PI]; }
    if (edge === "bottom") { position = [0, -shift, -offset]; rotation = [0, Math.PI, 0]; }
    if (edge === "left")   { position = [shift, 0, -offset]; rotation = [0, Math.PI, -Math.PI / 2]; }
    if (edge === "right")  { position = [-shift, 0, -offset]; rotation = [0, Math.PI, Math.PI / 2]; }
  }

  useEffect(() => () => clearTimeout(flashTimeout.current), []);

  return (
    <mesh
      position={position}
      rotation={rotation}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (disabled) return;
        setClicked(true);
        clearTimeout(flashTimeout.current);
        flashTimeout.current = setTimeout(() => setClicked(false), 180);
        onClick();
      }}
    >
      <shapeGeometry args={[trapezoidShape]} />
      <meshBasicMaterial
        color={clicked ? "#ffd700" : hovered ? "#666666" : "black"}
        transparent
        opacity={hovered ? 0.45 : 0.3}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

export default function CubeletWithControllers({ position, colors, cubeRef, logicalPos, onRotate, controllersDisabled }) {
  const [x, y, z] = logicalPos;

  const renderControllers = () => {
    const controllers = [];

    // +X face
    if (x === 1) {
      if (y === 1)  controllers.push(<EdgeController key="xpos-t" faceIndex={FACE_INDICES.XPOS} edge="top" disabled={controllersDisabled} onClick={() => onRotate("z", z, Math.PI / 2)} />);
      if (y === -1) controllers.push(<EdgeController key="xpos-b" faceIndex={FACE_INDICES.XPOS} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("z", z, -Math.PI / 2)} />);
      if (z === -1) controllers.push(<EdgeController key="xpos-l" faceIndex={FACE_INDICES.XPOS} edge="left" disabled={controllersDisabled} onClick={() => onRotate("y", y, Math.PI / 2)} />);
      if (z === 1)  controllers.push(<EdgeController key="xpos-r" faceIndex={FACE_INDICES.XPOS} edge="right" disabled={controllersDisabled} onClick={() => onRotate("y", y, -Math.PI / 2)} />);
    }
    // -X face
    if (x === -1) {
      if (y === 1)  controllers.push(<EdgeController key="xneg-t" faceIndex={FACE_INDICES.XNEG} edge="top" disabled={controllersDisabled} onClick={() => onRotate("z", z, -Math.PI / 2)} />);
      if (y === -1) controllers.push(<EdgeController key="xneg-b" faceIndex={FACE_INDICES.XNEG} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("z", z, Math.PI / 2)} />);
      if (z === 1)  controllers.push(<EdgeController key="xneg-l" faceIndex={FACE_INDICES.XNEG} edge="left" disabled={controllersDisabled} onClick={() => onRotate("y", y, Math.PI / 2)} />);
      if (z === -1) controllers.push(<EdgeController key="xneg-r" faceIndex={FACE_INDICES.XNEG} edge="right" disabled={controllersDisabled} onClick={() => onRotate("y", y, -Math.PI / 2)} />);
    }
    // +Y face
    if (y === 1) {
      if (z === -1) controllers.push(<EdgeController key="ypos-t" faceIndex={FACE_INDICES.YPOS} edge="top" disabled={controllersDisabled} onClick={() => onRotate("x", x, -Math.PI / 2)} />);
      if (z === 1)  controllers.push(<EdgeController key="ypos-b" faceIndex={FACE_INDICES.YPOS} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("x", x, Math.PI / 2)} />);
      if (x === -1) controllers.push(<EdgeController key="ypos-l" faceIndex={FACE_INDICES.YPOS} edge="left" disabled={controllersDisabled} onClick={() => onRotate("z", z, Math.PI / 2)} />);
      if (x === 1)  controllers.push(<EdgeController key="ypos-r" faceIndex={FACE_INDICES.YPOS} edge="right" disabled={controllersDisabled} onClick={() => onRotate("z", z, -Math.PI / 2)} />);
    }
    // -Y face
    if (y === -1) {
      if (z === 1)  controllers.push(<EdgeController key="yneg-t" faceIndex={FACE_INDICES.YNEG} edge="top" disabled={controllersDisabled} onClick={() => onRotate("x", x, -Math.PI / 2)} />);
      if (z === -1) controllers.push(<EdgeController key="yneg-b" faceIndex={FACE_INDICES.YNEG} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("x", x, Math.PI / 2)} />);
      if (x === -1) controllers.push(<EdgeController key="yneg-l" faceIndex={FACE_INDICES.YNEG} edge="left" disabled={controllersDisabled} onClick={() => onRotate("z", z, -Math.PI / 2)} />);
      if (x === 1)  controllers.push(<EdgeController key="yneg-r" faceIndex={FACE_INDICES.YNEG} edge="right" disabled={controllersDisabled} onClick={() => onRotate("z", z, Math.PI / 2)} />);
    }
    // +Z face
    if (z === 1) {
      if (y === 1)  controllers.push(<EdgeController key="zpos-t" faceIndex={FACE_INDICES.ZPOS} edge="top" disabled={controllersDisabled} onClick={() => onRotate("x", x, -Math.PI / 2)} />);
      if (y === -1) controllers.push(<EdgeController key="zpos-b" faceIndex={FACE_INDICES.ZPOS} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("x", x, Math.PI / 2)} />);
      if (x === -1) controllers.push(<EdgeController key="zpos-l" faceIndex={FACE_INDICES.ZPOS} edge="left" disabled={controllersDisabled} onClick={() => onRotate("y", y, -Math.PI / 2)} />);
      if (x === 1)  controllers.push(<EdgeController key="zpos-r" faceIndex={FACE_INDICES.ZPOS} edge="right" disabled={controllersDisabled} onClick={() => onRotate("y", y, Math.PI / 2)} />);
    }
    // -Z face
    if (z === -1) {
      if (y === 1)  controllers.push(<EdgeController key="zneg-t" faceIndex={FACE_INDICES.ZNEG} edge="top" disabled={controllersDisabled} onClick={() => onRotate("x", x, Math.PI / 2)} />);
      if (y === -1) controllers.push(<EdgeController key="zneg-b" faceIndex={FACE_INDICES.ZNEG} edge="bottom" disabled={controllersDisabled} onClick={() => onRotate("x", x, -Math.PI / 2)} />);
      if (x === 1)  controllers.push(<EdgeController key="zneg-l" faceIndex={FACE_INDICES.ZNEG} edge="left" disabled={controllersDisabled} onClick={() => onRotate("y", y, -Math.PI / 2)} />);
      if (x === -1) controllers.push(<EdgeController key="zneg-r" faceIndex={FACE_INDICES.ZNEG} edge="right" disabled={controllersDisabled} onClick={() => onRotate("y", y, Math.PI / 2)} />);
    }

    return controllers;
  };

  return (
    <group position={position} ref={cubeRef}>
      <mesh>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        {colors.map((color, i) => (
          <meshStandardMaterial key={i} attach={`material-${i}`} color={color} />
        ))}
      </mesh>
      {renderControllers()}
    </group>
  );
}
