import { describe, expect, it } from 'vitest';
import { analyze, parseArgs } from '../spikes/mapillary/spike.mjs';

describe('Mapillary-spike', () => {
  it('analyseert dekking, metadata en kwaliteit zonder tijdelijke URL in samples', () => {
    const images = [
      {
        id: '1', captured_at: Date.UTC(2024, 0, 1), is_pano: false, computed_compass_angle: 90,
        thumb_1024_url: 'https://cdn.example/temp', creator: { username: 'maker' }, sequence: 'a',
        quality_score: 0.8, source: 'https://www.mapillary.com/app/?pKey=1',
      },
      {
        id: '2', captured_at: Date.UTC(2023, 0, 1), is_pano: true, compass_angle: 180,
        thumb_2048_url: 'https://cdn.example/temp2', creator: { id: '42' }, sequence: 'b',
        quality_score: 0.4, source: 'https://www.mapillary.com/app/?pKey=2',
      },
    ];
    const summary = analyze(images, { minLon: 6.56, minLat: 53.21, maxLon: 6.57, maxLat: 53.22 });

    expect(summary.images).toBe(2);
    expect(summary.sequences).toBe(2);
    expect(summary.panoramas_percent).toBe(50);
    expect(summary.quality_score.average).toBe(0.6);
    expect(summary.metadata_completeness_percent.direction).toBe(100);
    expect(summary.newest_samples[0]).not.toHaveProperty('thumb_1024_url');
  });

  it('accepteert een eigen bbox en outputpad', () => {
    expect(parseArgs(['--bbox', '1,2,3,4', '--output', 'result.json'])).toMatchObject({
      bbox: '1,2,3,4', output: 'result.json',
    });
  });
});
