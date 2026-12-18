import { describe, it, expect } from 'vitest';
import { vehiclesV2 } from '../src/lib/vehicleLook.js';
import { carBatchMaterials } from '../src/carMaterials.js';
import { spokeRimGeometry, createCarMesh } from '../src/car-mesh.js';
import { createBusGeometriesV1 } from '../src/bus-mesh-v1.js';

describe('voertuigen-uiterlijk', () => {
  it('zonder location: nieuw uiterlijk', () => expect(vehiclesV2()).toBe(true));
  it('automaterialen: clearcoat-lak, glas- en velgpatch', () => {
    const [body, detail, wheels] = carBatchMaterials();
    expect(body.clearcoat).toBe(1);
    expect(detail.customProgramCacheKey()).toBe('auto-detail-glas');
    expect(wheels.customProgramCacheKey()).toBe('auto-wielen-velg');
  });
  it('spaakvelg past binnen de band', () => {
    const { rim, dish } = spokeRimGeometry(0.33);
    rim.computeBoundingBox(); dish.computeBoundingBox();
    expect(rim.boundingBox.max.y).toBeLessThan(0.33);
    expect(rim.boundingBox.max.x).toBeLessThan(0.13);
  });
  it('auto: één mat zwarte contactschaduw onder de bodem (carPart shade)', () => {
    const { group } = createCarMesh('hatchback');
    const shade = []; group.traverse((o) => { if (o.isMesh && o.userData.carPart === 'shade') shade.push(o); });
    expect(shade.length).toBe(1);
    expect(shade[0].material.isMeshBasicMaterial).toBe(true);
  });
  it('oude bus (A/B) bouwt nog', () => expect(Object.keys(createBusGeometriesV1())).toEqual(['body', 'glass', 'livery', 'display', 'lights']));
});
