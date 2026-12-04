"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileClock,
  Info,
} from "lucide-react";
import { Kpi, PageHeader } from "../components/ui";

/* 發布排程（往後 28 天）
   資料源：public/pipeline.json（scripts/content_pipeline.py 產生）
   計畫的真相來源是 content-engine/pipeline/plan.json，這一頁只負責顯示與對帳。
*/

type Item = {
  date: string;
  channel: string;
  title: string;
  slug: string;
  status: string;
  time?: string;
  source?: string;
};
type Week = { label: string; start: string; end: string; is_current: boolean };
type Channel = {
  id: string;
  name: string;
  color: string;
  weekly_target: number;
  next14: number;
  weeks: { label: string; count: number; target: number }[];
  gap: boolean;
  policy?: { max_per_day?: number; min_gap_hours?: number };
};
type Alert = { level: "red" | "amber" | "info"; channel?: string | null; msg: string };
type Backlog = { channel: string; title: string; slug: string; status: string; note?: string };
type Pipeline = {
  generated_at: string;
  today: string;
  horizon: { start: string; end: string; days: number };
  channels: Channel[];
  weeks: Week[];
  days: { date: string; weekday: string; items: Item[] }[];
  alerts: Alert[];
  backlog: Backlog[];
  upcoming: Item[];
};

const STATUS_LABEL: Record<string, string> = {
  published: "已發",
  scheduled: "已排定",
  approved: "已核准",
  planned: "計畫中",
  draft: "草稿",
  idea: "想法",
};
const STATUS_CLS: Record<string, string> = {
  published: "idle",
  scheduled: "ok",
  approved: "ok",
  planned: "idle",
  draft: "warn",
  idea: "idle",
};

export default function PipelinePage() {
  const [data, setData] = useState<Pipeline | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/pipeline.json", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then(setData)
      .catch((e) => setErr(`讀不到排程資料（${e.message}）`));
  }, []);

  if (err) return <div className="error-box">{err}</div>;
  if (!data) return <div className="panel">載入中…</div>;

  const chName = (id: string) => data.channels.find((c) => c.id === id)?.name ?? id;
  const chColor = (id: string) => data.channels.find((c) => c.id === id)?.color ?? "#6B655D";
  const target28 = (c: Channel) => Math.max(1, Math.round((c.weekly_target || 0) * 4));
  const done28 = (c: Channel) => (c.weeks || []).reduce((n, w) => n + w.count, 0);

  const next7 = data.upcoming.filter((i) => i.date >= data.today && i.date <= addDays(data.today, 6));
  const scheduled = data.upcoming.filter((i) => i.status === "scheduled").length;
  const drafts = data.backlog.filter((b) => b.status === "draft").length;
  const warns = data.alerts.filter((a) => a.level !== "info").length;

  return (
    <div>
      <PageHeader
        title="發布排程"
        sub={`未來 ${data.horizon.days} 天（${data.horizon.start} → ${data.horizon.end}）各頻道的排程、缺口與撞期檢查。資料更新 ${data.generated_at}`}
      />

      <div className={`panel issues ${warns === 0 ? "ok" : ""}`}>
        {warns === 0 ? (
          <div className="issue-line">
            <CheckCircle2 size={16} /> 沒有撞期或缺口，排程照目前的節奏走。
          </div>
        ) : (
          <>
            <h3>需要注意</h3>
            {data.alerts.map((a, k) => (
              <div key={k} className={`issue-line ${a.level === "red" ? "bad" : a.level === "amber" ? "warn" : "info"}`}>
                {a.level === "info" ? <Info size={16} /> : <AlertTriangle size={16} />}
                <span>{a.msg}</span>
              </div>
            ))}
          </>
        )}
      </div>

      <div className="grid">
        <Kpi
          label="未來 7 天"
          icon={<CalendarDays size={14} />}
          value={String(next7.length)}
          unit="件"
          tone="neutral"
          hint={next7.length ? next7.slice(0, 2).map((i) => `${i.date.slice(5)} ${chName(i.channel)}`).join("、") : "這週還沒有排程"}
        />
        <Kpi
          label="已排定待發"
          icon={<Clock size={14} />}
          value={String(scheduled)}
          unit="件"
          tone={scheduled ? "ok" : "neutral"}
          hint="時間到會自動發出去的（含批次佇列）"
        />
        <Kpi
          label="待審草稿"
          icon={<FileClock size={14} />}
          value={String(drafts)}
          unit="件"
          tone={drafts ? "warn" : "ok"}
          hint={drafts ? "還沒排日期" : "沒有堆積"}
        />
      </div>

      <section className="panel">
        <h3>各頻道 ｜ 四週目標</h3>
        <div className="pipe-chans">
          {data.channels.map((c) => {
            const t = target28(c);
            const d = done28(c);
            const left = Math.max(0, t - d);
            const badge = d === 0 ? "bad" : left > 0 ? "warn" : "ok";
            const badgeText = d === 0 ? "無排程" : left > 0 ? `缺 ${left} 篇` : "達標";
            return (
              <div key={c.id} className="pipe-chan">
                <div className="pipe-chan-top">
                  <span className="pipe-dot" style={{ background: c.color }} />
                  <span className="pipe-name">{c.name}</span>
                  <span className={`badge ${badge}`}>{badgeText}</span>
                </div>
                <div className="pipe-chan-num">
                  {d}
                  <small> / {t} 篇</small>
                </div>
                <div className="pipe-bars">
                  {c.weeks.map((w, k) => {
                    const max = Math.max(1, ...c.weeks.map((x) => x.count), c.weekly_target || 1);
                    return (
                      <i
                        key={k}
                        title={`${w.label}：${w.count} 篇`}
                        style={{
                          height: w.count ? `${Math.max(6, Math.round((w.count / max) * 22))}px` : "3px",
                          background: w.count ? c.color : "#DDE4EE",
                        }}
                      />
                    );
                  })}
                </div>
                <div className="pipe-weeks">
                  {c.weeks.map((w, k) => (
                    <span key={k}>{w.label.split("–")[0]}</span>
                  ))}
                </div>
                <div className="pipe-chan-foot">
                  {c.weekly_target >= 1 ? `每週 ${c.weekly_target} 篇` : `每兩週 ${Math.round(c.weekly_target * 2)} 篇`}
                  {c.policy?.max_per_day ? `・每日上限 ${c.policy.max_per_day}` : ""}
                  {c.policy?.min_gap_hours ? `・間隔 ${c.policy.min_gap_hours}h` : ""}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {data.weeks.map((w) => {
        const days = data.days.filter((d) => d.date >= w.start && d.date <= w.end);
        const count = days.reduce((n, d) => n + d.items.length, 0);
        const active = days.filter((d) => d.items.length);
        return (
          <section className="panel" key={w.start}>
            <h3>
              <CalendarDays size={15} />
              {w.label}
              <span className="pipe-count">
                {w.is_current ? "本週" : ""} {count} 件
              </span>
            </h3>
            {active.length === 0 ? (
              <p className="pipe-empty">這一週還沒有任何排程。</p>
            ) : (
              <div className="pipe-days">
                {active.map((d) => (
                  <div className={`pipe-day ${d.date === data.today ? "today" : ""}`} key={d.date}>
                    <div className="pipe-day-date">
                      <b>{d.date.slice(5).replace("-", "/")}</b>
                      <span>週{d.weekday}</span>
                    </div>
                    <div className="pipe-day-items">
                      {d.items.map((it, k) => (
                        <div className="pipe-item" key={k}>
                          <span className="pipe-tag" style={{ background: chColor(it.channel) }}>
                            {chName(it.channel)}
                          </span>
                          <span className="pipe-item-title">{it.title}</span>
                          <span className={`badge ${STATUS_CLS[it.status] ?? "idle"}`}>
                            {STATUS_LABEL[it.status] ?? it.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      <section className="panel">
        <h3>佇列 ｜ 還沒排日期的</h3>
        {data.backlog.length === 0 ? (
          <p className="pipe-empty">沒有待排項目。</p>
        ) : (
          <div className="pipe-backlog">
            {data.backlog.map((b, k) => (
              <div className="pipe-bl" key={k}>
                <div>
                  <span className="pipe-dot" style={{ background: chColor(b.channel) }} /> {b.title}
                  <span className={`badge ${STATUS_CLS[b.status] ?? "idle"}`} style={{ marginLeft: 8 }}>
                    {STATUS_LABEL[b.status] ?? b.status}
                  </span>
                </div>
                <p>
                  {chName(b.channel)}
                  {b.note ? `　·　${b.note}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
