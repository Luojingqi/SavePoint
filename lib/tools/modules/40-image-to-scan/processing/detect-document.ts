import { createDefaultCorners, MAX_DETECTION_EDGE } from "../constants";
import type { DetectionResult, Point } from "../types";
import {
  clamp,
  convexHull,
  distance,
  polygonArea,
  simplifyHullToQuad,
} from "./geometry";

function blurGrayscale(source: Uint8Array, width: number, height: number) {
  const radius = 2;
  const horizontal = new Uint16Array(source.length);
  const output = new Uint8Array(source.length);

  for (let y = 0; y < height; y += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += source[y * width + clamp(offset, 0, width - 1)];
    }

    for (let x = 0; x < width; x += 1) {
      horizontal[y * width + x] = Math.round(sum / (radius * 2 + 1));
      const removeX = clamp(x - radius, 0, width - 1);
      const addX = clamp(x + radius + 1, 0, width - 1);
      sum += source[y * width + addX] - source[y * width + removeX];
    }
  }

  for (let x = 0; x < width; x += 1) {
    let sum = 0;
    for (let offset = -radius; offset <= radius; offset += 1) {
      sum += horizontal[clamp(offset, 0, height - 1) * width + x];
    }

    for (let y = 0; y < height; y += 1) {
      output[y * width + x] = Math.round(sum / (radius * 2 + 1));
      const removeY = clamp(y - radius, 0, height - 1);
      const addY = clamp(y + radius + 1, 0, height - 1);
      sum +=
        horizontal[addY * width + x] - horizontal[removeY * width + x];
    }
  }

  return output;
}

function dilate(source: Uint8Array, width: number, height: number) {
  const output = new Uint8Array(source.length);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      let value = 0;

      for (let offsetY = -1; offsetY <= 1 && value === 0; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (source[index + offsetY * width + offsetX]) {
            value = 1;
            break;
          }
        }
      }

      output[index] = value;
    }
  }

  return output;
}

function getEdgeThreshold(histogram: Uint32Array) {
  const nonZeroGradients = histogram.reduce(
    (total, count, value) => total + (value === 0 ? 0 : count),
    0,
  );
  const percentileTarget = nonZeroGradients * 0.72;
  let accumulated = 0;

  for (let value = 1; value < histogram.length; value += 1) {
    accumulated += histogram[value];
    if (accumulated >= percentileTarget) return Math.max(28, value);
  }

  return 32;
}

function findLargestDocumentQuad(edges: Uint8Array, width: number, height: number) {
  const visited = new Uint8Array(edges.length);
  const queue = new Int32Array(edges.length);
  const minimumComponentSize = Math.max(80, Math.round(edges.length * 0.001));
  let bestCorners: Point[] | null = null;
  let bestArea = 0;

  for (let start = 0; start < edges.length; start += 1) {
    if (!edges[start] || visited[start]) continue;

    let head = 0;
    let tail = 0;
    let minimumX = width;
    let maximumX = 0;
    let minimumY = height;
    let maximumY = 0;
    queue[tail++] = start;
    visited[start] = 1;

    while (head < tail) {
      const index = queue[head++];
      const x = index % width;
      const y = Math.floor(index / width);
      minimumX = Math.min(minimumX, x);
      maximumX = Math.max(maximumX, x);
      minimumY = Math.min(minimumY, y);
      maximumY = Math.max(maximumY, y);

      for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
        for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
          if (offsetX === 0 && offsetY === 0) continue;
          const nextX = x + offsetX;
          const nextY = y + offsetY;
          if (nextX < 0 || nextX >= width || nextY < 0 || nextY >= height) {
            continue;
          }

          const nextIndex = nextY * width + nextX;
          if (edges[nextIndex] && !visited[nextIndex]) {
            visited[nextIndex] = 1;
            queue[tail++] = nextIndex;
          }
        }
      }
    }

    if (
      tail < minimumComponentSize ||
      maximumX - minimumX < width * 0.22 ||
      maximumY - minimumY < height * 0.22
    ) {
      continue;
    }

    const boundary: Point[] = [];
    for (let queueIndex = 0; queueIndex < tail; queueIndex += 1) {
      const index = queue[queueIndex];
      const x = index % width;
      const y = Math.floor(index / width);
      const isBoundary =
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        !edges[index - 1] ||
        !edges[index + 1] ||
        !edges[index - width] ||
        !edges[index + width];

      if (isBoundary) boundary.push({ x, y });
    }

    const quad = simplifyHullToQuad(convexHull(boundary));
    if (!quad) continue;

    const area = polygonArea(quad);
    const shortestEdge = Math.min(
      distance(quad[0], quad[1]),
      distance(quad[1], quad[2]),
      distance(quad[2], quad[3]),
      distance(quad[3], quad[0]),
    );

    if (
      area > width * height * 0.1 &&
      area > bestArea &&
      shortestEdge > Math.min(width, height) * 0.08
    ) {
      bestArea = area;
      bestCorners = quad;
    }
  }

  return bestCorners;
}

export function detectDocumentCorners(image: HTMLImageElement): DetectionResult {
  const scale = Math.min(
    1,
    MAX_DETECTION_EDGE / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(2, Math.round(image.naturalWidth * scale));
  const height = Math.max(2, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) return { corners: createDefaultCorners(), detected: false };

  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const grayscale = new Uint8Array(width * height);

  for (let index = 0; index < grayscale.length; index += 1) {
    const pixelIndex = index * 4;
    grayscale[index] = Math.round(
      pixels[pixelIndex] * 0.299 +
        pixels[pixelIndex + 1] * 0.587 +
        pixels[pixelIndex + 2] * 0.114,
    );
  }

  const blurred = blurGrayscale(grayscale, width, height);
  const gradient = new Uint8Array(width * height);
  const histogram = new Uint32Array(256);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const topLeft = blurred[index - width - 1];
      const top = blurred[index - width];
      const topRight = blurred[index - width + 1];
      const left = blurred[index - 1];
      const right = blurred[index + 1];
      const bottomLeft = blurred[index + width - 1];
      const bottom = blurred[index + width];
      const bottomRight = blurred[index + width + 1];
      const gradientX =
        -topLeft - 2 * left - bottomLeft + topRight + 2 * right + bottomRight;
      const gradientY =
        -topLeft - 2 * top - topRight + bottomLeft + 2 * bottom + bottomRight;
      const magnitude = Math.min(
        255,
        Math.round((Math.abs(gradientX) + Math.abs(gradientY)) / 4),
      );

      gradient[index] = magnitude;
      if (magnitude > 0) histogram[magnitude] += 1;
    }
  }

  const threshold = getEdgeThreshold(histogram);
  let edges = new Uint8Array(width * height);
  for (let index = 0; index < gradient.length; index += 1) {
    edges[index] = gradient[index] >= threshold ? 1 : 0;
  }
  edges = dilate(dilate(edges, width, height), width, height);

  const corners = findLargestDocumentQuad(edges, width, height);
  if (!corners) return { corners: createDefaultCorners(), detected: false };

  return {
    corners: corners.map((point) => ({
      x: clamp(point.x / Math.max(1, width - 1), 0.01, 0.99),
      y: clamp(point.y / Math.max(1, height - 1), 0.01, 0.99),
    })),
    detected: true,
  };
}
