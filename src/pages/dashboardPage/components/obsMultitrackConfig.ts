export type ObsEncoder = 'nvidia' | 'amd' | 'intel' | 'cpu';
export type ObsFps = 30 | 60;
export type ObsResolution = 1440 | 1080 | 720;
export type ObsHeight = 1440 | 1080 | 720 | 480;

export type ObsMultitrackChoice = {
  encoder: ObsEncoder;
  resolution: ObsResolution;
  fps: ObsFps;
  heights: ObsHeight[];
  bitrateOverrides: Partial<Record<ObsHeight, number>>;
  audioBitrate: number;
};

export const OBS_ENCODERS: { id: ObsEncoder; label: string; type: string }[] = [
  { id: 'nvidia', label: 'NVIDIA', type: 'obs_nvenc_h264_tex' },
  { id: 'amd', label: 'AMD', type: 'h264_texture_amf' },
  { id: 'intel', label: 'Intel', type: 'obs_qsv11_v2' },
  { id: 'cpu', label: 'Процессор', type: 'obs_x264' },
];

export const OBS_RESOLUTIONS: { height: ObsResolution; label: string }[] = [
  { height: 1440, label: '1440p (2560×1440)' },
  { height: 1080, label: '1080p (1920×1080)' },
  { height: 720, label: '720p (1280×720)' },
];

const HEIGHTS: ObsHeight[] = [1440, 1080, 720, 480];

const PICTURE: Record<ObsHeight, { width: number; height: number }> = {
  1440: { width: 2560, height: 1440 },
  1080: { width: 1920, height: 1080 },
  720: { width: 1280, height: 720 },
  480: { width: 854, height: 480 },
};

const VIDEO_BITRATE: Record<ObsHeight, Record<ObsFps, number>> = {
  1440: { 60: 12000, 30: 9000 },
  1080: { 60: 6000, 30: 4500 },
  720: { 60: 4500, 30: 3000 },
  480: { 60: 2500, 30: 1500 },
};

export const VIDEO_BITRATE_MIN = 400;
export const VIDEO_BITRATE_MAX = 25000;
export const AUDIO_BITRATE_MIN = 64;
export const AUDIO_BITRATE_MAX = 320;
export const DEFAULT_AUDIO_BITRATE = 160;

const STORAGE_KEY = 'obs-multitrack-config';

export const availableHeights = (resolution: ObsResolution): ObsHeight[] =>
  HEIGHTS.filter((height) => height <= resolution);

export const defaultHeights = (resolution: ObsResolution): ObsHeight[] => {
  if (resolution === 1440) return [1440, 1080, 720];
  if (resolution === 1080) return [1080, 720, 480];
  return [720, 480];
};

export const defaultObsMultitrackChoice = (): ObsMultitrackChoice => ({
  encoder: 'nvidia',
  resolution: 1080,
  fps: 60,
  heights: defaultHeights(1080),
  bitrateOverrides: {},
  audioBitrate: DEFAULT_AUDIO_BITRATE,
});

export const defaultVideoBitrate = (height: ObsHeight, fps: ObsFps) => VIDEO_BITRATE[height][fps];

export const videoBitrate = (choice: ObsMultitrackChoice, height: ObsHeight) =>
  choice.bitrateOverrides[height] ?? defaultVideoBitrate(height, choice.fps);

const isEncoder = (value: unknown): value is ObsEncoder => OBS_ENCODERS.some((item) => item.id === value);

const isResolution = (value: unknown): value is ObsResolution => value === 1440 || value === 1080 || value === 720;

const isHeight = (value: unknown): value is ObsHeight => HEIGHTS.some((height) => height === value);

const isVideoBitrate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= VIDEO_BITRATE_MIN && value <= VIDEO_BITRATE_MAX;

const isAudioBitrate = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= AUDIO_BITRATE_MIN && value <= AUDIO_BITRATE_MAX;

export const sanitizeObsMultitrackChoice = (value: unknown): ObsMultitrackChoice => {
  const base = defaultObsMultitrackChoice();
  if (!value || typeof value !== 'object') return base;

  const raw = value as Record<string, unknown>;
  const encoder = isEncoder(raw.encoder) ? raw.encoder : base.encoder;
  const resolution = isResolution(raw.resolution) ? raw.resolution : base.resolution;
  const fps: ObsFps = raw.fps === 30 || raw.fps === 60 ? raw.fps : base.fps;
  const allowed = new Set(availableHeights(resolution));
  const heights = Array.isArray(raw.heights)
    ? raw.heights.filter((height): height is ObsHeight => isHeight(height) && allowed.has(height))
    : [];

  const bitrateOverrides: Partial<Record<ObsHeight, number>> = {};
  if (raw.bitrateOverrides && typeof raw.bitrateOverrides === 'object') {
    const saved = raw.bitrateOverrides as Record<string, unknown>;
    HEIGHTS.forEach((height) => {
      const savedBitrate = saved[String(height)];
      if (isVideoBitrate(savedBitrate)) bitrateOverrides[height] = savedBitrate;
    });
  }

  return {
    encoder,
    resolution,
    fps,
    heights: heights.length > 0 ? heights : defaultHeights(resolution),
    bitrateOverrides,
    audioBitrate: isAudioBitrate(raw.audioBitrate) ? raw.audioBitrate : DEFAULT_AUDIO_BITRATE,
  };
};

export const loadObsMultitrackChoice = (): ObsMultitrackChoice => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaultObsMultitrackChoice();
    return sanitizeObsMultitrackChoice(JSON.parse(saved));
  } catch {
    return defaultObsMultitrackChoice();
  }
};

export const saveObsMultitrackChoice = (choice: ObsMultitrackChoice) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
  } catch {
    // Private mode and a full disk can reject the write. The form still works for this visit.
  }
};

export const obsConfigError = (choice: ObsMultitrackChoice): string | null => {
  const selected = choice.heights.filter((height) => height <= choice.resolution);
  if (selected.length === 0) return 'Выберите хотя бы одно качество';
  const videoOutOfRange = selected.some((height) => !isVideoBitrate(videoBitrate(choice, height)));
  if (videoOutOfRange) return `Битрейт видео: от ${VIDEO_BITRATE_MIN} до ${VIDEO_BITRATE_MAX} кбит/с`;
  if (!isAudioBitrate(choice.audioBitrate)) {
    return `Битрейт звука: от ${AUDIO_BITRATE_MIN} до ${AUDIO_BITRATE_MAX} кбит/с`;
  }
  return null;
};

const encoderSettings = (encoder: ObsEncoder, bitrate: number): Record<string, string | number> => {
  const shared = { rate_control: 'CBR', bitrate, keyint_sec: 2 };
  if (encoder === 'nvidia') return { ...shared, preset: 'p5', profile: 'high', tune: 'hq' };
  if (encoder === 'amd') return { ...shared, preset: 'balanced', profile: 'high' };
  if (encoder === 'intel') return { ...shared, target_usage: 'balanced', profile: 'high' };
  return { ...shared, preset: 'veryfast', profile: 'high', tune: 'zerolatency' };
};

export const buildObsMultitrackConfig = (choice: ObsMultitrackChoice) => {
  const encoder = OBS_ENCODERS.find((item) => item.id === choice.encoder) ?? OBS_ENCODERS[0];
  const heights = [...choice.heights].filter((height) => height <= choice.resolution).sort((a, b) => b - a);

  return {
    encoder_configurations: heights.map((height) => ({
      type: encoder.type,
      width: PICTURE[height].width,
      height: PICTURE[height].height,
      framerate: { numerator: choice.fps, denominator: 1 },
      settings: encoderSettings(choice.encoder, videoBitrate(choice, height)),
      canvas_index: 0,
    })),
    audio_configurations: {
      live: [
        {
          codec: 'ffmpeg_aac',
          track_id: 1,
          channels: 2,
          settings: { bitrate: choice.audioBitrate },
        },
      ],
    },
  };
};

export const buildObsMultitrackJson = (choice: ObsMultitrackChoice) =>
  JSON.stringify(buildObsMultitrackConfig(choice), null, 2);
