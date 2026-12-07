import type { ApprovedContentDocument } from "@/types/inquiry";

/**
 * Deterministic demo reference date (YYYY-MM-DD) used when validating
 * effectiveDate and expiryDate windows in the prototype.
 */
export const CONTENT_VALIDATION_REFERENCE_DATE = "2026-12-05";

/**
 * Fictional Approved Content Library for the MedConnect AI prototype.
 * All products, identifiers, study names, and summaries are 100% synthetic.
 * Intentionally includes Approved, Expired, Pending Approval, Draft,
 * future-effective, and country-specific records to demonstrate compliance controls.
 */
export const APPROVED_CONTENT_LIBRARY: readonly ApprovedContentDocument[] = [
  // ─── Cardiovex ───────────────────────────────────────────────────────────────
  {
    id: "DOC-CVX-FR-104",
    title: "Cardiovex Adult Hypertension Titration Reference (France)",
    productName: "Cardiovex",
    applicableCountries: ["France"],
    coveredCategories: ["Dosage clarification"],
    keywords: [
      "titration",
      "titrat",
      "5 mg",
      "10 mg",
      "once daily",
      "hypertension",
      "adult",
      "dosage",
      "dose",
    ],
    approvalStatus: "Approved",
    version: "v3.2",
    effectiveDate: "2026-01-15",
    expiryDate: "2028-01-14",
    contentSummary:
      "Synthetic France-approved Medical Information reference outlining the standard adult initiation and upward titration interval from 5 mg to 10 mg once daily for persistent hypertension, including routine blood-pressure reassessment timing.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-FR-104 v3.2] For adult patients initiated on Cardiovex 5 mg once daily for persistent essential hypertension, blood pressure response should be reassessed after 2 to 4 weeks. If target blood pressure is not achieved and treatment is well tolerated, the dose may be titrated upward to the standard maintenance dose of 10 mg once daily.",
  },
  {
    id: "DOC-CVX-FR-089",
    title: "Cardiovex Adult Dosing Sheet — Superseded Edition (France)",
    productName: "Cardiovex",
    applicableCountries: ["France"],
    coveredCategories: ["Dosage clarification"],
    keywords: ["titration", "titrat", "5 mg", "10 mg", "dosage", "dose"],
    approvalStatus: "Expired",
    version: "v2.1",
    effectiveDate: "2024-01-10",
    expiryDate: "2025-12-31",
    contentSummary:
      "Synthetic retired France dosing reference replaced by v3.2. Retained in library solely to verify that expired documents are rejected during content validation.",
    sourcePassage:
      "[Synthetic Retired Excerpt — DOC-CVX-FR-089 v2.1 (Expired 2025-12-31)] Legacy adult Cardiovex titration overview superseded by DOC-CVX-FR-104 v3.2. Not valid for current HCP responses.",
  },
  {
    id: "DOC-CVX-US-140",
    title: "Cardiovex Standard Adult Initiation & Titration Guide (US/CA/UK)",
    productName: "Cardiovex",
    applicableCountries: ["United States", "Canada", "United Kingdom"],
    coveredCategories: ["Dosage clarification"],
    keywords: [
      "titration",
      "titrat",
      "5 mg",
      "10 mg",
      "once daily",
      "initiation",
      "dosage",
      "dose",
      "dosing",
      "hypertension",
    ],
    approvalStatus: "Approved",
    version: "v3.0",
    effectiveDate: "2026-01-05",
    expiryDate: "2028-01-04",
    contentSummary:
      "Synthetic multi-market approved reference for United States, Canada, and United Kingdom summarizing standard adult initiation, dose-titration schedule, and missed-dose handling for Cardiovex.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-US-140 v3.0] Standard adult Cardiovex therapy begins at 5 mg once daily. Following clinical reassessment at 2 to 4 weeks, upward titration to 10 mg once daily may be considered for persistent blood-pressure elevation. If a daily dose is missed, patients should take the next scheduled dose without doubling.",
  },
  {
    id: "DOC-CVX-UK-112",
    title: "Cardiovex CYP3A4 Co-Administration Scientific Response (UK)",
    productName: "Cardiovex",
    applicableCountries: ["United Kingdom"],
    coveredCategories: ["Drug interaction"],
    keywords: [
      "cyp3a4",
      "inhibitor",
      "interaction",
      "co-prescrib",
      "co-administ",
      "concomitant",
      "dose adjustment",
    ],
    approvalStatus: "Approved",
    version: "v4.1",
    effectiveDate: "2026-02-01",
    expiryDate: "2028-01-31",
    contentSummary:
      "Synthetic UK-approved scientific response summarizing metabolic pathway considerations and monitoring parameters when Cardiovex is co-prescribed with moderate CYP3A4 inhibitors in adults with normal renal function.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-UK-112 v4.1] In synthetic pharmacokinetic studies of adults with normal renal function, co-administration of Cardiovex with moderate CYP3A4 inhibitors increased systemic exposure modestly; routine heart-rate and blood-pressure monitoring is advised during initiation. Combined adjustments in moderate-to-severe renal impairment were not evaluated in this reference.",
    scopeLimitation:
      "Covers moderate CYP3A4 co-administration in patients with normal renal function only; combined adjustments with Stage 3 CKD require Medical Affairs specialist review.",
    scopeLimitationTriggers: ["ckd", "renal", "egfr", "kidney"],
  },
  {
    id: "DOC-CVX-UK-118",
    title: "Cardiovex Renal Impairment Dosing Considerations (UK)",
    productName: "Cardiovex",
    applicableCountries: ["United Kingdom"],
    coveredCategories: ["Dosage clarification", "Drug interaction"],
    keywords: [
      "stage 3 ckd",
      "ckd",
      "renal",
      "egfr",
      "dose adjustment",
      "dosing",
      "dosage",
    ],
    approvalStatus: "Approved",
    version: "v2.4",
    effectiveDate: "2026-01-20",
    expiryDate: "2027-12-31",
    contentSummary:
      "Synthetic UK-approved Medical Information brief detailing baseline Cardiovex dosing considerations in patients with moderate renal impairment (Stage 3 CKD) without interacting co-medications.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-UK-118 v2.4] In adult patients with stable moderate renal impairment (Stage 3 CKD, eGFR 30–59 mL/min/1.73m²) receiving Cardiovex monotherapy without strong or moderate metabolic inhibitors, starting at 5 mg once daily with periodic renal and hemodynamic monitoring is supported by synthetic cohort data.",
    scopeLimitation:
      "Addresses Stage 3 CKD as a single clinical factor and does not establish combined dose guidance with concurrent CYP3A4 inhibitors.",
    scopeLimitationTriggers: ["cyp3a4", "inhibitor", "co-prescrib", "interaction"],
  },
  {
    id: "DOC-CVX-UK-094",
    title: "Cardiovex Legacy Metabolic Interaction Memo (UK)",
    productName: "Cardiovex",
    applicableCountries: ["United Kingdom"],
    coveredCategories: ["Drug interaction"],
    keywords: ["cyp3a4", "inhibitor", "interaction", "co-prescrib"],
    approvalStatus: "Expired",
    version: "v1.9",
    effectiveDate: "2023-11-01",
    expiryDate: "2025-10-31",
    contentSummary:
      "Synthetic retired UK interaction memo superseded by v4.1. Must be excluded from valid approved evidence.",
    sourcePassage:
      "[Synthetic Retired Excerpt — DOC-CVX-UK-094 v1.9 (Expired 2025-10-31)] Superseded UK metabolic interaction memorandum. Excluded from compliant evidence retrieval.",
  },
  {
    id: "DOC-CVX-DE-107",
    title: "Cardiovex Cardiac Monitoring FAQ (Germany — Expired)",
    productName: "Cardiovex",
    applicableCountries: ["Germany"],
    coveredCategories: ["Product safety"],
    keywords: ["bradycardia", "conduction", "elderly", "cardiac", "safety", "monitoring"],
    approvalStatus: "Expired",
    version: "v2.0",
    effectiveDate: "2024-03-01",
    expiryDate: "2025-12-31",
    contentSummary:
      "Synthetic expired Germany FAQ covering baseline cardiac monitoring. Expired on 2025-12-31 and cannot be cited for current clinical guidance.",
    sourcePassage:
      "[Synthetic Expired Excerpt — DOC-CVX-DE-107 v2.0 (Expired 2025-12-31)] Prior Germany cardiac monitoring FAQ; retired and ineligible for clinical citation.",
  },
  {
    id: "DOC-CVX-DE-121",
    title: "Cardiovex Elderly Conduction Monitoring Addendum (Germany — Pending Approval)",
    productName: "Cardiovex",
    applicableCountries: ["Germany"],
    coveredCategories: ["Product safety"],
    keywords: ["bradycardia", "conduction delay", "elderly", "monitoring", "safety"],
    approvalStatus: "Pending Approval",
    version: "v3.0-draft",
    effectiveDate: "2026-06-01",
    expiryDate: "2028-05-31",
    contentSummary:
      "Synthetic Germany draft addendum currently undergoing Medical & Regulatory review regarding elderly conduction-delay monitoring. Not approved for external HCP use.",
    sourcePassage:
      "[Synthetic Unapproved Draft — DOC-CVX-DE-121 v3.0-draft (Pending Approval)] Internal working draft under Germany Medical & Regulatory review. Must not be quoted or distributed to HCPs.",
  },
  {
    id: "DOC-CVX-UK-125",
    title: "Cardiovex Baseline Cardiac Tolerability Reference (UK/FR)",
    productName: "Cardiovex",
    applicableCountries: ["United Kingdom", "France"],
    coveredCategories: ["Product safety"],
    keywords: ["bradycardia", "conduction", "cardiac", "safety", "monitoring"],
    approvalStatus: "Approved",
    version: "v3.1",
    effectiveDate: "2026-01-15",
    expiryDate: "2028-01-14",
    contentSummary:
      "Synthetic UK and France approved cardiac tolerability overview. Not authorized for distribution in Germany.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-UK-125 v3.1 (UK/FR Only)] Baseline resting heart-rate assessment is recommended prior to Cardiovex initiation in UK and France markets; transient asymptomatic pulse reductions observed in clinical studies warrant individualized clinical evaluation.",
  },
  {
    id: "DOC-CVX-CH-130",
    title: "Cardiovex Blister Pack Stability & Ward Storage Guide (CH/DE/FR)",
    productName: "Cardiovex",
    applicableCountries: ["Switzerland", "Germany", "France"],
    coveredCategories: ["Storage information"],
    keywords: [
      "shelf-life",
      "stability",
      "moisture",
      "blister",
      "cabinet",
      "ward",
      "storage",
      "temperature",
    ],
    approvalStatus: "Approved",
    version: "v2.2",
    effectiveDate: "2026-01-10",
    expiryDate: "2028-06-30",
    contentSummary:
      "Synthetic approved packaging stability guide for Switzerland, Germany, and France describing moisture-protection requirements and hospital ward cabinet storage conditions for Cardiovex blister packs.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-CVX-CH-130 v2.2] Cardiovex film-coated tablets should remain in their original aluminum-aluminum moisture-barrier blister packs until administration and be stored below 25°C in dry hospital ward cabinets. Unopened blister packs maintain full labeled shelf-life under these conditions.",
  },

  // ─── Pulmovar ────────────────────────────────────────────────────────────────
  {
    id: "DOC-PLV-ES-201",
    title: "Pulmovar Phase III HORIZON-RESP Overall Study Summary (EU Markets)",
    productName: "Pulmovar",
    applicableCountries: ["Spain", "France", "Germany"],
    coveredCategories: ["Clinical evidence"],
    keywords: [
      "horizon-resp",
      "phase iii",
      "exacerbation",
      "52-week",
      "clinical study",
      "efficacy",
      "published",
    ],
    approvalStatus: "Approved",
    version: "v2.0",
    effectiveDate: "2026-01-12",
    expiryDate: "2027-12-31",
    contentSummary:
      "Synthetic Spain/EU-approved scientific summary of the fictional Phase III HORIZON-RESP trial design and primary cohort exacerbation outcomes for Pulmovar.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-PLV-ES-201 v2.0] In the fictional Phase III HORIZON-RESP multicenter study, Pulmovar met its primary endpoint by reducing annualized moderate-to-severe respiratory exacerbation rates across the overall intent-to-treat cohort over the core treatment period. Specific 52-week subpopulation analyses are outside the scope of this overall summary.",
    scopeLimitation:
      "Summarizes overall study population outcomes only; 52-week subgroup cuts require regional Spain Medical Affairs verification before release.",
    scopeLimitationTriggers: ["subgroup", "sub-group", "52-week"],
  },
  {
    id: "DOC-PLV-ES-205",
    title: "Pulmovar HORIZON-RESP 52-Week Subgroup Extract (Spain — Pending Approval)",
    productName: "Pulmovar",
    applicableCountries: ["Spain"],
    coveredCategories: ["Clinical evidence"],
    keywords: ["horizon-resp", "52-week", "subgroup", "exacerbation", "phase iii"],
    approvalStatus: "Pending Approval",
    version: "v1.0-draft",
    effectiveDate: "2026-10-01",
    expiryDate: "2028-09-30",
    contentSummary:
      "Synthetic Spain local-affiliate subgroup slide extract awaiting Medical & Regulatory sign-off. Must not be treated as approved evidence.",
    sourcePassage:
      "[Synthetic Unapproved Draft — DOC-PLV-ES-205 v1.0-draft (Pending Approval)] Preliminary Spain 52-week subgroup slide extract awaiting formal Medical & Regulatory approval. Ineligible for release.",
  },
  {
    id: "DOC-PLV-UK-210",
    title: "Pulmovar Inhaler Dosing & Storage Handling Reference (UK/US)",
    productName: "Pulmovar",
    applicableCountries: ["United Kingdom", "United States"],
    coveredCategories: ["Dosage clarification", "Storage information"],
    keywords: [
      "dosage",
      "dose",
      "dosing",
      "inhaler",
      "storage",
      "temperature",
      "stability",
      "humidity",
    ],
    approvalStatus: "Approved",
    version: "v1.4",
    effectiveDate: "2026-02-15",
    expiryDate: "2028-02-14",
    contentSummary:
      "Synthetic UK and US approved reference describing routine Pulmovar maintenance inhalation dosing intervals and ambient storage precautions.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-PLV-UK-210 v1.4] Pulmovar dry-powder inhaler is administered once daily at approximately the same time each day. Store the device in its protective foil pouch at controlled room temperature (15°C–25°C) away from excessive humidity and discard 60 days after opening the pouch.",
  },
  {
    id: "DOC-PLV-DE-215",
    title: "Pulmovar Updated Cold-Chain Stability Bulletin (Germany — Scheduled)",
    productName: "Pulmovar",
    applicableCountries: ["Germany"],
    coveredCategories: ["Storage information"],
    keywords: ["storage", "cold-chain", "temperature", "stability", "refrigerat"],
    approvalStatus: "Approved",
    version: "v2.1",
    effectiveDate: "2027-04-01",
    expiryDate: "2029-03-31",
    contentSummary:
      "Synthetic future-effective Germany storage stability bulletin scheduled to take effect on 2027-04-01. Must not be used before its effective date.",
    sourcePassage:
      "[Synthetic Future-Effective Bulletin — DOC-PLV-DE-215 v2.1 (Effective 2027-04-01)] Scheduled cold-chain packaging update for Germany; not yet active and ineligible prior to 2027-04-01.",
  },

  // ─── Neuroclir ───────────────────────────────────────────────────────────────
  {
    id: "DOC-NCL-US-302",
    title: "Neuroclir Pre-Filled Syringe Room-Temperature Excursion Guide (US)",
    productName: "Neuroclir",
    applicableCountries: ["United States"],
    coveredCategories: ["Storage information"],
    keywords: [
      "room-temperature",
      "room temperature",
      "excursion",
      "syringe",
      "unopened",
      "refrigerat",
      "storage",
      "stability",
    ],
    approvalStatus: "Approved",
    version: "v4.0",
    effectiveDate: "2026-02-01",
    expiryDate: "2028-01-31",
    contentSummary:
      "Synthetic US-approved stability guide defining the allowable single room-temperature excursion window and clinic handling steps for unopened Neuroclir pre-filled syringes.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-NCL-US-302 v4.0] Unopened Neuroclir pre-filled syringes are routinely stored refrigerated at 2°C to 8°C. If removed from refrigeration, unopened syringes in the original carton may undergo a single room-temperature excursion up to 25°C for a maximum of 14 consecutive days, provided the expiration date is not exceeded; syringes must not be re-refrigerated once warmed and should be discarded after 14 days.",
  },
  {
    id: "DOC-NCL-CA-303",
    title: "Neuroclir Syringe Storage & Stability Sheet (Canada)",
    productName: "Neuroclir",
    applicableCountries: ["Canada"],
    coveredCategories: ["Storage information"],
    keywords: [
      "room-temperature",
      "excursion",
      "syringe",
      "unopened",
      "refrigerat",
      "storage",
      "stability",
    ],
    approvalStatus: "Approved",
    version: "v3.3",
    effectiveDate: "2026-01-20",
    expiryDate: "2028-01-19",
    contentSummary:
      "Synthetic Canada-specific Neuroclir cold-chain and excursion reference. Approved for Canada only and not applicable to United States inquiries.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-NCL-CA-303 v3.3 (Canada Only)] Canada-specific cold-chain and ambient handling guidelines for Neuroclir pre-filled syringes; restricted to Canadian healthcare professionals.",
  },
  {
    id: "DOC-NCL-CA-310",
    title: "Neuroclir Open-Label Extension Long-Term Tolerability Summary Deck (CA/US/UK)",
    productName: "Neuroclir",
    applicableCountries: ["Canada", "United States", "United Kingdom"],
    coveredCategories: ["Clinical evidence"],
    keywords: [
      "open-label",
      "extension",
      "cohort",
      "slide deck",
      "long-term tolerability",
      "clinical evidence",
      "study",
    ],
    approvalStatus: "Approved",
    version: "v2.5",
    effectiveDate: "2026-01-15",
    expiryDate: "2028-01-14",
    contentSummary:
      "Synthetic approved Medical Affairs summary slide deck presenting long-term tolerability outcomes from the fictional Neuroclir open-label extension cohort for Canada, US, and UK HCPs.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-NCL-CA-310 v2.5] Across the fictional 96-week Neuroclir open-label extension cohort, the long-term tolerability profile remained consistent with the parent randomized study, with low discontinuation rates and no new cumulative safety signals identified.",
  },
  {
    id: "DOC-NCL-UK-315",
    title: "Neuroclir Adult Dosing Administration Reference (UK/DE/FR)",
    productName: "Neuroclir",
    applicableCountries: ["United Kingdom", "Germany", "France"],
    coveredCategories: ["Dosage clarification"],
    keywords: ["dosage", "dosing", "dose", "adult", "administration", "regimen", "titrat"],
    approvalStatus: "Approved",
    version: "v2.0",
    effectiveDate: "2026-02-10",
    expiryDate: "2028-02-09",
    contentSummary:
      "Synthetic UK, Germany, and France approved dosing reference outlining standard adult Neuroclir subcutaneous administration intervals.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-NCL-UK-315 v2.0] Standard adult maintenance administration of Neuroclir consists of one subcutaneous pre-filled syringe administered every 4 weeks following initial loading, with injection-site rotation recommended at each visit.",
  },

  // ─── Renalix ─────────────────────────────────────────────────────────────────
  {
    id: "DOC-RNX-NL-401",
    title: "Renalix Initiation Dosing Guide for Stable Moderate Renal Impairment (Netherlands)",
    productName: "Renalix",
    applicableCountries: ["Netherlands"],
    coveredCategories: ["Dosage clarification"],
    keywords: [
      "dosing",
      "dosage",
      "dose",
      "initiation",
      "egfr",
      "30",
      "45",
      "renal",
    ],
    approvalStatus: "Approved",
    version: "v2.3",
    effectiveDate: "2026-01-10",
    expiryDate: "2028-01-09",
    contentSummary:
      "Synthetic Netherlands-approved dosing reference describing Renalix initiation thresholds in adult patients with stable baseline eGFR between 30 and 59 mL/min/1.73m².",
    sourcePassage:
      "[Synthetic Excerpt — DOC-RNX-NL-401 v2.3] For adult patients with stable moderate renal impairment (baseline eGFR 30–59 mL/min/1.73m² confirmed across two consecutive measurements), Renalix may be initiated at the reduced starting dose with serum creatinine reassessment after 4 weeks. Unstable or fluctuating renal function is outside the scope of standard initiation guidance.",
    scopeLimitation:
      "Applies to stable renal trajectories only; fluctuating eGFR between 30 and 45 mL/min/1.73m² requires Nephrology Medical Affairs specialist review.",
    scopeLimitationTriggers: ["fluctuat", "unstable", "acute kidney"],
  },
  {
    id: "DOC-RNX-NL-388",
    title: "Renalix Prior Renal Dosing Reference (Netherlands — Expired)",
    productName: "Renalix",
    applicableCountries: ["Netherlands"],
    coveredCategories: ["Dosage clarification"],
    keywords: ["dosing", "dosage", "initiation", "egfr", "renal"],
    approvalStatus: "Expired",
    version: "v1.8",
    effectiveDate: "2024-01-15",
    expiryDate: "2025-11-30",
    contentSummary:
      "Synthetic retired Netherlands renal dosing guide superseded by v2.3. Expired on 2025-11-30 and cannot be treated as valid approved evidence.",
    sourcePassage:
      "[Synthetic Retired Excerpt — DOC-RNX-NL-388 v1.8 (Expired 2025-11-30)] Superseded Netherlands renal dosing sheet. Excluded from active approved evidence.",
  },
  {
    id: "DOC-RNX-DE-405",
    title: "Renalix Initiation Dosing Guide (Germany/Switzerland)",
    productName: "Renalix",
    applicableCountries: ["Germany", "Switzerland"],
    coveredCategories: ["Dosage clarification"],
    keywords: ["dosing", "dosage", "initiation", "egfr", "renal"],
    approvalStatus: "Approved",
    version: "v2.4",
    effectiveDate: "2026-01-10",
    expiryDate: "2028-01-09",
    contentSummary:
      "Synthetic Germany and Switzerland approved Renalix initiation dosing reference. Not applicable for Netherlands market inquiries.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-RNX-DE-405 v2.4 (Germany/Switzerland Only)] Regional DACH-market Renalix initiation dosing protocol; not approved for Netherlands inquiries.",
  },
  {
    id: "DOC-RNX-UK-412",
    title: "Renalix Tablet Storage & Handling Guide (UK/US)",
    productName: "Renalix",
    applicableCountries: ["United Kingdom", "United States"],
    coveredCategories: ["Storage information"],
    keywords: ["storage", "stability", "temperature", "moisture", "tablet", "shelf-life"],
    approvalStatus: "Approved",
    version: "v1.5",
    effectiveDate: "2026-02-01",
    expiryDate: "2028-01-31",
    contentSummary:
      "Synthetic UK and US approved storage guide covering ambient temperature limits and desiccant bottle handling for Renalix tablets.",
    sourcePassage:
      "[Synthetic Excerpt — DOC-RNX-UK-412 v1.5] Store Renalix tablets in the tightly closed original HDPE bottle containing the silica-gel desiccant at 20°C to 25°C to protect from moisture. Do not remove the desiccant canister from the bottle.",
  },
  {
    id: "DOC-RNX-NL-420",
    title: "Renalix Co-Administration Reference (Netherlands — Internal Draft)",
    productName: "Renalix",
    applicableCountries: ["Netherlands"],
    coveredCategories: ["Drug interaction"],
    keywords: ["interaction", "co-administ", "co-prescrib", "concomitant", "inhibitor"],
    approvalStatus: "Draft",
    version: "v1.0-draft",
    effectiveDate: "2026-09-01",
    expiryDate: "2028-08-31",
    contentSummary:
      "Synthetic internal Netherlands working draft on Renalix drug co-administration. Unapproved draft status — strictly excluded from approved evidence.",
    sourcePassage:
      "[Synthetic Internal Draft — DOC-RNX-NL-420 v1.0-draft (Draft)] Working internal co-administration draft not yet approved for HCP distribution.",
  },
];
