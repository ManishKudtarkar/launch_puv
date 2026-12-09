# PUVerse Event Upgrade Master Task File

> **Mode:** Implementation & Tracking
> **Database Constraint:** NEVER reset or wipe any database. All schema changes must use **non-destructive, additive Prisma migrations** (with safe defaults or nullable columns) following existing repository conventions so they deploy cleanly to AWS.

## Non-Negotiable Ruleset
- [ ] **Zero Database Data Loss / No Resets:** NEVER run `prisma migrate reset`, `prisma db push --force-reset`, drop tables/columns, or truncate/delete existing records in the database. All schema changes must be strictly additive and non-destructive via `prisma migrate dev` / `prisma migrate deploy` so all existing data in the database remains 100% intact.
- [ ] **Preserve Overall Frontend UI Theme & Design System:** Do NOT alter the overall PUVerse visual theme, layout language, or color system across existing screens (warm off-white/cream surfaces, crisp cards, dark charcoal typography, and burnt-orange accents—without unrequested glassmorphism or visual bloat). Match every new/updated control to the existing UI theme and conventions.
- [ ] **S3 + RDS URL-Only Media Rule:** Upload media/images to AWS S3 (or existing media upload pattern) and store only URL strings in the database.
- [ ] **Codebase Pattern Consistency:** Follow existing project architecture, TypeScript types, DTO validation, and error handling rather than inventing conflicting patterns.
- [ ] **Strict Dependency Version Locks:** Do NOT upgrade existing package versions or install unnecessary third-party libraries unless strictly required.

---

## Step 01: Basic Info

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Add `EventMode` enum** in `backend/prisma/schema.prisma`:
  - Values: `IN_PERSON`, `ONLINE`, `HYBRID`
- [x] **Add additive fields to `Event` model** in `backend/prisma/schema.prisma`:
  - `eventMode EventMode @default(IN_PERSON)`
  - `coordinatorName String?`
  - `coordinatorEmail String?`
  - `coordinatorPhone String?`
- [x] **Plan non-destructive Prisma migration** (`backend/prisma/migrations/20261206121000_add_event_mode_and_coordinator/migration.sql`):
  - `CREATE TYPE "EventMode" AS ENUM ('IN_PERSON', 'ONLINE', 'HYBRID');`
  - `ALTER TABLE "Event" ADD COLUMN "eventMode" "EventMode" NOT NULL DEFAULT 'IN_PERSON';`
  - `ALTER TABLE "Event" ADD COLUMN "coordinatorName" TEXT, ADD COLUMN "coordinatorEmail" TEXT, ADD COLUMN "coordinatorPhone" TEXT;`

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateEventDto`** (`backend/src/modules/events/dto/create-event.dto.ts`):
  - Add `@IsOptional() @IsEnum(EventMode) eventMode?: EventMode;`
  - Add `@IsOptional() @IsString() @MaxLength(120) coordinatorName?: string;`
  - Add `@IsOptional() @IsEmail() @MaxLength(200) coordinatorEmail?: string;`
  - Add `@IsOptional() @IsString() @MaxLength(30) coordinatorPhone?: string;`
- [x] **Update `UpdateEventDto`** (`backend/src/modules/events/dto/update-event.dto.ts`):
  - Ensure `PartialType(CreateEventDto)` (or explicit optional fields) exposes `eventMode`, `coordinatorName`, `coordinatorEmail`, and `coordinatorPhone`.
- [x] **Update `EventsService`** (`backend/src/modules/events/events.service.ts`):
  - Persist `eventMode` (defaulting to `IN_PERSON` if omitted), `coordinatorName`, `coordinatorEmail`, and `coordinatorPhone` in `create` and `update`.
  - Ensure `findOne`, `findAll`, `findMyEvents`, and `preview` return `eventMode`, `coordinatorName`, `coordinatorEmail`, and `coordinatorPhone`.

### 3. Frontend (Next.js Step 01 Form, State/Draft Persistence, Types)
- [x] **Update `EventDraft` & API types** (`frontend/app/admin/events/create/page.tsx`, `frontend/lib/api-client.ts`):
  - Add `eventMode: "IN_PERSON" | "ONLINE" | "HYBRID"` (default `"IN_PERSON"`), `coordinatorName: string`, `coordinatorEmail: string`, and `coordinatorPhone: string` to `EventDraft`.
  - Hydrate these fields when loading an existing draft/event in `useEffect` and include them in `buildEventPayload` / `saveDraft` / `publish`.
- [x] **Update `BasicInfo` component** (`frontend/app/admin/events/create/page.tsx`):
  - Add **Event Mode** dropdown (`In-Person`, `Online`, `Hybrid`) alongside existing Step 01 fields.
  - Add **Coordinator / Event Host (Point of Contact)** section with inputs for Coordinator / Host Name, Email, and Phone.
  - Ensure existing Step 01 fields (Organizing Community/Club, Event Title, Description, Event Cover Banner) continue working seamlessly.
  - **UI Cleanup & Banner Upload Fixes on Step 01:**
    - **Fix Event Cover Banner upload bug:** Ensure image/file uploads accept **both** a URL and a local file from the system (base64 data URI / file upload), and verify backend DTO (`bannerUrl` regex/validation) and frontend `handleCover` / payload builder pass uploaded files cleanly.
    - **Full-size banner preview container:** Free up the Step 01 bottom banner preview container size so the uploaded image renders at its full actual size / natural aspect ratio without cropping or fixed-height clipping.
    - Unify cover banner handling (consistent preview, upload/URL, and clear/replace behavior).
    - Use clean sentence-case labels across Step 01 fields.
    - Remove trailing punctuation from the Step 01 heading.

---

## Step 02: Details (Date & Venue)

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Add additive fields to `Event` model** (`backend/prisma/schema.prisma`):
  - `capacity Int?` (maximum attendee/room capacity)
  - `basicRules String?` (campus entry instructions, e.g., mandatory student ID, gate pass, dress code)
  - `meetingLink String?` (online meeting URL, used when `eventMode` is `ONLINE` or `HYBRID`)
  - `buildingName String?` (optional building/block name alongside `venue`)
- [x] **Add additive per-day fields to `EventDay` model** (`backend/prisma/schema.prisma`):
  - `startTime DateTime?`
  - `endTime DateTime?`
  - `venue String?`
  - `capacity Int?`
  - `meetingLink String?`
- [x] **Plan non-destructive Prisma migration** (`backend/prisma/migrations/20261206143500_add_event_venue_capacity_and_day_details/migration.sql`):
  - `ALTER TABLE "Event" ADD COLUMN "capacity" INTEGER, ADD COLUMN "basicRules" TEXT, ADD COLUMN "meetingLink" TEXT, ADD COLUMN "buildingName" TEXT;`
  - `ALTER TABLE "EventDay" ADD COLUMN "startTime" TIMESTAMP(3), ADD COLUMN "endTime" TIMESTAMP(3), ADD COLUMN "venue" TEXT, ADD COLUMN "capacity" INTEGER, ADD COLUMN "meetingLink" TEXT;`

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateEventDto` & `UpdateEventDto`** (`backend/src/modules/events/dto/create-event.dto.ts`, `update-event.dto.ts`):
  - Add `@IsOptional() @IsInt() @Min(1) capacity?: number;`
  - Add `@IsOptional() @IsString() @MaxLength(2000) basicRules?: string;`
  - Add `@IsOptional() @IsString() @MaxLength(200) buildingName?: string;`
  - Add `@ValidateIf((o) => o.eventMode === 'ONLINE' || o.eventMode === 'HYBRID') @IsOptional() @IsUrl() @MaxLength(500) meetingLink?: string;`
- [x] **Extend `EventDayLabelDto`** (`backend/src/modules/events/dto/event-day-label.dto.ts`):
  - Add optional per-day fields: `startTime?: string` (`@IsDateString()`), `endTime?: string` (`@IsDateString()`), `venue?: string` (`@MaxLength(300)`), `capacity?: number` (`@IsInt() @Min(1)`), and `meetingLink?: string` (`@IsUrl() @MaxLength(500)`).
- [x] **Update `EventsService`** (`backend/src/modules/events/events.service.ts`):
  - Persist `capacity`, `basicRules`, `meetingLink`, and `buildingName` on `Event` create/update.
  - Persist per-day `title`, `startTime`, `endTime`, `venue`, `capacity`, and `meetingLink` on `EventDay` records when `dayLabels` / multi-day schedule is saved or updated, and return `days` ordered by `dayNumber` in `findOne`, `preview`, and `findAll`.

### 3. Frontend (Next.js Step 02 Form, State/Draft Persistence, Types)
- [x] **Update `EventDraft` & API types** (`frontend/app/admin/events/create/page.tsx`, `frontend/lib/api-client.ts`):
  - Add `capacity`, `basicRules`, `meetingLink`, `buildingName`, and per-day `days` array (`dayNumber`, `date`, `title`, `startTime`, `endTime`, `venue`, `capacity`, `meetingLink`) to `EventDraft`.
  - Hydrate these fields when loading an existing draft/event and include them in `buildEventPayload` / `saveDraft` / `publish`.
- [x] **Update `Details` component** (`frontend/app/admin/events/create/page.tsx`):
  - **Single-Day Event (`startDate === endDate`)**: Render clean single-day layout with `Start Date`, `End Date`, `Start Time`, `End Time`, `Venue` (and `Building / Block Name`), `Capacity`, `Basic Rules`, and conditional `Online Meeting Link` (visible only when `eventMode` from Step 01 is `ONLINE` or `HYBRID`).
  - **Multi-Day Event (`endDate > startDate`)**: Dynamically render day-wise separation cards (`Day 1 — <Date>`, `Day 2 — <Date>`, etc.) for each date in the range, each containing `Day Title` (synced with Step 03 Agenda tabs), `Start Time`, `End Time`, `Venue`, `Capacity`, and conditional `Online Meeting Link` (if `ONLINE` or `HYBRID`). Keep `Basic Rules` cleanly accessible for the event.

---

## Step 03: Agenda

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Add `sessionType` field to `EventAgenda` model** (`backend/prisma/schema.prisma`):
  - `sessionType String?` (nullable for backward compatibility with existing agenda items; stores values such as `Keynote`, `Workshop`, `Session`, `Expert Talk`, `Panel Discussion`, `Hands-On Lab / Bootcamp`, `Hackathon / Competition`, `Q&A / Fireside Chat`, `Inauguration / Opening Ceremony`, `Break`, `Networking / Activity`, `Closing / Valedictory Ceremony`).
- [x] **Plan non-destructive Prisma migration** (`backend/prisma/migrations/20261206144000_add_agenda_session_type_deadline_and_scan_mode/migration.sql`):
  - `ALTER TABLE "EventAgenda" ADD COLUMN "sessionType" TEXT;`

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateAgendaDto` & `UpdateAgendaDto`** (`backend/src/modules/events/agenda/dto/create-agenda.dto.ts`, `update-agenda.dto.ts`):
  - Add `@IsOptional() @IsString() @MaxLength(100) sessionType?: string;` (or `@IsIn([...])` matching the approved university session types).
- [x] **Update `AgendaService`** (`backend/src/modules/events/agenda/agenda.service.ts`):
  - Persist `sessionType` on `create` and `update`, and return `sessionType` in `list` / `findAll` responses.

### 3. Frontend (Next.js Step 03 Form, State/Draft Persistence, Types)
- [x] **Update `EventDraft` agenda item type & API client** (`frontend/app/admin/events/create/page.tsx`, `frontend/lib/api-client.ts`):
  - Add `sessionType?: string` to agenda item types, hydrate it when loading existing agenda items, and include it in `saveDraft` / `publish` payloads.
- [x] **Update `Agenda` component** (`frontend/app/admin/events/create/page.tsx`):
  - Add **`Session Type`** dropdown (`Keynote`, `Workshop`, `Session`, `Expert Talk`, `Panel Discussion`, `Hands-On Lab / Bootcamp`, `Hackathon / Competition`, `Q&A / Fireside Chat`, `Inauguration / Opening Ceremony`, `Break`, `Networking / Activity`, `Closing / Valedictory Ceremony`).
  - Keep session overview/description lightweight (no speaker assignment or track fields).
  - **Automatic Day Title & Time Sync from Step 02**: Fetch and display the **Day Title** and day date/time window entered in Step 02 inside Step 03 Day tabs and day section headers (e.g., `Day 1 — Inauguration & Workshops (Dec 4 · 10:00 AM – 04:00 PM)`), keeping **Day Title** (synced/read-only at the day level) strictly separate from **Session Title** (per agenda item).
  - Resolve/label or remove the existing unlabeled numeric `1` input box (`displayOrder`) on the agenda item card so every input has a clear purpose.

---

## Step 04: Speakers & Guests

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **No new speaker fields or speaker-to-session mapping**: Keep `EventSpeaker` (`name`, `designation`, `organization`, `bio`, `photoUrl`, `linkedinUrl`, `displayOrder`) unchanged.
- [x] **`displayOrder` compatibility**: Keep `displayOrder Int @default(1)` in `EventSpeaker` (`backend/prisma/schema.prisma`) so existing AWS data and ordering queries remain intact with **no destructive migration** needed.

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateSpeakerDto` & `UpdateSpeakerDto`** (`backend/src/modules/events/speakers/dto/create-speaker.dto.ts`, `update-speaker.dto.ts`):
  - Align `photoUrl` validation with Step 01 `bannerUrl` so it accepts **both** `https://...` URLs and `data:image/...;base64,...` data URIs.
  - Keep `displayOrder` optional/defaulted (`@IsOptional()`) so frontend requests without an explicit order input succeed cleanly.
- [x] **Verify `SpeakersService`** (`backend/src/modules/events/speakers/speakers.service.ts`):
  - Ensure `create` and `update` default `displayOrder` cleanly (e.g., `1` or auto-incremented) when omitted by the frontend.

### 3. Frontend (Next.js Step 04 Form, State/Draft Persistence, Types)
- [x] **Upgrade Speaker Photo Input in `Speakers` component** (`frontend/app/admin/events/create/page.tsx`):
  - Replace the plain `photoUrl` text input with a unified speaker photo uploader matching the **Step 01 Cover Banner** pattern: supports entering/pasting a direct image URL **and** uploading a local image file from the system (with file validation, base64/upload handling, and a clean live image preview).
- [x] **Remove unnecessary `1` count / order field**:
  - Remove the unnecessary numeric `1` (`displayOrder`) input box from the Step 04 speaker card UI while keeping existing speaker fields (`Full Name`, `Designation`, `Organization/Company`, `LinkedIn Profile URL`, `Biography`, and speaker image) working cleanly.

---

## Step 05: Sponsors & Partners

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **No new sponsor fields or migrations needed**: Keep `EventSponsor` (`name`, `logoUrl`, `description`, `websiteUrl`, `sponsorshipLevel String?`, `displayOrder Int @default(1)`) unchanged in `backend/prisma/schema.prisma` so existing AWS sponsor records remain 100% compatible.

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateSponsorDto` & `UpdateSponsorDto`** (`backend/src/modules/events/sponsors/dto/create-sponsor.dto.ts`, `update-sponsor.dto.ts`):
  - Align `logoUrl` validation with Step 01 `bannerUrl` and Step 04 `photoUrl` so it accepts **both** `https://...` URLs and `data:image/...;base64,...` data URIs.
  - Keep `sponsorshipLevel` as an optional `String` (preserving compatibility with existing saved records) while supporting the standardized tier values.

### 3. Frontend (Next.js Step 05 Form, State/Draft Persistence, Types)
- [x] **Convert `Sponsorship Tier` to a Dropdown** in `Sponsors` component (`frontend/app/admin/events/create/page.tsx`):
  - Replace the text input for `sponsorshipLevel` with a clean `<select>` dropdown containing: `Title Sponsor`, `Diamond`, `Platinum`, `Gold`, `Silver`, `Bronze`, `Associate / Community Partner` (preserving any legacy custom value if loaded from an existing draft).
- [x] **Upgrade `Sponsor Logo URL` to `Sponsor Logo` (URL + System File Upload)**:
  - Rename the label from `Sponsor Logo URL` to `Sponsor Logo`.
  - Upgrade the input to match the **Step 01 Cover Banner** and **Step 04 Speaker Photo** uploader pattern: supports both entering/pasting a direct logo URL **and** uploading a local image file from the user's system (with validation, upload handling, and a clean logo preview).
  - Keep all existing fields (`Sponsor Company Name`, `Sponsorship Tier`, `Sponsor Logo`, `Sponsor Website URL`, and `Sponsor / Partner Description`) working cleanly.

---

## Step 06: Custom Registration Form

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Add `registrationDeadline` to `Event` (or `EventRegistrationForm`)** in `backend/prisma/schema.prisma`:
  - `registrationDeadline DateTime?` (nullable for backward compatibility with existing events; stores the exact registration closing date & time).
- [x] **Custom fields & options compatibility**:
  - `EventRegistrationForm.selectedFields` is already `Json`, so custom field objects (`{ key, label, type, required, options?: string[], isCustom?: boolean }`) can be stored cleanly without breaking existing records.
- [x] **Plan non-destructive Prisma migration** (`backend/prisma/migrations/20261206144000_add_agenda_session_type_deadline_and_scan_mode/migration.sql`):
  - `ALTER TABLE "Event" ADD COLUMN "registrationDeadline" TIMESTAMP(3);`

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateEventDto` / `UpdateEventDto` & `CreateRegistrationFormDto` / `UpdateRegistrationFormDto`** (`backend/src/modules/events/dto/`, `backend/src/modules/registration/dto/`):
  - Add `@IsOptional() @IsDateString() registrationDeadline?: string;`
  - Extend `selectedFields` item validation to support custom field types (`text`, `textarea`, `radio`, `dropdown`, `checkboxes`, `number`, `date`, `url`, `consent`), `required: boolean`, and `options?: string[]` (validated as non-empty string array when `type` is `radio`, `dropdown`, or `checkboxes`).
- [x] **Update `EventsService` & `RegistrationsService`** (`backend/src/modules/events/events.service.ts`, `backend/src/modules/registration/registrations/registrations.service.ts`):
  - Validate that `registrationDeadline` (when provided) does not exceed the event's end date/time.
  - Enforce `registrationDeadline` on the public registration endpoint (`POST /events/:id/registrations`) so registrations are rejected once the deadline has passed.
  - Validate submitted `registrationData` against custom field types and `options` on public registration.

### 3. Frontend (Next.js Step 06 Form, State/Draft Persistence, Types)
- [x] **Add Registration Last Date & Time (`registrationDeadline`)**:
  - Add date and time inputs in Step 06, hydrate/save `registrationDeadline` in `EventDraft` and `saveDraft` / `publish`, and validate client-side that it does not exceed the event end date/time.
- [x] **Add Custom Fields Builder Card** (placed directly below the existing `FIELD CATEGORY` card in `frontend/app/admin/events/create/page.tsx`):
  - **Custom Field Name / Label** text input.
  - **Field Type Dropdown**: `Text Field`, `Text Area`, `Radio (Single Choice)`, `Dropdown / Select`, `Multiple Choice (Checkboxes)`, `Number`, `Date`, `URL / Link`, and `Single Checkbox / Consent`.
  - **Conditional Options Builder (`options[]`)**: When `Radio`, `Dropdown / Select`, or `Multiple Choice (Checkboxes)` is selected, dynamically reveal an options input area to add, edit, or remove choice labels, plus an `+ Add Field` action to append the custom field to the preview.
- [x] **Update Registration Preview Panel UI (Right Side)**:
  - Remove the existing click-on-field-to-toggle-required interaction on added fields.
  - Place an inline toggle switch at the **right end inside each added field box**: **Orange toggle ON (right)** = `Required`, **Grey toggle OFF (left)** = `Optional` (keep the 6 system-required fields locked as required).
  - Place a **trash/dustbin icon button outside the right edge** of each custom/added field box for clean deletion.
  - Style all new cards, inputs, dropdowns, toggles, and dustbin icons to match the PUVerse warm off-white, dark charcoal, and orange accent design system.

---

## Step 07: Tickets & Volunteers

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Add `maxScansPerTicket` to `Event` model** (`backend/prisma/schema.prisma`):
  - `maxScansPerTicket Int @default(1)` (`1` = Single Scan, `2` = Multiple Scans / re-entry allowed).
- [x] **Plan non-destructive Prisma migration** (`backend/prisma/migrations/20261206144000_add_agenda_session_type_deadline_and_scan_mode/migration.sql`):
  - `ALTER TABLE "Event" ADD COLUMN "maxScansPerTicket" INTEGER NOT NULL DEFAULT 1;`

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Update `CreateEventDto` / `UpdateEventDto` & `ticketSettings` endpoint** (`backend/src/modules/events/dto/`, `events.service.ts`):
  - Add `@IsOptional() @IsInt() @IsIn([1, 2]) maxScansPerTicket?: number;` (default `1`).
  - Persist and return `maxScansPerTicket` on event/ticket settings save & fetch, and enforce `maxScansPerTicket` in `AttendanceService` during QR check-in.
- [x] **Add Volunteer Identifier Search & Batch Lookup Endpoints** (`backend/src/modules/events/volunteers/volunteers.controller.ts`, `volunteers.service.ts`):
  - `GET /events/:id/volunteers/search?q=...`: Debounced typeahead lookup using Prisma `startsWith` / `contains` **strictly on `enrollmentNumber`, `ugNumber`, and `email`** (NO name search). Returns `{ id, fullName, email, enrollmentNumber, ugNumber }[]`.
  - `POST /events/:id/volunteers/batch`: Accepts `{ identifiers: string[] }`, resolves all matching students by `enrollmentNumber`, `ugNumber`, or `email`, assigns matched volunteers, and returns `{ added: [...], notFound: string[] }`.

### 3. Frontend (Next.js Step 07 Form, State/Draft Persistence, Types)
- [x] **Add Scan Mode Segmented Control (`1 · Single Scan` vs. `2 · Multiple Scans`)** (`frontend/app/admin/events/create/page.tsx`):
  - Render a clean segmented pill/toggle control matching PUVerse's warm off-white, dark charcoal, and orange accent design system, bound to `draft.maxScansPerTicket` (`1` or `2`).
- [x] **Sync Scanner Screen Visible Fields with Step 06 Mandatory Fields**:
  - Automatically surface **all mandatory fields from Step 06**—both the 6 system-required fields (`Full Name`, `University Email`, `University ID`, `Phone Number`, `College`, `Department`) and any custom/added fields toggled to **Required** in Step 06—inside the **Scanner Screen Visible Fields** card.
- [x] **Smart Autocomplete (Debounced Typeahead) + Bulk Paste for Volunteers**:
  - Implement native React state + `~200ms` debounced search calling `GET /events/:id/volunteers/search?q=...` (strictly Enrollment/University ID or Email ID only—NO name search).
  - Display a scrollable autocomplete dropdown directly below the input showing **Full Name** on top and **Enrollment / University ID + Email** underneath, narrowing down live with each character typed; clicking a result or pressing `Enter` assigns the student, clears the input, and keeps focus ready for the next entry.
  - Support **Bulk Paste** (comma, semicolon, or newline-separated identifiers) via `POST /events/:id/volunteers/batch`, adding matched students to **Assigned Student Volunteers** and displaying any unmatched entries in a **separate "Not Found" review box** so valid matches are never blocked.

---

## Step 08: Theme Select

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **Defer theme schema additions**: No Prisma schema changes or migrations needed for Step 08 right now (zero breaking changes).

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **No backend changes required for Step 08 placeholder**: Existing draft save/load endpoints continue working without a theme field.

### 3. Frontend (Next.js Step 08 Form, Navigation, UI)
- [x] **Rename Step 08 from `Preview` to `Theme Select`** (`frontend/app/admin/events/create/page.tsx`):
  - Update `STEPS[7]` label/caption to `Theme Select` (keeping `Step 8 of 9` numbering accurate across the stepper, step header, and navigation).
- [x] **Add "Upcoming Feature" Placeholder Card**:
  - Render a clean, lightweight **Upcoming Feature** card/note on Step 08 explaining that theme selection / visual styling options are upcoming and will be designed later.
  - Keep `Back`, `Save`, and `Next Step` buttons working smoothly so admins can proceed directly to Step 09 without being blocked.

---

## Step 09: Review, Full Summary, Live Preview & Publish

### 1. Database / Prisma Schema & Migration Plan (Not Executed Yet)
- [x] **No additional schema changes**: Uses all additive fields planned in Steps 01–07 (`eventMode`, `coordinator*`, `capacity`, `basicRules`, `meetingLink`, `buildingName`, `EventDay` per-day fields, `EventAgenda.sessionType`, `registrationDeadline`, `maxScansPerTicket`).

### 2. Backend (NestJS DTOs, Controllers, Services)
- [x] **Verify `GET /events/:id/preview` & `POST /events/:id/submit` / `resubmit` / `publish`** (`backend/src/modules/events/events.controller.ts`, `events.service.ts`):
  - Ensure `preview` returns all new/updated fields from Steps 01–07 (including `days`, `agendaItems`, `speakers`, `sponsors`, `registrationForms`, `volunteers`, `maxScansPerTicket`, `registrationDeadline`, `eventMode`, `coordinator*`, `capacity`, `basicRules`, `meetingLink`, `buildingName`).

### 3. Frontend (Next.js Step 09 Summary, Live Preview, Publish Flow)
- [x] **Complete Steps 01–07 Field Review** (`PublishReview` in `frontend/app/admin/events/create/page.tsx`):
  - Display every field and value entered across **Step 01 through Step 07**:
    - Step 01: Community/Club, Title, Description, Event Mode, Coordinator/Host contact, Cover Banner.
    - Step 02: Single-day vs. per-day schedules/times/venues/capacity/meeting links, Basic Rules.
    - Step 03: Synced Day Titles & Agenda sessions with Session Type.
    - Step 04: Speakers (with photo preview, without removed `1` count box).
    - Step 05: Sponsors (with Sponsorship Tier & Logo preview).
    - Step 06: Registration Last Date & Time + all system-required and custom fields with Required/Optional status.
    - Step 07: Ticket Release Mode, Scan Mode (`1` vs. `2`), Scanner Screen Visible Fields, and Assigned Student Volunteers.
  - Add clear jump/edit links back to any step and pre-submission warnings if key fields are missing.
- [x] **Exact Published-Page UI on "Preview" Click**:
  - Extract/share the public event page view component from `frontend/app/events/[slug]/page.tsx` so clicking **Preview** in Step 09 renders the **exact same dynamic public event page component and UI** used on `/events/[slug]`, populated dynamically with the admin's current form/draft data.
- [x] **Publish / Approval Flow & Heading Fix**:
  - Fix the `STEP 08` vs. `Step 9 of 9 · Publish` heading mismatch, and clarify approval status and next steps after submission.

---

## Live Event Page (`/events/[slug]`)
- _Pending planning instructions._
