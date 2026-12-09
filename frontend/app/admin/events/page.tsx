"use client";

import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { api, getApiErrorMessage, type Event } from "@/lib/api-client";
import { Plus, Search } from "lucide-react";

type FilterStatus = "all" | "PUBLISHED" | "DRAFT" | "PENDING_APPROVAL" | "COMPLETED";

const statusBadge: Record<string, { bg: string; text: string; label: string }> = {
  PUBLISHED: { bg: "#FFEDD5", text: "#C2410C", label: "Published" },
  PENDING_APPROVAL: { bg: "#FFEDD5", text: "#C2410C", label: "Pending Approval" },
  APPROVED: { bg: "#FFEDD5", text: "#C2410C", label: "Ready for Launch" },
  CHANGES_REQUESTED: { bg: "#F3E8FF", text: "#7E22CE", label: "Changes Requested" },
  COMPLETED: { bg: "#E7E5E4", text: "#44403C", label: "Completed" },
  REJECTED: { bg: "#FEE2E2", text: "#B91C1C", label: "Rejected" },
  DRAFT: { bg: "#E7E5E4", text: "#57534E", label: "Draft" },
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    api.events
      .mine()
      .then(setEvents)
      .catch((e) => setError(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    return {
      all: events.length,
      PUBLISHED: events.filter((e) => e.status === "PUBLISHED").length,
      DRAFT: events.filter((e) => e.status === "DRAFT" || e.status === "CHANGES_REQUESTED").length,
      PENDING_APPROVAL: events.filter((e) => e.status === "PENDING_APPROVAL").length,
      COMPLETED: events.filter((e) => e.status === "COMPLETED").length,
    };
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      const matchesFilter =
        filter === "all"
          ? true
          : filter === "DRAFT"
            ? e.status === "DRAFT" || e.status === "CHANGES_REQUESTED"
            : e.status === filter;
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        (e.title || "").toLowerCase().includes(q) ||
        (e.venue || "").toLowerCase().includes(q) ||
        (e.status || "").toLowerCase().includes(q)
      );
    });
  }, [events, filter, search]);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this event? This cannot be undone.")) return;
    setActingId(id);
    try {
      await api.events.remove(id);
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setActingId(null);
    }
  };

  const handlePublish = async (id: string) => {
    setActingId(id);
    setError("");
    try {
      const updated = await api.events.publish(id);
      setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, ...updated, status: "PUBLISHED" } : e)));
    } catch (e) {
      setError(getApiErrorMessage(e));
    } finally {
      setActingId(null);
    }
  };

  const FILTERS: { label: string; value: FilterStatus; count: number }[] = [
    { label: "All", value: "all", count: counts.all },
    { label: "Published", value: "PUBLISHED", count: counts.PUBLISHED },
    { label: "Drafts", value: "DRAFT", count: counts.DRAFT },
    { label: "Pending Approval", value: "PENDING_APPROVAL", count: counts.PENDING_APPROVAL },
    { label: "Completed", value: "COMPLETED", count: counts.COMPLETED },
  ];

  return (
    <div className="space-y-6 font-[family-name:var(--font-ui)] text-[#1C1917]">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2592B] font-[family-name:var(--font-mono)]">
            EVENT MANAGEMENT
          </p>
          <h1 className="mt-1 text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-tight text-[#1C1917] font-[family-name:var(--font-display)]">
            My Events
          </h1>
          <p className="mt-1 text-[14px] text-[#78716C]">
            View, edit, and manage all events you have hosted or drafted.
          </p>
        </div>

        <Link
          href="/admin/events/create"
          className="inline-flex items-center gap-2 rounded-[12px] bg-[#141413] px-4 py-2.5 text-[13px] font-semibold text-white hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" /> Create Event
        </Link>
      </div>

      {/* Search & Filter Card */}
      <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events by title, venue, or status..."
            className="w-full rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] pl-10 pr-4 py-2.5 text-[13px] text-[#1C1917] placeholder:text-[#78716C] outline-none focus:border-[#C2592B]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setFilter(f.value)}
                className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${active
                  ? "bg-[#141413] text-white"
                  : "border border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E] hover:text-[#1C1917]"
                  }`}
              >
                {f.label} ({f.count})
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {/* Event Cards */}
      {loading ? (
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-12 text-center text-[13px] text-[#78716C]">
          Loading your events...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-12 text-center space-y-2">
          <p className="text-[15px] font-bold text-[#1C1917]">No events found</p>
          <p className="text-[13px] text-[#78716C]">
            Try adjusting your search or filter, or create a new event.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev) => {
            const badge = statusBadge[ev.status || "DRAFT"] || statusBadge.DRAFT;
            const dateLabel =
              ev.startDate || ev.eventDate
                ? new Date(ev.startDate || ev.eventDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
                : "TBD";
            const regCount = ev.registered ?? 0;
            const cap = ev.capacity;
            const fillPct = cap && cap > 0 ? Math.min(100, Math.round((regCount / cap) * 100)) : null;

            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-[#E7E2DA] bg-white p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-[16px] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
                      {ev.title}
                    </h3>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: badge.bg, color: badge.text }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="text-[13px] text-[#78716C]">
                    {dateLabel}{ev.venue ? ` · ${ev.venue}` : ""}
                  </p>

                  {ev.status === "DRAFT" || ev.status === "CHANGES_REQUESTED" ? (
                    <p className="text-[13px] text-[#57534E]">Registration not open</p>
                  ) : ev.status === "PENDING_APPROVAL" ? (
                    <p className="text-[13px] text-[#57534E]">Submitted to Super Admin</p>
                  ) : (
                    <p className="text-[13px] font-semibold text-[#1C1917]">
                      {cap ? `${regCount} / ${cap} Registered` : `${regCount} Registered`}
                      {fillPct !== null && (
                        <span className="font-normal text-[#78716C]"> ({fillPct}% capacity)</span>
                      )}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {(ev.status === "DRAFT" || ev.status === "CHANGES_REQUESTED") && (
                    <>
                      <Link
                        href={`/admin/events/create?event=${ev.id}`}
                        className="rounded-xl bg-[#141413] px-4 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
                      >
                        Continue Setup
                      </Link>
                      <button
                        type="button"
                        disabled={actingId === ev.id}
                        onClick={() => handleDelete(ev.id)}
                        className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-[12px] font-semibold text-[#C2592B] hover:bg-[#F5F0E8] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Delete Draft
                      </button>
                    </>
                  )}

                  {ev.status === "PENDING_APPROVAL" && (
                    <>
                      <Link
                        href={`/admin/events/${ev.id}`}
                        className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-[12px] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors"
                      >
                        View Submission
                      </Link>
                      <Link
                        href={`/admin/events/create?event=${ev.id}`}
                        className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-[12px] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors"
                      >
                        Edit
                      </Link>
                    </>
                  )}

                  {ev.status === "APPROVED" && (
                    <>
                      <button
                        type="button"
                        disabled={actingId === ev.id}
                        onClick={() => handlePublish(ev.id)}
                        className="rounded-xl bg-[#C2592B] px-4 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                      >
                        {actingId === ev.id ? "Publishing..." : "Publish Event"}
                      </button>
                      <Link
                        href={`/admin/events/create?event=${ev.id}`}
                        className="rounded-xl bg-[#141413] px-4 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
                      >
                        Edit Event
                      </Link>
                      <Link
                        href={`/events/${ev.slug || ev.id}`}
                        className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-[12px] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors"
                      >
                        View Public Page
                      </Link>
                    </>
                  )}

                  {ev.status === "PUBLISHED" && (
                    <>
                      <Link
                        href={`/admin/events/create?event=${ev.id}`}
                        className="rounded-xl bg-[#141413] px-4 py-2 text-[12px] font-semibold text-white hover:opacity-90 transition-opacity"
                      >
                        Edit
                      </Link>
                    </>
                  )}

                  {ev.status === "COMPLETED" && (
                    <Link
                      href={`/admin/events/${ev.id}`}
                      className="rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-2 text-[12px] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors"
                    >
                      View Report
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
