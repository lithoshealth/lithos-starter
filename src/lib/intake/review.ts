/**
 * An intake read back the way a reviewer takes it in: the facts that decide
 * the case, and every screening question the patient answered "yes" to.
 *
 * Used by the setup page's illustrative review card. It works only from the
 * intake data the partner sent (as the API returns it) — it isn't Lithos's
 * clinician screen, and it applies no clinical rules: flagging a "yes" is
 * showing the answer, not judging it.
 *
 * Client-safe: no server imports.
 */

import { intakeKey, type ProgramKey } from "../setup/programs";
import { FH_STATUS, LEGACY_LIPID_SCREENING, LIPID_INDICATIONS, LIPID_SCREENING, LIPID_SCREENING_KEYS } from "./lipid";
import { WEIGHT_COMORBIDITIES, WEIGHT_SCREENING_HEALTH, WEIGHT_SCREENING_ORGANS } from "./weight";
import { GENERIC_SCREENING } from "./generic";
import { ACNE_SCREENING_HEALTH, ACNE_SCREENING_SKIN, HP_SCREENING_HEALTH, HP_SCREENING_RECENT, HP_SPOTS } from "./derm";
import { EYELASH_SCREENING_EYES, EYELASH_SCREENING_HEALTH, EYELASH_SCREENING_LIDS } from "./eyelash";
import { ED_HISTORY, ED_SCREENING_HEALTH, ED_SCREENING_HEART, ED_SCREENING_MEDICINES } from "./ed";
import {
  HAIR_FERTILITY, HAIR_SCREENING_HEALTH, HAIR_SCREENING_MEDICINES, HAIR_SCREENING_MOOD, HAIR_SCREENING_SIGNS,
} from "./hair-loss";
import { GLP1_HISTORY, GLP1_SUICIDE_SCREEN } from "./glp1";
import { HSV_SCREENING_EPISODE, HSV_SCREENING_HEALTH, HSV_SCREENING_MEDICINES, HSV_SCREENING_URGENT } from "./hsv";
import {
  PREGNANCY_QUESTIONS, RINGWORM_SCREENING_ALLERGIES, RINGWORM_SCREENING_RASH, RINGWORM_SCREENING_URGENT,
} from "./ringworm";
import {
  BV_PARTNER_RELATIONSHIP, BV_PARTNER_SCREENING_HEALTH, BV_PARTNER_SCREENING_MEDICINES, BV_PARTNER_SCREENING_SYMPTOMS,
} from "./bv-partner";
import {
  VAGINITIS_HISTORY, VAGINITIS_SCREENING_EMERGENCY, VAGINITIS_SCREENING_EXPOSURE, VAGINITIS_SCREENING_HEALTH,
  VAGINITIS_SCREENING_MEDICINES, VAGINITIS_SCREENING_URGENT, VAGINITIS_SCREENING_YEAST,
} from "./vaginitis";
import {
  UTI_FLAGS, UTI_HISTORY, UTI_SCREENING_MEDICINES, UTI_SCREENING_URGENT, UTI_SCREENING_URINARY,
} from "./uti";
import {
  SINUS_FLAGS, SINUS_HISTORY, SINUS_SCREENING_EMERGENCY, SINUS_SCREENING_HEALTH, SINUS_SCREENING_MEDICINES,
} from "./sinusitis";
import {
  PINK_EYE_HISTORY, PINK_EYE_SCREENING_EMERGENCY, PINK_EYE_SCREENING_EYE, PINK_EYE_SCREENING_MEDICINES,
} from "./pink-eye";
import { TRT_FLAGS, TRT_HISTORY, TRT_SCREENING_MEDICINES, TRT_SCREENING_STOPS } from "./trt";
import {
  HRT_FLAGS, HRT_HISTORY, HRT_SCREENING_MEDICINES, HRT_SCREENING_STOPS, HRT_VAGINAL_SAFETY,
} from "./hrt";
import { HTN_FLAGS, HTN_SCREENING_MEDICINES, HTN_SCREENING_STOPS } from "./hypertension";
import {
  B12_SCREENING_ABSORPTION, B12_SCREENING_HEALTH, GLUTATHIONE_SCREENING, NAD_SCREENING, OXYTOCIN_SCREENING_HEALTH,
  OXYTOCIN_SCREENING_MENTAL, OXYTOCIN_SUICIDE_SCREEN, SERMORELIN_SCREENING,
} from "./wellness";

export type IntakeReview = {
  facts: Array<{ label: string; value: string }>;
  /** Screening questions answered "yes", in the patient's words. */
  flags: string[];
};

type Data = Record<string, unknown>;

const yesTo = (data: Data, items: readonly (readonly [string, string])[]) =>
  items.filter(([name]) => data[name] === true).map(([, label]) => label);

function lipid(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Reason", value: LIPID_INDICATIONS[String(data.indication)] ?? String(data.indication ?? "—") },
      { label: "LDL-C", value: data.ldl_c ? `${data.ldl_c} mg/dL${data.ldl_c_date ? `, measured ${data.ldl_c_date}` : ""}` : "—" },
      { label: "Familial hypercholesterolemia", value: FH_STATUS[String(data.familial_hypercholesterolemia)] ?? "—" },
    ],
    flags: yesTo(data, [...LIPID_SCREENING, ...LEGACY_LIPID_SCREENING.filter(([key]) => !(LIPID_SCREENING_KEYS as string[]).includes(key))]),
  };
}

function weight(data: Data): IntakeReview {
  const cm = Number(data.height_cm);
  const kg = Number(data.weight_kg);
  const inches = Math.round(cm / 2.54);
  const bmi = cm > 0 && kg > 0 ? (kg / (cm / 100) ** 2).toFixed(1) : null;
  const comorbidities = Array.isArray(data.comorbidities)
    ? data.comorbidities.map((key) => WEIGHT_COMORBIDITIES.find(([k]) => k === key)?.[1] ?? String(key))
    : [];
  return {
    facts: [
      { label: "Height", value: cm ? `${cm} cm (${Math.floor(inches / 12)} ft ${inches % 12} in)` : "—" },
      { label: "Weight", value: kg ? `${kg} kg (${Math.round(kg / 0.45359237)} lbs)` : "—" },
      { label: "BMI", value: bmi ?? "—" },
      { label: "On a GLP-1 now", value: data.already_on_glp1 === true ? "Yes" : data.already_on_glp1 === false ? "No" : "Not asked" },
      { label: "Weight-related conditions", value: comorbidities.length > 0 ? comorbidities.join(", ") : "None" },
    ],
    flags: yesTo(data, [...WEIGHT_SCREENING_ORGANS, ...WEIGHT_SCREENING_HEALTH]),
  };
}

function generic(data: Data): IntakeReview {
  const text = (name: string) => (typeof data[name] === "string" && data[name] ? String(data[name]) : "—");
  return {
    facts: [
      { label: "Wants help with", value: text("reason_for_visit") },
      { label: "Takes now", value: text("current_medications") },
      { label: "Allergies", value: text("allergies") },
    ],
    flags: yesTo(data, GENERIC_SCREENING),
  };
}

function derm(data: Data, screening: readonly (readonly [string, string])[]): IntakeReview {
  const list = (name: string) => (Array.isArray(data[name]) ? (data[name] as unknown[]).join(", ") : "—");
  return {
    facts: [
      { label: "Areas", value: list("affected_areas") },
      { label: "Duration", value: String(data.condition_duration ?? "—").replaceAll("_", " ") },
    ],
    flags: yesTo(data, screening),
  };
}

function eyelash(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  const list = (name: string) => (Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).join(", ") : "None");
  return {
    facts: [
      { label: "Wants lashes", value: list("treatment_goals") },
      { label: "Short or sparse for", value: text("condition_duration") },
      { label: "Came on", value: text("lash_loss_onset") },
      { label: "Eyes", value: text("eyes_affected") },
      { label: "Eye color", value: text("eye_color") },
      { label: "Chemotherapy, ever", value: data.chemotherapy_history === true ? `Yes, last dose ${text("chemotherapy_last_dose_on")}` : "No" },
      { label: "Lash extensions, lift or tinting", value: list("lash_cosmetic_services") },
    ],
    flags: yesTo(data, [...EYELASH_SCREENING_LIDS, ...EYELASH_SCREENING_EYES, ...EYELASH_SCREENING_HEALTH]),
  };
}

function wellness(data: Data, facts: IntakeReview["facts"], screening: readonly (readonly [string, string])[]): IntakeReview {
  const cancer = data.cancer_treatment_last_3_years === true
    ? [{ label: "Cancer treatment, last 3 years", value: data.oncologist_approval === true ? "Yes, oncologist approved" : "Yes, not approved" }]
    : [];
  const injects = "can_self_administer" in data
    ? [{ label: "Can give the injections", value: data.can_self_administer === true ? "Yes" : "No" }]
    : [];
  return { facts: [...facts, ...cancer, ...injects], flags: yesTo(data, screening) };
}

const listOf = (data: Data, name: string) =>
  Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).map((v) => String(v).replaceAll("_", " ")).join(", ") : "None";

function ed(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  const list = (name: string) => (Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).join(", ").replaceAll("_", " ") : "None");
  return {
    facts: [
      { label: "Goals", value: list("treatment_goals") },
      { label: "For", value: `${text("condition_duration")}, came on ${text("ed_onset")}` },
      { label: "Blood pressure", value: `${data.blood_pressure_systolic ?? "—"}/${data.blood_pressure_diastolic ?? "—"} on ${text("blood_pressure_measured_on")} (${text("blood_pressure_setting")})` },
      { label: "Two flights of stairs", value: text("climbs_two_flights") },
      { label: "Risk factors", value: list("cardiovascular_risk_factors") },
      { label: "Heavy drinking days, past year", value: String(data.heavy_drinking_days_past_year ?? "—") },
    ],
    flags: yesTo(data, [...ED_SCREENING_HEART, ...ED_SCREENING_MEDICINES, ...ED_SCREENING_HEALTH, ...ED_HISTORY]),
  };
}

function hairLoss(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  const list = (name: string) => (Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).join(", ").replaceAll("_", " ") : "None");
  return {
    facts: [
      { label: "Goals", value: list("treatment_goals") },
      { label: "Where", value: list("thinning_areas") },
      { label: "For", value: `${text("condition_duration")}, ${text("thinning_pace")}, ${text("shedding_or_thinning")}` },
      { label: "Family history", value: data.family_history === true ? "Yes" : "No" },
      { label: "Could become pregnant", value: data.can_become_pregnant === true ? `Yes, ${data.reliable_contraception === true ? "with" : "without"} reliable contraception` : "No" },
      { label: "Finasteride side effects understood", value: data.finasteride_risks_attested === true ? "Yes" : "No" },
    ],
    flags: yesTo(data, [...HAIR_SCREENING_SIGNS, ...HAIR_SCREENING_MOOD, ...HAIR_FERTILITY, ...HAIR_SCREENING_MEDICINES, ...HAIR_SCREENING_HEALTH]),
  };
}

function hsv(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  return {
    facts: [
      { label: "Wants", value: text("requested_treatment") },
      { label: "Diagnosed by", value: `${text("prior_diagnosis_method")}${data.prior_diagnosis_details ? `: ${String(data.prior_diagnosis_details)}` : ""}` },
      ...(data.sores_onset ? [{ label: "This outbreak", value: `${text("sores_onset")}. ${String(data.episode_description ?? "")}` }] : []),
      { label: "Outbreaks, last 12 months", value: `${text("outbreaks_last_12_months")}, ${text("outbreak_impact")} impact` },
      ...(Array.isArray(data.suppression_goals) ? [{ label: "Suppression goals", value: (data.suppression_goals as unknown[]).join(", ").replaceAll("_", " ") }] : []),
    ],
    flags: yesTo(data, [
      ...HSV_SCREENING_EPISODE, ...HSV_SCREENING_URGENT, ...HSV_SCREENING_HEALTH, ...HSV_SCREENING_MEDICINES,
      ["prior_diagnosis_unclear", "Doesn't remember exactly who diagnosed it or when"],
      ["new_sexual_exposure_or_sti_symptoms", "New sexual partner or exposure, or other STI symptoms"],
    ]),
  };
}

function ringworm(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  const list = (name: string) => (Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).join(", ").replaceAll("_", " ") : "None");
  return {
    facts: [
      { label: "Sites", value: list("affected_areas") },
      { label: "Excluded areas", value: list("excluded_areas") },
      { label: "Patches", value: `${text("patch_count")}, largest ${text("largest_patch_cm")} cm, for ${text("condition_duration")}` },
      { label: "Symptoms", value: list("rash_symptoms") },
      { label: "Diabetes · immune compromise", value: `${text("diabetes")} · ${text("immune_compromise")}` },
    ],
    flags: yesTo(data, [
      ...RINGWORM_SCREENING_URGENT, ...PREGNANCY_QUESTIONS, ...RINGWORM_SCREENING_RASH, ...RINGWORM_SCREENING_ALLERGIES,
      ["foot_wound", "An open wound on a foot"],
    ]),
  };
}

function bvPartner(data: Data): IntakeReview {
  const list = (name: string) => (Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).join(", ") : "None");
  return {
    facts: [
      ...BV_PARTNER_RELATIONSHIP.map(([name, label]) => ({ label, value: data[name] === true ? "Yes" : "No" })),
      { label: "Medical history", value: list("medical_history") },
      { label: "Heavy drinking days, past year", value: String(data.heavy_drinking_days_past_year ?? "—") },
    ],
    flags: yesTo(data, [
      ...BV_PARTNER_SCREENING_SYMPTOMS, ...PREGNANCY_QUESTIONS, ...BV_PARTNER_SCREENING_MEDICINES, ...BV_PARTNER_SCREENING_HEALTH,
    ]),
  };
}

function vaginitis(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  return {
    facts: [
      { label: "Odor · discharge", value: `${text("odor")} · ${data.discharge_other ? String(data.discharge_other) : text("discharge")}` },
      { label: "Symptoms", value: `${Array.isArray(data.vulvovaginal_symptoms) && data.vulvovaginal_symptoms.length ? data.vulvovaginal_symptoms.join(", ") : "None"}, for ${text("symptom_duration_days")} days` },
      { label: "Last 12 months", value: `${text("confirmed_bv_episodes_12_months")} confirmed BV, ${text("yeast_episodes_12_months")} yeast` },
      { label: "Diabetes · immune compromise", value: `${text("diabetes")} · ${text("immune_compromise")}` },
    ],
    flags: yesTo(data, [
      ...VAGINITIS_SCREENING_EMERGENCY, ...VAGINITIS_SCREENING_URGENT, ...VAGINITIS_SCREENING_EXPOSURE, ...PREGNANCY_QUESTIONS,
      ...VAGINITIS_SCREENING_YEAST, ...VAGINITIS_SCREENING_MEDICINES, ...VAGINITIS_SCREENING_HEALTH, ...VAGINITIS_HISTORY,
    ]),
  };
}

function glp1(data: Data): IntakeReview {
  const text = (name: string) => String(data[name] ?? "—").replaceAll("_", " ");
  return {
    facts: [
      ...(data.goal ? [{ label: "Goal", value: String(data.goal) }] : []),
      { label: "Height and weight", value: `${text("height_cm")} cm, ${text("weight_kg")} kg` },
      {
        label: "GLP-1",
        value: data.glp1_ever_used === true
          ? `${text("glp1_current_drug")} ${text("glp1_current_dose_mg")} mg, last dose ${text("glp1_last_dose_date")}${data.already_on_glp1 === true ? `, on it now, wants to ${text("glp1_desired_direction")}` : ""}`
          : "Never used one",
      },
    ],
    flags: yesTo(data, [...GLP1_HISTORY, ...GLP1_SUICIDE_SCREEN]),
  };
}

const words = (data: Data, name: string) => String(data[name] ?? "—").replaceAll("_", " ");
const listed = (data: Data, name: string) =>
  Array.isArray(data[name]) && data[name].length ? (data[name] as unknown[]).map(String).join(", ").replaceAll("_", " ") : "None";
const bloodPressure = (data: Data) => ({
  label: "Blood pressure",
  value: `${data.blood_pressure_systolic ?? "—"}/${data.blood_pressure_diastolic ?? "—"} on ${data.blood_pressure_measured_on ?? "—"}, ${words(data, "blood_pressure_setting")}`,
});

function uti(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Symptoms", value: listed(data, "bladder_symptoms") },
      { label: "Started", value: String(data.symptoms_started_on ?? "—") },
      { label: "Pelvic pain", value: words(data, "pelvic_pain") },
      { label: "UTIs, last 6 · 12 months", value: `${data.utis_last_6_months ?? "—"} · ${data.utis_last_12_months ?? "—"}` },
      { label: "Diabetes", value: words(data, "diabetes") },
    ],
    flags: yesTo(data, [...UTI_SCREENING_URGENT, ...UTI_SCREENING_URINARY, ...PREGNANCY_QUESTIONS, ...UTI_SCREENING_MEDICINES, ...UTI_FLAGS, ...UTI_HISTORY]),
  };
}

function sinusitis(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Symptoms", value: listed(data, "sinus_symptoms") },
      { label: "Started", value: String(data.symptoms_started_on ?? "—") },
      ...(data.worsened_after_improving === true ? [{ label: "Worse again on day", value: String(data.worsened_on_day ?? "—") }] : []),
      { label: "Sinus infections, last 12 months", value: String(data.episodes_last_12_months ?? "—") },
      { label: "Antibiotic courses that didn't work", value: String(data.failed_antibiotic_courses ?? "—") },
    ],
    flags: yesTo(data, [...SINUS_SCREENING_EMERGENCY, ...SINUS_SCREENING_HEALTH, ...PREGNANCY_QUESTIONS, ...SINUS_SCREENING_MEDICINES, ...SINUS_FLAGS, ...SINUS_HISTORY]),
  };
}

function pinkEye(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Eye", value: words(data, "affected_eyes") },
      { label: "Started", value: String(data.symptoms_started_on ?? "—") },
      { label: "Discharge", value: words(data, "eye_discharge") },
      { label: "Pain · light sensitivity", value: `${words(data, "eye_pain")} · ${words(data, "light_sensitivity")}` },
      { label: "Tried", value: listed(data, "treatments_tried") },
    ],
    flags: yesTo(data, [...PINK_EYE_SCREENING_EMERGENCY, ...PINK_EYE_SCREENING_EYE, ...PREGNANCY_QUESTIONS, ...PINK_EYE_SCREENING_MEDICINES, ...PINK_EYE_HISTORY]),
  };
}

function trt(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Symptoms", value: listed(data, "symptoms") },
      { label: "For", value: words(data, "condition_duration") },
      { label: "Goals", value: typeof data.treatment_goals_description === "string" ? data.treatment_goals_description : "—" },
      { label: "Height · weight", value: `${data.height_cm ?? "—"} cm · ${data.weight_kg ?? "—"} kg` },
      bloodPressure(data),
      { label: "Prior testosterone tests", value: listed(data, "prior_testosterone_tests") },
    ],
    flags: yesTo(data, [...TRT_SCREENING_STOPS, ...TRT_SCREENING_MEDICINES, ...TRT_FLAGS, ...TRT_HISTORY]),
  };
}

function hrt(data: Data): IntakeReview {
  return {
    facts: [
      { label: "Wants treated", value: words(data, "main_goal") },
      { label: "Symptoms", value: `${listed(data, "symptoms")} (${words(data, "symptom_severity")})` },
      { label: "Periods, last 12 months", value: words(data, "cycle_pattern") },
      { label: "Contraception", value: listed(data, "contraception") },
      { label: "Last mammogram", value: String(data.last_mammogram_on ?? "Never") },
      bloodPressure(data),
    ],
    flags: yesTo(data, [...HRT_SCREENING_STOPS, ...PREGNANCY_QUESTIONS, ...HRT_SCREENING_MEDICINES, ...HRT_VAGINAL_SAFETY, ...HRT_FLAGS, ...HRT_HISTORY]),
  };
}

function hypertension(data: Data): IntakeReview {
  const readings = Array.isArray(data.home_bp_readings) ? data.home_bp_readings.map(String) : [];
  const values = readings.map((r) => r.split(" ")[1]?.split("/").map(Number) ?? []).filter((v) => v.length === 2);
  const average = values.length
    ? `${Math.round(values.reduce((s, v) => s + v[0], 0) / values.length)}/${Math.round(values.reduce((s, v) => s + v[1], 0) / values.length)}`
    : "—";
  const medicines = [data.bp_medicine_1, data.bp_medicine_2].filter((m) => typeof m === "string").join(", ");
  return {
    facts: [
      { label: "Diagnosed in person", value: data.diagnosed_in_person === true ? "Yes" : "No" },
      { label: "Blood pressure medicine", value: medicines || "None" },
      { label: "Home average", value: `${average} (${readings.length} readings)` },
      { label: "Cuff", value: `${words(data, "bp_cuff_type")}, ${String(data.bp_cuff_model ?? "—")}` },
    ],
    flags: yesTo(data, [...HTN_SCREENING_STOPS, ...PREGNANCY_QUESTIONS, ...HTN_SCREENING_MEDICINES, ...HTN_FLAGS]),
  };
}

export function reviewIntake(program: ProgramKey, data: Data): IntakeReview {
  switch (intakeKey(program)) {
    case "weight_management": return weight(data);
    case "lipid_management": return lipid(data);
    case "acne": return derm(data, [...ACNE_SCREENING_SKIN, ...ACNE_SCREENING_HEALTH]);
    case "hyperpigmentation_photoaging": return derm(data, [...HP_SPOTS, ...HP_SCREENING_RECENT, ...HP_SCREENING_HEALTH]);
    case "eyelash_growth": return eyelash(data);
    case "erectile_dysfunction": return ed(data);
    case "hair_loss": return hairLoss(data);
    case "herpes_simplex": return hsv(data);
    case "dermatophyte_infection": return ringworm(data);
    case "vaginitis": return vaginitis(data);
    case "bv_partner_treatment": return bvPartner(data);
    case "urinary_tract_infection": return uti(data);
    case "sinusitis": return sinusitis(data);
    case "conjunctivitis": return pinkEye(data);
    case "testosterone_replacement": return trt(data);
    case "menopausal_hormone_therapy": return hrt(data);
    case "hypertension": return hypertension(data);
    case "glp1_microdose":
    case "weight_management_low_dose": return glp1(data);
    case "nad_plus":
      return wellness(data, [
        { label: "Goals", value: listOf(data, "treatment_goals") },
        ...(data.kidney_disease === true ? [{ label: "Nephrologist approved", value: data.nephrologist_approval === true ? "Yes" : "No" }] : []),
      ], NAD_SCREENING);
    case "glutathione":
      return wellness(data, [{ label: "Goals", value: listOf(data, "treatment_goals") }], GLUTATHIONE_SCREENING);
    case "sermorelin":
      return wellness(data, [
        { label: "Goals", value: listOf(data, "treatment_goals") },
        { label: "Height · weight", value: `${data.height_cm ?? "—"} cm · ${data.weight_kg ?? "—"} kg` },
        { label: "Interacting medicines", value: listOf(data, "interacting_medications") },
      ], SERMORELIN_SCREENING);
    case "vitamin_b12":
      return wellness(data, [
        { label: "Symptoms", value: listOf(data, "treatment_goals") },
        { label: "For", value: String(data.condition_duration ?? "—").replaceAll("_", " ") },
      ], [...B12_SCREENING_ABSORPTION, ...B12_SCREENING_HEALTH]);
    case "oxytocin":
      return wellness(data, [
        { label: "Concerns", value: listOf(data, "treatment_goals") },
        { label: "Sleep disorders", value: listOf(data, "sleep_disorders") },
        { label: "Mental health history", value: String(data.psychiatric_history ?? "—") },
      ], [...OXYTOCIN_SUICIDE_SCREEN, ...OXYTOCIN_SCREENING_MENTAL, ...OXYTOCIN_SCREENING_HEALTH]);
    default: return generic(data);
  }
}
