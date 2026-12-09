"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  api,
  getApiErrorMessage,
  type Event,
  type EventDay,
  type AnalyticsRow,
  type AnalyticsResult,
} from "@/lib/api-client";
import { RefreshCw, Download, Search, Clock } from "lucide-react";

type StatusFilter = "ALL" | "PRESENT" | "ABSENT";

export default function AdminAnalyticsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [eventDays, setEventDays] = useState<EventDay[]>([]);
  const [selectedDayId, setSelectedDayId] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const [analyticsResult, setAnalyticsResult] = useState<AnalyticsResult | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const loadEvents = useCallback(() => {
    setLoadingEvents(true);
    setError("");
    api.events
      .mine()
      .then((evs) => {
        setEvents(evs);
        if (evs.length > 0 && !selectedEventId) setSelectedEventId(evs[0].id);
      })
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoadingEvents(false));
  }, [selectedEventId]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (!selectedEventId) return;
    setEventDays([]);
    setSelectedDayId("");
    api.events.days
      .list(selectedEventId)
      .then((days) => setEventDays(days))
      .catch(() => setEventDays([]));
  }, [selectedEventId]);

  const fetchAnalytics = useCallback(() => {
    if (!selectedEventId) return;
    setLoadingAnalytics(true);
    setError("");
    api.admin.analytics
      .get(selectedEventId, {
        dayId: selectedDayId || undefined,
        status: statusFilter,
      })
      .then((res) => setAnalyticsResult(res))
      .catch((e) => {
        setError(getApiErrorMessage(e));
        setAnalyticsResult(null);
      })
      .finally(() => setLoadingAnalytics(false));
  }, [selectedEventId, selectedDayId, statusFilter]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const tableRows = useMemo<AnalyticsRow[]>(() => {
    if (!analyticsResult) return [];
    if (analyticsResult.type === "cumulative" || analyticsResult.type === "day") {
      return analyticsResult.rows;
    }
    return analyticsResult.days.flatMap((d) => d.rows);
  }, [analyticsResult]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tableRows;
    return tableRows.filter(
      (r) =>
        (r.name || "").toLowerCase().includes(q) ||
        (r.email || "").toLowerCase().includes(q) ||
        (r.ticketToken || "").toLowerCase().includes(q)
    );
  }, [tableRows, search]);

  const metrics = useMemo(() => {
    if (!analyticsResult) return { totalRegistered: 0, totalPresent: 0, totalAbsent: 0, turnoutRate: 0 };
    if (analyticsResult.type === "multi_day") {
      const totalRegistered = analyticsResult.days.reduce((s, d) => s + d.totalRegistered, 0);
      const totalPresent = analyticsResult.days.reduce((s, d) => s + d.totalPresent, 0);
      const totalAbsent = analyticsResult.days.reduce((s, d) => s + d.totalAbsent, 0);
      const turnoutRate = totalRegistered > 0 ? parseFloat(((totalPresent / totalRegistered) * 100).toFixed(1)) : 0;
      return { totalRegistered, totalPresent, totalAbsent, turnoutRate };
    }
    return {
      totalRegistered: analyticsResult.totalRegistered,
      totalPresent: analyticsResult.totalPresent,
      totalAbsent: analyticsResult.totalAbsent,
      turnoutRate: analyticsResult.turnoutRate,
    };
  }, [analyticsResult]);

  // Hourly check-in velocity (8 AM – 5 PM)
  const hourlyBuckets = useMemo(() => {
    const hours = [8, 9, 10, 11, 12, 13, 14, 15];
    const counts = new Map<number, number>(hours.map((h) => [h, 0]));
    for (const r of tableRows) {
      if (!r.checkedInAt) continue;
      const h = new Date(r.checkedInAt).getHours();
      if (counts.has(h)) counts.set(h, (counts.get(h) || 0) + 1);
    }
    const max = Math.max(1, ...Array.from(counts.values()));
    return hours.map((h) => ({
      label: h === 12 ? "12 PM" : h > 12 ? `${h - 12} PM` : `${h} AM`,
      count: counts.get(h) || 0,
      pct: Math.round(((counts.get(h) || 0) / max) * 100),
    }));
  }, [tableRows]);

  // Department breakdown
  const deptBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    let total = 0;
    for (const r of tableRows) {
      if (!r.checkedInAt && r.status !== "PRESENT") continue;
      const extra = r as AnalyticsRow & { customFields?: Record<string, unknown> };
      const dept = (extra.customFields?.DEPARTMENT || extra.customFields?.department || "General") as string;
      map.set(dept, (map.get(dept) || 0) + 1);
      total++;
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? Math.round((count / total) * 100) : 0,
      }));
  }, [tableRows]);

  const handleDownload = async () => {
    if (!selectedEventId) return;
    setDownloading(true);
    const selectedEvent = events.find((e) => e.id === selectedEventId);
    const slugPart = selectedEvent?.slug || selectedEventId.slice(-8);
    const dayPart = selectedDayId === "all" ? "all-days" : selectedDayId ? `day-${selectedDayId.slice(-6)}` : "master";
    const filename = `attendance-${slugPart}-${dayPart}.xlsx`;
    try {
      await api.admin.export.download(
        selectedEventId,
        { dayId: selectedDayId || undefined, status: statusFilter },
        filename
      );
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setDownloading(false);
    }
  };

  const loading = loadingEvents || loadingAnalytics;
  const selectedEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div className="space-y-6 font-[family-name:var(--font-ui)] text-[#1C1917]">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            ADMIN VIEW
          </p>
          <h1 className="mt-1 text-[30px] sm:text-[34px] font-extrabold tracking-tight leading-tight text-[#1C1917] font-[family-name:var(--font-display)]">
            Analytics<span className="text-[#C2592B]">.</span>
          </h1>
          {selectedEvent && (
            <p className="mt-0.5 text-[16px] font-bold text-[#C2592B]">
              {selectedEvent.title}
            </p>
          )}
          <p className="mt-1 text-[13px] text-[#78716C]">
            Real-time attendance analytics and CSV exports.
          </p>
        </div>

        <div className="flex flex-col items-end gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="rounded-xl border border-[#E7E2DA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1C1917] outline-none focus:border-[#C2592B] cursor-pointer"
            >
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title}
                </option>
              ))}
            </select>

            <select
              value={selectedDayId}
              onChange={(e) => setSelectedDayId(e.target.value)}
              className="rounded-xl border border-[#E7E2DA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1C1917] outline-none focus:border-[#C2592B] cursor-pointer"
            >
              <option value="">All Days (Master Summary)</option>
              {eventDays.map((d) => (
                <option key={d.id} value={d.id}>
                  Day {d.dayNumber} {d.title ? `— ${d.title}` : ""}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={fetchAnalytics}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7E2DA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#1C1917] hover:bg-[#F5F0E8] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading || !selectedEventId}
              className="inline-flex items-center gap-2 rounded-xl bg-[#141413] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? "Exporting..." : "Download CSV"}
            </button>
            <span className="text-[11px] text-[#78716C]">
              Includes full attendee details, custom fields, summary &amp; volunteer totals.
            </span>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[28px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : metrics.totalRegistered}
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            REGISTERED
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[28px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : metrics.totalPresent}
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            PRESENT
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[28px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : metrics.totalAbsent}
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            ABSENT
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[28px] font-extrabold tracking-tight text-[#C2592B]">
            {loading ? "—" : `${metrics.turnoutRate}%`}
          </p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            TURNOUT RATE
          </p>
        </div>
      </div>

      {/* 2-Column Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-5">
          <div>
            <h2 className="text-[16px] font-bold text-[#1C1917]">Check-in Velocity &amp; Hourly Turnout</h2>
            <p className="text-[12px] text-[#78716C] mt-0.5">Live hourly check-in distribution</p>
          </div>
          <div className="flex items-end justify-between gap-2 h-40 pt-4">
            {hourlyBuckets.map((b, i) => (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <div
                  className="w-full max-w-[34px] rounded-t-lg transition-all"
                  style={{
                    height: `${Math.max(10, b.pct)}%`,
                    backgroundColor: b.count > 0 ? (i % 2 === 0 ? "#EA580C" : "#C2592B") : "#F5F0E8",
                  }}
                  title={`${b.label}: ${b.count} check-ins`}
                />
                <span className="text-[10px] text-[#78716C] font-[family-name:var(--font-mono)]">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
          <div>
            <h2 className="text-[16px] font-bold text-[#1C1917]">Audience Breakdown by Department</h2>
            <p className="text-[12px] text-[#78716C] mt-0.5">Verified student check-ins</p>
          </div>
          {deptBreakdown.length === 0 ? (
            <p className="text-[13px] text-[#78716C] py-8 text-center">No check-ins recorded yet.</p>
          ) : (
            <div className="space-y-3.5">
              {deptBreakdown.map((d, idx) => (
                <div key={d.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#1C1917] truncate">{d.name}</span>
                    <span className="text-[#78716C] font-[family-name:var(--font-mono)]">
                      {d.count} ({d.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F5F0E8] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(6, d.pct)}%`,
                        backgroundColor: idx === 0 ? "#141413" : idx === 1 ? "#EA580C" : idx === 2 ? "#C2592B" : "#A8A29E",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Attendance Rate Progress Bar */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            ATTENDANCE RATE
          </span>
          <span className="text-[13px] font-bold text-[#1C1917]">{metrics.turnoutRate}%</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-[#F5F0E8] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#C2592B] transition-all"
            style={{ width: `${Math.min(100, Math.max(0, metrics.turnoutRate))}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-[#78716C] font-[family-name:var(--font-mono)]">
          <span>0%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Attendee List Card */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "PRESENT", "ABSENT"] as StatusFilter[]).map((st) => {
              const active = statusFilter === st;
              const label =
                st === "ALL"
                  ? `All (${metrics.totalRegistered})`
                  : st === "PRESENT"
                    ? `Present (${metrics.totalPresent})`
                    : `Absent (${metrics.totalAbsent})`;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${active
                      ? "bg-[#141413] text-white"
                      : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E] hover:text-[#1C1917]"
                    }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or ID..."
              className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] pl-8 pr-3 py-2 text-[12px] text-[#1C1917] placeholder:text-[#78716C] outline-none focus:border-[#C2592B]"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-[13px] text-[#78716C]">Loading attendee records...</div>
        ) : filteredRows.length === 0 ? (
          <div className="py-10 text-center text-[13px] text-[#78716C]">No attendee records match your filter.</div>
        ) : (
          <div className="divide-y divide-[#E7E2DA]">
            {filteredRows.map((row, idx) => {
              const isPresent = Boolean(row.checkedInAt || row.status === "PRESENT");
              const timeStr = row.checkedInAt
                ? new Date(row.checkedInAt).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })
                : null;
              return (
                <div
                  key={row.ticketToken || `${row.email}-${idx}`}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-[13px] font-bold flex-shrink-0 ${isPresent ? "bg-[#141413] text-white" : "bg-[#E7E5E4] text-[#57534E]"
                        }`}
                    >
                      {(row.name || "A").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-bold text-[#1C1917] truncate">{row.name}</p>
                        <span className="rounded-full bg-[#F5F0E8] px-2 py-0.5 text-[11px] font-medium text-[#57534E]">
                          {(row as AnalyticsRow & { scanCount?: number }).scanCount ?? (isPresent ? 1 : 0)} scan(s)
                        </span>
                      </div>
                      <p className="text-[12px] text-[#78716C] truncate">{row.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span className="text-[12px] text-[#78716C] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {timeStr ? `${timeStr}${row.checkedInBy ? ` · ${row.checkedInBy}` : ""}` : "Not checked in"}
                    </span>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: isPresent ? "#FFEDD5" : "#E7E5E4",
                        color: isPresent ? "#C2410C" : "#57534E",
                      }}
                    >
                      {isPresent ? "CHECKED IN" : "ABSENT"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
