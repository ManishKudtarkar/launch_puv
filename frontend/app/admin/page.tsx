"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, getApiErrorMessage, type Event } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { useDemoStore } from "@/store/demo-store";
import { Plus, ChevronRight } from "lucide-react";

const statusBadge: Record<string, { bg: string; text: string; label: string }> = {
  PUBLISHED: { bg: "#DCFCE7", text: "#15803D", label: "Published" },
  PENDING_APPROVAL: { bg: "#FFEDD5", text: "#C2410C", label: "Pending Approval" },
  APPROVED: { bg: "#FFEDD5", text: "#C2410C", label: "Ready for Launch" },
  CHANGES_REQUESTED: { bg: "#F3E8FF", text: "#7E22CE", label: "Changes Requested" },
  COMPLETED: { bg: "#E7E5E4", text: "#44403C", label: "Completed" },
  REJECTED: { bg: "#FEE2E2", text: "#B91C1C", label: "Rejected" },
  DRAFT: { bg: "#E7E5E4", text: "#57534E", label: "Draft" },
};

export default function AdminDashboard() {
  const authUser = useAuthStore((s) => s.user);
  const demoUser = useDemoStore((s) => s.user);
  const firstName = (authUser?.fullName || demoUser?.name || "Admin").split(" ")[0];

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.events
      .mine()
      .then(setEvents)
      .catch((e) => console.error(getApiErrorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  const activeEvents = events.filter((e) => e.status === "PUBLISHED" || e.status === "APPROVED");
  const completedEvents = events.filter((e) => e.status === "COMPLETED");
  const pendingEvents = events.filter((e) => e.status === "PENDING_APPROVAL");
  const totalRegs = events.reduce((sum, e) => sum + (e.registered ?? 0), 0);
  const nextEvent = activeEvents[0] || events[0];

  return (
    <div className="space-y-6 font-[family-name:var(--font-ui)] text-[#1C1917]">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2592B] font-[family-name:var(--font-mono)]">
            EVENT ADMIN OVERVIEW
          </p>
          <h1 className="mt-1 text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-tight text-[#1C1917] font-[family-name:var(--font-display)]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-[14px] text-[#78716C]">
            Manage your hosted events, track registrations, and monitor upcoming schedules.
          </p>
        </div>

        <Link
          href="/admin/events/create"
          className="inline-flex items-center gap-2 rounded-[12px] bg-[#141413] px-4 py-2.5 text-[13px] font-semibold text-white hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" /> Create Event
        </Link>
      </div>

      {/* 4-Card KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            TOTAL EVENTS HOSTED
          </p>
          <p className="mt-2 text-[26px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : events.length}
          </p>
          <p className="mt-1 text-[12px] text-[#78716C]">
            {activeEvents.length} active · {completedEvents.length} completed
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            TOTAL REGISTRATIONS
          </p>
          <p className="mt-2 text-[26px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : totalRegs.toLocaleString()}
          </p>
          <p className="mt-1 text-[12px] font-medium text-[#C2592B]">
            Across all hosted events
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            UPCOMING EVENTS
          </p>
          <p className="mt-2 text-[26px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : activeEvents.length}
          </p>
          <p className="mt-1 text-[12px] text-[#78716C] truncate">
            {nextEvent ? `Next: ${nextEvent.title}` : "No upcoming events"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C] font-[family-name:var(--font-mono)]">
            PENDING APPROVALS
          </p>
          <p className="mt-2 text-[26px] font-extrabold tracking-tight text-[#1C1917]">
            {loading ? "—" : pendingEvents.length}
          </p>
          <p className="mt-1 text-[12px] text-[#78716C]">
            Awaiting Super Admin review
          </p>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Upcoming & Active Events */}
        <div className="lg:col-span-8 rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
              Upcoming &amp; Active Events
            </h2>
            <Link
              href="/admin/events"
              className="text-[13px] font-semibold text-[#C2592B] hover:underline"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="py-10 text-center text-[13px] text-[#78716C]">Loading your events...</div>
          ) : events.length === 0 ? (
            <div className="rounded-xl bg-[#FAF8F5] border border-[#E7E2DA] p-8 text-center space-y-2">
              <p className="text-[14px] font-semibold text-[#1C1917]">No events created yet</p>
              <p className="text-[13px] text-[#78716C]">Create your first event to start managing schedules and registrations.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.slice(0, 5).map((ev) => {
                const badge = statusBadge[ev.status || "DRAFT"] || statusBadge.DRAFT;
                const dateLabel = ev.startDate || ev.eventDate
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
                  <Link
                    key={ev.id}
                    href={`/admin/events/create?event=${ev.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-4 py-3.5 hover:bg-[#F5F0E8] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-bold text-[#1C1917] truncate">
                          {ev.title}
                        </p>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{ backgroundColor: badge.bg, color: badge.text }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[#78716C]">
                        {dateLabel}{ev.venue ? ` · ${ev.venue}` : ""}
                      </p>
                    </div>

                    <div className="text-right flex-shrink-0">
                      {ev.status === "DRAFT" ? (
                        <>
                          <p className="text-[13px] font-semibold text-[#57534E]">Registration not open</p>
                          <p className="text-[11px] text-[#78716C]">Setup in progress</p>
                        </>
                      ) : ev.status === "PENDING_APPROVAL" ? (
                        <>
                          <p className="text-[13px] font-semibold text-[#57534E]">Submitted to Super Admin</p>
                          <p className="text-[11px] text-[#78716C]">Awaiting review</p>
                        </>
                      ) : (
                        <>
                          <p className="text-[13px] font-bold text-[#1C1917]">
                            {cap ? `${regCount} / ${cap} Registered` : `${regCount} Registered`}
                          </p>
                          {fillPct !== null && (
                            <p className="text-[11px] text-[#78716C]">{fillPct}% capacity filled</p>
                          )}
                        </>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Quick Actions + Recent Activity */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-3">
            <h2 className="text-[16px] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
              Quick Actions
            </h2>
            <div className="space-y-2.5">
              <Link
                href="/admin/events/create"
                className="flex items-center justify-between rounded-xl bg-[#141413] px-4 py-3 text-[13px] font-semibold text-white hover:opacity-90 transition-opacity"
              >
                <span>+ Create New Event</span>
                <ChevronRight className="w-4 h-4 text-white/80" />
              </Link>
              <Link
                href="/admin/events"
                className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-[#F5F0E8] px-4 py-3 text-[13px] font-semibold text-[#1C1917] hover:bg-[#EDE6DA] transition-colors"
              >
                <span>Manage My Events</span>
                <ChevronRight className="w-4 h-4 text-[#78716C]" />
              </Link>
              <Link
                href="/admin/analytics"
                className="flex items-center justify-between rounded-xl border border-[#E7E2DA] bg-[#F5F0E8] px-4 py-3 text-[13px] font-semibold text-[#1C1917] hover:bg-[#EDE6DA] transition-colors"
              >
                <span>View Event Analytics</span>
                <ChevronRight className="w-4 h-4 text-[#78716C]" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-3">
            <h2 className="text-[16px] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">
              Recent Activity
            </h2>
            {events.length === 0 ? (
              <p className="text-[13px] text-[#78716C]">No recent activity yet.</p>
            ) : (
              <div className="space-y-3">
                {events.slice(0, 3).map((ev, idx) => (
                  <div key={ev.id} className="flex items-start gap-2.5">
                    <span
                      className="mt-1.5 h-2 w-2 rounded-full flex-shrink-0"
                      style={{
                        backgroundColor: idx === 0 ? "#C2592B" : idx === 1 ? "#141413" : "#A8A29E",
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#1C1917] leading-snug">
                        {ev.status === "PENDING_APPROVAL"
                          ? `${ev.title} submitted for approval`
                          : ev.status === "PUBLISHED"
                            ? `${ev.registered ?? 0} registrations for ${ev.title}`
                            : `Draft updated for ${ev.title}`}
                      </p>
                      <p className="text-[11px] text-[#78716C] mt-0.5">
                        {ev.status || "DRAFT"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
