import { MAX_OUTPUT_EDGE } from "../constants";
import type { Point, ScanOutputDimensions } from "../types";

export function clamp(value: number, minimum = 0, maximum = 1) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function distance(first: Point, second: Point) {
  return Math.hypot(second.x - first.x, second.y - first.y);
}

export function polygonArea(points: Point[]) {
  let sum = 0;

  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    sum += current.x * next.y - next.x * current.y;
  }

  return Math.abs(sum) / 2;
}

function cross(origin: Point, first: Point, second: Point) {
  return (
    (first.x - origin.x) * (second.y - origin.y) -
    (first.y - origin.y) * (second.x - origin.x)
  );
}

function orderCorners(points: Point[]) {
  const center = points.reduce(
    (result, point) => ({
      x: result.x + point.x / points.length,
      y: result.y + point.y / points.length,
    }),
    { x: 0, y: 0 },
  );
  const sorted = [...points].sort(
    (first, second) =>
      Math.atan2(first.y - center.y, first.x - center.x) -
      Math.atan2(second.y - center.y, second.x - center.x),
  );
  const startIndex = sorted.reduce(
    (bestIndex, point, index) =>
      point.x + point.y < sorted[bestIndex].x + sorted[bestIndex].y
        ? index
        : bestIndex,
    0,
  );

  return [...sorted.slice(startIndex), ...sorted.slice(0, startIndex)];
}

export function convexHull(points: Point[]) {
  const sorted = [...points].sort(
    (first, second) => first.x - second.x || first.y - second.y,
  );

  if (sorted.length <= 3) return sorted;

  const lower: Point[] = [];
  for (const point of sorted) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0
    ) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: Point[] = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0
    ) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

export function simplifyHullToQuad(hull: Point[]) {
  if (hull.length < 4) return null;

  const sampled =
    hull.length > 96
      ? Array.from({ length: 96 }, (_, index) =>
          hull[Math.floor((index * hull.length) / 96)],
        )
      : [...hull];

  while (sampled.length > 4) {
    let smallestContribution = Number.POSITIVE_INFINITY;
    let removeIndex = 0;

    for (let index = 0; index < sampled.length; index += 1) {
      const previous = sampled[(index - 1 + sampled.length) % sampled.length];
      const current = sampled[index];
      const next = sampled[(index + 1) % sampled.length];
      const contribution = Math.abs(cross(previous, current, next));

      if (contribution < smallestContribution) {
        smallestContribution = contribution;
        removeIndex = index;
      }
    }

    sampled.splice(removeIndex, 1);
  }

  return orderCorners(sampled);
}

function orientation(first: Point, second: Point, third: Point) {
  return Math.sign(cross(first, second, third));
}

function segmentsIntersect(
  firstStart: Point,
  firstEnd: Point,
  secondStart: Point,
  secondEnd: Point,
) {
  return (
    orientation(firstStart, firstEnd, secondStart) !==
      orientation(firstStart, firstEnd, secondEnd) &&
    orientation(secondStart, secondEnd, firstStart) !==
      orientation(secondStart, secondEnd, firstEnd)
  );
}

export function isValidQuad(corners: Point[]) {
  return (
    polygonArea(corners) > 0.005 &&
    !segmentsIntersect(corners[0], corners[1], corners[2], corners[3]) &&
    !segmentsIntersect(corners[1], corners[2], corners[3], corners[0])
  );
}

function solveLinearSystem(matrix: number[][]) {
  const size = matrix.length;

  for (let column = 0; column < size; column += 1) {
    let pivot = column;
    for (let row = column + 1; row < size; row += 1) {
      if (Math.abs(matrix[row][column]) > Math.abs(matrix[pivot][column])) {
        pivot = row;
      }
    }

    if (Math.abs(matrix[pivot][column]) < 1e-10) {
      throw new Error("无法计算透视关系，请重新调整四个角点。");
    }

    [matrix[column], matrix[pivot]] = [matrix[pivot], matrix[column]];
    const divisor = matrix[column][column];
    for (let index = column; index <= size; index += 1) {
      matrix[column][index] /= divisor;
    }

    for (let row = 0; row < size; row += 1) {
      if (row === column) continue;
      const factor = matrix[row][column];
      for (let index = column; index <= size; index += 1) {
        matrix[row][index] -= factor * matrix[column][index];
      }
    }
  }

  return matrix.map((row) => row[size]);
}

export function getHomography(destination: Point[], source: Point[]) {
  const system: number[][] = [];

  for (let index = 0; index < 4; index += 1) {
    const { x, y } = destination[index];
    const { x: sourceX, y: sourceY } = source[index];
    system.push([x, y, 1, 0, 0, 0, -sourceX * x, -sourceX * y, sourceX]);
    system.push([0, 0, 0, x, y, 1, -sourceY * x, -sourceY * y, sourceY]);
  }

  return [...solveLinearSystem(system), 1];
}

export function getOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  corners: Point[],
): ScanOutputDimensions {
  const pixels = corners.map((point) => ({
    x: point.x * (sourceWidth - 1),
    y: point.y * (sourceHeight - 1),
  }));
  const width = Math.max(
    distance(pixels[0], pixels[1]),
    distance(pixels[3], pixels[2]),
  );
  const height = Math.max(
    distance(pixels[0], pixels[3]),
    distance(pixels[1], pixels[2]),
  );
  const scale = Math.min(1, MAX_OUTPUT_EDGE / Math.max(width, height));

  return {
    sourceCorners: pixels,
    width: Math.max(64, Math.round(width * scale)),
    height: Math.max(64, Math.round(height * scale)),
  };
}
