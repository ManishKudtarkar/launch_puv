"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, useEffect } from "react";
import { Squircle } from "@squircle-js/react";
import {
  api,
  getApiErrorMessage,
  type Event,
  type AgendaItem,
  type Speaker,
  type Sponsor,
  type Registration,
  type RegistrationField,
} from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Building2,
  Check,
  X,
  AlertCircle,
  FileText,
  Ticket,
  CalendarX,
} from "lucide-react";
import { isEventExpired } from "@/lib/event-status";
import { getDashboardHref } from "@/lib/role-home";
import { PUVerseClassicTemplate } from "@/components/events/PUVerseClassicTemplate";

const glassStyle = {
  background: "hsl(0 0% 96% / 0.42)",
  backdropFilter: "blur(24px) saturate(1.4)",
  WebkitBackdropFilter: "blur(24px) saturate(1.4)",
  boxShadow: "0 2px 20px var(--shadow), inset 0 1px 0 hsl(0 0% 100% / 0.6)",
};

const inputStyle = {
  background: "hsl(0 0% 100% / 0.65)",
  border: "1px solid hsl(0 0% 85% / 0.6)",
  borderRadius: "12px",
};

const inputClass =
  "w-full px-3.5 py-2.5 text-[0.82rem] text-[var(--col-primary)] font-[family-name:var(--font-ui)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--accent)] focus:ring-opacity-30";

const labelClass =
  "block text-[0.66rem] font-bold uppercase tracking-[0.12em] text-[var(--col-secondary)] font-[family-name:var(--font-mono)] mb-1.5";

const FIELD_CATALOG: Record<string, { label: string; inputType: string; category?: string }> = {
  FULL_NAME: { label: "Full Name", inputType: "TEXT" },
  EMAIL: { label: "University Email", inputType: "EMAIL" },
  UNIVERSITY_ID: { label: "University ID / Roll Number", inputType: "TEXT" },
  PHONE_NUMBER: { label: "Phone Number", inputType: "PHONE" },
  COLLEGE: { label: "College / Faculty", inputType: "TEXT" },
  DEPARTMENT: { label: "Department / Stream", inputType: "TEXT" },
  COURSE: { label: "Course / Degree", inputType: "TEXT" },
  YEAR: { label: "Current Year", inputType: "NUMBER" },
  SEMESTER: { label: "Current Semester", inputType: "NUMBER" },
  CGPA: { label: "Current CGPA", inputType: "NUMBER" },
  GENDER: { label: "Gender", inputType: "TEXT" },
  DATE_OF_BIRTH: { label: "Date of Birth", inputType: "DATE" },
  CITY: { label: "City / Hometown", inputType: "TEXT" },
  GITHUB: { label: "GitHub Profile", inputType: "URL" },
  LINKEDIN: { label: "LinkedIn Profile", inputType: "URL" },
  TECHNICAL_SKILLS: { label: "Technical Skills", inputType: "TEXTAREA" },
  PROGRAMMING_LANGUAGES: { label: "Programming Languages", inputType: "TEXTAREA" },
  TEAM_NAME: { label: "Team Name", inputType: "TEXT" },
  TEAM_SIZE: { label: "Team Size", inputType: "NUMBER" },
  PROJECT_TITLE: { label: "Project Title", inputType: "TEXT" },
  PROJECT_DESCRIPTION: { label: "Project Description", inputType: "TEXTAREA" },
  TECHNOLOGY_STACK: { label: "Technology Stack", inputType: "TEXTAREA" },
  EXPERIENCE_LEVEL: { label: "Experience Level", inputType: "TEXT" },
  LEARNING_GOAL: { label: "Learning Goal", inputType: "TEXTAREA" },
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function normalizeEventStatus(status?: string) {
  return (status || "DRAFT").toString().toUpperCase();
}

function initialsFromName(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

export default function PublicEventSlugPage() {
  const params = useParams();
  const routeSlug = (params.slug as string) || "";
  const user = useAuthStore((s) => s.user);

  const [event, setEvent] = useState<Event | null>(null);
  const [agenda, setAgenda] = useState<AgendaItem[]>([]);
  const [speakers, setSpeakers] = useState<Speaker[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [relatedEvents, setRelatedEvents] = useState<Event[]>([]);
  const [myReg, setMyReg] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showRegModal, setShowRegModal] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [regError, setRegError] = useState("");
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  // Dynamic Registration Form state
  const [formFields, setFormFields] = useState<{ key: string; label: string; inputType: string; required: boolean }[]>([]);
  const [formData, setFormData] = useState<Record<string, string>>({});

  // Clock for expiry checks. Ticks every 30s so an open page locks registration
  // the moment the event ends, without calling Date.now() during render.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  // Once true, the CTA, form and modal are all withheld (modal render is gated too).
  const isExpired = isEventExpired(event, now);

  // Increment to re-trigger the data-fetch effect when the tab regains focus,
  // so edits saved in the admin wizard are reflected without a manual refresh.
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") setRefreshKey((k) => k + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  useEffect(() => {
    let active = true;

    api.events
      .list()
      .then((items) => {
        if (!active) return;
        const target = items.find(
          (item) => item.slug === routeSlug || slugify(item.title || "") === routeSlug || item.id === routeSlug
        );
        if (!target) {
          setError("Event not found.");
          setLoading(false);
          return;
        }

        const eventId = target.id;
        const related = items
          .filter((item) => item.id !== eventId && normalizeEventStatus(item.status) === "PUBLISHED")
          .slice(0, 3);
        setRelatedEvents(related);

        Promise.all([
          api.events.get(eventId),
          api.events.agenda.list(eventId).catch(() => []),
          api.events.speakers.list(eventId).catch(() => []),
          api.events.sponsors.list(eventId).catch(() => []),
          api.events.registrationForm.getPublic(eventId).catch(() => null),
        ])
          .then(([ev, ag, sp, spon, pubForm]) => {
            if (!active) return;
            setEvent(ev);
            setAgenda(ag);
            setSpeakers(sp);
            setSponsors(spon);

            // Configure Registration Fields from published registration form
            const rawPub = pubForm as { selectedFields?: { key: string; required: boolean }[] } | null;
            if (rawPub && Array.isArray(rawPub.selectedFields) && rawPub.selectedFields.length > 0) {
              const mapped = rawPub.selectedFields.map((f) => {
                const meta = FIELD_CATALOG[f.key] || { label: f.key.replace(/_/g, " "), inputType: "TEXT" };
                return {
                  key: f.key,
                  label: meta.label,
                  inputType: meta.inputType,
                  required: f.required ?? true,
                };
              });
              setFormFields(mapped);
            } else {
              // Fallback system defaults if no custom form
              setFormFields([
                { key: "FULL_NAME", label: "Full Name", inputType: "TEXT", required: true },
                { key: "EMAIL", label: "University Email", inputType: "EMAIL", required: true },
                { key: "UNIVERSITY_ID", label: "University ID", inputType: "TEXT", required: true },
                { key: "PHONE_NUMBER", label: "Phone Number", inputType: "PHONE", required: true },
                { key: "COLLEGE", label: "College", inputType: "TEXT", required: true },
                { key: "DEPARTMENT", label: "Department", inputType: "TEXT", required: true },
              ]);
            }
          })
          .catch((e) => {
            if (!active) return;
            setError(getApiErrorMessage(e));
          })
          .finally(() => {
            if (!active) return;
            setLoading(false);
          });

        if (user) {
          api.events.registrations
            .me(eventId)
            .then((reg) => {
              if (!active) return;
              // A cancelled registration counts as not-registered → show Register CTA.
              const status = (reg as { status?: string } | null)?.status;
              setMyReg(reg && status !== "CANCELLED" ? reg : null);
            })
            .catch(() => {
              if (!active) return;
              setMyReg(null);
            });
        }
      })
      .catch((e) => {
        if (!active) return;
        setError(getApiErrorMessage(e));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [routeSlug, user, refreshKey]);

  // Open modal and pre-fill form data with user details
  const openRegistrationModal = () => {
    if (!user || isExpired) return;
    const initialValues: Record<string, string> = {
      FULL_NAME: user.fullName || "",
      EMAIL: user.email || "",
      COLLEGE: "Parul University",
      DEPARTMENT: "",
      UNIVERSITY_ID: "",
      PHONE_NUMBER: "",
      ...formData,
    };
    setFormData(initialValues);
    setRegError("");
    setShowRegModal(true);
  };

  const handleFieldChange = (key: string, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !event || isExpired) return;

    // Client-side required field validation
    for (const field of formFields) {
      if (field.required) {
        const val = formData[field.key];
        if (!val || !val.trim()) {
          setRegError(`"${field.label}" is required.`);
          return;
        }
      }
    }

    setRegistering(true);
    setRegError("");

    try {
      // Build clean payload with only configured fields
      const payload: Record<string, string> = {};
      for (const field of formFields) {
        payload[field.key] = (formData[field.key] || "").trim();
      }

      const reg = await api.events.registrations.register(event.id, payload);
      setMyReg(reg);
      setShowRegModal(false);
    } catch (e) {
      setRegError(getApiErrorMessage(e));
      if (event?.id) {
        api.events.get(event.id).then(setEvent).catch(() => {});
      }
    } finally {
      setRegistering(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelId || !myReg || !event) return;
    setCancelling(true);
    try {
      await api.events.registrations.cancel(event.id, cancelId);
      setMyReg(null);
      setCancelId(null);
    } catch (e) {
      setRegError(getApiErrorMessage(e));
      if (event?.id) {
        api.events.get(event.id).then(setEvent).catch(() => {});
      }
    } finally {
      setCancelling(false);
    }
  };

  if (loading)
    return (
      <div className="py-20 text-center">
        <p className="text-[0.88rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">Loading event...</p>
      </div>
    );

  if (error || !event)
    return (
      <div className="py-20 text-center">
        <p className="text-[0.92rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] mb-4">{error || "Event not found."}</p>
        <Link href="/explore-events" className="text-[var(--accent)] text-[0.84rem] font-medium font-[family-name:var(--font-ui)]">
          &larr; Back to explore events
        </Link>
      </div>
    );

  const startD = event.startDate ? new Date(event.startDate) : new Date(event.eventDate);
  const endD = event.endDate ? new Date(event.endDate) : null;
  const fmt = (d: Date) => d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: true });
  const dayName = startD.toLocaleDateString("en", { weekday: "short" });
  const monthShort = startD.toLocaleDateString("en", { month: "short" });
  const dayNum = startD.getDate();
  const year = startD.getFullYear();

  // Extract HH:mm from UTC ISO string without timezone shift
  const extractUtcTime = (iso: string | null | undefined): string | null => {
    if (!iso || iso.length < 16) return null;
    const hhmm = iso.slice(11, 16);
    const [hh, mm] = hhmm.split(":").map(Number);
    if (isNaN(hh) || isNaN(mm)) return null;
    const h12 = hh % 12 || 12;
    const ampm = hh < 12 ? "AM" : "PM";
    return `${h12}:${String(mm).padStart(2, "0")} ${ampm}`;
  };
  const startTimeLabel = extractUtcTime(event.startTime as string | null);
  const endTimeLabel = extractUtcTime(event.endTime as string | null);
  const timeRangeLabel = startTimeLabel
    ? (endTimeLabel ? `${startTimeLabel} – ${endTimeLabel}` : startTimeLabel)
    : null;
  const isRegistered = !!myReg;

  // ── Date range helpers ────────────────────────────────────
  const evStartDate = event.startDate || event.eventDate || "";
  const evEndDate = event.endDate || "";
  const evIsMultiDay =
    event.isMultiDay === true ||
    (evStartDate && evEndDate && evStartDate.slice(0, 10) !== evEndDate.slice(0, 10));

  function buildDateLabel(): string {
    if (!evStartDate) return `${monthShort} ${dayNum}, ${year}`;
    const sd = new Date(evStartDate);
    if (isNaN(sd.getTime())) return `${monthShort} ${dayNum}, ${year}`;
    if (!evIsMultiDay || !evEndDate) {
      return sd.toLocaleDateString("en", { day: "2-digit", month: "short", year: "numeric" });
    }
    const ed = new Date(evEndDate);
    if (isNaN(ed.getTime())) {
      return sd.toLocaleDateString("en", { day: "2-digit", month: "short", year: "numeric" });
    }
    const sm = sd.toLocaleDateString("en", { month: "short" });
    const em = ed.toLocaleDateString("en", { month: "short" });
    const ey = ed.getFullYear();
    if (sm === em) {
      return `${sm} ${sd.getDate()} \u2013 ${ed.getDate()}, ${ey}`;
    }
    const sdFmt = sd.toLocaleDateString("en", { day: "2-digit", month: "short" });
    const edFmt = ed.toLocaleDateString("en", { day: "2-digit", month: "short" });
    return `${sdFmt} \u2013 ${edFmt}, ${ey}`;
  }
  const eventDateLabel = buildDateLabel();

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[var(--bg)]">
      <PUVerseClassicTemplate
        event={event}
        agenda={agenda}
        speakers={speakers}
        sponsors={sponsors}
        isPreview={false}
        isRegistered={isRegistered}
        isRegistrationClosed={Boolean(
          event.isRegistrationClosed ||
          isExpired ||
          (event.registrationDeadline && Date.now() >= new Date(event.registrationDeadline).getTime())
        )}
        isRegistrationFull={Boolean(
          event.isFull ||
          event.isSoldOut ||
          (event.capacity && event.capacity > 0 && (event.registeredCount ?? event.registered ?? 0) >= event.capacity)
        )}
        registrationButtonLabel={
          (event.isRegistrationClosed || isExpired || (event.registrationDeadline && Date.now() >= new Date(event.registrationDeadline).getTime()))
            ? "Registration Closed"
            : (event.isFull || event.isSoldOut || (event.capacity && event.capacity > 0 && (event.registeredCount ?? event.registered ?? 0) >= event.capacity))
              ? "Registration Full · Seats Full"
              : isRegistered
                ? "Registered ✓"
                : "Register Now →"
        }
        onRegisterClick={() => {
          const closed = Boolean(
            event.isRegistrationClosed ||
            isExpired ||
            (event.registrationDeadline && Date.now() >= new Date(event.registrationDeadline).getTime())
          );
          const full = Boolean(
            event.isFull ||
            event.isSoldOut ||
            (event.capacity && event.capacity > 0 && (event.registeredCount ?? event.registered ?? 0) >= event.capacity)
          );
          if (closed || full) return;
          if (!user) {
            window.location.href = "/login";
            return;
          }
          if (!isRegistered) {
            openRegistrationModal();
          }
        }}
      />

      {/* Dynamic Registration Form Modal (never rendered once the event has ended) */}
      {showRegModal && !isExpired && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="fixed inset-0 bg-[hsl(0_0%_10%_/_0.45)] backdrop-blur-sm" onClick={() => setShowRegModal(false)} />
          <Squircle
            cornerRadius={26}
            cornerSmoothing={1}
            className="relative z-10 w-full max-w-xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto my-auto shadow-2xl"
            style={{
              background: "hsl(0 0% 98% / 0.96)",
              backdropFilter: "blur(30px)",
              WebkitBackdropFilter: "blur(30px)",
              border: "1px solid hsl(0 0% 100% / 0.8)",
            }}
          >
            <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[var(--line-soft)]">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                  <span className="text-[0.62rem] uppercase tracking-[0.16em] text-[var(--accent)] font-[family-name:var(--font-mono)]">
                    Event Registration
                  </span>
                </div>
                <h3 className="text-[1.15rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                  {event.title}
                </h3>
                <p className="mt-1 text-[0.76rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
                  Please complete the form fields specified by the organizer below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRegModal(false)}
                className="w-8 h-8 rounded-[10px] border border-[var(--line-soft)] flex items-center justify-center text-[var(--col-secondary)] hover:text-[var(--col-primary)] transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {regError && (
              <div className="mb-5 p-3 rounded-[12px] bg-[var(--danger-bg)] border border-[var(--danger)]/30 text-[var(--danger)] text-[0.74rem] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{regError}</span>
              </div>
            )}

            <form onSubmit={handleRegister} className="space-y-4 w-full max-w-full overflow-x-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 w-full">
                {formFields.map((field) => {
                  const isFullWidth = field.inputType === "TEXTAREA" || field.key === "PROJECT_DESCRIPTION" || field.key === "TECHNICAL_SKILLS";
                  return (
                    <div key={field.key} className={isFullWidth ? "sm:col-span-2" : ""}>
                      <label className={labelClass}>
                        {field.label.replace(/^custom\s+/i, "")} {field.required && <span className="text-[var(--accent)] font-bold">*</span>}
                      </label>
                      {field.inputType === "TEXTAREA" ? (
                        <textarea
                          required={field.required}
                          value={formData[field.key] || ""}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={`Enter ${field.label.replace(/^custom\s+/i, "").toLowerCase()}...`}
                          className={`${inputClass} resize-none`}
                          style={inputStyle}
                          rows={3}
                        />
                      ) : (
                        <input
                          type={
                            field.inputType === "EMAIL"
                              ? "email"
                              : field.inputType === "NUMBER"
                                ? "number"
                                : field.inputType === "DATE"
                                  ? "date"
                                  : field.inputType === "URL"
                                    ? "url"
                                    : field.inputType === "PHONE"
                                      ? "tel"
                                      : "text"
                          }
                          required={field.required}
                          value={formData[field.key] || ""}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          placeholder={`Enter ${field.label.replace(/^custom\s+/i, "").toLowerCase()}...`}
                          className={inputClass}
                          style={inputStyle}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[var(--line-soft)] flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowRegModal(false)}
                  className="px-5 py-2.5 text-[0.78rem] font-medium rounded-[12px] border border-[var(--line-soft)] text-[var(--col-secondary)] hover:text-[var(--col-primary)] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={registering}
                  className="px-6 py-2.5 text-[0.78rem] font-medium rounded-[12px] bg-[var(--accent)] text-white hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md flex items-center gap-2 font-[family-name:var(--font-display)]"
                >
                  {registering ? (
                    "Registering..."
                  ) : (
                    <>
                      <Check className="w-4 h-4" /> Confirm Registration
                    </>
                  )}
                </button>
              </div>
            </form>
          </Squircle>
        </div>
      )}

      {/* Cancel Registration Confirmation Modal */}
      {cancelId && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{ background: "hsl(0 0% 0% / 0.3)", backdropFilter: "blur(8px)" }}
            onClick={() => setCancelId(null)}
          />
          <Squircle
            cornerRadius={28}
            cornerSmoothing={1}
            className="relative z-10 w-full max-w-[380px] p-6 mx-4"
            style={{
              background: "hsl(0 0% 96% / 0.95)",
              backdropFilter: "blur(40px) saturate(1.6)",
              WebkitBackdropFilter: "blur(40px) saturate(1.6)",
              boxShadow: "0 20px 60px hsl(0 0% 0% / 0.2)",
            }}
          >
            <h3 className="text-[1rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-display)] mb-2">
              Cancel Registration
            </h3>
            <p className="text-[0.82rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] leading-[1.6] mb-6">
              Are you sure? This action will release your registration for this event.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setCancelId(null)}
                className="flex-1 text-[0.8rem] font-medium py-2.5 text-[var(--col-secondary)] font-[family-name:var(--font-ui)] transition-colors duration-200 hover:text-[var(--col-primary)]"
                style={{ borderRadius: "14px", background: "hsl(0 0% 100% / 0.5)", border: "1px solid hsl(0 0% 85% / 0.4)" }}
              >
                Keep It
              </button>
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="flex-1 text-[0.8rem] font-medium py-2.5 text-white text-center transition-all duration-200 cursor-pointer hover:opacity-90 font-[family-name:var(--font-ui)] disabled:opacity-50"
                style={{ borderRadius: "14px", background: "hsl(0 65% 50%)" }}
              >
                {cancelling ? "Cancelling..." : "Cancel Registration"}
              </button>
            </div>
          </Squircle>
        </div>
      )}
    </div>
  );
}
