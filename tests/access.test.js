import { describe, it, expect } from 'vitest';
import { accessFor, roadAccess, classAccess, conditionActive, parseConditional, normValue } from '../src/lib/access.js';
import { parseOsmXml, buildCity } from '../src/lib/osm.js';
import { ORIGIN } from '../src/lib/coords.js';

const R = { highway: 'residential' };
const DELIVERY = 'delivery @ (05:00-12:00)';

describe('accessFor: tag-combinaties (Groningse binnenstad)', () => {
  const cases = [
    ['gewone woonstraat', R, 'all'],
    ['tertiaire weg', { highway: 'tertiary' }, 'all'],
    ['kale busbaan (highway=busway): alleen bus', { highway: 'busway' }, 'bus'],
    ['busway met bus=designated, zonder psv/taxi: alleen bus', { highway: 'busway', bus: 'designated' }, 'bus'],
    ['busway met taxi=yes: bus + taxi', { highway: 'busway', taxi: 'yes' }, 'psv'],
    ['busway met psv=yes en motor_vehicle=no', { highway: 'busway', motor_vehicle: 'no', psv: 'yes' }, 'psv'],
    ['access=no + bus=yes: alleen bus', { ...R, access: 'no', bus: 'yes' }, 'bus'],
    ['access=no + bus=yes + taxi=yes', { ...R, access: 'no', bus: 'yes', taxi: 'yes' }, 'psv'],
    ['psv=yes maar taxi=no: alleen bus', { ...R, access: 'no', psv: 'yes', taxi: 'no' }, 'bus'],
    ['access=no + psv=yes (Gedempte Kattendiep)', { ...R, access: 'no', psv: 'yes', 'vehicle:conditional': DELIVERY }, 'psv'],
    ['vehicle=no + psv=yes met venstertijd (Herestraat-zuid)', { ...R, vehicle: 'no', psv: 'yes', 'motor_vehicle:conditional': DELIVERY }, 'psv'],
    ['access=destination', { ...R, access: 'destination' }, 'dest'],
    ['motor_vehicle=destination', { ...R, motor_vehicle: 'destination' }, 'dest'],
    ['access=customers', { highway: 'service', access: 'customers' }, 'dest'],
    ['motor_vehicle=no', { ...R, motor_vehicle: 'no' }, 'none'],
    ['motorcar=no', { ...R, motorcar: 'no' }, 'none'],
    ['access=no zonder uitzondering', { ...R, access: 'no' }, 'none'],
    ['access=private', { highway: 'service', access: 'private' }, 'none'],
    ['motor_vehicle=permit', { highway: 'service', motor_vehicle: 'permit' }, 'none'],
    ['steeg (service=alley)', { highway: 'service', service: 'alley' }, 'none'],
    ['voetgangersgebied', { highway: 'pedestrian' }, 'none'],
    ['footway / cycleway / path / steps', { highway: 'footway' }, 'none'],
    ['living_street open', { highway: 'living_street' }, 'all'],
    ['living_street met motor_vehicle=no', { highway: 'living_street', motor_vehicle: 'no' }, 'none'],
    ['taxi=yes op een gesloten weg', { ...R, vehicle: 'no', taxi: 'yes' }, 'taxi'],
    ['taxi=yes, psv=yes, vehicle=no (station)', { highway: 'service', psv: 'yes', taxi: 'yes', vehicle: 'no' }, 'psv'],
    ['Oosterstraat: vehicle=no + laden/lossen 05–12', { ...R, vehicle: 'no', 'vehicle:conditional': DELIVERY }, 'none'],
    ['Folkingestraat: motor_vehicle=no + :forward:conditional', { ...R, motor_vehicle: 'no', 'motor_vehicle:forward:conditional': DELIVERY }, 'none'],
    ['alleen een venstertijd-conditional (Herestraat): overdag dicht', { ...R, 'motor_vehicle:conditional': DELIVERY }, 'none'],
    ['taxi alleen ’s nachts (Vismarkt): ook voor taxi’s dicht', { ...R, motor_vehicle: 'no', 'taxi:conditional': 'yes @ (18:00-11:00)' }, 'none'],
    ['verlopen datum-conditional telt niet', { highway: 'busway', 'access:conditional': 'no @ (2026 May 01 - 2026 June 27)' }, 'bus'],
    ['lopende datum-conditional sluit', { ...R, 'access:conditional': 'no @ (2024 Jul 2 - 2027 Dec 31)' }, 'none'],
    ['conditional zonder tijd of datum (wet) wordt genegeerd', { ...R, 'motor_vehicle:conditional': 'no @ wet' }, 'all'],
    ['busbaan-lanes (psv:lanes) laten de rijbaan open', { highway: 'secondary', 'access:lanes': 'no||no', 'psv:lanes': 'designated||designated' }, 'all'],
    ['motorcar=yes wint van vehicle=no (specifieker)', { ...R, vehicle: 'no', motorcar: 'yes' }, 'all'],
  ];
  for (const [name, tags, want] of cases) it(`${name} → ${want}`, () => expect(accessFor(tags)).toBe(want));
});

describe('richting en hulpfuncties', () => {
  it(':forward/:backward geven per richting een waarde (Brugstraat: taxi heen, dicht terug)', () => {
    const t = { ...R, vehicle: 'no', 'taxi:forward': 'yes', 'vehicle:forward:conditional': DELIVERY };
    expect(accessFor(t, 'forward')).toBe('taxi');
    expect(accessFor(t, 'backward')).toBe('none');
    expect(roadAccess(t)).toEqual({ access: 'taxi', accessBack: 'none' });
  });
  it('alleen terug een venstertijd (Gedempte Zuiderdiep): heen open, terug dicht', () => {
    expect(roadAccess({ ...R, 'motor_vehicle:backward:conditional': DELIVERY })).toEqual({ access: 'all', accessBack: 'none' });
  });
  it('oneway=-1 wisselt de richtingen (punten worden omgedraaid)', () => {
    expect(roadAccess({ ...R, oneway: '-1', 'motor_vehicle:backward': 'no' })).toEqual({ access: 'none', accessBack: 'all' });
  });
  it('gelijke richtingen → alleen access', () => {
    expect(roadAccess(R)).toEqual({ access: 'all' });
  });
  it('classAccess per klasse', () => {
    const t = { ...R, vehicle: 'no', psv: 'yes' };
    expect(classAccess(t, 'car')).toBe('no');
    expect(classAccess(t, 'bus')).toBe('yes');
    expect(classAccess(t, 'taxi')).toBe('yes'); // psv omvat taxi's
  });
  it('parseConditional, conditionActive, normValue', () => {
    expect(parseConditional('no @ (Mo-Fr 07:00-19:00); yes @ wet')).toEqual([{ value: 'no', cond: 'Mo-Fr 07:00-19:00' }, { value: 'yes', cond: 'wet' }]);
    expect(conditionActive('05:00-12:00')).toBe(true);
    expect(conditionActive('Sa')).toBe(true);
    expect(conditionActive('2026-06-28 - 2030-12-31')).toBe(true);
    expect(conditionActive('2020 Jan 1 - 2021 Jan 1')).toBe(false);
    expect(conditionActive('wet')).toBe(false);
    expect(normValue('designated')).toBe('yes');
    expect(normValue('delivery')).toBe('no');
    expect(normValue('destination;yes')).toBe('dest');
  });
});

describe('pipeline: access op city.roads, busbanen als weg, taxistandplaatsen', () => {
  const lat = ORIGIN.lat, lon = ORIGIN.lon, d = 0.0001;
  const xml = `<osm><node id="1" lat="${lat}" lon="${lon}"/><node id="2" lat="${lat + 5 * d}" lon="${lon}"/><node id="3" lat="${lat + 5 * d}" lon="${lon + 5 * d}"/>
    <node id="4" lat="${lat + d}" lon="${lon + d}"><tag k="amenity" v="taxi"/><tag k="name" v="Hoofdstation"/></node>
    <way id="20"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/><tag k="name" v="Open"/></way>
    <way id="21"><nd ref="2"/><nd ref="3"/><tag k="highway" v="busway"/><tag k="name" v="Busbaan"/></way>
    <way id="22"><nd ref="3"/><nd ref="1"/><tag k="highway" v="residential"/><tag k="vehicle" v="no"/><tag k="taxi:forward" v="yes"/><tag k="name" v="Brug"/></way>
    <way id="23"><nd ref="1"/><nd ref="3"/><tag k="highway" v="residential"/><tag k="oneway" v="yes"/><tag k="motor_vehicle:backward" v="no"/><tag k="name" v="Een"/></way>
  </osm>`;
  const city = buildCity(parseOsmXml(xml));
  const by = (n) => city.roads.find((r) => r.name === n);
  it('elke weg krijgt access; accessBack alleen bij afwijkende tweerichtingsweg', () => {
    expect(by('Open')).toMatchObject({ group: 'road', access: 'all' });
    expect(by('Open').accessBack).toBeUndefined();
    expect(by('Busbaan')).toMatchObject({ group: 'road', kind: 'busway', access: 'bus' });
    expect(by('Brug')).toMatchObject({ access: 'taxi', accessBack: 'none' });
    expect(by('Een').accessBack).toBeUndefined(); // eenrichting: terugrichting bestaat niet
  });
  it('amenity=taxi wordt een taxi-prop', () => {
    expect(city.props.filter((p) => p.kind === 'taxi')).toEqual([expect.objectContaining({ kind: 'taxi', name: 'Hoofdstation' })]);
  });
});

import { bikeContra } from '../src/lib/access.js';
describe('bikeContra', () => {
  it('herkent fietsen tegen de eenrichting in', () => {
    expect(bikeContra({ highway: 'residential', oneway: 'yes', 'oneway:bicycle': 'no' })).toBe(true);
    expect(bikeContra({ highway: 'residential', oneway: 'yes', cycleway: 'opposite_lane' })).toBe(true);
    expect(bikeContra({ highway: 'residential', oneway: 'yes', 'cycleway:left': 'opposite_track' })).toBe(true);
    expect(bikeContra({ highway: 'residential', oneway: 'yes', 'cycleway:right:oneway': 'no' })).toBe(true);
    expect(bikeContra({ highway: 'residential', oneway: 'yes' })).toBe(false);
    expect(bikeContra({ highway: 'residential', oneway: 'yes', cycleway: 'lane' })).toBe(false);
  });
});
