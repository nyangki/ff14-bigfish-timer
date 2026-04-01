import { NextResponse } from "next/server";

type SeedFish = {
  itemId: number;
  fallbackName: string;
  zone: string;
  spot: string;
  weather: string;
  activeMinutes: number;
  cycleMinutes: number;
  offsetMinutes: number;
};

const FISH_SEEDS: SeedFish[] = [
  {
    itemId: 3642,
    fallbackName: "마하르",
    zone: "라노시아 외지",
    spot: "상류 철갑포인트",
    weather: "맑음",
    activeMinutes: 18,
    cycleMinutes: 75,
    offsetMinutes: 8,
  },
  {
    itemId: 3645,
    fallbackName: "샤프핀",
    zone: "커르다스 중앙고지",
    spot: "용머리 전진기지 호수",
    weather: "눈",
    activeMinutes: 20,
    cycleMinutes: 90,
    offsetMinutes: 30,
  },
  {
    itemId: 3650,
    fallbackName: "헌팅소드",
    zone: "검은장막 숲",
    spot: "남부 삼림 강변",
    weather: "비",
    activeMinutes: 15,
    cycleMinutes: 70,
    offsetMinutes: 15,
  },
  {
    itemId: 3655,
    fallbackName: "심해의 눈",
    zone: "모르도나",
    spot: "은빛눈물 호수",
    weather: "흐림",
    activeMinutes: 25,
    cycleMinutes: 120,
    offsetMinutes: 48,
  },
];

function calcWindow(seed: SeedFish, nowMs: number) {
  const cycleMs = seed.cycleMinutes * 60_000;
  const activeMs = seed.activeMinutes * 60_000;
  const origin = seed.offsetMinutes * 60_000;

  const elapsed = nowMs - origin;
  const cycleIndex = Math.floor(elapsed / cycleMs);
  const currentStart = origin + cycleIndex * cycleMs;
  const currentEnd = currentStart + activeMs;

  const isActiveNow = nowMs >= currentStart && nowMs < currentEnd;
  const nextWindowStart = isActiveNow ? currentStart : currentStart + cycleMs;
  const nextWindowEnd = nextWindowStart + activeMs;

  return {
    isActiveNow,
    nextWindowStart: new Date(nextWindowStart).toISOString(),
    nextWindowEnd: new Date(nextWindowEnd).toISOString(),
  };
}

async function fetchItemName(itemId: number) {
  try {
    const res = await fetch(
      `https://v2.xivapi.com/api/sheet/Item/${itemId}?fields=Name`,
      { next: { revalidate: 600 } }
    );
    if (!res.ok) return "";
    const json = (await res.json()) as { fields?: { Name?: string } };
    return json.fields?.Name ?? "";
  } catch {
    return "";
  }
}

export async function GET() {
  const nowMs = Date.now();
  const names = await Promise.all(FISH_SEEDS.map((s) => fetchItemName(s.itemId)));

  const items = FISH_SEEDS.map((seed, idx) => {
    const window = calcWindow(seed, nowMs);

    return {
      itemId: seed.itemId,
      fishName: names[idx],
      fallbackName: seed.fallbackName,
      zone: seed.zone,
      spot: seed.spot,
      weather: seed.weather,
      activeMinutes: seed.activeMinutes,
      ...window,
    };
  }).sort(
    (a, b) => new Date(a.nextWindowStart).getTime() - new Date(b.nextWindowStart).getTime()
  );

  return NextResponse.json({ items });
}
