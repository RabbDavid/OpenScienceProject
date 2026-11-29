import { sampleFormations } from './formations';
self.onmessage = ({ data: count }: MessageEvent<number>) => {
  const clouds = sampleFormations(count);
  self.postMessage(clouds, { transfer: clouds.map((cloud) => cloud.buffer) });
  self.close();
};
