/**
 * The Lithos API's types, by the names this app uses — each one taken from the
 * OpenAPI spec (openapi/lithos-v1.yaml), generated into ./openapi.d.ts by
 * `npm run api:types`, or, for intakes, from the JSON Schema downloads
 * (openapi/intakes/), generated into ./intakes.d.ts by `npm run intake:types`.
 * Nothing here is written by hand, so it can't drift from the API: when the
 * spec or a download changes, regenerate, and the compiler shows every place
 * the change reaches.
 */
import type { components } from "./openapi";
import type { LipidManagementFollowUpIntakeV1, LipidManagementInitialIntakeV1, LipidManagementInitialIntakeV2 } from "./intakes";

type Schemas = components["schemas"];

// ---------------------------------------------------------------- errors and lists

export type ApiError = Schemas["Error"];
export type ErrorEnvelope = Schemas["ErrorResponse"];
export type Pagination = Schemas["Pagination"];
/** Every list endpoint's shape: a page of `data` and the cursor to the next. */
export type ListResponse<T> = { data: T[]; pagination: Pagination };

// ---------------------------------------------------------------- patients

export type PatientCreate = Schemas["PatientCreate"];
export type Patient = Schemas["Patient"];
/** A row of `GET /v1/patients` — the patient itself. */
export type PatientListItem = Patient;
export type ClinicianSummary = Schemas["ClinicianSummary"];

// ---------------------------------------------------------------- intake

// The shape of `intake_form.data`, per protocol version, from the JSON Schema
// downloads in openapi/intakes/ (`npm run intake:types`); the questions
// themselves come from GET /v1/protocols/{protocol}/intake. The download is
// named after the shared intake (`LipidManagementInitialIntake`) and describes
// `lipid_pcsk9`.

/** `lipid_pcsk9`, protocol version 2: the PCSK9 intake `/start` sends. */
export type LipidPcsk9InitialIntake = LipidManagementInitialIntakeV2;
/**
 * The deprecated `lipid_management` intake the membership plans keep. It has
 * no download of its own; it's protocol version 1 of the shared one, which
 * takes its answers (it requires the combined `pregnancy`).
 */
export type LipidManagementInitialIntake = LipidManagementInitialIntakeV1;
export type LipidManagementFollowUpIntake = LipidManagementFollowUpIntakeV1;

// ---------------------------------------------------------------- care plans and encounters

export type CarePlan = Schemas["CarePlan"];
/** A line on a care plan. `treatment_id` is stable for its whole life. */
export type Treatment = Schemas["CarePlanTreatmentEntry"];
/** A line of an encounter request: add a treatment, switch one, or refill one. */
export type RequestedTreatmentLine = NonNullable<EncounterCreate["requested_treatments"]>[number];
export type EncounterCreate = Schemas["EncounterCreate"];
export type Encounter = Schemas["Encounter"];
/** A row of `GET /v1/encounters`. */
export type EncounterListItem = Encounter;
export type EncounterStatus = Encounter["status"];
export type Modality = NonNullable<Encounter["modality"]>;
export type EncounterPrecheck = Schemas["EncounterPrecheck"];

// ---------------------------------------------------------------- prescriptions, orders, labs

export type Prescription = Schemas["Prescription"];
export type Order = Schemas["Order"];
export type LabRequisition = Schemas["LabRequisition"];

// ---------------------------------------------------------------- visits

export type AppointmentSlot = Schemas["AppointmentSlot"];
export type AppointmentSlotsResponse = Schemas["AppointmentSlotsResponse"];
export type SlotReservation = Schemas["SlotReservation"];
export type Appointment = Schemas["Appointment"];
export type AppointmentStatus = Appointment["status"];
export type PatientJoin = Schemas["AppointmentPatientJoin"];

// ---------------------------------------------------------------- messages

export type InquirySender = Schemas["InquirySender"];
export type InquiryMessage = Schemas["InquiryMessage"];
export type Inquiry = Schemas["Inquiry"];

// ---------------------------------------------------------------- sandbox

export type SandboxTestClock = Schemas["SandboxTestClock"];
