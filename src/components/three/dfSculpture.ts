import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import dfMark3dRaw from '../../assets/brand/df-mark-3d.svg?raw';
import { flipExtrudedGeometryY } from '../brand/dfMark3D';
import type { DfStudioMaterialSet } from './dfMaterials';

export type DfSculptureVariant = 'emblem' | 'prism-node' | 'dot-snap';

export interface DfSculptureRig {
  root: THREE.Group;
  emblemGroup: THREE.Group;
  dotMesh: THREE.Mesh | null;
  dotHomePosition: THREE.Vector3;
  glassRingMesh: THREE.Mesh;
  violetRingMesh: THREE.Mesh;
  blueNodeMesh: THREE.Mesh;
  dotCenterLocal: THREE.Vector3;
  dispose: () => void;
}

const SVG_WORLD_SCALE = 3.55 / 419;

const BODY_EXTRUDE_OPTS: THREE.ExtrudeGeometryOptions = {
  depth: 54,
  bevelEnabled: true,
  bevelThickness: 5.5,
  bevelSize: 3.6,
  bevelSegments: 5,
  curveSegments: 24,
};

const DOT_EXTRUDE_OPTS: THREE.ExtrudeGeometryOptions = {
  depth: 62,
  bevelEnabled: true,
  bevelThickness: 5.5,
  bevelSize: 3.6,
  bevelSegments: 5,
  curveSegments: 16,
};

export function buildDfSculpture(
  materials: DfStudioMaterialSet,
  variant: DfSculptureVariant = 'emblem'
): DfSculptureRig {
  const root = new THREE.Group();
  const emblemGroup = new THREE.Group();
  const markPivot = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];

  const loader = new SVGLoader();
  const svgData = loader.parse(dfMark3dRaw);

  let dotMeshRef: THREE.Mesh | null = null;

  for (const path of svgData.paths) {
    const node = (path.userData as { node?: Element } | undefined)?.node;
    const pathId = node?.getAttribute?.('id') ?? '';
    const isDot = pathId === 'df-dot';

    if (variant === 'prism-node' && !isDot) {
      // In prism-node brand showcase, spotlight the precision-beveled magenta node framed by optical facets
      continue;
    }

    const shapes = path.toShapes();
    if (shapes.length === 0) continue;

    const geom = new THREE.ExtrudeGeometry(
      shapes,
      isDot ? DOT_EXTRUDE_OPTS : BODY_EXTRUDE_OPTS
    );
    flipExtrudedGeometryY(geom, variant === 'prism-node' ? SVG_WORLD_SCALE * 2.15 : SVG_WORLD_SCALE);
    geometries.push(geom);

    const mesh = new THREE.Mesh(
      geom,
      isDot ? materials.markDotMaterial : materials.markBodyMaterial
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (isDot) {
      mesh.position.z += 0.045;
      dotMeshRef = mesh;
    }
    markPivot.add(mesh);
  }

  // Center markPivot around origin so rotation pivots symmetrically
  const markBox = new THREE.Box3().setFromObject(markPivot);
  const markCenter = new THREE.Vector3();
  markBox.getCenter(markCenter);
  markPivot.position.sub(markCenter);
  emblemGroup.add(markPivot);

  const dotHomePosition = dotMeshRef ? dotMeshRef.position.clone() : new THREE.Vector3();

  // Locate dot in emblemGroup local coordinates for focal lighting
  const dotCenterLocal = new THREE.Vector3(1.15, -0.52, 0.25);
  if (dotMeshRef) {
    const dotBox = new THREE.Box3().setFromObject(dotMeshRef);
    dotBox.getCenter(dotCenterLocal);
    dotCenterLocal.add(markPivot.position);
  }

  // 3. Secondary Optical Crystal Lens Ring (transmissive refractive frame)
  const glassRingGeo = new THREE.TorusGeometry(
    variant === 'prism-node' ? 1.48 : 2.02,
    variant === 'prism-node' ? 0.068 : 0.056,
    24,
    96
  );
  geometries.push(glassRingGeo);
  const glassRingMesh = new THREE.Mesh(glassRingGeo, materials.glassRingMaterial);
  glassRingMesh.rotation.set(0.18, -0.14, -0.20944); // aligned to DF. 12-deg forward slant
  glassRingMesh.position.z = -0.22;
  glassRingMesh.renderOrder = 2;
  emblemGroup.add(glassRingMesh);

  // 4. Calibrated Satin Violet Ring
  const violetRingGeo = new THREE.TorusGeometry(
    variant === 'prism-node' ? 1.24 : 1.72,
    0.021,
    16,
    96
  );
  geometries.push(violetRingGeo);
  const violetRingMesh = new THREE.Mesh(violetRingGeo, materials.violetRingMaterial);
  violetRingMesh.rotation.set(-0.24, 0.2, 0.14);
  violetRingMesh.position.z = -0.1;
  violetRingMesh.castShadow = false;
  emblemGroup.add(violetRingMesh);

  // 5. Tertiary Machined Cobalt Blue Calibration Node riding the violet meridian
  const blueNodeGeo = new THREE.OctahedronGeometry(variant === 'prism-node' ? 0.11 : 0.1, 0);
  geometries.push(blueNodeGeo);
  const blueNodeMesh = new THREE.Mesh(blueNodeGeo, materials.blueNodeMaterial);
  blueNodeMesh.position.set(variant === 'prism-node' ? -1.24 : -1.72, 0, -0.1);
  emblemGroup.add(blueNodeMesh);

  // Position floating sculpture comfortably above plinth
  emblemGroup.position.y = variant === 'prism-node' ? 0.14 : 0.24;
  root.add(emblemGroup);

  // 6. Grounded Matte Architectural Plinth & Chamfer Collar (matte roughness 0.84 vs satin 0.21)
  const plinthY = variant === 'prism-node' ? -1.36 : -1.52;
  const plinthRadius = variant === 'prism-node' ? 1.18 : 1.42;

  const plinthBaseGeo = new THREE.CylinderGeometry(
    plinthRadius,
    plinthRadius + 0.12,
    0.11,
    64
  );
  geometries.push(plinthBaseGeo);
  const plinthBaseMesh = new THREE.Mesh(plinthBaseGeo, materials.plinthMatteMaterial);
  plinthBaseMesh.position.y = plinthY;
  plinthBaseMesh.receiveShadow = true;
  root.add(plinthBaseMesh);

  const plinthCollarGeo = new THREE.CylinderGeometry(
    plinthRadius * 0.82,
    plinthRadius * 0.96,
    0.036,
    64
  );
  geometries.push(plinthCollarGeo);
  const plinthCollarMesh = new THREE.Mesh(plinthCollarGeo, materials.plinthTrimMaterial);
  plinthCollarMesh.position.y = plinthY + 0.074; // stacked cleanly >= 0.02 gap/step, zero Z-fighting
  plinthCollarMesh.receiveShadow = true;
  root.add(plinthCollarMesh);

  // 7. Grounded Radial Contact Shadow Disc beneath plinth
  const shadowDiscGeo = new THREE.CircleGeometry(plinthRadius * 1.65, 48);
  geometries.push(shadowDiscGeo);
  const shadowDiscMesh = new THREE.Mesh(shadowDiscGeo, materials.shadowPlaneMaterial);
  shadowDiscMesh.rotation.x = -Math.PI / 2;
  shadowDiscMesh.position.y = plinthY - 0.062; // clean offset below plinth base
  root.add(shadowDiscMesh);

  const dispose = () => {
    for (const geom of geometries) {
      geom.dispose();
    }
  };

  return {
    root,
    emblemGroup,
    dotMesh: dotMeshRef,
    dotHomePosition,
    glassRingMesh,
    violetRingMesh,
    blueNodeMesh,
    dotCenterLocal,
    dispose,
  };
}
