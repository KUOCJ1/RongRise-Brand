"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";

/* 儀表板上的「接下來 7 天」：只顯示會發生的，不重複算數字。
   資料源：public/pipeline.json（與 /pipeline 同一份） */

type Item = { date: string; channel: string; title: string; status: string; time?: string };
type Channel = { id: string; name: string; color: string };
type Pipe = { today: string; upcoming: Item[]; channels: Channel[]; backlog: { status: string }[] };

const LABEL: Record<string, string> = {
  published: "已發",
  scheduled: "已排定",
  approved: "已核准",
  planned: "計畫中",
  draft: "草稿",
  idea: "想法",
};

export default function Upcoming() {
  const [data, setData] = useState<Pipe | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetch("/pipeline.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setData)
      .catch(() => setErr(true));
  }, []);

  if (err) return null;
  if (!data) return null;

  const color = (id: string) => data.channels.find((c) => c.id === id)?.color ?? "#6B655D";
  const name = (id: string) => data.channels.find((c) => c.id === id)?.name ?? id;
  const end = addDays(data.today, 6);
  const soon = data.upcoming.filter((i) => i.date >= data.today && i.date <= end);
  const drafts = data.backlog.filter((b) => b.status === "draft").length;

  return (
    <section className="panel">
      <h3>
        <CalendarDays size={15} /> 接下來 7 天
        <Link href="/pipeline" className="pipe-more">
          看完整排程 <ArrowRight size={13} />
        </Link>
      </h3>
      {soon.length === 0 ? (
        <p className="pipe-empty">
          這 7 天還沒有排程{drafts ? `（有 ${drafts} 件草稿待排）` : ""}。
        </p>
      ) : (
        <div className="pipe-days">
          {soon.map((it, k) => (
            <div className="pipe-item" key={k}>
              <span className="pipe-day-mini">{it.date.slice(5).replace("-", "/")}</span>
              <span className="pipe-tag" style={{ background: color(it.channel) }}>
                {name(it.channel)}
              </span>
              <span className="pipe-item-title">{it.title}</span>
              <span className="badge idle" style={{ marginLeft: "auto" }}>
                {LABEL[it.status] ?? it.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
