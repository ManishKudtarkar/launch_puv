"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Ticket,
  Share2,
  ShieldCheck,
  ExternalLink,
  Check,
} from "lucide-react";
import type { Event, AgendaItem, Speaker, Sponsor } from "@/lib/api-client";

export interface PUVerseClassicTemplateProps {
  event: Event;
  agenda: AgendaItem[];
  speakers: Speaker[];
  sponsors: Sponsor[];
  isPreview?: boolean;
  isRegistrationClosed?: boolean;
  isRegistrationFull?: boolean;
  registrationButtonLabel?: string;
  onRegisterClick?: () => void;
  onShareClick?: () => void;
  backHref?: string;
  backLabel?: string;
  registrationFieldCount?: number;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatShortMonthDay(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatTime12h(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (!isNaN(d.getTime())) {
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  }
  const timePart = iso.includes("T") ? iso.slice(11, 16) : iso;
  const [hhStr, mmStr] = timePart.split(":");
  const hh = Number(hhStr);
  if (isNaN(hh)) return "";
  const ampm = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${mmStr || "00"} ${ampm}`;
}

function formatDeadline(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}

function sessionBadgeStyle(sessionType?: string): { bg: string; text: string } {
  const t = (sessionType || "").toUpperCase();
  if (t.includes("HANDS-ON") || t.includes("LAB") || t.includes("BOOTCAMP")) {
    return { bg: "#DCFCE7", text: "#15803D" };
  }
  if (t.includes("KEYNOTE") || t.includes("WORKSHOP") || t.includes("EXPERT")) {
    return { bg: "#FFEDD5", text: "#C2410C" };
  }
  return { bg: "#E7E5E4", text: "#44403C" };
}

export function PUVerseClassicTemplate({
  event,
  agenda,
  speakers,
  sponsors,
  isPreview = false,
  isRegistrationClosed = false,
  isRegistrationFull = false,
  registrationButtonLabel = "Register Now →",
  onRegisterClick,
  onShareClick,
  backHref = "/explore-events",
  backLabel = "← Back to explore events",
}: PUVerseClassicTemplateProps) {
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [copiedShare, setCopiedShare] = useState(false);

  const days = Array.isArray(event.days) && event.days.length > 0 ? event.days : [];
  const isMultiDay = days.length > 1 || Boolean(event.isMultiDay);

  const startIso = event.startDate || event.eventDate;
  const endIso = event.endDate || event.eventDate;

  const dateSummary = isMultiDay && startIso && endIso
    ? `${formatShortMonthDay(startIso)} – ${formatShortDate(endIso)} (${days.length || event.totalDays || 2} Days)`
    : formatShortDate(startIso);

  const timeSummary = isMultiDay && days.length > 0
    ? days
        .slice(0, 3)
        .map((d) => `Day ${d.dayNumber}: ${formatTime12h(d.startTime || event.startTime) || "09:00 AM"}`)
        .join(" · ")
    : `${formatTime12h(event.startTime) || "09:00 AM"}${event.endTime ? ` – ${formatTime12h(event.endTime)}` : ""}`;

  const eventModeLabel = (event.eventMode || "IN_PERSON").replace("_", "-");
  const clubName = event.club?.name || event.community?.name || event.organizer || "PUVerse Campus Event";

  const venueSummary =
    event.eventMode === "ONLINE"
      ? "Online Event"
      : [event.venue, event.buildingName ? `(${event.buildingName})` : ""].filter(Boolean).join(" ") || "Campus Venue";

  const capacitySummary = event.capacity ? `Free · ${event.capacity} Seats` : "Free · Open Entry";

  const cleanAgenda = agenda.filter((item) => item.title && item.title.trim() !== "");
  const safeDayIdx = Math.min(activeDayIdx, Math.max(0, days.length - 1));
  const activeDay = days[safeDayIdx];

  const dayAgendaItems =
    isMultiDay && activeDay
      ? cleanAgenda.filter((item) => {
          const itemDate = item.startTime ? new Date(item.startTime).toISOString().slice(0, 10) : "";
          const dayDate = activeDay.date ? new Date(activeDay.date).toISOString().slice(0, 10) : "";
          return itemDate === dayDate;
        })
      : cleanAgenda;

  const handleShare = () => {
    if (onShareClick) {
      onShareClick();
      return;
    }
    if (typeof window !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  // Group sponsors by tier
  const topTierNames = new Set(["TITLE SPONSOR", "DIAMOND", "PLATINUM"]);
  const topSponsors = sponsors.filter((s) => topTierNames.has((s.sponsorshipLevel || "").toUpperCase()));
  const secondarySponsors = sponsors.filter((s) => !topTierNames.has((s.sponsorshipLevel || "").toUpperCase()));

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1917] font-[family-name:var(--font-ui)]">
      {/* 1. Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E7E2DA] bg-[#FAF8F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between px-4 py-3.5 md:px-8">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C2592B]" />
            <span className="text-[0.95rem] font-bold tracking-tight text-[#1C1917]">PUVerse</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[0.82rem] font-medium text-[#57534E]">
            <a href="#about-event" className="hover:text-[#1C1917] transition-colors">Events</a>
            {cleanAgenda.length > 0 && (
              <a href="#schedule-section" className="hover:text-[#1C1917] transition-colors">Schedule</a>
            )}
            {speakers.length > 0 && (
              <a href="#speakers-section" className="hover:text-[#1C1917] transition-colors">Speakers</a>
            )}
            {sponsors.length > 0 && (
              <a href="#sponsors-section" className="hover:text-[#1C1917] transition-colors">Sponsors</a>
            )}
          </nav>

          <button
            type="button"
            onClick={onRegisterClick}
            disabled={isPreview || isRegistrationClosed || isRegistrationFull}
            className="rounded-full bg-[#141413] px-5 py-2 text-[0.8rem] font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
          >
            {isRegistrationClosed ? "Registration Closed" : isRegistrationFull ? "Registration Full" : "Register"}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-6 md:px-8 md:py-8 space-y-6">
        {/* 2. Breadcrumb, Title Row & Hero Cover Banner */}
        <div>
          {!isPreview && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 text-[0.78rem] font-medium text-[#78716C] hover:text-[#1C1917] transition-colors mb-3"
            >
              {backLabel}
            </Link>
          )}

          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2592B] mb-2">
            {event.category ? `${event.category} · ` : ""}{eventModeLabel} EVENT
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[32px] md:text-[36px] font-extrabold tracking-tight leading-[1.15] text-[#1C1917]">
                {event.title || "Untitled Event"}
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${
                  isRegistrationClosed
                    ? "bg-red-100 text-red-700"
                    : isRegistrationFull
                      ? "bg-amber-100 text-amber-800"
                      : "bg-[#DCFCE7] text-[#15803D]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRegistrationClosed ? "bg-red-600" : isRegistrationFull ? "bg-amber-600" : "bg-[#15803D]"
                  }`}
                />
                {isRegistrationClosed
                  ? event.registrationDeadline
                    ? `Registration Closed · Ended ${formatShortDate(event.registrationDeadline)}`
                    : "Registration Closed"
                  : isRegistrationFull
                    ? "Registration Full · Seats Full"
                    : event.registrationDeadline
                      ? `Registration Open · Closes ${formatShortDate(event.registrationDeadline)}`
                      : "Registration Open"}
              </span>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-full border border-[#E7E2DA] bg-white px-4 py-2 text-[0.78rem] font-semibold text-[#1C1917] hover:bg-[#F5F0E8] transition-colors cursor-pointer"
            >
              {copiedShare ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Share2 className="w-3.5 h-3.5 text-[#57534E]" />}
              {copiedShare ? "Link Copied" : "Share Event"}
            </button>
          </div>

          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl border border-[#E7E2DA] bg-[#1C1D21] text-white">
            {event.bannerUrl ? (
              <img
                src={event.bannerUrl}
                alt={event.title}
                className="w-full h-auto block"
              />
            ) : (
              <div className="p-8 md:p-12 min-h-[240px] flex flex-col justify-end relative">
                <span className="inline-flex w-fit items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/90 mb-4">
                  {clubName}
                </span>
                <h2 className="text-[26px] md:text-[32px] font-extrabold tracking-tight leading-tight max-w-2xl">
                  {event.title || "Untitled Event"}
                </h2>
                {event.description && (
                  <p className="mt-2.5 text-[14px] text-white/75 max-w-2xl line-clamp-2">
                    {event.description}
                  </p>
                )}
                <div className="mt-4 flex justify-end">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3.5 py-1.5 text-[11px] font-medium text-white/90">
                    <MapPin className="w-3.5 h-3.5 text-[#C2592B]" />
                    {venueSummary}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. 4-Card Quick Metadata Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#C2592B]" /> DATE
            </div>
            <p className="text-[14px] font-bold text-[#1C1917]">{dateSummary}</p>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
              <Clock className="w-3.5 h-3.5 text-[#C2592B]" /> TIME
            </div>
            <p className="text-[14px] font-bold text-[#1C1917]">{timeSummary}</p>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#C2592B]" /> VENUE
            </div>
            <p className="text-[14px] font-bold text-[#1C1917]">{venueSummary}</p>
          </div>

          <div className="rounded-2xl border border-[#E7E2DA] bg-white p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#78716C] mb-1.5">
              <Ticket className="w-3.5 h-3.5 text-[#C2592B]" /> CAPACITY &amp; FEE
            </div>
            <p className="text-[14px] font-bold text-[#1C1917]">{capacitySummary}</p>
          </div>
        </div>

        {/* 4. Asymmetric 2-Column Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* About the Event Card */}
            <section id="about-event" className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
              <h2 className="text-[20px] font-bold text-[#1C1917]">About the Event</h2>
              <p className="text-[14px] md:text-[15px] leading-relaxed text-[#57534E] whitespace-pre-line">
                {event.description || "Join us for this campus event."}
              </p>

              {(event.basicRules || (event.meetingLink && (event.eventMode === "ONLINE" || event.eventMode === "HYBRID"))) && (
                <div className="rounded-xl bg-[#F5F0E8] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-[#1C1917]">
                    <ShieldCheck className="w-4 h-4 text-[#C2592B]" />
                    Campus Entry &amp; Rules
                  </div>
                  {event.basicRules && (
                    <p className="text-[13px] text-[#57534E] whitespace-pre-line">{event.basicRules}</p>
                  )}
                  {event.meetingLink && (event.eventMode === "ONLINE" || event.eventMode === "HYBRID") && (
                    <p className="text-[13px] text-[#57534E]">
                      Online Meeting Link:{" "}
                      <a href={event.meetingLink} target="_blank" rel="noreferrer" className="text-[#C2592B] underline">
                        {event.meetingLink}
                      </a>
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* Schedule & Agenda Card */}
            {cleanAgenda.length > 0 && (
              <section id="schedule-section" className="rounded-2xl border border-[#E7E2DA] bg-white p-6 space-y-4">
                <h2 className="text-[20px] font-bold text-[#1C1917]">
                  {isMultiDay ? "Multi-Day Schedule & Agenda" : "Schedule & Agenda"}
                </h2>

                {isMultiDay && days.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {days.map((d, idx) => {
                      const active = idx === safeDayIdx;
                      return (
                        <button
                          key={d.id || d.dayNumber}
                          type="button"
                          onClick={() => setActiveDayIdx(idx)}
                          className={`rounded-full px-4 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? "bg-[#141413] text-white"
                              : "bg-[#F5F0E8] text-[#57534E] hover:text-[#1C1917]"
                          }`}
                        >
                          Day {d.dayNumber} · {formatShortMonthDay(d.date)}
                          {d.title && d.title !== `Day ${d.dayNumber}` ? ` — ${d.title}` : ""}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeDay && (
                  <p className="flex items-center gap-2 text-[12px] text-[#78716C]">
                    <MapPin className="w-3.5 h-3.5 text-[#C2592B]" />
                    <span>
                      {activeDay.venue || event.venue || "Campus Venue"} ·{" "}
                      {formatTime12h(activeDay.startTime || event.startTime) || "09:00 AM"} –{" "}
                      {formatTime12h(activeDay.endTime || event.endTime) || "05:00 PM"}
                    </span>
                  </p>
                )}

                <div className="space-y-2.5">
                  {dayAgendaItems.map((item, idx) => {
                    const badge = sessionBadgeStyle((item as { sessionType?: string }).sessionType);
                    const sType = (item as { sessionType?: string }).sessionType;
                    return (
                      <div
                        key={item.id || idx}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F0E8] px-4 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-[#1C1917]">
                            {formatTime12h(item.startTime) || "TBD"} — {item.title}
                          </p>
                          {item.description && (
                            <p className="text-[12px] text-[#57534E] mt-0.5">{item.description}</p>
                          )}
                        </div>
                        {sType && (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider flex-shrink-0"
                            style={{ backgroundColor: badge.bg, color: badge.text }}
                          >
                            {sType}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Speakers & Guests Section */}
            {speakers.length > 0 && (
              <section id="speakers-section" className="space-y-4">
                <h2 className="text-[20px] font-bold text-[#1C1917]">Speakers &amp; Guests</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {speakers.map((s, idx) => (
                    <div
                      key={s.id || idx}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E2DA] bg-white p-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {s.photoUrl ? (
                          <img
                            src={s.photoUrl}
                            alt={s.name}
                            className="h-12 w-12 rounded-xl object-cover flex-shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl bg-[#F5F0E8] text-[#1C1917] font-bold text-[14px] flex items-center justify-center flex-shrink-0">
                            {(s.name || "SP").slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[14px] font-bold text-[#1C1917] truncate">{s.name}</p>
                          {s.designation && (
                            <p className="text-[12px] text-[#57534E] truncate">{s.designation}</p>
                          )}
                          {s.organization && (
                            <p className="text-[12px] font-medium text-[#C2592B] truncate">{s.organization}</p>
                          )}
                        </div>
                      </div>
                      {s.linkedinUrl && (
                        <a
                          href={s.linkedinUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#F5F0E8] transition-colors flex-shrink-0"
                          title="LinkedIn Profile"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Sponsors & Partners Section */}
            {sponsors.length > 0 && (
              <section id="sponsors-section" className="space-y-4">
                <h2 className="text-[20px] font-bold text-[#1C1917]">Sponsors &amp; Partners</h2>

                {topSponsors.map((s, idx) => (
                  <div
                    key={s.id || idx}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[#E7E2DA] bg-white p-5"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      {s.logoUrl ? (
                        <img src={s.logoUrl} alt={s.name} className="h-10 w-10 rounded-xl object-contain flex-shrink-0" />
                      ) : (
                        <div className="h-10 w-10 rounded-xl bg-[#FFEDD5] text-[#C2592B] font-bold text-[12px] flex items-center justify-center flex-shrink-0">
                          {(s.name || "SP").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                          {s.sponsorshipLevel || "Title Sponsor"}
                        </p>
                        <p className="text-[15px] font-bold text-[#1C1917] truncate">{s.name}</p>
                        {s.description && (
                          <p className="text-[12px] text-[#57534E] truncate">{s.description}</p>
                        )}
                      </div>
                    </div>
                    {s.websiteUrl && (
                      <a
                        href={s.websiteUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#C2592B] hover:underline flex-shrink-0"
                      >
                        Visit ↗
                      </a>
                    )}
                  </div>
                ))}

                {secondarySponsors.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {secondarySponsors.map((s, idx) => (
                      <div
                        key={s.id || idx}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7E2DA] bg-white p-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {s.logoUrl && (
                            <img src={s.logoUrl} alt={s.name} className="h-8 w-8 rounded-lg object-contain flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                              {s.sponsorshipLevel || "Partner"}
                            </p>
                            <p className="text-[14px] font-bold text-[#1C1917] truncate">{s.name}</p>
                          </div>
                        </div>
                        {s.websiteUrl && (
                          <a
                            href={s.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-lg text-[#78716C] hover:text-[#1C1917] hover:bg-[#F5F0E8] transition-colors flex-shrink-0"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>

          {/* Right Sticky Sidebar (lg:col-span-4) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            {/* Burnt-Orange Summary & CTA Card */}
            <div className="rounded-2xl bg-[#C2592B] p-6 text-white space-y-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/75">EVENT MODE</p>
                <p className="text-[14px] font-bold mt-0.5">{eventModeLabel}</p>
              </div>
              {event.registrationDeadline && (
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-white/75">REGISTRATION DEADLINE</p>
                  <p className="text-[14px] font-bold mt-0.5">{formatDeadline(event.registrationDeadline)}</p>
                </div>
              )}

              <button
                type="button"
                onClick={onRegisterClick}
                disabled={isPreview || isRegistrationClosed || isRegistrationFull}
                className="w-full rounded-xl bg-white py-3 text-[14px] font-bold text-[#1C1917] hover:bg-[#FAF8F5] transition-colors disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
              >
                {registrationButtonLabel}
              </button>
            </div>

            {/* Organizing Community & Point of Contact Card */}
            <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#78716C]">
                ORGANIZING COMMUNITY &amp; POINT OF CONTACT
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F0E8] px-3 py-1 text-[12px] font-semibold text-[#1C1917]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C2592B]" />
                {clubName}
              </span>
              {event.coordinatorName && (
                <p className="text-[14px] font-bold text-[#1C1917] pt-1">
                  Coordinator: {event.coordinatorName}
                </p>
              )}
              {event.coordinatorEmail && (
                <p className="text-[13px] text-[#57534E]">{event.coordinatorEmail}</p>
              )}
              {event.coordinatorPhone && (
                <p className="text-[13px] text-[#57534E]">{event.coordinatorPhone}</p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
