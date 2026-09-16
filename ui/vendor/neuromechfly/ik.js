// Drag-to-pose inverse kinematics: a finite-difference Jacobian / damped
// least-squares step over the movable DOFs on a grabbed segment's kinematic chain,
// so the grabbed point follows the cursor. Adapted from the deeperfly keypoint
// viewer's ikSolve, but running on this app's own forward kinematics (fk.js)
// instead of MuJoCo, and over our DOF names with per-DOF angle clamps.

import { segmentTransforms, mat4ApplyPoint } from "./fk.js";

// child -> parent segment map, built once from the kinematic tree.
export function parentMap(model) {
  const parent = {};
  for (const [p, c] of model.joints) parent[c] = p;
  return parent;
}

// DOF names per child segment, in joint order, memoized on the model. Works for
// either model flavor (DOFs grouped by their child body); see fk.js's jointDofMap.
function childDofMap(model) {
  if (model.__childDofs) return model.__childDofs;
  const map = {};
  for (const d of model.dofs) (map[d.child] || (map[d.child] = [])).push(d.name);
  Object.defineProperty(model, "__childDofs", { value: map, enumerable: false });
  return map;
}

// Movable DOF names from `seg` up to the root, in chain order, filtered to those
// the caller marks movable (the per-DOF "drag" checkboxes). With
// `opts.singleJoint`, stop after `seg`'s own joint so a drag rotates only the
// grabbed part (its parent and everything upstream stay fixed; the downstream
// chain still follows via FK).
export function chainDofs(model, parent, seg, isMovable, opts = {}) {
  const byChild = childDofMap(model);
  const dofs = [];
  let c = seg;
  while (c && c !== model.root) {
    for (const name of byChild[c] || []) if (isMovable(name)) dofs.push(name);
    if (opts.singleJoint) break;
    c = parent[c];
  }
  return dofs;
}

// Express a world point in segment `seg`'s local frame, given the current FK
// transforms. T[seg] is rigid (rotation + translation), so the inverse is
// R^T (P - t); the result is the constant body-local offset the IK drives.
export function worldToLocal(T, P) {
  const M = T;
  const dx = P[0] - M[3], dy = P[1] - M[7], dz = P[2] - M[11];
  return [
    M[0] * dx + M[4] * dy + M[8] * dz,
    M[1] * dx + M[5] * dy + M[9] * dz,
    M[2] * dx + M[6] * dy + M[10] * dz,
  ];
}

// Solve the symmetric 3x3 system M y = v (M is positive-definite here).
function solve3(M, v) {
  const [a, b, c] = M[0], [d, e, f] = M[1], [g, h, i] = M[2];
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  if (Math.abs(det) < 1e-12) return [0, 0, 0];
  const inv = [
    [A, -(b * i - c * h), b * f - c * e],
    [B, a * i - c * g, -(a * f - c * d)],
    [C, -(a * h - b * g), a * e - b * d],
  ];
  return [
    (inv[0][0] * v[0] + inv[0][1] * v[1] + inv[0][2] * v[2]) / det,
    (inv[1][0] * v[0] + inv[1][1] * v[1] + inv[1][2] * v[2]) / det,
    (inv[2][0] * v[0] + inv[2][1] * v[1] + inv[2][2] * v[2]) / det,
  ];
}

// One drag update: mutate `pose` (DOF name -> radians) so the grabbed point
// (`offset` in `seg`'s local frame) moves toward `target` (world xyz). `dofs` are
// the movable chain DOFs; `clampRad(name)` returns [lo, hi] (radians) or null.
// Returns true if the pose changed.
export function ikSolve(model, pose, seg, offset, target, dofs, clampRad) {
  const eps = 1e-4, lambda = 0.04, maxStep = 0.3, k = dofs.length;
  if (!k) return false;
  let moved = false;
  for (let iter = 0; iter < 4; iter++) {
    let T = segmentTransforms(model, pose);
    const cur = mat4ApplyPoint(T[seg], offset);
    const err = [target[0] - cur[0], target[1] - cur[1], target[2] - cur[2]];
    if (Math.hypot(err[0], err[1], err[2]) < 1e-4) break;

    // Finite-difference Jacobian: how the grabbed point moves per DOF.
    const J = [];
    for (let cIdx = 0; cIdx < k; cIdx++) {
      const a = dofs[cIdx], q0 = pose[a] || 0;
      pose[a] = q0 + eps;
      const pc = mat4ApplyPoint(segmentTransforms(model, pose)[seg], offset);
      pose[a] = q0;
      J.push([(pc[0] - cur[0]) / eps, (pc[1] - cur[1]) / eps, (pc[2] - cur[2]) / eps]);
    }
    // M = J Jᵀ + λI (3x3); solve M y = err; dq = Jᵀ y.
    const M = [[lambda, 0, 0], [0, lambda, 0], [0, 0, lambda]];
    for (let c = 0; c < k; c++)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[i][j] += J[c][i] * J[c][j];
    const y = solve3(M, err);
    for (let c = 0; c < k; c++) {
      let dq = J[c][0] * y[0] + J[c][1] * y[1] + J[c][2] * y[2];
      dq = Math.max(-maxStep, Math.min(maxStep, dq));
      const a = dofs[c];
      let q = (pose[a] || 0) + dq;
      const rng = clampRad(a);
      if (rng) q = Math.max(rng[0], Math.min(rng[1], q));
      if (q !== pose[a]) { pose[a] = q; moved = true; }
    }
  }
  return moved;
}
