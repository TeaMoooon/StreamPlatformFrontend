export const setVolumeStorage = (volume: number) => {
  localStorage.setItem('video-player-volume', volume.toString());
};

export const getVolumeStorage = () => {
  const saved = localStorage.getItem('video-player-volume');
  return saved ? parseFloat(saved) : 75;
};

export const setMutedStorage = (muted: boolean) => {
  localStorage.setItem('video-player-muted', muted ? '1' : '0');
};

export const getMutedStorage = () => {
  return localStorage.getItem('video-player-muted') === '1';
};

// Quality preference (Auto / height) lives in videoPlayer/qualityPreference.ts.
