// Save the pose models into the project once, so that the game runs without wifi.
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';

const DIR = 'public/mediapipe/models';
mkdirSync(DIR, { recursive: true });

for (const name of ['full', 'lite']) {
  const file = `pose_landmarker_${name}.task`;
  if (existsSync(`${DIR}/${file}`)) continue;
  try {
    const res = await fetch(
      `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${name}/float16/1/${file}`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    // written aside first, so that a broken download is never mistaken for the model
    writeFileSync(`${DIR}/${file}.part`, Buffer.from(await res.arrayBuffer()));
    renameSync(`${DIR}/${file}.part`, `${DIR}/${file}`);
    console.log(`Saved ${file} for playing without wifi.`);
  } catch (e) {
    console.warn(`Could not fetch ${file} (${e.message}). Run this again with internet before playing offline.`);
  }
}
