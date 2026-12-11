import { mediaPlaylistUrl } from './liveManifest';

const master = `#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=6500000,RESOLUTION=1920x1080
1080/main_stream.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1800000,RESOLUTION=852x480
480/main_stream.m3u8
`;

describe('mediaPlaylistUrl', () => {
  it('follows the first rendition of a multivariant playlist', () => {
    expect(mediaPlaylistUrl('https://site/hls/public/index.m3u8', master)).toBe(
      'https://site/hls/public/1080/main_stream.m3u8'
    );
  });

  it('keeps a media playlist url when there is no variant', () => {
    const media = '#EXTM3U\n#EXT-X-TARGETDURATION:2\n';
    expect(mediaPlaylistUrl('https://site/hls/public/1080/main_stream.m3u8', media)).toBe(
      'https://site/hls/public/1080/main_stream.m3u8'
    );
  });
});
