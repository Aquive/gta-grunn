import { describe, expect, it } from 'vitest';
import { pickVideoType, videoExt, videoName, fmtRec, videoBitrate, VIDEO_TYPES } from '../src/lib/videoRec.js';

describe('video-opname', () => {
  it('kiest mp4 als dat kan, anders webm, anders browserkeuze', () => {
    expect(pickVideoType(() => true)).toBe(VIDEO_TYPES[0]);
    expect(pickVideoType((t) => t.startsWith('video/webm'))).toBe('video/webm;codecs=vp9,opus');
    expect(pickVideoType(() => false)).toBe('');
    expect(pickVideoType(() => { throw new Error('x'); })).toBe('');
  });
  it('extensie en bestandsnaam', () => {
    expect(videoExt('video/mp4;codecs=avc1')).toBe('mp4');
    expect(videoExt('video/webm')).toBe('webm');
    expect(videoName(new Date(2026, 11, 20, 13, 7), 'video/mp4')).toBe('gta-grunn-2026-12-20-1307.mp4');
  });
  it('klokje en bitrate', () => {
    expect(fmtRec(0)).toBe('0:00'); expect(fmtRec(65.9)).toBe('1:05');
    expect(videoBitrate(100, 100)).toBe(2.5e6); expect(videoBitrate(3840, 2160)).toBe(8e6);
  });
});

import { encodeSize, isKeyFrame, avcLevel, avcCodecs } from '../src/lib/videoRec.js';
describe('H.264-codering', () => {
  it('even maten, hooguit 1920 breed', () => {
    expect(encodeSize(1281, 721)).toEqual({ width: 1280, height: 720 });
    expect(encodeSize(3840, 2160)).toEqual({ width: 1920, height: 1080 });
    expect(encodeSize(2880, 1800)).toEqual({ width: 1728, height: 1080 }); // MacBook retina 16:10
    expect(encodeSize(2560, 1599)).toEqual({ width: 1728, height: 1080 });
  });
  it('sleutelbeeld om de 2 s', () => {
    expect([0, 59, 60, 120].map((n) => isKeyFrame(n))).toEqual([true, false, true, true]);
  });
});

describe('H.264-niveau', () => {
  it('1080p past in 4.0, groter krijgt 5.1', () => {
    expect(avcLevel(1920, 1080)).toBe('28'); expect(avcLevel(1728, 1080)).toBe('28');
    expect(avcLevel(1920, 1200)).toBe('33');
    expect(avcCodecs(1280, 720)[0]).toBe('avc1.640028');
  });
});
