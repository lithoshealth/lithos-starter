/**
 * The hypertension intake, shared by the patient-facing intake (which asks it)
 * and the journey (which sends it). The field names are Lithos's
 * `hypertension` initial contract (the Intake Schemas guide); keep them as they
 * are. The questions follow the Hypertension clinical protocol (v0.2, a draft).
 * Lithos orders the labs. A home blood pressure log is required, and a photo of
 * each current medicine's pharmacy label (the sandbox sends a sample file).
 *
 * Client-safe: no server imports.
 */

import { HRT_CONTRACEPTION } from "./hrt";
import { PREGNANCY_QUESTIONS } from "./pregnancy";
import {
  booleans, count, detailWhen, lines, oneOf, picked, pointer, type FieldError, type Options, type Parsed, type Read,
} from "./shared";

export { PREGNANCY_QUESTIONS };
export const HTN_CONTRACEPTION = HRT_CONTRACEPTION;

export const YES_NO: Options = [["yes", "Yes"], ["no", "No"]];

/** The protocol's medicines: what a patient already on treatment can be taking. */
export const HTN_MEDICINES: Options = [
  ["amlodipine", "Amlodipine"],
  ["lisinopril", "Lisinopril"],
  ["losartan", "Losartan"],
  ["hydrochlorothiazide", "Hydrochlorothiazide"],
  ["chlorthalidone", "Chlorthalidone"],
  ["losartan-hydrochlorothiazide", "Losartan with hydrochlorothiazide (one tablet)"],
  ["lisinopril-hydrochlorothiazide", "Lisinopril with hydrochlorothiazide (one tablet)"],
];

export const HTN_CUFF_TYPES: Options = [["upper_arm", "On my upper arm"], ["wrist", "On my wrist"], ["finger", "On my finger"]];
export const HTN_CUFF_VALIDATED: Options = [["yes", "Yes"], ["no", "No"], ["unsure", "I'm not sure"]];
export const HTN_COULD_BECOME_PREGNANT: Options = [["yes", "Yes"], ["no", "No"], ["unsure", "I'm not sure"]];

/** Each a hard stop. */
export const HTN_SCREENING_STOPS: Options = [
  ["severe_kidney_disease", "Severe kidney disease: dialysis, or stage 4 or 5 kidney disease or kidney failure"],
  ["three_or_more_bp_medicines", "I take 3 or more blood pressure medicines"],
  ["resistant_hypertension", "I've been told my blood pressure is hard to control"],
  ["unlisted_bp_medicine", "I take a blood pressure medicine not in the list above"],
  ["heart_failure", "Heart failure"],
  ["coronary_artery_disease", "A heart attack, angina, a stent or bypass surgery"],
  ["past_stroke", "A stroke or mini-stroke (TIA)"],
  ["treated_heart_rhythm_problem", "A heart rhythm problem I'm treated for"],
  ["heart_valve_disease", "Heart valve disease"],
  ["aortic_aneurysm", "An aortic aneurysm"],
  ["peripheral_artery_disease", "Peripheral artery disease"],
  ["known_secondary_hypertension", "A known cause of my high blood pressure, such as an adrenal or kidney artery problem"],
  ["low_potassium_off_diuretic", "Low potassium while I wasn't taking a water pill"],
  ["organ_transplant", "An organ transplant"],
  ["cirrhosis_or_severe_liver_disease", "Cirrhosis or other severe liver disease"],
  ["stimulant_drug_use", "I use cocaine, methamphetamine, MDMA, or amphetamines not prescribed to me"],
  ["emergency_symptoms_now", "Right now: chest pain, shortness of breath, a severe headache, confusion, vision changes, weakness on one side or trouble speaking"],
];

/** Each rules out some medicines. */
export const HTN_SCREENING_MEDICINES: Options = [
  ["angioedema_history", "Swelling of my face, lips, tongue or throat, ever"],
  ["sulfa_allergy", "An allergy to sulfa drugs"],
  ["lithium", "I take lithium"],
  ["potassium_supplement", "I take potassium supplements"],
  ["salt_substitute", "I use a salt substitute"],
  ["potassium_sparing_medicine", "I take spironolactone, eplerenone, amiloride or triamterene"],
  ["regular_trimethoprim", "I take trimethoprim regularly"],
];

/** Sent to the clinician with the request. */
export const HTN_FLAGS: Options = [
  ["smoking", "I smoke"],
  ["diabetes", "Diabetes"],
  ["chronic_kidney_disease", "Kidney disease that isn't severe"],
  ["protein_in_urine", "Protein or albumin in my urine"],
  ["sleep_apnea_diagnosed", "Sleep apnea"],
  ["loud_snoring_with_daytime_sleepiness", "Loud snoring and sleepiness in the day"],
  ["fainting_last_3_months", "I've fainted in the last 3 months"],
  ["dizziness_on_standing", "I get dizzy when I stand up"],
  ["hepatitis_liver_disease", "Liver disease, including hepatitis"],
  ["gout", "Gout"],
  ["lupus", "Lupus"],
  ["angle_closure_glaucoma", "Acute angle-closure glaucoma, in the past"],
  ["regular_nsaids", "Ibuprofen, naproxen or another NSAID 3 or more days a week"],
  ["decongestants", "Decongestants"],
  ["prescription_stimulants", "A prescription stimulant"],
  ["pde5_inhibitor", "Sildenafil, tadalafil or a similar medicine"],
  ["simvastatin_over_20mg", "Simvastatin above 20 mg"],
  ["strong_cyp3a4_inhibitor", "Clarithromycin, itraconazole or ritonavir"],
  ["dpp4_inhibitor", "Sitagliptin or another DPP-4 inhibitor for diabetes"],
  ["mtor_inhibitor", "Sirolimus, everolimus or temsirolimus"],
  ["other_bp_lowering_medicine", "Another medicine that lowers blood pressure, taken for something else"],
];

/** "2026-11-20 07:30 132/84" (or with a T) to Lithos's "2026-11-20T07:30 132/84". */
const READING = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})\s+(\d{2,3})\s*\/\s*(\d{2,3})$/;

export function parseReadings(text: string): { readings: string[]; bad: string[] } {
  const readings: string[] = [];
  const bad: string[] = [];
  for (const line of lines(text)) {
    const match = READING.exec(line);
    if (match) readings.push(`${match[1]}T${match[2]}:${match[3]} ${match[4]}/${match[5]}`);
    else bad.push(line);
  }
  return { readings, bad };
}

const severe = (reading: string) => {
  const [systolic, diastolic] = reading.split(" ")[1].split("/").map(Number);
  return systolic >= 180 || diastolic >= 120;
};

/** Two readings a day over the last 6 days: the sample log the form starts with. */
export function sampleReadings(now = new Date()): string {
  return [1, 2, 3, 4, 5, 6].flatMap((ago) => {
    const day = new Date(now.getTime() - ago * 86_400_000).toISOString().slice(0, 10);
    return [`${day} 07:30 128/82`, `${day} 19:30 126/80`];
  }).join("\n");
}

export function parseHypertensionIntake(read: Read): Parsed {
  const errors: FieldError[] = [];
  const diagnosed = oneOf(read, "diagnosed_in_person", YES_NO, errors, "Say whether a clinician diagnosed it in person.") === "yes";
  const year = Number(read.text("diagnosis_year"));
  const onMedicine = oneOf(read, "on_bp_medicine", YES_NO, errors, "Say whether you take blood pressure medicine now.") === "yes";

  const medicine: Record<string, unknown> = {};
  if (onMedicine) {
    medicine.bp_medicine_1 = oneOf(read, "bp_medicine_1", HTN_MEDICINES, errors, "Pick your blood pressure medicine.");
    Object.assign(medicine, detailWhen(read, true, "bp_medicine_1_details", errors, "Enter its strength, how you take it and for how long."));
    const second = read.text("bp_medicine_2");
    if (second) {
      medicine.bp_medicine_2 = oneOf(read, "bp_medicine_2", HTN_MEDICINES, errors, "Pick your second medicine.");
      Object.assign(medicine, detailWhen(read, true, "bp_medicine_2_details", errors, "Enter the second medicine's strength and how you take it."));
    }
    const last = read.text("last_bp_medicine_dose_on");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(last)) errors.push({ pointer: pointer("last_bp_medicine_dose_on"), message: "Enter the date of your last dose." });
    medicine.last_bp_medicine_dose_on = last;
    medicine.missed_doses_per_week = count(read, "missed_doses_per_week", errors, "Enter the doses you miss in a typical week, 0 to 14.", 14);
  } else {
    const ever = oneOf(read, "ever_took_bp_medicine", YES_NO, errors, "Say whether you ever took blood pressure medicine.") === "yes";
    medicine.ever_took_bp_medicine = ever;
    Object.assign(medicine, detailWhen(read, ever, "past_bp_medicine_details", errors, "Say which, when you stopped and why."));
  }

  const { readings, bad } = parseReadings(read.text("home_bp_readings"));
  if (bad.length) {
    errors.push({ pointer: pointer("home_bp_readings"), message: `Write each reading as date, time and pressure, like 2026-11-20 07:30 132/84 (check "${bad[0]}").` });
  } else if (readings.length < 12 || new Set(readings.map((r) => r.slice(0, 10))).size < 3) {
    errors.push({ pointer: pointer("home_bp_readings"), message: "Enter at least 12 readings over at least 3 days." });
  }
  const recheck: Record<string, string> = {};
  if (readings.some(severe)) {
    const parsed = parseReadings(read.text("high_reading_recheck")).readings;
    if (parsed.length !== 1) {
      errors.push({ pointer: pointer("high_reading_recheck"), message: "A reading is 180/120 or higher: rest 5 minutes, measure again, and enter it." });
    } else recheck.high_reading_recheck = parsed[0];
  }

  const couldBecomePregnant = oneOf(read, "could_become_pregnant", HTN_COULD_BECOME_PREGNANT, errors, "Say whether you could become pregnant.");
  const contraception = picked(read, "contraception", HTN_CONTRACEPTION);
  const asked = couldBecomePregnant !== "no";
  if (asked && contraception.length === 0) errors.push({ pointer: pointer("contraception"), message: "Pick your contraception, or None." });

  const value = {
    ...booleans(read, HTN_SCREENING_STOPS, PREGNANCY_QUESTIONS, HTN_SCREENING_MEDICINES, HTN_FLAGS),
    diagnosed_in_person: diagnosed,
    ...(Number.isInteger(year) && year >= 1940 && year <= new Date().getFullYear() ? { diagnosis_year: year } : {}),
    on_bp_medicine: onMedicine,
    ...medicine,
    bp_cuff_type: oneOf(read, "bp_cuff_type", HTN_CUFF_TYPES, errors, "Pick where your cuff goes."),
    bp_cuff_model: read.text("bp_cuff_model").trim() || (errors.push({ pointer: pointer("bp_cuff_model"), message: "Enter your cuff's brand and model." }), ""),
    bp_cuff_validated: oneOf(read, "bp_cuff_validated", HTN_CUFF_VALIDATED, errors, "Say whether your cuff is on validatebp.org."),
    home_bp_readings: readings,
    ...recheck,
    could_become_pregnant: couldBecomePregnant,
    ...(asked ? { contraception } : {}),
    ...detailWhen(read, asked && contraception.includes("other"), "contraception_other", errors, "Say which method."),
    alcohol_drinks_per_week: count(read, "alcohol_drinks_per_week", errors, "Enter your drinks in a typical week, 0 to 100.", 100),
    current_medications: lines(read.text("current_medications")),
    allergies: lines(read.text("allergies")),
  };
  return errors.length ? { ok: false, errors } : { ok: true, value };
}
