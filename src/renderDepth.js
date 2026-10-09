/**
 * Geeft decoratieve oppervlakken een vaste depth-prioriteit. Combineert met
 * layers.surfaceLayer: geometrische scheiding dichtbij, depth-bias op afstand.
 */
export function withDepthPriority(material, priority = 0) {
  if (priority > 0) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -priority;
    material.polygonOffsetUnits = -priority;
  }
  material.userData.depthPriority = priority;
  return material;
}
