"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { Squircle } from "@squircle-js/react";
import {
  api,
  getApiErrorMessage,
  type DayLabel,
  type RegistrationField,
  type AgendaItem,
  type AgendaRequest,
  type Speaker,
  type Sponsor,
  type Volunteer,
} from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import { PUVerseClassicTemplate } from "@/components/events/PUVerseClassicTemplate";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileImage,
  Info,
  Plus,
  Trash2,
  Upload,
  X,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  QrCode,
  ShieldCheck,
  Users,
  Eye,
  Ticket,
} from "lucide-react";

const STEPS = [
  { label: "Basic Info", caption: "Identity & scope" },
  { label: "Details", caption: "Date & venue" },
  { label: "Agenda", caption: "Schedule" },
  { label: "Speakers", caption: "Guests & team" },
  { label: "Sponsors", caption: "Partners" },
  { label: "Registration Form", caption: "Field builder" },
  { label: "Tickets & Volunteers", caption: "Release & staff" },
  { label: "Theme Select", caption: "Visual style" },
  { label: "Publish", caption: "Submit event" },
];

type EventDraft = {
  title: string;
  description: string;
  bannerUrl: string;
  eventDate: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  venue: string;
  buildingName: string;
  capacity: string;
  basicRules: string;
  meetingLink: string;
  eventMode: "IN_PERSON" | "ONLINE" | "HYBRID";
  coordinatorName: string;
  coordinatorEmail: string;
  coordinatorPhone: string;
  communityId?: string;
  clubId?: string;
  agenda: AgendaItem[];
  speakers: Speaker[];
  sponsors: Sponsor[];
  registrationFields: RegistrationField[];
  ticketReleaseMode: string;
  ticketReleaseHours: number;
  ticketReleaseCustomDate: string;
  registrationDeadline: string;
  maxScansPerTicket: 1 | 2;
  scannedFieldsConfig: string[];
  volunteers: Volunteer[];
  dayLabels: DayLabel[];
};

const REGISTRATION_FIELD_LIBRARY: RegistrationField[] = [
  { key: "FULL_NAME", label: "Full Name", category: "SYSTEM", inputType: "TEXT", systemMandatory: true, required: true },
  { key: "EMAIL", label: "University Email", category: "SYSTEM", inputType: "EMAIL", systemMandatory: true, required: true },
  { key: "UNIVERSITY_ID", label: "University ID", category: "SYSTEM", inputType: "TEXT", systemMandatory: true, required: true },
  { key: "PHONE_NUMBER", label: "Phone Number", category: "SYSTEM", inputType: "PHONE", systemMandatory: true, required: true },
  { key: "COLLEGE", label: "College", category: "SYSTEM", inputType: "TEXT", systemMandatory: true, required: true },
  { key: "DEPARTMENT", label: "Department", category: "SYSTEM", inputType: "TEXT", systemMandatory: true, required: true },
  { key: "COURSE", label: "Course", category: "ACADEMIC", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "YEAR", label: "Year", category: "ACADEMIC", inputType: "NUMBER", systemMandatory: false, required: false },
  { key: "SEMESTER", label: "Semester", category: "ACADEMIC", inputType: "NUMBER", systemMandatory: false, required: false },
  { key: "CGPA", label: "CGPA", category: "ACADEMIC", inputType: "NUMBER", systemMandatory: false, required: false },
  { key: "GENDER", label: "Gender", category: "PERSONAL", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "DATE_OF_BIRTH", label: "Date of Birth", category: "PERSONAL", inputType: "DATE", systemMandatory: false, required: false },
  { key: "CITY", label: "City", category: "PERSONAL", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "GITHUB", label: "GitHub Profile", category: "TECHNICAL", inputType: "URL", systemMandatory: false, required: false },
  { key: "LINKEDIN", label: "LinkedIn Profile", category: "TECHNICAL", inputType: "URL", systemMandatory: false, required: false },
  { key: "TECHNICAL_SKILLS", label: "Technical Skills", category: "TECHNICAL", inputType: "TEXTAREA", systemMandatory: false, required: false },
  { key: "PROGRAMMING_LANGUAGES", label: "Programming Languages", category: "TECHNICAL", inputType: "TEXTAREA", systemMandatory: false, required: false },
  { key: "TEAM_NAME", label: "Team Name", category: "HACKATHON", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "TEAM_SIZE", label: "Team Size", category: "HACKATHON", inputType: "NUMBER", systemMandatory: false, required: false },
  { key: "PROJECT_TITLE", label: "Project Title", category: "HACKATHON", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "PROJECT_DESCRIPTION", label: "Project Description", category: "HACKATHON", inputType: "TEXTAREA", systemMandatory: false, required: false },
  { key: "TECHNOLOGY_STACK", label: "Technology Stack", category: "HACKATHON", inputType: "TEXTAREA", systemMandatory: false, required: false },
  { key: "EXPERIENCE_LEVEL", label: "Experience Level", category: "WORKSHOP", inputType: "TEXT", systemMandatory: false, required: false },
  { key: "LEARNING_GOAL", label: "Learning Goal", category: "WORKSHOP", inputType: "TEXTAREA", systemMandatory: false, required: false },
];

const INITIAL_DRAFT: EventDraft = {
  title: "",
  description: "",
  bannerUrl: "",
  eventDate: new Date().toISOString().split("T")[0],
  startDate: new Date().toISOString().split("T")[0],
  endDate: new Date().toISOString().split("T")[0],
  startTime: `${new Date().toISOString().split("T")[0]}T09:00`,
  endTime: `${new Date().toISOString().split("T")[0]}T17:00`,
  venue: "Seminar Hall 2",
  buildingName: "",
  capacity: "",
  basicRules: "",
  meetingLink: "",
  eventMode: "IN_PERSON",
  coordinatorName: "",
  coordinatorEmail: "",
  coordinatorPhone: "",
  communityId: undefined,
  clubId: undefined,
  agenda: [],
  speakers: [],
  sponsors: [],
  registrationFields: REGISTRATION_FIELD_LIBRARY.slice(0, 6),
  ticketReleaseMode: "IMMEDIATE",
  ticketReleaseHours: 24,
  ticketReleaseCustomDate: "",
  registrationDeadline: "",
  maxScansPerTicket: 1,
  scannedFieldsConfig: ["FULL_NAME", "EMAIL", "UNIVERSITY_ID", "PHONE_NUMBER", "DEPARTMENT"],
  volunteers: [],
  dayLabels: [],
};

const glassStyle = {
  background: "#FFFFFF",
  border: "1px solid #E7E2DA",
};

const inputStyle = {
  background: "#FFFFFF",
  border: "1px solid #E7E2DA",
  borderRadius: "12px",
};

const inputClass =
  "w-full px-4 py-3 text-[0.84rem] text-[var(--col-primary)] font-[family-name:var(--font-ui)] outline-none transition-all duration-200 focus:ring-2 focus:ring-[var(--accent)] focus:ring-opacity-30";

const labelClass =
  "block text-[0.68rem] uppercase tracking-[0.14em] text-[var(--col-dim)] font-[family-name:var(--font-mono)] mb-2";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      {children}
    </div>
  );
}

export default function CreateEventPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const eventIdParam = searchParams.get("event");
  const initialCommunityId = searchParams.get("communityId") || undefined;
  const initialClubId = searchParams.get("clubId") || undefined;

  const [currentEventId, setCurrentEventId] = useState<string | null>(eventIdParam);
  const [eventStatus, setEventStatus] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<EventDraft>({
    ...INITIAL_DRAFT,
    communityId: initialCommunityId,
    clubId: initialClubId,
  });
  const [cover, setCover] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftSaveSuccess, setDraftSaveSuccess] = useState("");
  const [draftSaveError, setDraftSaveError] = useState("");
  const [savingRegistrationForm, setSavingRegistrationForm] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState("");
  const [saveErrorMessage, setSaveErrorMessage] = useState("");
  const [savingTicketSettings, setSavingTicketSettings] = useState(false);
  const [ticketSaveSuccess, setTicketSaveSuccess] = useState("");
  const [ticketSaveError, setTicketSaveError] = useState("");
  const [loadingInitial, setLoadingInitial] = useState(!!eventIdParam);

  // Autosave state & refs (Steps 1–8)
  const [autosaveStatus, setAutosaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [autosaveError, setAutosaveError] = useState("");
  const [stepTransitionNote, setStepTransitionNote] = useState("");
  const isDirtyRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveInFlightRef = useRef<Promise<boolean> | null>(null);

  const [availableCommunities, setAvailableCommunities] = useState<Array<{ id: string; name: string }>>([]);
  const [availableClubs, setAvailableClubs] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingAssignments, setLoadingAssignments] = useState(true);

  // Sync currentEventId with param
  useEffect(() => {
    if (eventIdParam) {
      setCurrentEventId(eventIdParam);
    }
  }, [eventIdParam]);

  // Load available communities and clubs based on user role
  useEffect(() => {
    let active = true;
    setLoadingAssignments(true);

    if (user?.role === "PARTICIPANT") {
      api.updates.myAssignments()
        .then((res) => {
          if (!active) return;
          const comms = (res.communities || []).map((c) => ({ id: c.id, name: c.name }));
          const cls = (res.clubs || []).map((c) => ({ id: c.id, name: c.name }));
          setAvailableCommunities(comms);
          setAvailableClubs(cls);

          // If no organization preselected, and user has exactly 1 assignment, auto-select it
          setDraft((prev) => {
            if (prev.communityId || prev.clubId) return prev;
            if (comms.length === 1 && cls.length === 0) return { ...prev, communityId: comms[0].id };
            if (cls.length === 1 && comms.length === 0) return { ...prev, clubId: cls[0].id };
            return prev;
          });
        })
        .catch(() => { })
        .finally(() => {
          if (active) setLoadingAssignments(false);
        });
    } else {
      // Event Admin or Super Admin: can load all active communities/clubs
      Promise.allSettled([api.communities.list(), api.clubs.list()]).then(([commRes, clubRes]) => {
        if (!active) return;
        if (commRes.status === "fulfilled") {
          setAvailableCommunities(commRes.value.map((c) => ({ id: c.id, name: c.name })));
        }
        if (clubRes.status === "fulfilled") {
          setAvailableClubs(clubRes.value.map((c) => ({ id: c.id, name: c.name })));
        }
        setLoadingAssignments(false);
      });
    }

    return () => {
      active = false;
    };
  }, [user?.role]);

  // Load existing event data if eventId is present
  useEffect(() => {
    if (!currentEventId) return;
    let active = true;
    setLoadingInitial(true);

    Promise.allSettled([
      api.events.preview(currentEventId).catch(() => api.events.get(currentEventId)),
      api.events.agenda.list(currentEventId).catch(() => []),
      api.events.speakers.list(currentEventId).catch(() => []),
      api.events.sponsors.list(currentEventId).catch(() => []),
      api.events.registrationForm.get(currentEventId).catch(() => null),
    ]).then(([previewRes, agendaRes, speakersRes, sponsorsRes, formRes]) => {
      if (!active) return;

      const previewData: any = previewRes.status === "fulfilled" ? previewRes.value : null;
      const eventData = previewData?.event || previewData;

      if (eventData) {
        // Track the existing event status so we can use resubmit vs submit appropriately
        setEventStatus(eventData.status || null);

        // Convert a full ISO datetime string into "YYYY-MM-DDTHH:mm" (local-naive)
        // for use in <input type="datetime-local">. Returns null when the input
        // is absent or unparseable so the caller can fall back to prev draft value.
        const toDateTimeLocal = (isoStr: string | undefined | null, datePart: string): string | null => {
          if (!isoStr) return null;
          try {
            const d = new Date(isoStr);
            if (isNaN(d.getTime())) return null;
            const hh = String(d.getUTCHours()).padStart(2, "0");
            const mm = String(d.getUTCMinutes()).padStart(2, "0");
            return `${datePart}T${hh}:${mm}`;
          } catch {
            return null;
          }
        };

        setDraft((prev) => {
          // ── Normalize date strings ──────────────────────────────────────
          const resolvedStartDate = eventData.startDate
            ? eventData.startDate.split("T")[0]
            : (eventData.eventDate ? eventData.eventDate.split("T")[0] : prev.startDate);
          const resolvedEndDate = eventData.endDate
            ? eventData.endDate.split("T")[0]
            : (eventData.eventDate ? eventData.eventDate.split("T")[0] : prev.endDate);

          // ── Normalize time strings (preserve prev if server has no value) ─
          const resolvedStartTime = toDateTimeLocal(eventData.startTime, resolvedStartDate) ?? prev.startTime;
          const resolvedEndTime = toDateTimeLocal(eventData.endTime, resolvedEndDate) ?? prev.endTime;

          return {
            ...prev,
            title: eventData.title || "",
            description: eventData.description || "",
            bannerUrl: eventData.bannerUrl || "",
            eventDate: resolvedStartDate,
            startDate: resolvedStartDate,
            endDate: resolvedEndDate,
            startTime: resolvedStartTime,
            endTime: resolvedEndTime,
            venue: eventData.venue || "",
            buildingName: eventData.buildingName || "",
            capacity: eventData.capacity != null ? String(eventData.capacity) : "",
            basicRules: eventData.basicRules || "",
            meetingLink: eventData.meetingLink || "",
            eventMode: (eventData.eventMode as "IN_PERSON" | "ONLINE" | "HYBRID") || "IN_PERSON",
            registrationDeadline: toDateTimeLocal(eventData.registrationDeadline, eventData.registrationDeadline ? eventData.registrationDeadline.split("T")[0] : resolvedEndDate) ?? "",
            maxScansPerTicket: eventData.maxScansPerTicket === 2 ? 2 : 1,
            coordinatorName: eventData.coordinatorName || "",
            coordinatorEmail: eventData.coordinatorEmail || "",
            coordinatorPhone: eventData.coordinatorPhone || "",
            communityId: eventData.communityId || prev.communityId,
            clubId: eventData.clubId || prev.clubId,
            // Hydrate dayLabels from the server's EventDay array.
            // Preserve existing titles when the server has no days yet.
            dayLabels: Array.isArray(eventData.days) && eventData.days.length > 0
              ? eventData.days.map((d: { dayNumber: number; title?: string; date: string; startTime?: string; endTime?: string; venue?: string; capacity?: number; meetingLink?: string }) => {
                const dateStr = d.date ? d.date.split("T")[0] : resolvedStartDate;
                return {
                  dayNumber: d.dayNumber,
                  title: d.title ?? `Day ${d.dayNumber}`,
                  date: d.date ? d.date.split("T")[0] : undefined,
                  startTime: toDateTimeLocal(d.startTime, dateStr) ?? undefined,
                  endTime: toDateTimeLocal(d.endTime, dateStr) ?? undefined,
                  venue: d.venue ?? undefined,
                  capacity: d.capacity ?? undefined,
                  meetingLink: d.meetingLink ?? undefined,
                };
              })
              : prev.dayLabels,
            agenda:
              agendaRes.status === "fulfilled" && Array.isArray(agendaRes.value)
                ? (agendaRes.value as AgendaItem[]).map((item: AgendaItem) => ({
                  ...item,
                  // Convert ISO datetime to datetime-local format (YYYY-MM-DDTHH:MM)
                  startTime: item.startTime ? item.startTime.slice(0, 16) : "",
                  endTime: item.endTime ? item.endTime.slice(0, 16) : "",
                }))
                : prev.agenda,
            speakers:
              speakersRes.status === "fulfilled" && Array.isArray(speakersRes.value)
                ? (speakersRes.value as Speaker[])
                : prev.speakers,
            sponsors:
              sponsorsRes.status === "fulfilled" && Array.isArray(sponsorsRes.value)
                ? (sponsorsRes.value as Sponsor[])
                : prev.sponsors,
          };
        });
        if (eventData.bannerUrl) setCover(eventData.bannerUrl);
      }

      // Check registration form
      const rawForm = formRes.status === "fulfilled" ? formRes.value : previewData?.registrationForm;
      if (rawForm && typeof rawForm === "object") {
        const formObj = rawForm as { selectedFields?: { key: string; required?: boolean; label?: string; inputType?: string; isCustom?: boolean; options?: string[] }[] };
        if (Array.isArray(formObj.selectedFields) && formObj.selectedFields.length > 0) {
          const libraryMap = new Map(REGISTRATION_FIELD_LIBRARY.map((f) => [f.key, f]));
          const loadedFields: RegistrationField[] = [];

          for (const item of formObj.selectedFields) {
            const def = libraryMap.get(item.key);
            if (def) {
              loadedFields.push({
                ...def,
                required: def.systemMandatory ? true : (item.required ?? false),
              });
            } else if (item.isCustom || item.key.startsWith("CUSTOM_")) {
              loadedFields.push({
                key: item.key,
                label: item.label || item.key,
                category: "CUSTOM",
                inputType: item.inputType || "TEXT",
                systemMandatory: false,
                required: item.required ?? false,
                isCustom: true,
                options: item.options,
              });
            }
          }

          if (loadedFields.length > 0) {
            setDraft((prev) => ({ ...prev, registrationFields: loadedFields }));
          }
        }
      }
      setLoadingInitial(false);
    });

    return () => {
      active = false;
    };
  }, [currentEventId]);

  const updateDraft = <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => {
    isDirtyRef.current = true;
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const handleCover = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setCover(dataUrl);
        updateDraft("bannerUrl", dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  // ─── Save Changes (steps 0-4: Basic Info, Details, Agenda, Speakers, Sponsors) ───
  const saveChanges = async () => {
    setSavingDraft(true);
    setDraftSaveSuccess("");
    setDraftSaveError("");
    try {
      let activeEventId = currentEventId;

      // ── Build the event payload, keeping dates in UTC to prevent timezone
      // shifting. The admin picks dates/times as local calendar values (e.g.
      // "18 Oct 2026", "09:00") so we must send them as UTC equivalents by
      // appending 'Z' directly to the date string, not by using new Date()
      // which interprets the string in local time and shifts it.
      const toUtcDate = (localDate: string) =>
        `${localDate}T00:00:00.000Z`;

      // For time fields the draft stores "YYYY-MM-DDTHH:mm". Split the two
      // parts and build a UTC ISO string so the HH:mm the admin typed is what
      // the backend stores, not HH:mm minus the UTC offset.
      const toUtcDateTime = (localDateTime: string) => {
        if (!localDateTime) return undefined;
        const [datePart, timePart] = localDateTime.split("T");
        if (!datePart || !timePart) return undefined;
        return `${datePart}T${timePart}:00.000Z`;
      };

      const eventPayload = {
        title: draft.title.trim() || "Untitled Event Draft",
        ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
        ...(draft.bannerUrl.trim() ? { bannerUrl: draft.bannerUrl.trim() } : {}),
        eventDate: toUtcDate(draft.eventDate),
        startDate: toUtcDate(draft.startDate),
        endDate: toUtcDate(draft.endDate),
        ...(draft.startTime ? { startTime: toUtcDateTime(draft.startTime) } : {}),
        ...(draft.endTime ? { endTime: toUtcDateTime(draft.endTime) } : {}),
        ...(draft.venue.trim() ? { venue: draft.venue.trim() } : {}),
        ...(draft.buildingName.trim() ? { buildingName: draft.buildingName.trim() } : {}),
        ...(draft.capacity && Number(draft.capacity) > 0 ? { capacity: Number(draft.capacity) } : {}),
        ...(draft.basicRules.trim() ? { basicRules: draft.basicRules.trim() } : {}),
        ...(draft.meetingLink.trim() && (draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") ? { meetingLink: draft.meetingLink.trim() } : {}),
        ...(draft.registrationDeadline ? { registrationDeadline: toUtcDateTime(draft.registrationDeadline) } : {}),
        maxScansPerTicket: draft.maxScansPerTicket,
        eventMode: draft.eventMode,
        ...(draft.coordinatorName.trim() ? { coordinatorName: draft.coordinatorName.trim() } : {}),
        ...(draft.coordinatorEmail.trim() ? { coordinatorEmail: draft.coordinatorEmail.trim() } : {}),
        ...(draft.coordinatorPhone.trim() ? { coordinatorPhone: draft.coordinatorPhone.trim() } : {}),
        ...(draft.communityId ? { communityId: draft.communityId } : {}),
        ...(draft.clubId ? { clubId: draft.clubId } : {}),
        ...(draft.dayLabels.length > 0 ? {
          dayLabels: draft.dayLabels.map((dl) => ({
            dayNumber: dl.dayNumber,
            ...(dl.title ? { title: dl.title } : {}),
            ...(dl.date ? { date: dl.date } : {}),
            ...(dl.startTime ? { startTime: toUtcDateTime(dl.startTime) } : {}),
            ...(dl.endTime ? { endTime: toUtcDateTime(dl.endTime) } : {}),
            ...(dl.venue?.trim() ? { venue: dl.venue.trim() } : {}),
            ...(dl.capacity && dl.capacity > 0 ? { capacity: Number(dl.capacity) } : {}),
            ...(dl.meetingLink?.trim() && (draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") ? { meetingLink: dl.meetingLink.trim() } : {}),
          })),
        } : {}),
      };

      if (activeEventId) {
        await api.events.update(activeEventId, eventPayload);
      } else {
        const created = await api.events.create(eventPayload);
        activeEventId = created.id;
        setCurrentEventId(created.id);
        window.history.replaceState(null, "", `${window.location.pathname}?event=${created.id}`);
      }

      // Save agenda items — skip rows with no meaningful title
      if (activeEventId && draft.agenda.length > 0) {
        for (const item of draft.agenda) {
          if (!item.title?.trim()) continue;          // skip blank/unsaved rows

          // Convert datetime-local format (YYYY-MM-DDTHH:MM) to ISO
          const convertToISO = (localDT: string | undefined) => {
            if (!localDT) return undefined;
            // If already in ISO format, return as is
            if (localDT.includes('Z') || localDT.includes('+')) return localDT;
            // Otherwise convert from datetime-local to UTC ISO
            return `${localDT}:00.000Z`;
          };

          // Ensure startTime is always provided
          const startTime = convertToISO(item.startTime);
          if (!startTime) continue; // Skip if no start time

          const agendaPayload: AgendaRequest = {
            title: item.title || "Session",
            description: item.description,
            ...(item.sessionType ? { sessionType: item.sessionType } : {}),
            startTime,
            ...(item.endTime ? { endTime: convertToISO(item.endTime) } : {}),
            displayOrder: item.displayOrder,
          };
          if (item.id) {
            await api.events.agenda.update(activeEventId, item.id, agendaPayload).catch(() => { });
          } else {
            const saved = await api.events.agenda.create(activeEventId, agendaPayload);
            // update local id so re-saves don't duplicate
            setDraft((prev) => ({
              ...prev,
              agenda: prev.agenda.map((a) =>
                a === item ? { ...a, id: saved.id } : a
              ),
            }));
          }
        }
      }

      // Save speakers
      if (activeEventId && draft.speakers.length > 0) {
        for (const speaker of draft.speakers) {
          const speakerPayload = {
            name: speaker.name || "Speaker",
            designation: speaker.designation || undefined,
            organization: speaker.organization || undefined,
            bio: speaker.bio || undefined,
            photoUrl: speaker.photoUrl || undefined,
            linkedinUrl: speaker.linkedinUrl || undefined,
            displayOrder: speaker.displayOrder ?? 1,
          };
          if (speaker.id) {
            await api.events.speakers.update(activeEventId, speaker.id, speakerPayload).catch(() => { });
          } else {
            const saved = await api.events.speakers.create(activeEventId, speakerPayload);
            setDraft((prev) => ({
              ...prev,
              speakers: prev.speakers.map((s) =>
                s === speaker ? { ...s, id: saved.id } : s
              ),
            }));
          }
        }
      }

      // Save sponsors
      if (activeEventId && draft.sponsors.length > 0) {
        for (const sponsor of draft.sponsors) {
          const sponsorPayload = {
            name: sponsor.name || "Sponsor",
            logoUrl: sponsor.logoUrl || undefined,
            description: sponsor.description || undefined,
            websiteUrl: sponsor.websiteUrl || undefined,
            sponsorshipLevel: sponsor.sponsorshipLevel || undefined,
            displayOrder: sponsor.displayOrder ?? 1,
          };
          if (sponsor.id) {
            await api.events.sponsors.update(activeEventId, sponsor.id, sponsorPayload).catch(() => { });
          } else {
            const saved = await api.events.sponsors.create(activeEventId, sponsorPayload);
            setDraft((prev) => ({
              ...prev,
              sponsors: prev.sponsors.map((s) =>
                s === sponsor ? { ...s, id: saved.id } : s
              ),
            }));
          }
        }
      }

      setDraftSaveSuccess("Changes saved successfully!");
      setTimeout(() => setDraftSaveSuccess(""), 4000);
      return true;
    } catch (error) {
      setDraftSaveError(getApiErrorMessage(error));
      setTimeout(() => setDraftSaveError(""), 5000);
      return false;
    } finally {
      setSavingDraft(false);
    }
  };

  const saveRegistrationForm = async () => {
    setSavingRegistrationForm(true);
    setSaveSuccessMessage("");
    setSaveErrorMessage("");

    try {
      let activeEventId = currentEventId;

      // If no eventId exists yet, create the event draft first
      if (!activeEventId) {
        const created = await api.events.create({
          title: draft.title.trim() || "Untitled Event Draft",
          ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
          ...(draft.bannerUrl.trim() ? { bannerUrl: draft.bannerUrl.trim() } : {}),
          eventDate: `${draft.eventDate}T00:00:00.000Z`,
          startDate: `${draft.startDate}T00:00:00.000Z`,
          endDate: `${draft.endDate}T00:00:00.000Z`,
          ...(draft.startTime ? { startTime: `${draft.startTime.slice(0, 10)}T${draft.startTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.endTime ? { endTime: `${draft.endTime.slice(0, 10)}T${draft.endTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.venue.trim() ? { venue: draft.venue.trim() } : {}),
          ...(draft.communityId ? { communityId: draft.communityId } : {}),
          ...(draft.clubId ? { clubId: draft.clubId } : {}),
          ...(draft.dayLabels.length > 0 ? { dayLabels: draft.dayLabels } : {}),
        });
        activeEventId = created.id;
        setCurrentEventId(created.id);
        const nextUrl = window.location.pathname + `?event=${created.id}`;
        window.history.replaceState(null, "", nextUrl);
      }

      const selectedFields = draft.registrationFields.map((field) => ({
        key: field.key,
        required: field.systemMandatory ? true : (field.required ?? false),
        ...(field.isCustom ? {
          isCustom: true,
          label: field.label,
          inputType: field.inputType,
          ...(field.options && field.options.length > 0 ? { options: field.options } : {}),
        } : {}),
      }));

      if (draft.registrationDeadline) {
        await api.events.update(activeEventId, {
          registrationDeadline: `${draft.registrationDeadline.slice(0, 10)}T${draft.registrationDeadline.slice(11, 16)}:00.000Z`,
        });
      }

      try {
        await api.events.registrationForm.update(activeEventId, { selectedFields });
      } catch {
        await api.events.registrationForm.create(activeEventId, { selectedFields });
      }

      setSaveSuccessMessage("Registration form saved successfully! All fields will appear on the event page.");
      setTimeout(() => setSaveSuccessMessage(""), 5000);
      return true;
    } catch (error) {
      setSaveErrorMessage(getApiErrorMessage(error));
      return false;
    } finally {
      setSavingRegistrationForm(false);
    }
  };

  const saveTicketSettings = async () => {
    setSavingTicketSettings(true);
    setTicketSaveSuccess("");
    setTicketSaveError("");

    try {
      let activeEventId = currentEventId;

      if (!activeEventId) {
        const created = await api.events.create({
          title: draft.title.trim() || "Untitled Event Draft",
          ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
          ...(draft.bannerUrl.trim() ? { bannerUrl: draft.bannerUrl.trim() } : {}),
          eventDate: `${draft.eventDate}T00:00:00.000Z`,
          startDate: `${draft.startDate}T00:00:00.000Z`,
          endDate: `${draft.endDate}T00:00:00.000Z`,
          ...(draft.startTime ? { startTime: `${draft.startTime.slice(0, 10)}T${draft.startTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.endTime ? { endTime: `${draft.endTime.slice(0, 10)}T${draft.endTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.venue.trim() ? { venue: draft.venue.trim() } : {}),
          ...(draft.communityId ? { communityId: draft.communityId } : {}),
          ...(draft.clubId ? { clubId: draft.clubId } : {}),
          ticketReleaseMode: draft.ticketReleaseMode,
          ticketReleaseHours: draft.ticketReleaseHours,
          ticketReleaseCustomDate: draft.ticketReleaseCustomDate || undefined,
          scannedFieldsConfig: draft.scannedFieldsConfig,
          ...(draft.dayLabels.length > 0 ? { dayLabels: draft.dayLabels } : {}),
        });
        activeEventId = created.id;
        setCurrentEventId(created.id);
        const nextUrl = window.location.pathname + `?event=${created.id}`;
        window.history.replaceState(null, "", nextUrl);
      }

      await api.events.ticketSettings.update(activeEventId, {
        ticketReleaseMode: draft.ticketReleaseMode,
        ticketReleaseHours: draft.ticketReleaseHours,
        ticketReleaseCustomDate: draft.ticketReleaseCustomDate || undefined,
        scannedFieldsConfig: draft.scannedFieldsConfig,
        maxScansPerTicket: draft.maxScansPerTicket,
      });

      setTicketSaveSuccess("Ticket release schedule and volunteer scanner settings saved successfully!");
      setTimeout(() => setTicketSaveSuccess(""), 5000);
      return true;
    } catch (error) {
      setTicketSaveError(getApiErrorMessage(error));
      return false;
    } finally {
      setSavingTicketSettings(false);
    }
  };

  // Unified autosave runner for Steps 1–8
  const performAutosave = async (targetStep: number = step): Promise<boolean> => {
    if (saveInFlightRef.current) {
      return saveInFlightRef.current;
    }
    if (targetStep >= 8 || !accessToken) return true;

    const run = (async () => {
      setAutosaveStatus("saving");
      setAutosaveError("");
      let ok = true;
      try {
        if (targetStep <= 4) {
          ok = await saveChanges();
        } else if (targetStep === 5) {
          ok = await saveRegistrationForm();
        } else if (targetStep === 6) {
          ok = await saveTicketSettings();
        } else {
          // Step 08 (Theme Select placeholder) has no backend fields yet
          ok = true;
        }
        if (ok) {
          isDirtyRef.current = false;
          setAutosaveStatus("saved");
        } else {
          setAutosaveStatus("error");
          setAutosaveError("Couldn't save changes");
        }
        return ok;
      } catch (e) {
        setAutosaveStatus("error");
        setAutosaveError(getApiErrorMessage(e) || "Couldn't save changes");
        return false;
      } finally {
        saveInFlightRef.current = null;
      }
    })();

    saveInFlightRef.current = run;
    return run;
  };

  // Debounced autosave (~700ms) on draft changes in Steps 1–8
  useEffect(() => {
    if (loadingInitial || step >= 8 || !isDirtyRef.current) return;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      if (isDirtyRef.current) {
        void performAutosave(step);
      }
    }, 700);
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [draft, step, loadingInitial]);

  // Flush/await autosave before advancing to the next step
  const handleNextStep = async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    const currentStepLabel = STEPS[step]?.label || `Step ${step + 1}`;
    let ok = true;
    if (saveInFlightRef.current) {
      ok = await saveInFlightRef.current;
    } else if (isDirtyRef.current || (!currentEventId && step < 7)) {
      ok = await performAutosave(step);
    }
    if (!ok) return;

    const nextIdx = Math.min(STEPS.length - 1, step + 1);
    setStep(nextIdx);
    setAutosaveStatus("saved");
    setStepTransitionNote(`${currentStepLabel} saved · Moved to Step ${nextIdx + 1}`);
    setTimeout(() => setStepTransitionNote(""), 3500);
  };

  const publish = async () => {
    setPublishError("");
    setPublishing(true);

    // ── Determine the action based on current event status ──────────────────
    // APPROVED / PUBLISHED / PENDING_APPROVAL → just PATCH, never re-submit.
    // CHANGES_REQUESTED → PATCH + resubmit.
    // DRAFT / null (new) → PATCH/create + submit.
    const isExistingLiveEvent =
      eventStatus === "APPROVED" ||
      eventStatus === "PUBLISHED" ||
      eventStatus === "PENDING_APPROVAL";

    try {
      let activeEventId = currentEventId;

      if (activeEventId) {
        await api.events.update(activeEventId, {
          title: draft.title.trim(),
          ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
          ...(draft.bannerUrl.trim() ? { bannerUrl: draft.bannerUrl.trim() } : {}),
          eventDate: `${draft.eventDate}T00:00:00.000Z`,
          startDate: `${draft.startDate}T00:00:00.000Z`,
          endDate: `${draft.endDate}T00:00:00.000Z`,
          ...(draft.startTime ? { startTime: `${draft.startTime.slice(0, 10)}T${draft.startTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.endTime ? { endTime: `${draft.endTime.slice(0, 10)}T${draft.endTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.venue.trim() ? { venue: draft.venue.trim() } : {}),
          ...(draft.buildingName.trim() ? { buildingName: draft.buildingName.trim() } : {}),
          ...(draft.capacity && Number(draft.capacity) > 0 ? { capacity: Number(draft.capacity) } : {}),
          ...(draft.basicRules.trim() ? { basicRules: draft.basicRules.trim() } : {}),
          ...(draft.meetingLink.trim() && (draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") ? { meetingLink: draft.meetingLink.trim() } : {}),
          ...(draft.registrationDeadline ? { registrationDeadline: `${draft.registrationDeadline.slice(0, 10)}T${draft.registrationDeadline.slice(11, 16)}:00.000Z` } : {}),
          maxScansPerTicket: draft.maxScansPerTicket,
          eventMode: draft.eventMode,
          ...(draft.coordinatorName.trim() ? { coordinatorName: draft.coordinatorName.trim() } : {}),
          ...(draft.coordinatorEmail.trim() ? { coordinatorEmail: draft.coordinatorEmail.trim() } : {}),
          ...(draft.coordinatorPhone.trim() ? { coordinatorPhone: draft.coordinatorPhone.trim() } : {}),
          ...(draft.communityId ? { communityId: draft.communityId } : {}),
          ...(draft.clubId ? { clubId: draft.clubId } : {}),
          ...(draft.dayLabels.length > 0 ? {
            dayLabels: draft.dayLabels.map((dl) => ({
              dayNumber: dl.dayNumber,
              ...(dl.title ? { title: dl.title } : {}),
              ...(dl.date ? { date: dl.date } : {}),
              ...(dl.startTime ? { startTime: `${dl.startTime.slice(0, 10)}T${dl.startTime.slice(11, 16)}:00.000Z` } : {}),
              ...(dl.endTime ? { endTime: `${dl.endTime.slice(0, 10)}T${dl.endTime.slice(11, 16)}:00.000Z` } : {}),
              ...(dl.venue?.trim() ? { venue: dl.venue.trim() } : {}),
              ...(dl.capacity && dl.capacity > 0 ? { capacity: Number(dl.capacity) } : {}),
              ...(dl.meetingLink?.trim() && (draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") ? { meetingLink: dl.meetingLink.trim() } : {}),
            })),
          } : {}),
        });
      } else {
        const created = await api.events.create({
          title: draft.title.trim(),
          ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
          ...(draft.bannerUrl.trim() ? { bannerUrl: draft.bannerUrl.trim() } : {}),
          eventDate: `${draft.eventDate}T00:00:00.000Z`,
          startDate: `${draft.startDate}T00:00:00.000Z`,
          endDate: `${draft.endDate}T00:00:00.000Z`,
          ...(draft.startTime ? { startTime: `${draft.startTime.slice(0, 10)}T${draft.startTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.endTime ? { endTime: `${draft.endTime.slice(0, 10)}T${draft.endTime.slice(11, 16)}:00.000Z` } : {}),
          ...(draft.venue.trim() ? { venue: draft.venue.trim() } : {}),
          ...(draft.buildingName.trim() ? { buildingName: draft.buildingName.trim() } : {}),
          ...(draft.capacity && Number(draft.capacity) > 0 ? { capacity: Number(draft.capacity) } : {}),
          ...(draft.basicRules.trim() ? { basicRules: draft.basicRules.trim() } : {}),
          ...(draft.meetingLink.trim() && (draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") ? { meetingLink: draft.meetingLink.trim() } : {}),
          ...(draft.registrationDeadline ? { registrationDeadline: `${draft.registrationDeadline.slice(0, 10)}T${draft.registrationDeadline.slice(11, 16)}:00.000Z` } : {}),
          maxScansPerTicket: draft.maxScansPerTicket,
          eventMode: draft.eventMode,
          ...(draft.coordinatorName.trim() ? { coordinatorName: draft.coordinatorName.trim() } : {}),
          ...(draft.coordinatorEmail.trim() ? { coordinatorEmail: draft.coordinatorEmail.trim() } : {}),
          ...(draft.coordinatorPhone.trim() ? { coordinatorPhone: draft.coordinatorPhone.trim() } : {}),
          ...(draft.communityId ? { communityId: draft.communityId } : {}),
          ...(draft.clubId ? { clubId: draft.clubId } : {}),
          ...(draft.dayLabels.length > 0 ? { dayLabels: draft.dayLabels } : {}),
        });
        activeEventId = created.id;
        setCurrentEventId(created.id);
      }

      // Save Registration Form
      if (activeEventId) {
        const selectedFields = draft.registrationFields.map((field) => ({
          key: field.key,
          required: field.systemMandatory ? true : (field.required ?? false),
          ...(field.isCustom ? {
            isCustom: true,
            label: field.label,
            inputType: field.inputType,
            ...(field.options && field.options.length > 0 ? { options: field.options } : {}),
          } : {}),
        }));
        try {
          await api.events.registrationForm.update(activeEventId, { selectedFields });
        } catch {
          await api.events.registrationForm.create(activeEventId, { selectedFields });
        }

        // Save agenda items - create new ones and update existing ones
        for (const item of draft.agenda) {
          if (!item.title?.trim()) continue; // skip blank rows

          // Convert datetime-local format (YYYY-MM-DDTHH:MM) to ISO
          const convertToISO = (localDT: string | undefined) => {
            if (!localDT) return undefined;
            // If already in ISO format, return as is
            if (localDT.includes('Z') || localDT.includes('+')) return localDT;
            // Otherwise convert from datetime-local to UTC ISO
            return `${localDT}:00.000Z`;
          };

          // Ensure startTime is always provided
          const startTime = convertToISO(item.startTime);
          if (!startTime) continue; // Skip if no start time

          const agendaPayload: AgendaRequest = {
            title: item.title,
            description: item.description,
            ...(item.sessionType ? { sessionType: item.sessionType } : {}),
            startTime,
            ...(item.endTime ? { endTime: convertToISO(item.endTime) } : {}),
            displayOrder: item.displayOrder,
          };

          try {
            if (item.id) {
              await api.events.agenda.update(activeEventId, item.id, agendaPayload);
            } else {
              await api.events.agenda.create(activeEventId, agendaPayload);
            }
          } catch { /* non-blocking */ }
        }

        // Save speakers - create new ones and update existing ones
        for (const speaker of draft.speakers) {
          if (!speaker.name?.trim()) continue; // skip blank rows

          const speakerPayload = {
            name: speaker.name,
            designation: speaker.designation || undefined,
            organization: speaker.organization || undefined,
            bio: speaker.bio || undefined,
            photoUrl: speaker.photoUrl || undefined,
            linkedinUrl: speaker.linkedinUrl || undefined,
            displayOrder: speaker.displayOrder ?? 1,
          };

          try {
            if (speaker.id) {
              await api.events.speakers.update(activeEventId, speaker.id, speakerPayload);
            } else {
              await api.events.speakers.create(activeEventId, speakerPayload);
            }
          } catch { /* non-blocking */ }
        }

        // Save sponsors - create new ones and update existing ones
        for (const sponsor of draft.sponsors) {
          if (!sponsor.name?.trim()) continue; // skip blank rows

          const sponsorPayload = {
            name: sponsor.name,
            logoUrl: sponsor.logoUrl || undefined,
            description: sponsor.description || undefined,
            websiteUrl: sponsor.websiteUrl || undefined,
            sponsorshipLevel: sponsor.sponsorshipLevel || undefined,
            displayOrder: sponsor.displayOrder ?? 1,
          };

          try {
            if (sponsor.id) {
              await api.events.sponsors.update(activeEventId, sponsor.id, sponsorPayload);
            } else {
              await api.events.sponsors.create(activeEventId, sponsorPayload);
            }
          } catch { /* non-blocking */ }
        }

        // Submit or Resubmit for approval depending on current event status
        try {
          if (isExistingLiveEvent) {
            // APPROVED / PUBLISHED / PENDING_APPROVAL — just save, no status change.
            // The PATCH above already persisted all changes; nothing more to do.
          } else if (eventStatus === "CHANGES_REQUESTED") {
            await api.events.resubmit(activeEventId);
            setEventStatus("PENDING_APPROVAL");
          } else {
            await api.events.submit(activeEventId);
            setEventStatus("PENDING_APPROVAL");
          }
        } catch {
          // Non-blocking: may already be submitted
        }
      }

      setSaved(true);
      // Redirect to My Events so the new PENDING_APPROVAL status is visible
      setTimeout(() => router.push("/admin/events"), 1800);
    } catch (error) {
      setPublishError(getApiErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  };

  const addSpeaker = () =>
    updateDraft("speakers", [
      ...draft.speakers,
      {
        id: "",
        name: "",
        designation: "",
        organization: "",
        bio: "",
        photoUrl: "",
        linkedinUrl: "",
        displayOrder: draft.speakers.length + 1,
      },
    ]);

  const updateSpeaker = (index: number, key: keyof Speaker, value: string | number) => {
    updateDraft("speakers", draft.speakers.map((speaker, i) => (i === index ? { ...speaker, [key]: value } : speaker)));
  };

  return (
    <div className="pb-32 w-full min-w-0">
      <div className="flex items-start justify-between gap-4 mb-7">
        <div>
          <Link
            href="/admin/events"
            className="inline-flex items-center gap-2 text-[0.78rem] text-[var(--col-secondary)] hover:text-[var(--col-primary)] transition-colors mb-3 font-[family-name:var(--font-ui)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to events
          </Link>
          <h1 className="text-[clamp(1.35rem,2.5vw,1.85rem)] font-bold tracking-[-0.03em] leading-[1.1] text-[var(--col-primary)] font-[family-name:var(--font-display)]">
            {currentEventId ? "Edit Event" : "Create New Event"}
            <span className="text-[var(--accent)] font-[family-name:var(--font-cursive)] font-normal"> .</span>
          </h1>
          <p className="mt-2 text-[0.84rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
            Build an event attendees will remember with custom registration fields.
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 text-[0.68rem] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
          <span className="w-2 h-2 rounded-full bg-[var(--positive)]" /> {currentEventId ? "Editing saved event" : "Draft"}
        </div>
      </div>

      {loadingInitial ? (
        <div className="py-16 text-center text-[0.85rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
          Loading event details...
        </div>
      ) : (
        <>
          {/* Steps Wizard Bar — desktop: scrollable pill row | mobile: compact indicator */}
          <div className="flex sm:hidden items-center justify-between mb-4 px-1">
            <span className="text-[0.72rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-mono)]">
              Step {step + 1} of {STEPS.length}
            </span>
            <span className="text-[0.72rem] font-medium text-[var(--accent)] font-[family-name:var(--font-display)]">
              {STEPS[step]?.label}
            </span>
          </div>
          <div className="hidden sm:flex gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none">
            {STEPS.map((item, index) => {
              const active = index === step;
              const complete = index < step;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setStep(index)}
                  className="min-w-[110px] sm:min-w-[125px] flex-1 text-left group outline-none focus:outline-none select-none cursor-pointer"
                >
                  <div className={`flex items-center gap-2 mb-2 ${active ? "text-[var(--col-primary)]" : "text-[var(--col-dim)]"}`}>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[0.62rem] font-semibold font-[family-name:var(--font-mono)] transition-all ${active
                        ? "bg-[var(--col-primary)] text-[var(--bg)] shadow-sm"
                        : complete
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--line)]"
                        }`}
                    >
                      {complete ? <Check className="w-3.5 h-3.5" /> : index + 1}
                    </span>
                    <span className="text-[0.7rem] font-medium whitespace-nowrap font-[family-name:var(--font-ui)]">
                      {item.label}
                    </span>
                  </div>
                  <div
                    className={`h-1 rounded-full transition-colors ${active ? "bg-[var(--accent)]" : complete ? "bg-[var(--accent)]/50" : "bg-[var(--line-soft)]"
                      }`}
                  />
                  <p className="mt-1 text-[0.58rem] text-[var(--col-dim)] whitespace-nowrap font-[family-name:var(--font-mono)]">
                    {item.caption}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Main Full-Width Form Container */}
          <div
            className="w-full min-w-0"
            onBlurCapture={(e) => {
              const tag = (e.target as HTMLElement)?.tagName;
              if (step < 8 && isDirtyRef.current && (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT")) {
                if (debounceTimerRef.current) {
                  clearTimeout(debounceTimerRef.current);
                  debounceTimerRef.current = null;
                }
                void performAutosave(step);
              }
            }}
          >
            <Squircle cornerRadius={24} cornerSmoothing={1} className="p-5 sm:p-7 min-h-[520px] w-full min-w-0" style={glassStyle}>
              {step === 0 && (
                <BasicInfo
                  draft={draft}
                  updateDraft={updateDraft}
                  cover={cover}
                  handleCover={handleCover}
                  setCover={setCover}
                  availableCommunities={availableCommunities}
                  availableClubs={availableClubs}
                  loadingAssignments={loadingAssignments}
                  isStudent={user?.role === "PARTICIPANT"}
                />
              )}
              {step === 1 && <Details draft={draft} updateDraft={updateDraft} />}
              {step === 2 && (
                <Agenda
                  agenda={draft.agenda}
                  dayLabels={draft.dayLabels}
                  startDate={draft.startDate}
                  endDate={draft.endDate}
                  defaultStartTime={draft.startTime}
                  defaultEndTime={draft.endTime}
                  eventId={currentEventId}
                  addAgenda={(dayDate?: string) => {
                    const base = dayDate || draft.startDate || draft.startTime?.slice(0, 10) || new Date().toISOString().split("T")[0];
                    const tp = draft.startTime ? draft.startTime.slice(11, 16) : "09:00";
                    const tpEnd = draft.endTime ? draft.endTime.slice(11, 16) : "17:00";
                    updateDraft("agenda", [
                      ...draft.agenda,
                      { id: "", title: "", description: "", startTime: `${base}T${tp}`, endTime: `${base}T${tpEnd}`, displayOrder: draft.agenda.length + 1 },
                    ]);
                  }}
                  updateAgenda={(index, key, value) =>
                    updateDraft("agenda", draft.agenda.map((item, i) => (i === index ? { ...item, [key]: value } : item)))
                  }
                  removeAgenda={async (index) => {
                    const item = draft.agenda[index];
                    // If item has an ID, delete it from backend first
                    if (item.id && currentEventId) {
                      try {
                        await api.events.agenda.remove(currentEventId, item.id);
                      } catch (error) {
                        console.error("Failed to delete agenda item:", error);
                        // Show error to user
                        setDraftSaveError("Failed to delete session. Please try again.");
                        setTimeout(() => setDraftSaveError(""), 3000);
                        return; // Don't remove from UI if API call failed
                      }
                    }
                    // Remove from local state
                    updateDraft(
                      "agenda",
                      draft.agenda.filter((_, i) => i !== index).map((item, i) => ({ ...item, displayOrder: i + 1 }))
                    );
                  }}
                />
              )}
              {step === 3 && (
                <Speakers
                  speakers={draft.speakers}
                  eventId={currentEventId}
                  addSpeaker={addSpeaker}
                  updateSpeaker={updateSpeaker}
                  removeSpeaker={async (index) => {
                    const speaker = draft.speakers[index];
                    // If speaker has an ID, delete it from backend first
                    if (speaker.id && currentEventId) {
                      try {
                        await api.events.speakers.remove(currentEventId, speaker.id);
                      } catch (error) {
                        console.error("Failed to delete speaker:", error);
                        setDraftSaveError("Failed to delete speaker. Please try again.");
                        setTimeout(() => setDraftSaveError(""), 3000);
                        return;
                      }
                    }
                    updateDraft(
                      "speakers",
                      draft.speakers.filter((_, i) => i !== index).map((speaker, i) => ({ ...speaker, displayOrder: i + 1 }))
                    );
                  }}
                />
              )}
              {step === 4 && (
                <Sponsors
                  sponsors={draft.sponsors}
                  eventId={currentEventId}
                  addSponsor={() =>
                    updateDraft("sponsors", [
                      ...draft.sponsors,
                      { id: "", name: "", logoUrl: "", description: "", websiteUrl: "", sponsorshipLevel: "", displayOrder: draft.sponsors.length + 1 },
                    ])
                  }
                  updateSponsor={(index, key, value) =>
                    updateDraft("sponsors", draft.sponsors.map((item, i) => (i === index ? { ...item, [key]: value } : item)))
                  }
                  removeSponsor={async (index) => {
                    const sponsor = draft.sponsors[index];
                    // If sponsor has an ID, delete it from backend first
                    if (sponsor.id && currentEventId) {
                      try {
                        await api.events.sponsors.remove(currentEventId, sponsor.id);
                      } catch (error) {
                        console.error("Failed to delete sponsor:", error);
                        setDraftSaveError("Failed to delete sponsor. Please try again.");
                        setTimeout(() => setDraftSaveError(""), 3000);
                        return;
                      }
                    }
                    updateDraft(
                      "sponsors",
                      draft.sponsors.filter((_, i) => i !== index).map((item, i) => ({ ...item, displayOrder: i + 1 }))
                    );
                  }}
                />
              )}
              {step === 5 && (
                <RegistrationFormBuilder
                  draft={draft}
                  updateDraft={updateDraft}
                  onSaveRegistrationForm={saveRegistrationForm}
                  savingRegistrationForm={savingRegistrationForm}
                  saveSuccessMessage={saveSuccessMessage}
                  saveErrorMessage={saveErrorMessage}
                />
              )}
              {step === 6 && (
                <TicketsAndVolunteersStep
                  draft={draft}
                  updateDraft={updateDraft}
                  eventId={currentEventId}
                  saveTicketSettings={saveTicketSettings}
                  savingTicketSettings={savingTicketSettings}
                  ticketSaveSuccess={ticketSaveSuccess}
                  ticketSaveError={ticketSaveError}
                />
              )}
              {step === 7 && <ThemeSelect />}
              {step === 8 && (
                <PublishReview
                  draft={draft}
                  cover={cover}
                  onPublish={publish}
                  publishing={publishing}
                  eventStatus={eventStatus}
                  isExistingLiveEvent={!!(eventStatus === "APPROVED" || eventStatus === "PUBLISHED" || eventStatus === "PENDING_APPROVAL")}
                  onJumpToStep={(idx) => setStep(idx)}
                  orgName={
                    draft.communityId
                      ? availableCommunities.find((c) => c.id === draft.communityId)?.name
                      : draft.clubId
                        ? availableClubs.find((c) => c.id === draft.clubId)?.name
                        : undefined
                  }
                />
              )}
            </Squircle>
          </div>
        </>
      )}

      {/* Fixed Bottom Wizard Navigation */}
      <div className="fixed bottom-0 left-0 md:left-[260px] right-0 z-40 border-t border-[#E7E2DA] bg-[#FAF8F5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 text-[0.72rem] text-[#78716C] font-[family-name:var(--font-mono)]">
            <span className="font-semibold text-[#1C1917]">
              Step {step + 1} of {STEPS.length} · {STEPS[step]?.label}
            </span>
            {step < 8 && (
              <>
                {autosaveStatus === "saving" && (
                  <span className="inline-flex items-center gap-1.5 text-[#57534E]">
                    <svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Saving changes...
                  </span>
                )}
                {autosaveStatus === "saved" && (
                  <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                    <Check className="w-3 h-3" />
                    All changes saved
                  </span>
                )}
                {autosaveStatus === "error" && (
                  <span className="inline-flex items-center gap-1.5 text-red-700 font-medium">
                    {autosaveError || "Couldn't save changes"} —
                    <button
                      type="button"
                      onClick={() => void performAutosave(step)}
                      className="underline font-semibold hover:opacity-80 cursor-pointer"
                    >
                      Retry
                    </button>
                  </span>
                )}
                {stepTransitionNote && (
                  <span className="text-[#C2592B] font-medium">
                    {stepTransitionNote}
                  </span>
                )}
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 text-[0.76rem] font-medium text-[#1C1917] bg-white border border-[#E7E2DA] rounded-[12px] hover:bg-[#F5F0E8] transition-colors font-[family-name:var(--font-ui)] cursor-pointer"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => void handleNextStep()}
                disabled={autosaveStatus === "saving"}
                className="inline-flex items-center gap-2 px-5 py-2 text-[0.76rem] font-semibold bg-[#141413] text-white rounded-[12px] hover:opacity-90 transition-opacity font-[family-name:var(--font-display)] disabled:opacity-50 cursor-pointer"
              >
                {autosaveStatus === "saving" ? "Saving..." : "Next Step"} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={publish}
                disabled={publishing || !accessToken}
                className="inline-flex items-center gap-2 px-5 py-2 text-[0.76rem] font-semibold bg-[#C2592B] text-white rounded-[12px] hover:opacity-90 transition-opacity font-[family-name:var(--font-display)] disabled:opacity-50 cursor-pointer"
              >
                {publishing
                  ? "Saving..."
                  : (eventStatus === "APPROVED" || eventStatus === "PUBLISHED" || eventStatus === "PENDING_APPROVAL")
                    ? "Save Changes"
                    : eventStatus === "CHANGES_REQUESTED"
                      ? "Resubmit for Approval"
                      : "Submit for Approval"
                }
                <Check className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {publishError && (
        <div className="fixed bottom-20 right-6 z-[300] max-w-sm px-4 py-3 rounded-[12px] bg-white text-red-700 text-[0.76rem] font-medium font-[family-name:var(--font-ui)] shadow-xl border border-red-200">
          {publishError}
        </div>
      )}

      {saved && (
        <div className="fixed inset-0 z-[550] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[22px] border border-[var(--line-soft)] bg-white p-6 text-center shadow-2xl space-y-3">
            <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-[1.1rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
              {eventStatus === "PENDING_APPROVAL" ? "Sent for Approval" : "Changes Saved"}
            </h3>
            <p className="text-[0.8rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
              {eventStatus === "PENDING_APPROVAL"
                ? "Your event has been submitted and its status is now Pending Approval. Redirecting to My Events..."
                : "Your event changes have been saved. Redirecting to My Events..."}
            </p>
            <button
              type="button"
              onClick={() => router.push("/admin/events")}
              className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-[12px] bg-[var(--accent)] text-white text-[0.78rem] font-semibold font-[family-name:var(--font-display)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              Go to My Events
            </button>
          </div>
        </div>
      )}
      {draftSaveSuccess && (
        <div className="fixed bottom-20 right-6 z-[300] max-w-sm px-4 py-3 rounded-[12px] bg-white border border-emerald-200 text-[#15803D] text-[0.76rem] font-medium font-[family-name:var(--font-ui)] shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[#15803D]" />
          {draftSaveSuccess}
        </div>
      )}
      {draftSaveError && (
        <div className="fixed bottom-20 right-6 z-[300] max-w-sm px-4 py-3 rounded-[12px] bg-white text-red-700 text-[0.76rem] font-medium font-[family-name:var(--font-ui)] shadow-xl border border-red-200">
          {draftSaveError}
        </div>
      )}
      {saved && (
        <div className="fixed bottom-20 right-5 z-[300] px-5 py-3.5 rounded-[14px] bg-[var(--col-primary)] text-[var(--bg)] text-[0.76rem] font-[family-name:var(--font-ui)] shadow-2xl flex items-center gap-3">
          <span>Event saved and submitted successfully!</span>
          <button
            type="button"
            onClick={() => {
              setSaved(false);
              router.push("/admin/events");
            }}
            className="text-[var(--accent-light)] font-bold hover:underline cursor-pointer"
          >
            View my events &rarr;
          </button>
        </div>
      )}
    </div>
  );
}

function BasicInfo({
  draft,
  updateDraft,
  cover,
  handleCover,
  setCover,
  availableCommunities,
  availableClubs,
  loadingAssignments,
  isStudent,
}: {
  draft: EventDraft;
  updateDraft: <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void;
  cover: string | null;
  handleCover: (e: React.ChangeEvent<HTMLInputElement>) => void;
  setCover: (c: string | null) => void;
  availableCommunities: Array<{ id: string; name: string }>;
  availableClubs: Array<{ id: string; name: string }>;
  loadingAssignments: boolean;
  isStudent: boolean;
}) {
  const selectedOrgValue = draft.communityId
    ? `community:${draft.communityId}`
    : draft.clubId
      ? `club:${draft.clubId}`
      : "";

  const handleOrgChange = (val: string) => {
    if (!val) {
      updateDraft("communityId", undefined);
      updateDraft("clubId", undefined);
    } else if (val.startsWith("community:")) {
      updateDraft("communityId", val.replace("community:", ""));
      updateDraft("clubId", undefined);
    } else if (val.startsWith("club:")) {
      updateDraft("clubId", val.replace("club:", ""));
      updateDraft("communityId", undefined);
    }
  };

  const hasAnyAssignment = availableCommunities.length > 0 || availableClubs.length > 0;

  return (
    <div>
      <StepIntro number="01" title="The Essentials" description="Give your event an engaging title, organization scope, description, and banner." />
      <div className="space-y-5 mt-7">
        {/* Organizing Entity */}
        <div>
          <label className={labelClass}>
            Organizing Community / Club {isStudent ? "(Required)" : "(Optional)"}
          </label>
          {loadingAssignments ? (
            <div className="py-2.5 px-4 text-[0.78rem] text-[var(--col-dim)] font-[family-name:var(--font-ui)]">
              Loading your assigned organizations...
            </div>
          ) : isStudent && !hasAnyAssignment ? (
            <div className="p-3.5 rounded-[12px] bg-[var(--danger-bg)] border border-[var(--danger)]/20 text-[var(--danger)] text-[0.76rem] font-[family-name:var(--font-ui)]">
              You are not assigned as Head or Core Team Member of any Community or Club. Student events must be hosted under an assigned organization.
            </div>
          ) : (
            <select
              value={selectedOrgValue}
              onChange={(e) => handleOrgChange(e.target.value)}
              className={`${inputClass} cursor-pointer`}
              style={inputStyle}
            >
              <option value="">
                {isStudent ? "— Select your Community or Club —" : "— None (General / Independent Event) —"}
              </option>
              {availableCommunities.length > 0 && (
                <optgroup label="Communities">
                  {availableCommunities.map((c) => (
                    <option key={`comm-${c.id}`} value={`community:${c.id}`}>
                      Community: {c.name}
                    </option>
                  ))}
                </optgroup>
              )}
              {availableClubs.length > 0 && (
                <optgroup label="Clubs">
                  {availableClubs.map((cl) => (
                    <option key={`club-${cl.id}`} value={`club:${cl.id}`}>
                      Club: {cl.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          )}
        </div>

        <Field label="Event mode">
          <select
            value={draft.eventMode}
            onChange={(e) => updateDraft("eventMode", e.target.value as "IN_PERSON" | "ONLINE" | "HYBRID")}
            className={`${inputClass} cursor-pointer`}
            style={inputStyle}
          >
            <option value="IN_PERSON">In-Person</option>
            <option value="ONLINE">Online</option>
            <option value="HYBRID">Hybrid</option>
          </select>
        </Field>

        <Field label="Event title">
          <input
            value={draft.title}
            onChange={(e) => updateDraft("title", e.target.value)}
            placeholder="Enter event title"
            className={inputClass}
            style={inputStyle}
          />
        </Field>
        <Field label="Description (optional)">
          <textarea
            value={draft.description}
            onChange={(e) => updateDraft("description", e.target.value)}
            placeholder="Enter a detailed event description"
            className={`${inputClass} resize-none`}
            style={inputStyle}
            rows={4}
          />
        </Field>

        <div className="pt-2 border-t border-[var(--line-soft)] space-y-4">
          <p className="text-[0.72rem] uppercase tracking-[0.14em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
            Coordinator / Event host (point of contact)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Coordinator / host name">
              <input
                value={draft.coordinatorName}
                onChange={(e) => updateDraft("coordinatorName", e.target.value)}
                placeholder="e.g. Prof. Aarav Patel"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
            <Field label="Coordinator email">
              <input
                type="email"
                value={draft.coordinatorEmail}
                onChange={(e) => updateDraft("coordinatorEmail", e.target.value)}
                placeholder="coordinator@paruluniversity.ac.in"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
            <Field label="Coordinator phone">
              <input
                type="tel"
                value={draft.coordinatorPhone}
                onChange={(e) => updateDraft("coordinatorPhone", e.target.value)}
                placeholder="+91 98765 43210"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
          </div>
        </div>

        <Field label="Event cover banner (optional)">
          <div className="space-y-3">
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const dataUrl = ev.target?.result as string;
                  if (dataUrl) {
                    setCover(dataUrl);
                    updateDraft("bannerUrl", dataUrl);
                  }
                };
                reader.readAsDataURL(file);
              }}
              className="flex flex-col items-center justify-center w-full rounded-[14px] border-2 border-dashed border-[#E7E2DA] bg-[#FAF8F5]/60 px-6 py-8 text-center cursor-pointer hover:border-[#C2592B] transition-colors"
            >
              <Upload className="w-5 h-5 text-[#78716C] mb-2" />
              <span className="text-[14px] font-semibold text-[#1C1917]">
                Click to upload or drag and drop
              </span>
              <span className="mt-1 text-[12px] text-[#78716C]">
                Any image format or dimensions (PNG, JPG, WEBP, etc.)
              </span>
              <input type="file" accept="image/*" onChange={handleCover} className="sr-only" />
            </label>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={draft.bannerUrl.startsWith("data:") ? "" : draft.bannerUrl}
                onChange={(e) => {
                  updateDraft("bannerUrl", e.target.value);
                  setCover(e.target.value || null);
                }}
                placeholder={draft.bannerUrl.startsWith("data:") ? "Local image file uploaded (clear to enter URL)" : "Or paste banner image URL (https://...)"}
                className={inputClass}
                style={inputStyle}
              />
              {(cover || draft.bannerUrl) && (
                <button
                  type="button"
                  onClick={() => {
                    setCover(null);
                    updateDraft("bannerUrl", "");
                  }}
                  className="px-3 py-2.5 rounded-[12px] border border-[#E7E2DA] text-[0.74rem] text-red-600 hover:bg-red-50 inline-flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>

            {(cover || draft.bannerUrl) && (
              <div className="relative w-full rounded-[16px] overflow-hidden border border-[#E7E2DA] mt-2">
                <img src={cover || draft.bannerUrl} alt="Event banner preview" className="w-full h-auto block" />
              </div>
            )}
          </div>
        </Field>
      </div>
    </div>
  );
}

function Details({ draft, updateDraft }: { draft: EventDraft; updateDraft: <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void }) {
  // ─── helpers ───────────────────────────────────────────────────────────────
  const computeTotalDays = (start: string, end: string): number => {
    if (!start || !end) return 1;
    const diff = Math.round(
      (new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000
    ) + 1;
    return diff > 0 ? diff : 1;
  };

  const buildDayLabels = (start: string, end: string, existing: typeof draft.dayLabels) => {
    const total = computeTotalDays(start, end);
    const existingMap = new Map(existing.map((d) => [d.dayNumber, d]));
    return Array.from({ length: total }, (_, i) => {
      const dayNum = i + 1;
      const prevDay = existingMap.get(dayNum);
      const d = new Date(new Date(`${start}T00:00:00`).getTime() + i * 86400000);
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return {
        ...prevDay,
        dayNumber: dayNum,
        title: prevDay?.title ?? `Day ${dayNum}`,
        date: dateStr,
      };
    });
  };

  const totalDays = computeTotalDays(draft.startDate, draft.endDate);
  const isMultiDay = totalDays > 1;
  const showMeetingLink = draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID";

  // ─── handlers ──────────────────────────────────────────────────────────────
  const handleStartDate = (val: string) => {
    const clampedEnd = draft.endDate && draft.endDate >= val ? draft.endDate : val;
    updateDraft("startDate", val);
    updateDraft("eventDate", val); // backward compat
    updateDraft("endDate", clampedEnd);
    const tp = draft.startTime ? draft.startTime.slice(11, 16) : "09:00";
    updateDraft("startTime", `${val}T${tp}`);
    updateDraft("dayLabels", buildDayLabels(val, clampedEnd, draft.dayLabels));
  };

  const handleEndDate = (val: string) => {
    updateDraft("endDate", val);
    updateDraft("dayLabels", buildDayLabels(draft.startDate || val, val, draft.dayLabels));
  };

  const updateDayField = (dayNumber: number, patch: Partial<DayLabel>) =>
    updateDraft("dayLabels", draft.dayLabels.map((d) => (d.dayNumber === dayNumber ? { ...d, ...patch } : d)));

  // ─── render ────────────────────────────────────────────────────────────────
  return (
    <div>
      <StepIntro number="02" title="Date &amp; Venue" description="Specify the schedule, capacity, rules, and location for your attendees." />
      <div className="space-y-5 mt-7">

        {/* ── Start / End date row ── */}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Start date">
            <input
              id="event-start-date"
              type="date"
              value={draft.startDate}
              onChange={(e) => handleStartDate(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </Field>
          <Field label="End date">
            <input
              id="event-end-date"
              type="date"
              value={draft.endDate}
              min={draft.startDate}
              onChange={(e) => handleEndDate(e.target.value)}
              className={inputClass}
              style={inputStyle}
            />
          </Field>
        </div>

        {/* ── Live status badge ── */}
        <div
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-[12px] text-[0.78rem] font-medium font-[family-name:var(--font-ui)]"
          style={{
            background: isMultiDay ? "var(--info-bg)" : "hsl(0 0% 94% / 0.55)",
            border: `1px solid ${isMultiDay ? "hsl(199 89% 65% / 0.35)" : "var(--line-soft)"}`,
            color: isMultiDay ? "var(--info)" : "var(--col-secondary)",
            transition: "background 0.2s ease, color 0.2s ease, border-color 0.2s ease",
          }}
        >
          <Info className="w-4 h-4 flex-shrink-0" />
          {isMultiDay
            ? `Multi-Day Event Detected: ${totalDays} Days`
            : "Single-Day Event"}
        </div>

        {/* ── Multi-Day Separation Cards OR Single-Day Layout ── */}
        {isMultiDay ? (
          <div className="space-y-4">
            <label className={labelClass}>
              Day-wise schedule &amp; venue
            </label>
            {draft.dayLabels.map((day) => {
              const dateLabel = day.date
                ? new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                : "";
              const dayDatePrefix = day.date || draft.startDate;
              return (
                <div
                  key={day.dayNumber}
                  className="p-4 sm:p-5 rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] space-y-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-[0.76rem] font-semibold font-[family-name:var(--font-mono)] text-[var(--accent)]">
                      Day {day.dayNumber}{dateLabel ? ` — ${dateLabel}` : ""}
                    </span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Day title">
                      <input
                        id={`day-label-${day.dayNumber}`}
                        type="text"
                        value={day.title ?? ""}
                        onChange={(e) => updateDayField(day.dayNumber, { title: e.target.value })}
                        placeholder="e.g. Inauguration & Workshops"
                        className={inputClass}
                        style={inputStyle}
                      />
                    </Field>
                    <Field label="Day capacity (optional)">
                      <input
                        type="number"
                        min={1}
                        value={day.capacity ?? ""}
                        onChange={(e) => updateDayField(day.dayNumber, { capacity: e.target.value ? Number(e.target.value) : undefined })}
                        placeholder="e.g. 250"
                        className={inputClass}
                        style={inputStyle}
                      />
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Start time">
                      <input
                        type="time"
                        value={day.startTime ? day.startTime.slice(11, 16) : ""}
                        onChange={(e) => updateDayField(day.dayNumber, { startTime: e.target.value ? `${dayDatePrefix}T${e.target.value}` : undefined })}
                        className={inputClass}
                        style={inputStyle}
                      />
                    </Field>
                    <Field label="End time">
                      <input
                        type="time"
                        value={day.endTime ? day.endTime.slice(11, 16) : ""}
                        onChange={(e) => updateDayField(day.dayNumber, { endTime: e.target.value ? `${dayDatePrefix}T${e.target.value}` : undefined })}
                        className={inputClass}
                        style={inputStyle}
                      />
                    </Field>
                  </div>
                  <Field label="Day venue">
                    <input
                      value={day.venue ?? ""}
                      onChange={(e) => updateDayField(day.dayNumber, { venue: e.target.value })}
                      placeholder="Enter venue or hall for this day"
                      className={inputClass}
                      style={inputStyle}
                    />
                  </Field>
                  {showMeetingLink && (
                    <Field label="Online meeting link">
                      <input
                        type="url"
                        value={day.meetingLink ?? ""}
                        onChange={(e) => updateDayField(day.dayNumber, { meetingLink: e.target.value })}
                        placeholder="https://meet.google.com/..."
                        className={inputClass}
                        style={inputStyle}
                      />
                    </Field>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {/* ── Start / End time ── */}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Start time (optional)">
                <input
                  type="time"
                  value={draft.startTime ? draft.startTime.slice(11, 16) : ""}
                  onChange={(e) => updateDraft("startTime", e.target.value ? `${draft.startDate}T${e.target.value}` : "")}
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>
              <Field label="End time (optional)">
                <input
                  type="time"
                  value={draft.endTime ? draft.endTime.slice(11, 16) : ""}
                  onChange={(e) => updateDraft("endTime", e.target.value ? `${draft.endDate}T${e.target.value}` : "")}
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Venue (optional)">
                <input
                  value={draft.venue}
                  onChange={(e) => updateDraft("venue", e.target.value)}
                  placeholder="Enter venue or hall"
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>
              <Field label="Building / block name (optional)">
                <input
                  value={draft.buildingName}
                  onChange={(e) => updateDraft("buildingName", e.target.value)}
                  placeholder="e.g. Tagore Bhavan, Block A"
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Capacity (optional)">
                <input
                  type="number"
                  min={1}
                  value={draft.capacity}
                  onChange={(e) => updateDraft("capacity", e.target.value)}
                  placeholder="Maximum attendees (e.g. 200)"
                  className={inputClass}
                  style={inputStyle}
                />
              </Field>
              {showMeetingLink && (
                <Field label="Online meeting link">
                  <input
                    type="url"
                    value={draft.meetingLink}
                    onChange={(e) => updateDraft("meetingLink", e.target.value)}
                    placeholder="https://meet.google.com/..."
                    className={inputClass}
                    style={inputStyle}
                  />
                </Field>
              )}
            </div>
          </>
        )}

        {isMultiDay && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Overall building / block name (optional)">
              <input
                value={draft.buildingName}
                onChange={(e) => updateDraft("buildingName", e.target.value)}
                placeholder="e.g. Main Auditorium Complex"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
            <Field label="Overall event capacity (optional)">
              <input
                type="number"
                min={1}
                value={draft.capacity}
                onChange={(e) => updateDraft("capacity", e.target.value)}
                placeholder="e.g. 500"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
          </div>
        )}

        <Field label="Basic rules / entry instructions (optional)">
          <textarea
            value={draft.basicRules}
            onChange={(e) => updateDraft("basicRules", e.target.value)}
            placeholder="e.g. Carry valid Parul University ID card, arrive 15 mins prior, smart casual dress code."
            className={`${inputClass} resize-none`}
            style={inputStyle}
            rows={3}
          />
        </Field>
      </div>
    </div>
  );
}

function Agenda({
  agenda,
  dayLabels,
  startDate,
  endDate,
  defaultStartTime,
  defaultEndTime,
  eventId,
  addAgenda,
  updateAgenda,
  removeAgenda,
}: {
  agenda: AgendaItem[];
  dayLabels: DayLabel[];
  startDate: string;
  endDate: string;
  defaultStartTime: string;
  defaultEndTime: string;
  eventId: string | null;
  addAgenda: (dayDate?: string) => void;
  updateAgenda: (index: number, key: keyof AgendaItem, value: string | number) => void;
  removeAgenda: (index: number) => Promise<void>;
}) {
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);

  // ── Compute multi-day status ─────────────────────────────────────────────
  const computeTotalDays = (s: string, e: string): number => {
    if (!s || !e) return 1;
    const diff = Math.round(
      (new Date(`${e}T00:00:00`).getTime() - new Date(`${s}T00:00:00`).getTime()) / 86400000
    ) + 1;
    return diff > 0 ? diff : 1;
  };

  const totalDays = computeTotalDays(startDate, endDate);
  const isMultiDay = totalDays > 1;

  // ── Build the effective day list ─────────────────────────────────────────
  type DayEntry = { dayNumber: number; title: string; date: string; startTime?: string; endTime?: string };
  const dayEntries: DayEntry[] = isMultiDay
    ? (dayLabels.length > 0
      ? dayLabels.map((d) => ({
        dayNumber: d.dayNumber,
        title: d.title ?? `Day ${d.dayNumber}`,
        date: d.date ?? "",
        startTime: d.startTime,
        endTime: d.endTime,
      }))
      : Array.from({ length: totalDays }, (_, i) => {
        const dt = new Date(new Date(`${startDate}T00:00:00`).getTime() + i * 86400000);
        const dateStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
        return { dayNumber: i + 1, title: `Day ${i + 1}`, date: dateStr };
      }))
    : [{ dayNumber: 1, title: dayLabels[0]?.title || "Day 1", date: startDate, startTime: defaultStartTime, endTime: defaultEndTime }];

  const formatTimeWindow = (s?: string, e?: string) => {
    const fmt = (iso?: string) => {
      if (!iso) return "";
      const timePart = iso.includes("T") ? iso.slice(11, 16) : iso;
      const [hhStr, mmStr] = timePart.split(":");
      const hh = Number(hhStr);
      if (isNaN(hh)) return "";
      const ampm = hh >= 12 ? "PM" : "AM";
      const h12 = hh % 12 || 12;
      return `${String(h12).padStart(2, "0")}:${mmStr || "00"} ${ampm}`;
    };
    const a = fmt(s);
    const b = fmt(e);
    if (a && b) return `${a} – ${b}`;
    return a || b || "";
  };

  const SESSION_TYPES = [
    "Keynote",
    "Workshop",
    "Session",
    "Expert Talk",
    "Panel Discussion",
    "Hands-On Lab / Bootcamp",
    "Hackathon / Competition",
    "Q&A / Fireside Chat",
    "Inauguration / Opening Ceremony",
    "Break",
    "Networking / Activity",
    "Closing / Valedictory Ceremony",
  ];

  // Clamp index
  const safeIdx = Math.min(selectedDayIdx, dayEntries.length - 1);
  const currentDay = dayEntries[safeIdx];

  // ── Filter agenda items for the selected day ─────────────────────────────
  const itemsForDay = (dayDate: string) => {
    return agenda
      .map((item, globalIdx) => ({ item, globalIdx }))
      .filter(({ item }) => {
        const itemDate = item.startTime ? item.startTime.slice(0, 10) : "";
        return itemDate === dayDate;
      });
  };

  const currentDayItems = isMultiDay ? itemsForDay(currentDay.date) : agenda.map((item, globalIdx) => ({ item, globalIdx }));

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div>
      <StepIntro number="03" title="Build the Agenda" description="Define the sequence of sessions, keynotes, and workshops." />

      {/* Multi-day tab selector */}
      {isMultiDay && (
        <div className="mt-6 mb-5">
          <label className={labelClass}>Select Day to Edit Agenda</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {dayEntries.map((day, idx) => {
              const itemCount = itemsForDay(day.date).length;
              const dateShort = day.date
                ? new Date(`${day.date}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short" })
                : "";
              const active = idx === safeIdx;

              return (
                <button
                  key={day.dayNumber}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className={`relative px-4 py-2.5 rounded-[12px] text-[0.76rem] font-medium font-[family-name:var(--font-ui)] transition-all cursor-pointer border ${active
                    ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-md"
                    : "bg-[hsl(0_0%_100%_/_0.5)] text-[var(--col-secondary)] border-[var(--line-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    }`}
                >
                  <span className="font-bold">Day {day.dayNumber}</span>
                  {day.title && day.title !== `Day ${day.dayNumber}` && (
                    <span className={`ml-1.5 ${active ? "text-white/95" : "text-[var(--col-primary)]"}`}>
                      — {day.title}
                    </span>
                  )}
                  {dateShort && (
                    <span className={`ml-1.5 ${active ? "text-white/80" : "text-[var(--col-dim)]"}`}>
                      ({dateShort})
                    </span>
                  )}
                  {itemCount > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full text-[0.58rem] font-bold ${active ? "bg-white text-[var(--accent)]" : "bg-[var(--accent)] text-white"
                        }`}
                    >
                      {itemCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Day header (synced from Step 02) */}
      {(isMultiDay || currentDay.title !== "Day 1" || formatTimeWindow(currentDay.startTime, currentDay.endTime)) && (
        <div
          className="flex flex-wrap items-center gap-2.5 px-4 py-2.5 rounded-[12px] text-[0.78rem] font-medium font-[family-name:var(--font-ui)] mb-4 mt-4"
          style={{
            background: "var(--info-bg)",
            border: "1px solid hsl(199 89% 65% / 0.35)",
            color: "var(--info)",
          }}
        >
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>
            Day {currentDay.dayNumber}
            {currentDay.title && currentDay.title !== `Day ${currentDay.dayNumber}` ? ` — ${currentDay.title}` : ""}
          </span>
          {(currentDay.date || formatTimeWindow(currentDay.startTime, currentDay.endTime)) && (
            <span className="text-[0.68rem] opacity-80 font-[family-name:var(--font-mono)]">
              ({[
                currentDay.date
                  ? new Date(`${currentDay.date}T00:00:00`).toLocaleDateString("en", { day: "numeric", month: "short" })
                  : "",
                formatTimeWindow(currentDay.startTime, currentDay.endTime),
              ].filter(Boolean).join(" · ")})
            </span>
          )}
        </div>
      )}

      {/* Agenda items */}
      <div className={`${isMultiDay ? "" : "mt-7"} space-y-4`}>
        {currentDayItems.length === 0 && (
          <div className="text-center py-8 text-[0.82rem] text-[var(--col-dim)] font-[family-name:var(--font-ui)]">
            No agenda items for {isMultiDay ? currentDay.title : "this event"} yet.
          </div>
        )}

        {currentDayItems.map(({ item, globalIdx }, localIdx) => (
          <div key={globalIdx} className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.3)] space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[0.62rem] font-bold text-[var(--accent)] font-[family-name:var(--font-mono)] uppercase tracking-wider">
                {isMultiDay ? `Day ${currentDay.dayNumber} ·` : ""} Session {localIdx + 1}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_210px_36px]">
              <input
                value={item.title}
                onChange={(e) => updateAgenda(globalIdx, "title", e.target.value)}
                placeholder="Enter session title"
                className={inputClass}
                style={inputStyle}
              />
              <select
                value={item.sessionType || ""}
                onChange={(e) => updateAgenda(globalIdx, "sessionType", e.target.value)}
                className={`${inputClass} cursor-pointer`}
                style={inputStyle}
              >
                <option value="">Session Type (optional)</option>
                {SESSION_TYPES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => removeAgenda(globalIdx)}
                className="w-9 h-9 rounded-[10px] border border-[var(--line-soft)] text-[var(--danger)] hover:bg-[var(--danger-bg)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[0.6rem] font-bold text-[var(--col-dim)] font-[family-name:var(--font-mono)] uppercase tracking-wider mb-1">
                  Start Time
                </label>
                <input
                  type="datetime-local"
                  value={item.startTime}
                  onChange={(e) => updateAgenda(globalIdx, "startTime", e.target.value)}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-[0.6rem] font-bold text-[var(--col-dim)] font-[family-name:var(--font-mono)] uppercase tracking-wider mb-1">
                  End Time
                </label>
                <input
                  type="datetime-local"
                  value={item.endTime || ""}
                  onChange={(e) => updateAgenda(globalIdx, "endTime", e.target.value)}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>
            <textarea
              value={item.description || ""}
              onChange={(e) => updateAgenda(globalIdx, "description", e.target.value)}
              placeholder="Enter session overview or topics covered"
              className={`${inputClass} resize-none`}
              style={inputStyle}
              rows={2}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => addAgenda(isMultiDay ? currentDay.date : undefined)}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] border border-dashed border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)]/10 text-[0.74rem] font-medium font-[family-name:var(--font-ui)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          {isMultiDay ? `Add item to ${currentDay.title}` : "Add agenda item"}
        </button>
      </div>
    </div>
  );
}

function Speakers({
  speakers,
  eventId,
  addSpeaker,
  updateSpeaker,
  removeSpeaker,
}: {
  speakers: Speaker[];
  eventId: string | null;
  addSpeaker: () => void;
  updateSpeaker: (index: number, key: keyof Speaker, value: string | number) => void;
  removeSpeaker: (index: number) => Promise<void>;
}) {
  const handleSpeakerFile = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) updateSpeaker(index, "photoUrl", dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <StepIntro number="04" title="Add Speakers & Guests" description="Highlight distinguished speakers, dignitaries, and mentors." />
      <div className="mt-7 space-y-4">
        {speakers.map((speaker, index) => (
          <div key={index} className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.3)] space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={speaker.name}
                onChange={(e) => updateSpeaker(index, "name", e.target.value)}
                placeholder="Enter speaker full name"
                className={inputClass}
                style={inputStyle}
              />
              <input
                value={speaker.designation || ""}
                onChange={(e) => updateSpeaker(index, "designation", e.target.value)}
                placeholder="Enter speaker designation"
                className={inputClass}
                style={inputStyle}
              />
              <input
                value={speaker.organization || ""}
                onChange={(e) => updateSpeaker(index, "organization", e.target.value)}
                placeholder="Enter organization or company"
                className={inputClass}
                style={inputStyle}
              />
              <input
                type="url"
                value={speaker.linkedinUrl || ""}
                onChange={(e) => updateSpeaker(index, "linkedinUrl", e.target.value)}
                placeholder="Enter LinkedIn profile URL"
                className={inputClass}
                style={inputStyle}
              />
            </div>

            <div className="space-y-2.5">
              <label className={labelClass}>Speaker photo (optional)</label>
              <input
                type="text"
                value={(speaker.photoUrl || "").startsWith("data:") ? "" : (speaker.photoUrl || "")}
                onChange={(e) => updateSpeaker(index, "photoUrl", e.target.value)}
                placeholder={(speaker.photoUrl || "").startsWith("data:") ? "Local image file uploaded (clear to enter URL)" : "Enter speaker photo URL (https://...)"}
                className={inputClass}
                style={inputStyle}
              />
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[0.68rem] uppercase tracking-wider text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
                  Or upload image:
                </span>
                <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[10px] border border-[var(--line)] bg-[hsl(0_0%_100%_/_0.5)] text-[0.74rem] text-[var(--col-primary)] font-medium cursor-pointer hover:border-[var(--accent)] transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[var(--accent)]" /> Choose Photo File
                  <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleSpeakerFile(index, e)} className="sr-only" />
                </label>
                {speaker.photoUrl && (
                  <button
                    type="button"
                    onClick={() => updateSpeaker(index, "photoUrl", "")}
                    className="text-[0.7rem] text-[var(--danger)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove photo
                  </button>
                )}
              </div>
              {speaker.photoUrl && (
                <div className="w-24 h-24 rounded-[14px] overflow-hidden border border-[var(--line-soft)] mt-1">
                  <img src={speaker.photoUrl} alt={speaker.name || "Speaker preview"} className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <textarea
              value={speaker.bio || ""}
              onChange={(e) => updateSpeaker(index, "bio", e.target.value)}
              placeholder="Enter speaker biography"
              className={`${inputClass} resize-none`}
              style={inputStyle}
              rows={2}
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => removeSpeaker(index)}
                className="text-[0.7rem] text-[var(--danger)] hover:underline inline-flex items-center gap-1 font-[family-name:var(--font-ui)] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Remove speaker
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={addSpeaker}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] border border-dashed border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)]/10 text-[0.74rem] font-medium font-[family-name:var(--font-ui)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add speaker
        </button>
      </div>
    </div>
  );
}

const SPONSORSHIP_TIERS = [
  "Title Sponsor",
  "Diamond",
  "Platinum",
  "Gold",
  "Silver",
  "Bronze",
  "Associate / Community Partner",
];

function Sponsors({
  sponsors,
  eventId,
  addSponsor,
  updateSponsor,
  removeSponsor,
}: {
  sponsors: Sponsor[];
  eventId: string | null;
  addSponsor: () => void;
  updateSponsor: (index: number, key: keyof Sponsor, value: string | number) => void;
  removeSponsor: (index: number) => Promise<void>;
}) {
  const handleSponsorFile = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) updateSponsor(index, "logoUrl", dataUrl);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <StepIntro number="05" title="Add Sponsors & Partners" description="Acknowledge event sponsors, brands, and academic partners." />
      <div className="mt-7 space-y-4">
        {sponsors.map((sponsor, index) => {
          const currentTier = sponsor.sponsorshipLevel || "";
          const hasCustomTier = Boolean(currentTier && !SPONSORSHIP_TIERS.includes(currentTier));
          return (
            <div key={index} className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.3)] space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={sponsor.name}
                  onChange={(e) => updateSponsor(index, "name", e.target.value)}
                  placeholder="Enter sponsor company name"
                  className={inputClass}
                  style={inputStyle}
                />
                <select
                  value={currentTier}
                  onChange={(e) => updateSponsor(index, "sponsorshipLevel", e.target.value)}
                  className={`${inputClass} cursor-pointer`}
                  style={inputStyle}
                >
                  <option value="">Select sponsorship tier</option>
                  {SPONSORSHIP_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                  {hasCustomTier && <option value={currentTier}>{currentTier}</option>}
                </select>
                <input
                  type="url"
                  value={sponsor.websiteUrl || ""}
                  onChange={(e) => updateSponsor(index, "websiteUrl", e.target.value)}
                  placeholder="Enter sponsor website URL"
                  className={`${inputClass} sm:col-span-2`}
                  style={inputStyle}
                />
              </div>

              <div className="space-y-2.5">
                <label className={labelClass}>Sponsor logo (optional)</label>
                <input
                  type="text"
                  value={(sponsor.logoUrl || "").startsWith("data:") ? "" : (sponsor.logoUrl || "")}
                  onChange={(e) => updateSponsor(index, "logoUrl", e.target.value)}
                  placeholder={(sponsor.logoUrl || "").startsWith("data:") ? "Local logo file uploaded (clear to enter URL)" : "Enter sponsor logo URL (https://...)"}
                  className={inputClass}
                  style={inputStyle}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[0.68rem] uppercase tracking-wider text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
                    Or upload logo:
                  </span>
                  <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[10px] border border-[var(--line)] bg-[hsl(0_0%_100%_/_0.5)] text-[0.74rem] text-[var(--col-primary)] font-medium cursor-pointer hover:border-[var(--accent)] transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[var(--accent)]" /> Choose Logo File
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => handleSponsorFile(index, e)} className="sr-only" />
                  </label>
                  {sponsor.logoUrl && (
                    <button
                      type="button"
                      onClick={() => updateSponsor(index, "logoUrl", "")}
                      className="text-[0.7rem] text-[var(--danger)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Remove logo
                    </button>
                  )}
                </div>
                {sponsor.logoUrl && (
                  <div className="inline-flex items-center justify-center p-2 rounded-[12px] border border-[var(--line-soft)] bg-white/70 mt-1">
                    <img src={sponsor.logoUrl} alt={sponsor.name || "Sponsor logo preview"} className="max-h-16 w-auto object-contain" />
                  </div>
                )}
              </div>

              <textarea
                value={sponsor.description || ""}
                onChange={(e) => updateSponsor(index, "description", e.target.value)}
                placeholder="Enter sponsor or partner description"
                className={`${inputClass} resize-none`}
                style={inputStyle}
                rows={2}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => removeSponsor(index)}
                  className="text-[0.7rem] text-[var(--danger)] hover:underline inline-flex items-center gap-1 font-[family-name:var(--font-ui)] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Remove partner
                </button>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={addSponsor}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-[12px] border border-dashed border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)]/10 text-[0.74rem] font-medium font-[family-name:var(--font-ui)] transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> Add sponsor / partner
        </button>
      </div>
    </div>
  );
}

const REGISTRATION_CATEGORIES = ["SYSTEM", "ACADEMIC", "PERSONAL", "TECHNICAL", "HACKATHON", "WORKSHOP"];

const CUSTOM_FIELD_TYPES = [
  { value: "TEXT", label: "Text Field" },
  { value: "TEXTAREA", label: "Text Area" },
  { value: "RADIO", label: "Radio (Single Choice)" },
  { value: "DROPDOWN", label: "Dropdown / Select" },
  { value: "CHECKBOXES", label: "Multiple Choice (Checkboxes)" },
  { value: "NUMBER", label: "Number" },
  { value: "DATE", label: "Date" },
  { value: "URL", label: "URL / Link" },
  { value: "CONSENT", label: "Single Checkbox / Consent" },
];

const OPTION_FIELD_TYPES = new Set(["RADIO", "DROPDOWN", "CHECKBOXES"]);

function RegistrationFormBuilder({
  draft,
  updateDraft,
  onSaveRegistrationForm,
  savingRegistrationForm,
  saveSuccessMessage,
  saveErrorMessage,
}: {
  draft: EventDraft;
  updateDraft: <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void;
  onSaveRegistrationForm: () => Promise<boolean | void>;
  savingRegistrationForm: boolean;
  saveSuccessMessage: string;
  saveErrorMessage: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("ACADEMIC");
  const [customLabel, setCustomLabel] = useState("");
  const [customType, setCustomType] = useState("TEXT");
  const [customOptions, setCustomOptions] = useState<string[]>([""]);
  const [customFieldError, setCustomFieldError] = useState("");

  const selectedKeys = new Set(draft.registrationFields.map((field) => field.key));
  const choices = REGISTRATION_FIELD_LIBRARY.filter(
    (field) => field.category === selectedCategory && !field.systemMandatory
  );

  const addField = (field: RegistrationField) => {
    if (selectedKeys.has(field.key)) return;
    updateDraft("registrationFields", [...draft.registrationFields, { ...field, required: false }]);
  };

  const addCustomField = () => {
    setCustomFieldError("");
    const trimmed = customLabel.trim();
    if (!trimmed) {
      setCustomFieldError("Please enter a custom field name.");
      return;
    }
    const needsOptions = OPTION_FIELD_TYPES.has(customType);
    const cleanedOptions = customOptions.map((o) => o.trim()).filter(Boolean);
    if (needsOptions && cleanedOptions.length === 0) {
      setCustomFieldError("Please add at least one choice option.");
      return;
    }
    const slugKey = trimmed.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32);
    const key = `CUSTOM_${slugKey || "FIELD"}_${Date.now().toString(36).toUpperCase()}`;
    updateDraft("registrationFields", [
      ...draft.registrationFields,
      {
        key,
        label: trimmed,
        category: "CUSTOM",
        inputType: customType,
        systemMandatory: false,
        required: false,
        isCustom: true,
        ...(needsOptions ? { options: cleanedOptions } : {}),
      },
    ]);
    setCustomLabel("");
    setCustomType("TEXT");
    setCustomOptions([""]);
  };

  const removeField = (key: string) => {
    const field = draft.registrationFields.find((item) => item.key === key);
    if (field?.systemMandatory) return;
    updateDraft("registrationFields", draft.registrationFields.filter((item) => item.key !== key));
  };

  const toggleRequired = (key: string) => {
    updateDraft(
      "registrationFields",
      draft.registrationFields.map((f) => {
        if (f.key !== key || f.systemMandatory) return f;
        return { ...f, required: !f.required };
      })
    );
  };

  const maxDeadline = draft.endTime || (draft.endDate ? `${draft.endDate}T23:59` : "");

  return (
    <div className="w-full min-w-0">
      <StepIntro
        number="06"
        title="Custom Registration Form"
        description="Set the registration deadline and design the form attendees will fill out."
      />

      {saveSuccessMessage && (
        <div className="mt-3 p-3.5 rounded-[12px] bg-[hsl(142_50%_45%_/_0.12)] border border-[hsl(142_50%_45%_/_0.3)] text-[hsl(142_60%_30%)] text-[0.76rem] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-[hsl(142_60%_40%)]" />
          {saveSuccessMessage}
        </div>
      )}

      {saveErrorMessage && (
        <div className="mt-3 p-3.5 rounded-[12px] bg-[var(--danger-bg)] border border-[var(--danger)]/30 text-[var(--danger)] text-[0.76rem]">
          {saveErrorMessage}
        </div>
      )}

      {/* Registration Last Date & Time */}
      <div className="mt-6 rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Registration last date (optional)">
            <input
              type="date"
              value={draft.registrationDeadline ? draft.registrationDeadline.slice(0, 10) : ""}
              max={draft.endDate || undefined}
              onChange={(e) => {
                const d = e.target.value;
                if (!d) {
                  updateDraft("registrationDeadline", "");
                } else {
                  const t = draft.registrationDeadline ? draft.registrationDeadline.slice(11, 16) : "23:59";
                  updateDraft("registrationDeadline", `${d}T${t || "23:59"}`);
                }
              }}
              className={inputClass}
              style={inputStyle}
            />
          </Field>
          <Field label="Registration last time (optional)">
            <input
              type="time"
              value={draft.registrationDeadline ? draft.registrationDeadline.slice(11, 16) : ""}
              onChange={(e) => {
                const t = e.target.value;
                const d = draft.registrationDeadline ? draft.registrationDeadline.slice(0, 10) : (draft.endDate || draft.startDate);
                if (d && t) {
                  updateDraft("registrationDeadline", `${d}T${t}`);
                }
              }}
              className={inputClass}
              style={inputStyle}
            />
          </Field>
        </div>
        {maxDeadline && draft.registrationDeadline && draft.registrationDeadline > maxDeadline && (
          <p className="mt-2 text-[0.72rem] text-[var(--danger)] font-[family-name:var(--font-ui)]">
            Registration deadline cannot exceed the event end date/time ({maxDeadline.replace("T", " ")}).
          </p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 xl:grid-cols-[340px_minmax(0,1fr)] gap-6 items-start w-full min-w-0">
        {/* Left Column: Field Library + Custom Fields Builder */}
        <div className="space-y-5 min-w-0">
          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5 min-w-0">
            <div className="mb-4">
              <label className={labelClass}>Field Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={inputClass}
                style={inputStyle}
              >
                {REGISTRATION_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <p className="text-[0.68rem] text-[var(--col-dim)] uppercase tracking-wider font-[family-name:var(--font-mono)] mb-3">
              Available {selectedCategory} Fields
            </p>

            <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
              {choices.map((field) => {
                const isAdded = selectedKeys.has(field.key);
                return (
                  <div
                    key={field.key}
                    className={`rounded-[14px] border p-3 transition-all ${isAdded
                      ? "border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.3)] opacity-60"
                      : "border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.7)] hover:border-[var(--accent)]"
                      }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[0.76rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-ui)] truncate">
                          {field.label}
                        </div>
                        <div className="mt-0.5 text-[0.62rem] uppercase tracking-[0.08em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
                          {field.inputType}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isAdded}
                        onClick={() => addField(field)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-[8px] border transition-all cursor-pointer ${isAdded
                          ? "border-[var(--line-soft)] text-[var(--col-dim)] cursor-not-allowed"
                          : "border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
                          }`}
                        title={isAdded ? "Already in form" : "Add to registration form"}
                      >
                        {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                );
              })}
              {choices.length === 0 && (
                <div className="p-6 text-center text-[0.74rem] text-[var(--col-dim)]">
                  {selectedCategory === "SYSTEM"
                    ? "All system mandatory fields are permanently enabled on the right."
                    : "No additional fields in this category."}
                </div>
              )}
            </div>
          </div>

          {/* Custom Fields Builder Card */}
          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5 space-y-3.5 min-w-0">
            <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
              Custom Fields
            </p>
            <Field label="Custom field name / label">
              <input
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="e.g. T-Shirt Size or Dietary Preference"
                className={inputClass}
                style={inputStyle}
              />
            </Field>
            <Field label="Field type">
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className={`${inputClass} cursor-pointer`}
                style={inputStyle}
              >
                {CUSTOM_FIELD_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>

            {OPTION_FIELD_TYPES.has(customType) && (
              <div className="space-y-2">
                <label className={labelClass}>Choice options</label>
                {customOptions.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center gap-2">
                    <input
                      value={opt}
                      onChange={(e) => {
                        const next = [...customOptions];
                        next[oIdx] = e.target.value;
                        setCustomOptions(next);
                      }}
                      placeholder={`Option ${oIdx + 1}`}
                      className={inputClass}
                      style={inputStyle}
                    />
                    {customOptions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCustomOptions(customOptions.filter((_, i) => i !== oIdx))}
                        className="p-2 rounded-[10px] text-[var(--danger)] hover:bg-[var(--danger-bg)] cursor-pointer"
                        title="Remove option"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCustomOptions([...customOptions, ""])}
                  className="text-[0.72rem] text-[var(--accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add option
                </button>
              </div>
            )}

            {customFieldError && (
              <p className="text-[0.72rem] text-[var(--danger)]">{customFieldError}</p>
            )}

            <button
              type="button"
              onClick={addCustomField}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[12px] border border-dashed border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent)]/10 text-[0.76rem] font-semibold font-[family-name:var(--font-ui)] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Field
            </button>
          </div>
        </div>

        {/* Right Column: Live Form Preview */}
        <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
                Registration Preview
              </p>
              <p className="text-[0.78rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
                Fields attendees will see upon clicking &quot;Register Now&quot;
              </p>
            </div>
            <span className="rounded-full border border-[var(--accent)] px-3 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-[var(--accent)] font-[family-name:var(--font-mono)]">
              {draft.registrationFields.length} fields total
            </span>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {draft.registrationFields.map((field, index) => (
              <div key={field.key} className="flex items-center gap-2 min-w-0">
                <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.75)] px-3.5 py-2.5 shadow-sm min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-5 h-5 rounded-full flex items-center justify-center border border-[var(--accent)] text-[0.62rem] text-[var(--accent)] font-[family-name:var(--font-mono)] flex-shrink-0">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[0.76rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-ui)] truncate">
                          {field.label}
                        </span>
                      </div>
                      <div className="text-[0.6rem] text-[var(--col-dim)] uppercase tracking-[0.08em] font-[family-name:var(--font-mono)]">
                        {field.category} · {field.inputType}
                        {field.options && field.options.length > 0 ? ` (${field.options.join(", ")})` : ""}
                      </div>
                    </div>
                  </div>

                  {/* Inline Required / Optional Toggle Switch */}
                  {field.systemMandatory ? (
                    <span className="rounded px-2 py-0.5 text-[0.54rem] font-bold bg-[var(--accent)]/15 text-[var(--accent)] font-[family-name:var(--font-mono)] flex-shrink-0">
                      REQUIRED
                    </span>
                  ) : (
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[0.62rem] font-[family-name:var(--font-mono)] uppercase text-[var(--col-dim)]">
                        {field.required ? "Required" : "Optional"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(field.required)}
                        onClick={() => toggleRequired(field.key)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${field.required ? "bg-[var(--accent)]" : "bg-[hsl(0_0%_78%)]"
                          }`}
                        title={field.required ? "Required — click to make Optional" : "Optional — click to make Required"}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${field.required ? "translate-x-[18px]" : "translate-x-[3px]"
                            }`}
                        />
                      </button>
                    </div>
                  )}
                </div>

                {/* External Trash / Dustbin Icon outside right edge */}
                {!field.systemMandatory && (
                  <button
                    type="button"
                    onClick={() => removeField(field.key)}
                    className="rounded-[10px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.65)] text-[var(--danger)] hover:bg-[var(--danger-bg)] p-2 transition-colors flex-shrink-0 cursor-pointer"
                    title="Delete field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

        </div>
      </div>
    </div>
  );
}

function TicketsAndVolunteersStep({
  draft,
  updateDraft,
  eventId,
  saveTicketSettings,
  savingTicketSettings,
  ticketSaveSuccess,
  ticketSaveError,
}: {
  draft: EventDraft;
  updateDraft: <K extends keyof EventDraft>(key: K, value: EventDraft[K]) => void;
  eventId: string | null;
  saveTicketSettings: () => Promise<boolean | void>;
  savingTicketSettings: boolean;
  ticketSaveSuccess: string;
  ticketSaveError: string;
}) {
  const [volunteerInput, setVolunteerInput] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [volunteers, setVolunteers] = useState<Volunteer[]>(draft.volunteers || []);
  const [volunteerError, setVolunteerError] = useState("");
  const [volunteerSuccess, setVolunteerSuccess] = useState("");
  const [suggestions, setSuggestions] = useState<Array<{ id: string; fullName: string; email: string; enrollmentNumber?: string | null; ugNumber?: string | null }>>([]);
  const [searching, setSearching] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkInput, setBulkInput] = useState("");
  const [notFoundList, setNotFoundList] = useState<string[]>([]);
  const volunteerInputRef = useRef<HTMLInputElement | null>(null);

  const loadVolunteers = async (id: string) => {
    try {
      const list = await api.events.volunteers.list(id);
      setVolunteers(list);
      updateDraft("volunteers", list);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (eventId) {
      loadVolunteers(eventId);
    }
  }, [eventId]);

  // Debounced typeahead search (Enrollment No. / UG No. / Email ID only)
  useEffect(() => {
    if (!eventId || !volunteerInput.trim() || volunteerInput.includes(",") || volunteerInput.includes(";")) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.events.volunteers.search(eventId, volunteerInput.trim());
        const assignedUserIds = new Set(volunteers.map((v) => v.userId));
        setSuggestions(res.filter((u) => !assignedUserIds.has(u.id)));
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [volunteerInput, eventId, volunteers]);

  const handleAssignVolunteer = async (overrideIdentifier?: string) => {
    const raw = (overrideIdentifier ?? volunteerInput).trim();
    if (!raw) return;
    if (!eventId) {
      setVolunteerError("Please click 'Save Ticket Settings' first to create the event draft before assigning volunteers.");
      return;
    }

    const parts = raw.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) {
      await handleBatchAssign(parts);
      setVolunteerInput("");
      setSuggestions([]);
      return;
    }

    setAssigning(true);
    setVolunteerError("");
    setVolunteerSuccess("");

    try {
      const added = await api.events.volunteers.assign(eventId, raw);
      const next = [added, ...volunteers];
      setVolunteers(next);
      updateDraft("volunteers", next);
      setVolunteerSuccess(`Assigned ${added.user?.fullName || raw} as volunteer!`);
      setVolunteerInput("");
      setSuggestions([]);
      volunteerInputRef.current?.focus();
      setTimeout(() => setVolunteerSuccess(""), 4000);
    } catch (e) {
      setVolunteerError(getApiErrorMessage(e));
    } finally {
      setAssigning(false);
    }
  };

  const handleBatchAssign = async (identifiers: string[]) => {
    if (!eventId || identifiers.length === 0) return;
    setAssigning(true);
    setVolunteerError("");
    setVolunteerSuccess("");
    setNotFoundList([]);
    try {
      const res = await api.events.volunteers.assignBatch(eventId, identifiers);
      if (res.added.length > 0) {
        const next = [...res.added, ...volunteers];
        setVolunteers(next);
        updateDraft("volunteers", next);
        setVolunteerSuccess(`Assigned ${res.added.length} volunteer(s) successfully.`);
        setTimeout(() => setVolunteerSuccess(""), 4000);
      }
      if (res.notFound.length > 0) {
        setNotFoundList(res.notFound);
      }
      setBulkInput("");
    } catch (e) {
      setVolunteerError(getApiErrorMessage(e));
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveVolunteer = async (volId: string) => {
    if (!eventId) return;
    try {
      await api.events.volunteers.remove(eventId, volId);
      setVolunteers((prev) => prev.filter((v) => v.id !== volId));
      updateDraft("volunteers", volunteers.filter((v) => v.id !== volId));
    } catch (e) {
      setVolunteerError(getApiErrorMessage(e));
    }
  };

  const toggleScannedField = (key: string) => {
    const current = draft.scannedFieldsConfig || [];
    if (current.includes(key)) {
      updateDraft("scannedFieldsConfig", current.filter((k) => k !== key));
    } else {
      updateDraft("scannedFieldsConfig", [...current, key]);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6">
      <StepIntro
        number="07"
        title="Ticket Release & Volunteer Access"
        description="Configure automated ticket QR generation timing, scanner field visibility, and assign student volunteers to scan attendee passes."
      />

      {ticketSaveSuccess && (
        <div className="p-3.5 rounded-[12px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-[0.76rem] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{ticketSaveSuccess}</span>
        </div>
      )}

      {ticketSaveError && (
        <div className="p-3.5 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-600 text-[0.76rem]">
          {ticketSaveError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left: Ticket Release Timing & Scanned Fields */}
        <div className="space-y-6">
          {/* Release Timing Card */}
          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[var(--accent)]" />
              <h4 className="text-[0.84rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                QR Ticket Release Timing
              </h4>
            </div>
            <p className="text-[0.74rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] mb-4">
              Determine when registered attendees can access and download their QR entry pass.
            </p>

            <div className="space-y-2.5">
              {[
                {
                  mode: "IMMEDIATE",
                  title: "Instant Release (Default)",
                  desc: "Ticket and QR code generated immediately upon registration submission.",
                },
                {
                  mode: "HOURS_BEFORE",
                  title: "Scheduled Hours Before Start",
                  desc: "Locked until a set number of hours (e.g. 24h, 8h) before the event begins.",
                },
                {
                  mode: "CUSTOM_TIME",
                  title: "Specific Date & Time",
                  desc: "Releases automatically at a predetermined calendar release timestamp.",
                },
              ].map((opt) => (
                <label
                  key={opt.mode}
                  className={`flex items-start gap-3 p-3.5 rounded-[14px] border cursor-pointer transition-all ${draft.ticketReleaseMode === opt.mode
                    ? "border-[var(--accent)] bg-[var(--accent)]/5 shadow-sm"
                    : "border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.6)] hover:border-[var(--accent)]/50"
                    }`}
                >
                  <input
                    type="radio"
                    name="ticketReleaseMode"
                    value={opt.mode}
                    checked={draft.ticketReleaseMode === opt.mode}
                    onChange={() => updateDraft("ticketReleaseMode", opt.mode)}
                    className="mt-1 accent-[var(--accent)]"
                  />
                  <div>
                    <span className="text-[0.8rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                      {opt.title}
                    </span>
                    <p className="text-[0.72rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] mt-0.5">
                      {opt.desc}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            {draft.ticketReleaseMode === "HOURS_BEFORE" && (
              <div className="mt-4 p-3.5 rounded-[12px] bg-[var(--bg)] border border-[var(--line-soft)]">
                <label className={labelClass}>Release Hours Before Start</label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="168"
                    value={draft.ticketReleaseHours || 24}
                    onChange={(e) => updateDraft("ticketReleaseHours", Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-[10px] bg-white border border-[var(--line-soft)] text-[0.84rem] font-bold text-[var(--col-primary)] outline-none font-[family-name:var(--font-mono)]"
                  />
                  <span className="text-[0.76rem] text-[var(--col-secondary)]">
                    hours before ({draft.ticketReleaseHours || 24} hours before event start time)
                  </span>
                </div>
              </div>
            )}

            {draft.ticketReleaseMode === "CUSTOM_TIME" && (
              <div className="mt-4 p-3.5 rounded-[12px] bg-[var(--bg)] border border-[var(--line-soft)]">
                <label className={labelClass}>Custom Release Date & Time</label>
                <input
                  type="datetime-local"
                  value={draft.ticketReleaseCustomDate || ""}
                  onChange={(e) => updateDraft("ticketReleaseCustomDate", e.target.value)}
                  className="w-full px-3 py-2 rounded-[10px] bg-white border border-[var(--line-soft)] text-[0.84rem] font-medium text-[var(--col-primary)] outline-none"
                />
              </div>
            )}
          </div>

          {/* Scan Mode Card */}
          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5">
            <div className="flex items-center gap-2 mb-2">
              <QrCode className="w-4 h-4 text-[var(--accent)]" />
              <h4 className="text-[0.84rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                Ticket Scan Mode
              </h4>
            </div>
            <p className="text-[0.74rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] mb-3.5">
              Choose whether an attendee QR pass allows a single entry or re-entry (up to 2 scans).
            </p>
            <div className="inline-flex rounded-[12px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.65)] p-1 gap-1">
              {[
                { val: 1 as const, label: "1 · Single Scan" },
                { val: 2 as const, label: "2 · Multiple Scans" },
              ].map((opt) => {
                const active = draft.maxScansPerTicket === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => updateDraft("maxScansPerTicket", opt.val)}
                    className={`px-3.5 py-2 rounded-[9px] text-[0.74rem] font-semibold font-[family-name:var(--font-ui)] transition-all cursor-pointer ${active
                      ? "bg-[var(--accent)] text-white shadow-sm"
                      : "text-[var(--col-secondary)] hover:text-[var(--col-primary)]"
                      }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scanner Visible Fields Privacy Card */}
          <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5">
            <div className="flex items-center gap-2 mb-3">
              <QrCode className="w-4 h-4 text-[var(--accent)]" />
              <h4 className="text-[0.84rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                Scanner Screen Visible Fields
              </h4>
            </div>
            <p className="text-[0.74rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] mb-4">
              All mandatory fields from Step 06 are automatically surfaced so volunteers can verify required attendee details at check-in:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pr-1">
              {draft.registrationFields.map((field) => {
                const isMandatory = Boolean(field.systemMandatory || field.required);
                const isChecked = isMandatory || (draft.scannedFieldsConfig || []).includes(field.key);
                return (
                  <label
                    key={field.key}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-[10px] border text-[0.76rem] font-medium transition-all ${isMandatory ? "cursor-default" : "cursor-pointer"
                      } ${isChecked
                        ? "border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--col-primary)]"
                        : "border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.6)] text-[var(--col-secondary)]"
                      }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isMandatory}
                        onChange={() => !isMandatory && toggleScannedField(field.key)}
                        className="accent-[var(--accent)] rounded"
                      />
                      <span className="truncate">{field.label}</span>
                    </span>
                    {isMandatory && (
                      <span className="text-[0.56rem] font-[family-name:var(--font-mono)] uppercase text-[var(--accent)] flex-shrink-0">
                        Required
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Volunteer Assignment Card */}
        <div className="rounded-[18px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.45)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              <h4 className="text-[0.84rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                Assigned Student Volunteers ({volunteers.length})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setBulkMode((v) => !v)}
              className="text-[0.7rem] font-semibold text-[var(--accent)] hover:underline cursor-pointer font-[family-name:var(--font-ui)]"
            >
              {bulkMode ? "Single Typeahead" : "Bulk Paste IDs"}
            </button>
          </div>
          <p className="text-[0.74rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)]">
            Search or paste <strong>Enrollment / University IDs or Email IDs</strong> only. They will see the <strong>Event Scanner</strong> in their sidebar.
          </p>

          {!bulkMode ? (
            <div className="relative">
              <div className="flex gap-2">
                <input
                  ref={volunteerInputRef}
                  type="text"
                  placeholder="Type Enrollment / UG No. or Email ID..."
                  value={volunteerInput}
                  onChange={(e) => setVolunteerInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (suggestions.length > 0) {
                        handleAssignVolunteer(suggestions[0].email);
                      } else {
                        handleAssignVolunteer();
                      }
                    }
                  }}
                  className="flex-1 px-3.5 py-2.5 rounded-[12px] bg-white border border-[var(--line-soft)] text-[0.8rem] text-[var(--col-primary)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => handleAssignVolunteer()}
                  disabled={assigning || !volunteerInput.trim()}
                  className="px-4 py-2.5 rounded-[12px] bg-[var(--col-primary)] text-white text-[0.76rem] font-bold hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer font-[family-name:var(--font-display)]"
                >
                  {assigning ? "Adding..." : "Add"}
                </button>
              </div>

              {(searching || suggestions.length > 0) && (
                <div className="mt-1.5 rounded-[12px] border border-[var(--line-soft)] bg-white shadow-lg max-h-56 overflow-y-auto divide-y divide-[var(--line-soft)]">
                  {searching && suggestions.length === 0 && (
                    <div className="px-3.5 py-2.5 text-[0.74rem] text-[var(--col-dim)]">Searching...</div>
                  )}
                  {suggestions.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => handleAssignVolunteer(u.email)}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--accent)]/10 transition-colors cursor-pointer"
                    >
                      <div className="text-[0.78rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-ui)]">
                        {u.fullName}
                      </div>
                      <div className="text-[0.68rem] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">
                        {[u.enrollmentNumber || u.ugNumber, u.email].filter(Boolean).join(" · ")}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder="Paste multiple Enrollment / University IDs or Email IDs separated by commas, semicolons, or new lines..."
                rows={3}
                className={`${inputClass} resize-none`}
                style={inputStyle}
              />
              <button
                type="button"
                disabled={assigning || !bulkInput.trim()}
                onClick={() => {
                  const parts = bulkInput.split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
                  handleBatchAssign(parts);
                }}
                className="w-full px-4 py-2.5 rounded-[12px] bg-[var(--col-primary)] text-white text-[0.76rem] font-bold hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer font-[family-name:var(--font-display)]"
              >
                {assigning ? "Assigning Batch..." : "Assign Pasted Volunteers"}
              </button>
            </div>
          )}

          {notFoundList.length > 0 && (
            <div className="p-3 rounded-[12px] border border-[var(--danger)]/30 bg-[var(--danger-bg)] space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[0.72rem] font-bold text-[var(--danger)] font-[family-name:var(--font-mono)] uppercase">
                  Not Found ({notFoundList.length})
                </span>
                <button
                  type="button"
                  onClick={() => setNotFoundList([])}
                  className="text-[0.68rem] text-[var(--danger)] hover:underline cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <p className="text-[0.72rem] text-[var(--danger)] font-[family-name:var(--font-mono)] break-all">
                {notFoundList.join(", ")}
              </p>
            </div>
          )}

          {volunteerSuccess && (
            <p className="text-[0.74rem] text-emerald-600 font-medium">{volunteerSuccess}</p>
          )}

          {volunteerError && (
            <p className="text-[0.74rem] text-red-500 font-medium">{volunteerError}</p>
          )}

          {/* Volunteers List */}
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {volunteers.map((vol) => (
              <div
                key={vol.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[12px] bg-white border border-[var(--line-soft)] shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] font-bold text-[0.7rem] flex items-center justify-center flex-shrink-0">
                    {(vol.user?.fullName || "VO").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[0.78rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)] truncate">
                      {vol.user?.fullName || "Student Volunteer"}
                    </p>
                    <p className="text-[0.68rem] text-[var(--col-secondary)] truncate font-[family-name:var(--font-ui)]">
                      {vol.user?.email}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveVolunteer(vol.id)}
                  className="w-7 h-7 rounded-full text-[var(--col-dim)] hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center cursor-pointer flex-shrink-0"
                  title="Remove volunteer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {volunteers.length === 0 && (
              <div className="p-8 text-center border-2 border-dashed border-[var(--line-soft)] rounded-[14px]">
                <p className="text-[0.78rem] text-[var(--col-dim)] font-[family-name:var(--font-ui)]">
                  No volunteers assigned yet. Type student email above to grant scanner access.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ThemeSelect() {
  return (
    <div className="space-y-6">
      <StepIntro
        number="08"
        title="Theme Select"
        description="Choose a visual theme and layout preset for your public event page."
      />
      <div className="rounded-[20px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.55)] p-8 text-center space-y-3">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-[0.64rem] font-bold uppercase tracking-[0.14em] bg-[var(--accent)]/12 text-[var(--accent)] font-[family-name:var(--font-mono)]">
          Upcoming Feature
        </span>
        <h3 className="text-[1.05rem] font-bold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
          Custom Event Themes Coming Soon
        </h3>
        <p className="max-w-md mx-auto text-[0.8rem] text-[var(--col-secondary)] font-[family-name:var(--font-ui)] leading-relaxed">
          Visual theme selection and custom styling presets are currently in development and will be available here soon. Click <strong>Next Step</strong> below to review your complete event summary, preview the live webpage, and submit.
        </p>
      </div>
    </div>
  );
}

function PublishReview({
  draft,
  cover,
  onPublish,
  publishing,
  eventStatus,
  isExistingLiveEvent,
  onJumpToStep,
  orgName,
}: {
  draft: EventDraft;
  cover: string | null;
  onPublish: () => void;
  publishing: boolean;
  eventStatus: string | null;
  isExistingLiveEvent: boolean;
  onJumpToStep: (stepIndex: number) => void;
  orgName?: string;
}) {
  const isResubmit = eventStatus === "CHANGES_REQUESTED";
  const buttonLabel = isExistingLiveEvent
    ? "Save Changes"
    : isResubmit
      ? "Resubmit for Approval"
      : "Submit Event For Approval";
  const buttonLoadingLabel = isExistingLiveEvent
    ? "Saving..."
    : isResubmit
      ? "Resubmitting..."
      : "Submitting Event...";
  const [showPreview, setShowPreview] = useState(false);

  const missingWarnings: string[] = [];
  if (!draft.title.trim()) missingWarnings.push("Event title is missing (Step 01).");
  if ((draft.eventMode === "IN_PERSON" || draft.eventMode === "HYBRID") && !draft.venue.trim() && draft.dayLabels.every((d) => !d.venue?.trim())) {
    missingWarnings.push("Venue is not specified (Step 02).");
  }
  if ((draft.eventMode === "ONLINE" || draft.eventMode === "HYBRID") && !draft.meetingLink.trim() && draft.dayLabels.every((d) => !d.meetingLink?.trim())) {
    missingWarnings.push("Online meeting link is not specified (Step 02).");
  }
  if (!draft.coordinatorName.trim() && !draft.coordinatorEmail.trim()) {
    missingWarnings.push("Coordinator / Event Host contact is not filled (Step 01).");
  }

  const isMultiDay = draft.dayLabels.length > 1 || (draft.startDate && draft.endDate && draft.endDate > draft.startDate);
  const bannerSrc = cover || draft.bannerUrl;

  return (
    <>
      {/* ── Inline Webpage Preview Modal (matches /events/[slug] UI) ──────── */}
      {showPreview && (
        <div className="fixed inset-0 z-[500] flex flex-col bg-[var(--bg)]">
          {/* Preview top bar */}
          <div
            className="flex items-center justify-between px-5 py-3 border-b border-[var(--line-soft)] flex-shrink-0"
            style={{
              background: "hsl(0 0% 96% / 0.95)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-[var(--accent)]" />
              <span className="text-[0.74rem] font-semibold text-[var(--col-primary)] font-[family-name:var(--font-display)]">
                Live Webpage Preview
              </span>
              <span className="text-[0.62rem] text-[var(--col-dim)] font-[family-name:var(--font-mono)] hidden sm:inline">
                Exact layout of /events/[slug]
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border border-[var(--line)] text-[0.74rem] font-medium text-[var(--col-secondary)] hover:text-[var(--col-primary)] hover:bg-[hsl(0_0%_96%)] transition-all cursor-pointer font-[family-name:var(--font-ui)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Review
            </button>
          </div>

          {/* Scrollable preview content matching /events/[slug] */}
          <div className="flex-1 overflow-y-auto">
            <PUVerseClassicTemplate
              event={{
                id: "preview",
                title: draft.title || "Untitled Event",
                description: draft.description,
                bannerUrl: bannerSrc || undefined,
                eventDate: draft.eventDate,
                startDate: draft.startDate,
                endDate: draft.endDate,
                startTime: draft.startTime,
                endTime: draft.endTime,
                venue: draft.venue,
                buildingName: draft.buildingName,
                capacity: draft.capacity ? Number(draft.capacity) : undefined,
                basicRules: draft.basicRules,
                meetingLink: draft.meetingLink,
                registrationDeadline: draft.registrationDeadline || undefined,
                eventMode: draft.eventMode,
                coordinatorName: draft.coordinatorName,
                coordinatorEmail: draft.coordinatorEmail,
                coordinatorPhone: draft.coordinatorPhone,
                organizer: orgName,
                days: draft.dayLabels.map((d) => ({
                  id: String(d.dayNumber),
                  dayNumber: d.dayNumber,
                  date: d.date || draft.startDate,
                  title: d.title,
                  startTime: d.startTime,
                  endTime: d.endTime,
                  venue: d.venue,
                  capacity: d.capacity,
                  meetingLink: d.meetingLink,
                  isAttendanceActive: true,
                })),
              }}
              agenda={draft.agenda}
              speakers={draft.speakers}
              sponsors={draft.sponsors}
              isPreview={true}
            />
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <StepIntro number="09" title={isExistingLiveEvent ? "Review & Save Changes" : "Review & Submit for Approval"} description="Verify all fields across Steps 01–07 and preview the live event page before publishing." />
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[hsl(0_0%_100%_/_0.6)] text-[0.74rem] font-medium text-[var(--col-secondary)] hover:text-[var(--col-primary)] hover:border-[var(--accent)] transition-all flex-shrink-0 cursor-pointer font-[family-name:var(--font-ui)]"
          >
            <Eye className="w-3.5 h-3.5 text-[var(--accent)]" />
            Preview Webpage
          </button>
        </div>

        {missingWarnings.length > 0 && (
          <div className="p-4 rounded-[16px] border border-amber-500/35 bg-amber-500/10 space-y-1">
            <p className="text-[0.74rem] font-bold text-amber-800 font-[family-name:var(--font-display)]">Pre-Submission Checks</p>
            <ul className="list-disc list-inside text-[0.74rem] text-amber-700 space-y-0.5 font-[family-name:var(--font-ui)]">
              {missingWarnings.map((w, i) => <li key={i}>{w}</li>)}
            </ul>
          </div>
        )}

        {/* Complete Steps 01–07 Summary */}
        <div className="space-y-4">
          {/* Step 01 */}
          <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--accent)] font-[family-name:var(--font-mono)] font-bold">Step 01 · Basic Info</span>
              <button type="button" onClick={() => onJumpToStep(0)} className="text-[0.7rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
            </div>
            <p className="text-[0.84rem] font-bold text-[var(--col-primary)]">{draft.title || "Untitled"} <span className="font-normal text-[var(--col-dim)]">({draft.eventMode.replace("_", " ")})</span></p>
            {orgName && <p className="text-[0.74rem] text-[var(--col-secondary)]">Organization: {orgName}</p>}
            {(draft.coordinatorName || draft.coordinatorEmail || draft.coordinatorPhone) && (
              <p className="text-[0.74rem] text-[var(--col-secondary)]">
                Coordinator: {[draft.coordinatorName, draft.coordinatorEmail, draft.coordinatorPhone].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          {/* Step 02 */}
          <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--accent)] font-[family-name:var(--font-mono)] font-bold">Step 02 · Date &amp; Venue</span>
              <button type="button" onClick={() => onJumpToStep(1)} className="text-[0.7rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
            </div>
            <p className="text-[0.8rem] text-[var(--col-primary)]">
              {isMultiDay ? `${draft.startDate} to ${draft.endDate} (${draft.dayLabels.length} days)` : `${draft.startDate} (${draft.startTime?.slice(11, 16) || "09:00"} – ${draft.endTime?.slice(11, 16) || "17:00"})`}
            </p>
            <p className="text-[0.74rem] text-[var(--col-secondary)]">
              Venue: {draft.venue || "Not specified"}{draft.buildingName ? ` (${draft.buildingName})` : ""} · Capacity: {draft.capacity || "Unlimited"}
            </p>
            {draft.meetingLink && <p className="text-[0.74rem] text-[var(--col-secondary)] truncate">Meeting Link: {draft.meetingLink}</p>}
            {draft.basicRules && <p className="text-[0.74rem] text-[var(--col-secondary)]">Rules: {draft.basicRules}</p>}
          </div>

          {/* Steps 03, 04, 05 */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[0.64rem] uppercase tracking-[0.12em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">Step 03 · Agenda</span>
                <button type="button" onClick={() => onJumpToStep(2)} className="text-[0.68rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
              </div>
              <p className="text-[0.86rem] font-bold text-[var(--col-primary)]">{draft.agenda.length} session(s)</p>
            </div>
            <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[0.64rem] uppercase tracking-[0.12em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">Step 04 · Speakers</span>
                <button type="button" onClick={() => onJumpToStep(3)} className="text-[0.68rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
              </div>
              <p className="text-[0.86rem] font-bold text-[var(--col-primary)]">{draft.speakers.length} speaker(s)</p>
            </div>
            <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)]">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[0.64rem] uppercase tracking-[0.12em] text-[var(--col-dim)] font-[family-name:var(--font-mono)]">Step 05 · Sponsors</span>
                <button type="button" onClick={() => onJumpToStep(4)} className="text-[0.68rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
              </div>
              <p className="text-[0.86rem] font-bold text-[var(--col-primary)]">{draft.sponsors.length} partner(s)</p>
            </div>
          </div>

          {/* Step 06 */}
          <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--accent)] font-[family-name:var(--font-mono)] font-bold">
                Step 06 · Registration Form ({draft.registrationFields.length} fields)
              </span>
              <button type="button" onClick={() => onJumpToStep(5)} className="text-[0.7rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
            </div>
            {draft.registrationDeadline && (
              <p className="text-[0.74rem] text-[var(--col-secondary)]">Registration Deadline: {draft.registrationDeadline.replace("T", " ")}</p>
            )}
            <div className="flex flex-wrap gap-2">
              {draft.registrationFields.map((f) => (
                <span key={f.key} className="px-2.5 py-1 rounded-full text-[0.68rem] bg-[hsl(0_0%_100%_/_0.8)] border border-[var(--line-soft)] text-[var(--col-primary)] font-medium">
                  {f.label} {f.systemMandatory ? "(System)" : f.required ? "(Required)" : "(Optional)"}
                </span>
              ))}
            </div>
          </div>

          {/* Step 07 */}
          <div className="p-4 rounded-[16px] border border-[var(--line-soft)] bg-[hsl(0_0%_100%_/_0.5)] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] uppercase tracking-[0.14em] text-[var(--accent)] font-[family-name:var(--font-mono)] font-bold">Step 07 · Tickets &amp; Volunteers</span>
              <button type="button" onClick={() => onJumpToStep(6)} className="text-[0.7rem] text-[var(--accent)] hover:underline cursor-pointer">Edit</button>
            </div>
            <p className="text-[0.76rem] text-[var(--col-primary)]">
              Release: {draft.ticketReleaseMode} · Scan Mode: {draft.maxScansPerTicket === 2 ? "2 · Multiple Scans" : "1 · Single Scan"} · Volunteers: {draft.volunteers.length}
            </p>
          </div>
        </div>

        {isResubmit && (
          <div className="p-4 rounded-[14px] border border-[hsl(270_50%_55%_/_0.3)] bg-[hsl(270_60%_65%_/_0.07)]">
            <p className="text-[0.76rem] font-semibold text-[hsl(270_50%_40%)] font-[family-name:var(--font-display)] mb-1">Resubmitting After Changes Requested</p>
            <p className="text-[0.72rem] text-[hsl(270_45%_45%)] font-[family-name:var(--font-ui)] leading-relaxed">
              You are resubmitting this event after addressing Super Admin feedback. Clicking the button below will send it back for review.
            </p>
          </div>
        )}

        {isExistingLiveEvent && (
          <div className="p-4 rounded-[14px] border border-[hsl(142_50%_45%_/_0.3)] bg-[hsl(142_60%_65%_/_0.07)]">
            <p className="text-[0.76rem] font-semibold text-[hsl(142_50%_35%)] font-[family-name:var(--font-display)] mb-1">Editing a Live Event</p>
            <p className="text-[0.72rem] text-[hsl(142_45%_40%)] font-[family-name:var(--font-ui)] leading-relaxed">
              This event is currently <strong>{eventStatus}</strong>. Clicking &ldquo;Save Changes&rdquo; will update the event details without changing its approval status.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onPublish}
          disabled={publishing}
          className="w-full py-3.5 rounded-[14px] bg-[var(--accent)] text-white text-[0.84rem] font-semibold font-[family-name:var(--font-display)] hover:opacity-90 transition-opacity disabled:opacity-50 shadow-md flex items-center justify-center gap-2 cursor-pointer"
        >
          {publishing ? buttonLoadingLabel : buttonLabel}
          <Check className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}

function StepIntro({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="flex items-start gap-3.5">
      <div className="w-9 h-9 rounded-full flex items-center justify-center bg-[#FFEDD5] text-[#C2592B] text-[12px] font-bold font-[family-name:var(--font-mono)] flex-shrink-0">
        {number}
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2592B] font-[family-name:var(--font-mono)]">Step {number}</p>
        <h2 className="mt-0.5 text-[20px] font-bold text-[#1C1917] font-[family-name:var(--font-display)]">{title}</h2>
        <p className="mt-1 text-[13px] text-[#78716C] font-[family-name:var(--font-ui)]">{description}</p>
      </div>
    </div>
  );
}
