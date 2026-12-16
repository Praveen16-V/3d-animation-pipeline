// Lighting looks for every set. stage.setPreset(name) applies sun/hemi/fog/exposure/post; the sky and sea modules read
// the same objects (sky colours, cloud amount, stars, moon, sea colours) so everything in a shot agrees.
// sun.dir points FROM the scene TOWARD the light (it is normalized by the stage).
export const PRESETS = {
  // present-day Chennai (street, High Court): Segment Zero's golden hour, warm sun, soft long shadows, painterly blue sky
  golden: {
    sky: { top: '#4C82BE', mid: '#8FB7DB', horizon: '#F3D9A8', clouds: .55, cloudColor: '#FFF1D6', cloudShade: '#C9A98A', stars: 0 },
    sun: { dir: [-.55, .32, .45], color: '#FFD49A', intensity: 3.2 },
    hemi: { sky: '#BBD3EE', ground: '#8C6B4C', intensity: 1.15 },
    fog: { color: '#E8D2AE', density: .0028 },
    sea: { deep: '#1F5A7A', shallow: '#3F8FA6', foam: '#F4EEE2', glint: '#FFE2B0' },
    exposure: 1.0, bloom: { strength: .32, radius: .5, threshold: .86 },
    grade: { warmth: .05, sat: 1.08, contrast: 1.04, vignette: .42, grain: .018 },
  },
  // 22 Sep 1914, the raid: moonlit blue night that still reads (never a black blob); fire and searchlight bloom hard
  night: {
    sky: { top: '#050B1D', mid: '#0E1F3E', horizon: '#26436A', clouds: .3, cloudColor: '#3A5684', cloudShade: '#0B1630', stars: 1 },
    moon: { dir: [.45, .42, -.62], color: '#A9C2FF', size: 1.0 },
    sun: { dir: [.55, .5, .45], color: '#A8C0FF', intensity: 1.7 },        // moonlight key, from the sea side so the shore reads (moon disc stays in the sky behind)
    hemi: { sky: '#4A68A6', ground: '#141C30', intensity: 1.1 },
    fog: { color: '#13243F', density: .0011 },
    sea: { deep: '#06142A', shallow: '#123459', foam: '#9FB4D6', glint: '#CFE0FF' },
    exposure: 1.45, bloom: { strength: .75, radius: .6, threshold: .75 },
    grade: { warmth: -.03, sat: 1.0, contrast: 1.06, vignette: .55, grain: .022 },
  },
  // Penang and the fake funnel: pink-orange dawn, low sun from the horizon
  dawn: {
    sky: { top: '#3B5C93', mid: '#C99AA6', horizon: '#FFC48A', clouds: .45, cloudColor: '#FFD2B0', cloudShade: '#8E6E8E', stars: .15 },
    sun: { dir: [.75, .12, -.35], color: '#FFB27A', intensity: 2.6 },
    hemi: { sky: '#C7A9C4', ground: '#4E3E48', intensity: .9 },
    fog: { color: '#E6B8A2', density: .0035 },
    sea: { deep: '#24476B', shallow: '#5E7E9E', foam: '#FFE6D2', glint: '#FFD0A0' },
    exposure: 1.0, bloom: { strength: .4, radius: .55, threshold: .8 },
    grade: { warmth: .07, sat: 1.06, contrast: 1.03, vignette: .45, grain: .018 },
  },
  // 9 Nov 1914, Sydney vs Emden and the island wreck: bright tropical day, light haze
  day: {
    sky: { top: '#3F7FC4', mid: '#86B6E0', horizon: '#DCEBF2', clouds: .5, cloudColor: '#FFFFFF', cloudShade: '#AFC0D2', stars: 0 },
    sun: { dir: [-.35, .75, .4], color: '#FFF1DA', intensity: 3.4 },
    hemi: { sky: '#C9E0F6', ground: '#6F7F78', intensity: 1.2 },
    fog: { color: '#D6E6EE', density: .0022 },
    sea: { deep: '#0F4E7A', shallow: '#2EA2B8', foam: '#FFFFFF', glint: '#FFF6E0' },
    exposure: 1.0, bloom: { strength: .3, radius: .5, threshold: .88 },
    grade: { warmth: .02, sat: 1.07, contrast: 1.04, vignette: .4, grain: .016 },
  },
  // the morning after the raid: people leaving Madras, warm hazy morning with a smoke-stained sky
  morning: {
    sky: { top: '#6C8FB5', mid: '#B9C3C9', horizon: '#F0D2A6', clouds: .6, cloudColor: '#F6E6CF', cloudShade: '#9E8A78', stars: 0 },
    sun: { dir: [.6, .3, .5], color: '#FFD9A6', intensity: 2.8 },
    hemi: { sky: '#C8D2DA', ground: '#7A6650', intensity: 1.05 },
    fog: { color: '#D9C6A8', density: .004 },
    sea: { deep: '#2A5570', shallow: '#56869A', foam: '#F2EADB', glint: '#FFE3B8' },
    exposure: 1.0, bloom: { strength: .3, radius: .5, threshold: .86 },
    grade: { warmth: .05, sat: 1.02, contrast: 1.03, vignette: .45, grain: .02 },
  },
};
