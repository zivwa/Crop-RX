import { kitStagesFor, referenceTimeline } from "../lib/crop-stages";
import { cropKey } from "../lib/placement";
import { resolveMediaUrl } from "../commerce/services/api";
import { pestCrops } from "./pest-data";

const stage = (name, phase) => ({
  name,
  phase,
  id: name.toLowerCase().replaceAll(" ", "-"),
});
const commonStages = [
  stage("Seedling", "Seedling"),
  stage("Transplanting", "Seedling"),
  stage("Vegetative", "Vegetative"),
  stage("Flowering", "Flowering"),
  stage("Fruit Set", "Fruiting"),
  stage("Fruit Development", "Fruiting"),
  stage("Harvest", "Harvest"),
];
// Illustrative frontend schedules, not variety-specific agronomic calendars.
// The first two Rice ranges follow the user's requested examples.
const stageDays = {
  Groundnut: [
    [0, 10],
    [11, 25],
    [26, 40],
    [41, 55],
    [56, 75],
    [76, 100],
    [101, 120],
  ],
  Rice: [
    [0, 15],
    [16, 21],
    [22, 45],
    [46, 60],
    [61, 75],
    [76, 90],
    [91, 120],
  ],
  Wheat: [
    [0, 15],
    [16, 25],
    [26, 45],
    [46, 65],
    [66, 80],
    [81, 95],
    [96, 120],
  ],
  Cotton: [
    [0, 15],
    [16, 35],
    [36, 50],
    [51, 75],
    [76, 100],
    [101, 150],
    [151, 180],
  ],
  Tomato: [
    [0, 21],
    [22, 30],
    [31, 45],
    [46, 60],
    [61, 75],
    [76, 95],
    [96, 120],
  ],
  Sugarcane: [
    [0, 7],
    [8, 30],
    [31, 120],
    [121, 180],
    [181, 240],
    [241, 330],
    [331, 365],
  ],
  Vegetables: [
    [0, 14],
    [15, 21],
    [22, 35],
    [36, 50],
    [51, 65],
    [66, 80],
    [81, 100],
  ],
  Chilli: [
    [0, 25],
    [26, 35],
    [36, 55],
    [56, 75],
    [76, 90],
    [91, 120],
    [121, 180],
  ],
  Maize: [
    [0, 10],
    [11, 25],
    [26, 45],
    [46, 55],
    [56, 65],
    [66, 100],
    [101, 120],
  ],
};
export const kitCrops = [
  {
    ...pestCrops[0],
    name: "Rice",
    stages: [
      stage("Seedling", "Seedling"),
      stage("Early Vegetative", "Vegetative"),
      stage("Active Tillering", "Vegetative"),
      stage("Panicle Initiation", "Vegetative"),
      stage("Booting", "Vegetative"),
      stage("Flowering", "Flowering"),
      stage("Maturity", "Harvest"),
    ],
    diseases: ["rice-blast", "brown-spot"],
  },
  {
    ...pestCrops[1],
    stages: [
      stage("Seedling", "Seedling"),
      stage("Crown Root Initiation", "Seedling"),
      stage("Tillering", "Vegetative"),
      stage("Jointing", "Vegetative"),
      stage("Booting", "Vegetative"),
      stage("Flowering", "Flowering"),
      stage("Grain Filling", "Fruiting"),
    ],
  },
  {
    ...pestCrops[3],
    stages: [
      stage("Seedling", "Seedling"),
      stage("Vegetative", "Vegetative"),
      stage("Squaring", "Vegetative"),
      stage("Flowering", "Flowering"),
      stage("Boll Formation", "Fruiting"),
      stage("Boll Development", "Fruiting"),
      stage("Maturity", "Harvest"),
    ],
  },
  { ...pestCrops[5], stages: commonStages },
  {
    ...pestCrops[7],
    stages: [
      stage("Planting", "Seedling"),
      stage("Germination", "Seedling"),
      stage("Tillering", "Vegetative"),
      stage("Grand Growth", "Vegetative"),
      stage("Stem Elongation", "Vegetative"),
      stage("Ripening", "Fruiting"),
      stage("Harvest", "Harvest"),
    ],
  },
  {
    name: "Vegetables",
    image: "/storefront-assets/pests/vegetables-2.jpg",
    pests: ["aphids", "thrips", "whitefly"],
    diseases: [],
    stages: commonStages,
  },
  { ...pestCrops[4], stages: commonStages },
  {
    ...pestCrops[6],
    stages: [
      stage("Seedling", "Seedling"),
      stage("Vegetative", "Vegetative"),
      stage("Flowering", "Flowering"),
      stage("Peg Formation", "Fruiting"),
      stage("Pod Formation", "Fruiting"),
      stage("Pod Filling", "Fruiting"),
      stage("Maturity", "Harvest"),
    ],
  },
  {
    ...pestCrops[2],
    stages: [
      stage("Seedling", "Seedling"),
      stage("Early Vegetative", "Vegetative"),
      stage("Rapid Growth", "Vegetative"),
      stage("Tasseling", "Flowering"),
      stage("Silking", "Flowering"),
      stage("Grain Filling", "Fruiting"),
      stage("Maturity", "Harvest"),
    ],
  },
].map((crop) => ({
  ...crop,
  stages: crop.stages.map((s, i) => ({
    ...s,
    days: `${stageDays[crop.name][i][0]}–${stageDays[crop.name][i][1]} days`,
  })),
}));
export function linkedGuides(crop, records, selectedId) {
  const linked = crop ? records.filter(record =>
    record.cropIds?.some(id => id === crop.id || id === crop.slug)
  ) : [];
  const pests = linked.filter(record => record.kind !== "disease");
  const diseases = linked.filter(record => record.kind === "disease");
  const issue = linked.find(record => record.id === selectedId || record.slug === selectedId)
    ?? pests[0] ?? diseases[0];
  return { pests, diseases, issue, issueId: issue?.id };
}

export function managedKitCrop(record) {
  const reference = kitCrops.find((item) => cropKey(item.name) === cropKey(record.slug));
  const timeline = referenceTimeline(record.slug);
  let endDay = 0;
  const stages = kitStagesFor(record).map((item) => {
    const startDay = endDay + 1;
    endDay += item.days ?? 0;
    const phase = reference?.stages.find((s) => cropKey(s.name) === cropKey(item.name))?.phase
      ?? timeline?.find((s) => s.id === item.id)?.catalogueStage ?? item.name;
    return {
      ...item,
      phase,
      days: item.days ? `${startDay}–${endDay} days` : "",
      image: record.stages && resolveMediaUrl(item.imageUrl),
    };
  });
  return {
    ...record,
    stages,
    image: resolveMediaUrl(record.imageUrl) || reference?.image,
  };
}

export function getKitSelection(params, crops, records) {
  const requested = cropKey(params.get("crop") || "Rice");
  const crop = crops.find((item) => [item.slug, item.name].some((key) => cropKey(key) === requested)) ?? crops[0];
  const index = Math.max(0, crop?.stages.findIndex((s) => s.id === params.get("stage")) ?? 0);
  const currentStage = crop?.stages[index];
  return { crop, currentStage, index, ...linkedGuides(crop, records, params.get("issue")) };
}
