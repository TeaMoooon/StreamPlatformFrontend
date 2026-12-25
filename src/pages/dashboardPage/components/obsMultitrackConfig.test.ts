import {
  buildObsMultitrackConfig,
  buildObsMultitrackJson,
  defaultHeights,
  defaultObsMultitrackChoice,
  sanitizeObsMultitrackChoice,
} from './obsMultitrackConfig';

describe('obs multitrack config', () => {
  it('starts from NVIDIA, 1080p and 60 fps with three qualities', () => {
    const config = buildObsMultitrackConfig(defaultObsMultitrackChoice());

    expect(config.encoder_configurations.map((item) => [item.width, item.height, item.settings.bitrate])).toEqual([
      [1920, 1080, 6000],
      [1280, 720, 4500],
      [854, 480, 2500],
    ]);
    expect(config.encoder_configurations.every((item) => item.type === 'obs_nvenc_h264_tex')).toBe(true);
    expect(config.encoder_configurations[0].framerate).toEqual({ numerator: 60, denominator: 1 });
    expect(config.encoder_configurations[0].settings.keyint_sec).toBe(2);
    expect(config.audio_configurations.live[0].settings.bitrate).toBe(160);
  });

  it('uses 1440, 1080 and 720 when the resolution is 1440p', () => {
    const choice = { ...defaultObsMultitrackChoice(), resolution: 1440 as const, heights: defaultHeights(1440) };
    const heights = buildObsMultitrackConfig(choice).encoder_configurations.map((item) => item.height);

    expect(heights).toEqual([1440, 1080, 720]);
    expect(buildObsMultitrackConfig(choice).encoder_configurations[0].settings.bitrate).toBe(12000);
  });

  it('keeps 720p and 480p for a 720p resolution', () => {
    const choice = { ...defaultObsMultitrackChoice(), resolution: 720 as const, heights: defaultHeights(720) };

    expect(buildObsMultitrackConfig(choice).encoder_configurations.map((item) => item.height)).toEqual([720, 480]);
  });

  it('names the encoder after the video card', () => {
    const cpu = buildObsMultitrackConfig({ ...defaultObsMultitrackChoice(), encoder: 'cpu' });
    const amd = buildObsMultitrackConfig({ ...defaultObsMultitrackChoice(), encoder: 'amd' });
    const intel = buildObsMultitrackConfig({ ...defaultObsMultitrackChoice(), encoder: 'intel' });

    expect(cpu.encoder_configurations[0].type).toBe('obs_x264');
    expect(cpu.encoder_configurations[0].settings.preset).toBe('veryfast');
    expect(amd.encoder_configurations[0].type).toBe('h264_texture_amf');
    expect(intel.encoder_configurations[0].type).toBe('obs_qsv11_v2');
  });

  it('keeps a custom bitrate and leaves the stream key out of the JSON', () => {
    const choice = {
      ...defaultObsMultitrackChoice(),
      bitrateOverrides: { 1080: 5500 },
      audioBitrate: 192,
    };
    const json = buildObsMultitrackJson(choice);

    expect(json).toContain('"bitrate": 5500');
    expect(json).toContain('"bitrate": 192');
    expect(json).not.toContain('streamKey');
    expect(json).not.toContain('rtmp');
  });

  it('drops a saved quality that is taller than the resolution', () => {
    const choice = sanitizeObsMultitrackChoice({
      encoder: 'amd',
      resolution: 720,
      fps: 30,
      heights: [1440, 1080, 720, 480],
      bitrateOverrides: { 720: 99, 480: 1600 },
      audioBitrate: 900,
    });

    expect(choice.encoder).toBe('amd');
    expect(choice.fps).toBe(30);
    expect(choice.heights).toEqual([720, 480]);
    expect(choice.bitrateOverrides).toEqual({ 480: 1600 });
    expect(choice.audioBitrate).toBe(160);
  });

  it('returns the defaults for a broken save', () => {
    expect(sanitizeObsMultitrackChoice(null)).toEqual(defaultObsMultitrackChoice());
    expect(sanitizeObsMultitrackChoice({ encoder: 'av1', resolution: 2160 })).toEqual(defaultObsMultitrackChoice());
  });
});
