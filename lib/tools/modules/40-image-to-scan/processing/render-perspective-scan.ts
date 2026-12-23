import type { Point, ScanMode } from "../types";
import { getHomography } from "./geometry";
import { SCAN_FRAGMENT_SHADER, SCAN_VERTEX_SHADER } from "./shaders";

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("浏览器无法创建图像处理程序。");

  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "着色器编译失败。";
    gl.deleteShader(shader);
    throw new Error(message);
  }

  return shader;
}

function createTextureSource(image: HTMLImageElement, maximumTextureSize: number) {
  const scale = Math.min(
    1,
    maximumTextureSize / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));

  if (scale === 1) {
    return { source: image as TexImageSource, width, height, scale };
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("浏览器无法缩放超大原图。");
  context.drawImage(image, 0, 0, width, height);

  return { source: canvas as TexImageSource, width, height, scale };
}

function createProgram(gl: WebGLRenderingContext) {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, SCAN_VERTEX_SHADER);
  let fragmentShader: WebGLShader;

  try {
    fragmentShader = compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      SCAN_FRAGMENT_SHADER,
    );
  } catch (error) {
    gl.deleteShader(vertexShader);
    throw error;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error("浏览器无法创建图像处理程序。");
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) || "图像处理程序链接失败。";
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    throw new Error(message);
  }

  return { program, vertexShader, fragmentShader };
}

function configureGeometry(gl: WebGLRenderingContext, program: WebGLProgram) {
  const vertices = new Float32Array([
    -1, 1, 0, 0,
    1, 1, 1, 0,
    -1, -1, 0, 1,
    -1, -1, 0, 1,
    1, 1, 1, 0,
    1, -1, 1, 1,
  ]);
  const buffer = gl.createBuffer();
  if (!buffer) throw new Error("浏览器无法创建几何缓冲区。");
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

  const positionLocation = gl.getAttribLocation(program, "a_position");
  const destinationLocation = gl.getAttribLocation(program, "a_destinationUv");
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(destinationLocation);
  gl.vertexAttribPointer(destinationLocation, 2, gl.FLOAT, false, 16, 8);
  return buffer;
}

function configureTexture(
  gl: WebGLRenderingContext,
  source: TexImageSource,
) {
  const texture = gl.createTexture();
  if (!texture) throw new Error("浏览器无法创建图像纹理。");
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    source,
  );

  if (gl.getError() !== gl.NO_ERROR) {
    gl.deleteTexture(texture);
    throw new Error("原图超出当前设备可处理的纹理规格。");
  }

  return texture;
}

function configureUniforms(
  gl: WebGLRenderingContext,
  program: WebGLProgram,
  sourceCorners: Point[],
  outputWidth: number,
  outputHeight: number,
  textureWidth: number,
  textureHeight: number,
  textureScale: number,
  mode: ScanMode,
  enhancement: number,
) {
  const destinationCorners = [
    { x: 0, y: 0 },
    { x: outputWidth - 1, y: 0 },
    { x: outputWidth - 1, y: outputHeight - 1 },
    { x: 0, y: outputHeight - 1 },
  ];
  const homography = getHomography(
    destinationCorners,
    sourceCorners.map((point) => ({
      x: point.x * textureScale,
      y: point.y * textureScale,
    })),
  );
  const columnMajorHomography = new Float32Array([
    homography[0], homography[3], homography[6],
    homography[1], homography[4], homography[7],
    homography[2], homography[5], homography[8],
  ]);

  gl.uniformMatrix3fv(
    gl.getUniformLocation(program, "u_homography"),
    false,
    columnMajorHomography,
  );
  gl.uniform2f(
    gl.getUniformLocation(program, "u_outputSize"),
    outputWidth,
    outputHeight,
  );
  gl.uniform2f(
    gl.getUniformLocation(program, "u_sourceSize"),
    textureWidth,
    textureHeight,
  );
  gl.uniform2f(
    gl.getUniformLocation(program, "u_texel"),
    1 / textureWidth,
    1 / textureHeight,
  );
  gl.uniform1f(gl.getUniformLocation(program, "u_enhancement"), enhancement);
  gl.uniform1i(
    gl.getUniformLocation(program, "u_mode"),
    mode === "color" ? 0 : mode === "grayscale" ? 1 : 2,
  );
}

function canvasToPng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error("浏览器无法导出 PNG 图片。"));
    }, "image/png");
  });
}

export async function renderPerspectiveScan(
  image: HTMLImageElement,
  sourceCorners: Point[],
  outputWidth: number,
  outputHeight: number,
  mode: ScanMode,
  enhancement: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) {
    throw new Error("当前浏览器未提供 WebGL，无法生成透视校正结果。");
  }

  const textureSource = createTextureSource(
    image,
    gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
  );
  const { program, vertexShader, fragmentShader } = createProgram(gl);
  let buffer: WebGLBuffer | null = null;
  let texture: WebGLTexture | null = null;

  try {
    gl.useProgram(program);
    buffer = configureGeometry(gl, program);
    texture = configureTexture(gl, textureSource.source);

    configureUniforms(
      gl,
      program,
      sourceCorners,
      outputWidth,
      outputHeight,
      textureSource.width,
      textureSource.height,
      textureSource.scale,
      mode,
      enhancement,
    );
    gl.viewport(0, 0, outputWidth, outputHeight);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.finish();
    return await canvasToPng(canvas);
  } finally {
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
  }
}
