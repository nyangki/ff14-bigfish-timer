"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

type FishTimer = {
  itemId: number;
  fishName: string;
  fallbackName: string;
  zone: string;
  spot: string;
  weather: string;
  activeMinutes: number;
  nextWindowStart: string;
  nextWindowEnd: string;
  isActiveNow: boolean;
};

function formatLeft(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s
    .toString()
    .padStart(2, "0")}`;
}

const PHOTOS = [
  { src: "/img_1.png", alt: "톤베리 랏라", caption: "#톤베리 #랏라" },
  { src: "/img_2.png", alt: "FF14 screenshot 2" },
  { src: "/img_3.png", alt: "FF14 screenshot 3" },
] as const;

export default function Home() {
  const [timers, setTimers] = useState<FishTimer[]>([]);
  const [now, setNow] = useState(Date.now());
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        const res = await fetch("/api/big-fish", { cache: "no-store" });
        if (!res.ok) throw new Error("failed");
        const data = (await res.json()) as { items: FishTimer[] };
        if (active) setTimers(data.items);
      } catch {
        if (active) setTimers([]);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    const refresh = setInterval(load, 60_000);
    return () => {
      active = false;
      clearInterval(refresh);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return timers;
    return timers.filter((t) =>
      `${t.fishName} ${t.fallbackName} ${t.zone} ${t.spot}`
        .toLowerCase()
        .includes(q)
    );
  }, [keyword, timers]);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-6 py-16 md:px-10">
      {/* ── 타이틀 ── */}
      <header className="mb-16">
        <p className="text-[11px] font-medium uppercase tracking-[0.35em] text-[#F0EDE5]/50">
          FF14 Big Fish Timer
        </p>
        <h1 className="mt-4 text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.1] tracking-tight text-[#F0EDE5]">
          터주 타이머
        </h1>
      </header>

      {/* ── 갤러리 ── */}
      <section className="mb-6 grid grid-cols-3 gap-3">
        {PHOTOS.map((p, idx) => (
          <figure key={p.src} className="group">
            <div className="relative aspect-[3/4] overflow-hidden rounded-sm bg-[#F0EDE5]/5">
              <Image
                src={p.src}
                alt={p.alt}
                fill
                className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
                sizes="(max-width:768px) 100vw, 33vw"
                priority={idx === 0}
              />
            </div>
          </figure>
        ))}
      </section>

      <p className="mb-20 text-sm tracking-wider text-[#F0EDE5]/50">
        {PHOTOS[0].caption}
      </p>

      {/* ── 검색 + 메타 ── */}
      <section className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F0EDE5]">타이머 목록</h2>
          <p className="mt-1 text-[13px] text-[#F0EDE5]/45">
            {new Date(now).toLocaleString("ko-KR")} · {filtered.length}건
          </p>
        </div>
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="검색"
          className="h-9 w-full rounded-sm border border-[#F0EDE5]/15 bg-transparent px-3 text-[13px] text-[#F0EDE5] outline-none placeholder:text-[#F0EDE5]/30 focus:border-[#F0EDE5]/50 md:w-56"
        />
      </section>

      {/* ── 테이블 ── */}
      {loading ? (
        <p className="py-12 text-center text-[13px] text-[#F0EDE5]/40">
          불러오는 중 ...
        </p>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-[13px] text-[#F0EDE5]/40">
          결과 없음
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#F0EDE5]/15 text-[11px] uppercase tracking-wider text-[#F0EDE5]/40">
                <th className="pb-3 pr-4 font-medium">물고기</th>
                <th className="pb-3 pr-4 font-medium">지역</th>
                <th className="pb-3 pr-4 font-medium">날씨</th>
                <th className="pb-3 pr-4 font-medium">창</th>
                <th className="pb-3 pr-4 font-medium">상태</th>
                <th className="pb-3 pr-4 text-right font-medium">남은 시간</th>
                <th className="pb-3 text-right font-medium">다음 시작</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((fish) => {
                const target = fish.isActiveNow
                  ? fish.nextWindowEnd
                  : fish.nextWindowStart;
                const remain = new Date(target).getTime() - now;

                return (
                  <tr
                    key={fish.itemId}
                    className="border-b border-[#F0EDE5]/8 transition-colors hover:bg-[#F0EDE5]/[0.03]"
                  >
                    <td className="py-3.5 pr-4 font-medium text-[#F0EDE5]">
                      {fish.fishName || fish.fallbackName}
                    </td>
                    <td className="py-3.5 pr-4 text-[#F0EDE5]/60">
                      {fish.zone}
                    </td>
                    <td className="py-3.5 pr-4 text-[#F0EDE5]/60">
                      {fish.weather}
                    </td>
                    <td className="py-3.5 pr-4 text-[#F0EDE5]/60">
                      {fish.activeMinutes}분
                    </td>
                    <td className="py-3.5 pr-4">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full ${
                            fish.isActiveNow ? "bg-[#F0EDE5]" : "bg-[#F0EDE5]/25"
                          }`}
                          style={
                            fish.isActiveNow
                              ? { animation: "pulse-dot 1.6s ease-in-out infinite" }
                              : undefined
                          }
                        />
                        <span
                          className={
                            fish.isActiveNow
                              ? "text-[#F0EDE5]"
                              : "text-[#F0EDE5]/40"
                          }
                        >
                          {fish.isActiveNow ? "입질 중" : "대기"}
                        </span>
                      </span>
                    </td>
                    <td className="py-3.5 pr-4 text-right font-mono text-[#F0EDE5]">
                      {formatLeft(remain)}
                    </td>
                    <td className="py-3.5 text-right text-[#F0EDE5]/50">
                      {new Date(fish.nextWindowStart).toLocaleString("ko-KR", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
