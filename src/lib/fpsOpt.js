// ?fpsopt=0 (test): schakelt de fps-optimalisaties uit (wolken als losse vlakken, speler-auto niet samengevoegd,
// three's eigen BatchedMesh-culling, alles in de VSM-schaduwpass) voor een A/B-vergelijking in dezelfde sessie.
export function fpsOpt() {
  return typeof location === 'undefined' || new URLSearchParams(location.search).get('fpsopt') !== '0';
}
