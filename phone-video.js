// The top half contains the original-resolution color frame and the bottom half its matte.
// Packing both into one H.264 frame keeps alpha in sync while allowing hardware decoding.
export function connectPhoneVideo(canvas, video, onFirstFrame) {
  const context = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false });
  if (!context) throw new Error('WebGL unavailable for the phone video');
  const shaders = [
    [context.VERTEX_SHADER, `
      attribute vec2 position;
      varying vec2 uv;
      void main() {
        uv = vec2((position.x + 1.0) * 0.5, (1.0 - position.y) * 0.5);
        gl_Position = vec4(position, 0.0, 1.0);
      }`],
    [context.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D frame;
      varying vec2 uv;
      void main() {
        float y = clamp(uv.y * 0.5, 0.00024, 0.49976);
        vec3 color = texture2D(frame, vec2(uv.x, y)).rgb;
        float matte = texture2D(frame, vec2(uv.x, y + 0.5)).r;
        float alpha = smoothstep(0.018, 0.984, matte);
        gl_FragColor = vec4(color * alpha, alpha);
      }`],
  ];
  const program = context.createProgram();
  for (const [kind, source] of shaders) {
    const shader = context.createShader(kind);
    context.shaderSource(shader, source);
    context.compileShader(shader);
    context.attachShader(program, shader);
    context.deleteShader(shader);
  }
  context.linkProgram(program);
  if (!context.getProgramParameter(program, context.LINK_STATUS)) {
    context.deleteProgram(program);
    throw new Error('Could not initialize the phone video compositor');
  }
  context.useProgram(program);
  const buffer = context.createBuffer();
  context.bindBuffer(context.ARRAY_BUFFER, buffer);
  context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), context.STATIC_DRAW);
  const position = context.getAttribLocation(program, 'position');
  context.enableVertexAttribArray(position);
  context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
  const texture = context.createTexture();
  context.bindTexture(context.TEXTURE_2D, texture);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
  context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);

  const videoFrames = typeof video.requestVideoFrameCallback === 'function';
  let pending;
  let lastTime = -1;
  let presented = false;
  function draw() {
    if (video.readyState >= 2 && (videoFrames || lastTime !== video.currentTime)) {
      lastTime = video.currentTime;
      context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, video);
      context.drawArrays(context.TRIANGLE_STRIP, 0, 4);
      if (!presented) {
        presented = true;
        onFirstFrame();
      }
    }
    pending = videoFrames ? video.requestVideoFrameCallback(draw) : requestAnimationFrame(draw);
  }
  draw();
  return () => {
    if (videoFrames) video.cancelVideoFrameCallback(pending);
    else cancelAnimationFrame(pending);
    context.deleteProgram(program);
    context.deleteTexture(texture);
    context.deleteBuffer(buffer);
  };
}
