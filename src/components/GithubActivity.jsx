import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiArrowUpRight, FiGitCommit, FiGithub } from "react-icons/fi";
import { useLanguage } from "../contexts/LanguageContext";
import { translations } from "../translations";
import { asset } from "../lib/asset";
import Reveal from "./Reveal";
import "../styles/GithubActivity.css";

// GitHub activity under the Experience timelines: the contribution map of the last year
// (a snapshot taken at deploy by scripts/github-snapshot.mjs), the streaks worked out
// from it, and the latest public push, fetched live (GitHub's public events API, cached
// for the session). Without the snapshot the whole block stays hidden.

const DAY_MS = 86400000;
const EVENTS_KEY = "portfolio-gh-push";
const EVENTS_TTL = 15 * 60 * 1000;

const dateAt = (start, i) => new Date(Date.parse(`${start}T00:00:00Z`) + i * DAY_MS);

const useJson = (path) => {
  const [data, setData] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch(asset(path))
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => alive && setData(json))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [path]);
  return data;
};

// { repo, at } of the latest public push, or null
const useLastPush = (user) => {
  const [push, setPush] = useState(null);
  useEffect(() => {
    if (!user) return undefined;
    try {
      const cached = JSON.parse(sessionStorage.getItem(EVENTS_KEY));
      if (cached && Date.now() - cached.saved < EVENTS_TTL) {
        setPush(cached.push);
        return undefined;
      }
    } catch {
      // no cache
    }
    const ctrl = new AbortController();
    fetch(`https://api.github.com/users/${user}/events/public?per_page=30`, {
      signal: ctrl.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((events) => {
        const last = events.find?.((e) => e.type === "PushEvent");
        const value = last ? { repo: last.repo.name.split("/")[1], at: last.created_at } : null;
        setPush(value);
        try {
          sessionStorage.setItem(EVENTS_KEY, JSON.stringify({ push: value, saved: Date.now() }));
        } catch {
          // storage blocked
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [user]);
  return push;
};

// streaks in days: the current one may end yesterday (today can still get commits)
const streaksOf = (counts) => {
  let longest = 0;
  let run = 0;
  for (const c of counts) {
    run = c > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let end = counts.length - 1;
  if (counts[end] === 0) end -= 1;
  let current = 0;
  while (end >= 0 && counts[end] > 0) {
    current += 1;
    end -= 1;
  }
  return { current, longest };
};

const relative = (iso, locale) => {
  const diff = (Date.parse(iso) - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const units = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
  }
  return rtf.format(0, "minute");
};

const GithubActivity = () => {
  const { language } = useLanguage();
  const t = translations[language].experience.github;
  const locale = translations[language].meta.htmlLang;
  const data = useJson("/data/github.json");
  const push = useLastPush(data?.user);
  const scrollRef = useRef(null);
  const [seen, setSeen] = useState(false);

  const view = useMemo(() => {
    if (!data?.counts?.length) return null;
    const fmtDay = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
    const fmtMonth = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const label = (count, date) =>
      (count === 0 ? t.none : count === 1 ? t.one : t.many).replace("{n}", count).replace("{d}", fmtDay.format(date));

    const cells = data.counts.map((count, i) => {
      const date = dateAt(data.start, i);
      return { i, week: Math.floor(i / 7), day: i % 7, level: Number(data.levels[i] ?? 0), title: label(count, date) };
    });
    // a month name over the first week that starts in it (not over the very first
    // column if the next month begins right after: the two would overlap)
    const weeks = Math.ceil(cells.length / 7);
    const months = [];
    for (let w = 0; w < weeks; w += 1) {
      const first = dateAt(data.start, w * 7);
      const prev = w > 0 ? dateAt(data.start, (w - 1) * 7) : null;
      if (prev && first.getUTCMonth() === prev.getUTCMonth()) continue;
      if (w === 0 && first.getUTCDate() > 14) continue;
      months.push({ week: w, name: fmtMonth.format(first).replace(".", "") });
    }
    return { cells, months, weeks, ...streaksOf(data.counts), updated: fmtDay.format(new Date(data.at)) };
  }, [data, locale, t]);

  // on narrow screens the map scrolls sideways: start at the most recent weeks
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [view]);

  if (!view) return null;

  const days = (n) => (n === 1 ? t.day : t.days.replace("{n}", n));
  const total = t.total.replace("{n}", data.total.toLocaleString(locale));
  const stats = [
    { id: "streak", label: t.streak, value: days(view.current) },
    { id: "longest", label: t.longest, value: days(view.longest) },
    data.publicRepos != null && { id: "repos", label: t.repos, value: data.publicRepos },
  ].filter(Boolean);

  return (
    <Reveal className="gh" index={2} onViewportEnter={() => setSeen(true)}>
      <header className="gh-head">
        <h3 className="gh-title">
          <FiGithub aria-hidden="true" /> {t.title}
        </h3>
        <a className="gh-profile" href={data.url} target="_blank" rel="noopener noreferrer">
          {t.profile} <FiArrowUpRight aria-hidden="true" />
        </a>
      </header>

      <div className="gh-stats">
        <p className="gh-total">
          <strong>{data.total.toLocaleString(locale)}</strong>
          <span>{total.replace(/^[\d.,\s]+/, "")}</span>
        </p>
        <dl className="gh-facts">
          {stats.map((s) => (
            <div key={s.id} className="gh-fact">
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="gh-map" ref={scrollRef}>
        <div
          className={`gh-grid ${seen ? "is-in" : ""}`}
          role="img"
          aria-label={total}
          style={{ "--weeks": view.weeks }}
        >
          {view.months.map((m) => (
            <span key={m.week} className="gh-month" style={{ gridColumn: m.week + 1 }} aria-hidden="true">
              {m.name}
            </span>
          ))}
          {view.cells.map((c) => (
            <span
              key={c.i}
              className={`gh-cell is-l${c.level}`}
              style={{ gridColumn: c.week + 1, gridRow: c.day + 2, "--w": c.week }}
              title={c.title}
            />
          ))}
        </div>
      </div>

      <footer className="gh-foot">
        {push ? (
          <p className="gh-push">
            <FiGitCommit aria-hidden="true" />
            <span>
              {t.lastPush}: <strong>{push.repo}</strong> · {relative(push.at, locale)}
            </span>
          </p>
        ) : (
          <p className="gh-push gh-push--muted">{t.updated.replace("{d}", view.updated)}</p>
        )}
        <p className="gh-legend" aria-hidden="true">
          {t.less}
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className={`gh-cell is-l${l}`} />
          ))}
          {t.more}
        </p>
      </footer>
    </Reveal>
  );
};

export default GithubActivity;
