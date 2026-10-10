// Chromium-argumenten voor screenshots en smoke-tests: standaard de echte GPU (op een Mac Metal: ~60 fps i.p.v.
// ~2 fps met SwiftShader, screenshots ~4× sneller). GL=swiftshader forceert software-rendering (CI/geen GPU).
export const GPU_ARGS = process.env.GL === 'swiftshader'
  ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist'];
