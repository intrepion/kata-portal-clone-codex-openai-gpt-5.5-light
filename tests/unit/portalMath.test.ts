import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { portalBasis, transformThroughPortal, type PortalPose } from '../../src/portalMath';

describe('portal traversal math', () => {
  it('moves the player from the entry portal to the paired exit portal', () => {
    const from: PortalPose = {
      side: 'blue',
      position: new THREE.Vector3(0, 1.5, -5),
      normal: new THREE.Vector3(0, 0, 1),
    };
    const to: PortalPose = {
      side: 'orange',
      position: new THREE.Vector3(4, 1.5, 5),
      normal: new THREE.Vector3(0, 0, -1),
    };

    const result = transformThroughPortal(
      new THREE.Vector3(0.25, 1.5, -4.9),
      new THREE.Vector3(0, 0, -3),
      from,
      to,
    );

    expect(result.position.x).toBeCloseTo(4.25);
    expect(result.position.z).toBeLessThan(5);
    expect(result.velocity.length()).toBeGreaterThanOrEqual(3);
  });
});

it('chooses a perpendicular up axis for vertical portal normals', () => {
  for (const direction of [-1, 1]) {
    const { right, up, forward } = portalBasis(new THREE.Vector3(0, direction, 0));
    expect([right.length(), up.length(), forward.length()]).toEqual([1, 1, 1]);
    expect(right.dot(up)).toBe(0);
    expect(right.dot(forward)).toBe(0);
    expect(up.dot(forward)).toBe(0);
  }
});
