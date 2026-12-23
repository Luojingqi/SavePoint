export function fullscreenShader(fragment:string, alpha=false) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha, antialias:false, depth:false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;
  const vertex = "attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}";
  for (const source of [vertex,fragment]) {
    const shader = gl.createShader(source===vertex ? gl.VERTEX_SHADER : gl.FRAGMENT_SHADER);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,"pos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  return {canvas,gl,program,dispose() {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }};
}
