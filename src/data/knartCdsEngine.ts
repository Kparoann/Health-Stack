import {
  CdsHookCard,
  DaVinciPriorAuthResult,
  PatientSimulationInput,
} from '../types/interop';

export const SIMULATION_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  input: PatientSimulationInput;
}> = [
  {
    id: 'hfref-gap',
    label: 'HFrEF GDMT Gap + High BNP',
    description: 'LVEF 32%, eGFR 48, K+ 4.3, missing SGLT2i & MRA',
    input: {
      patientName: 'Eleanor Vance',
      age: 68,
      lvefPercent: 32,
      egfr: 48,
      potassium: 4.3,
      bnp: 680,
      hba1c: 6.4,
      uacr: 45,
      onAceArbArni: true,
      onBetaBlocker: true,
      onSglt2i: false,
      onMra: false,
      onMetformin: false,
      onGlp1: false,
      onWarfarin: false,
      onAmiodarone: false,
      payerPlan: 'Medicare Part D',
      hookTrigger: 'patient-view',
    },
  },
  {
    id: 't2d-renal-risk',
    label: 'T2D Cardiorenal + Metformin Gate',
    description: 'A1c 8.9%, UACR 240 mg/g, eGFR 26 on Metformin',
    input: {
      patientName: 'Marcus Holloway',
      age: 63,
      lvefPercent: 55,
      egfr: 26,
      potassium: 4.8,
      bnp: 110,
      hba1c: 8.9,
      uacr: 240,
      onAceArbArni: true,
      onBetaBlocker: false,
      onSglt2i: false,
      onMra: false,
      onMetformin: true,
      onGlp1: false,
      onWarfarin: false,
      onAmiodarone: false,
      payerPlan: 'Commercial PPO',
      hookTrigger: 'order-sign',
    },
  },
  {
    id: 'pharmacy-ddi',
    label: 'Pharmacy DDI: Warfarin + Amiodarone',
    description: 'CYP2C9 inhibition bleeding risk + hyperkalemia MRA hold',
    input: {
      patientName: 'Arthur Pendelton',
      age: 74,
      lvefPercent: 36,
      egfr: 39,
      potassium: 5.4,
      bnp: 510,
      hba1c: 7.2,
      uacr: 85,
      onAceArbArni: true,
      onBetaBlocker: true,
      onSglt2i: true,
      onMra: true,
      onMetformin: false,
      onGlp1: false,
      onWarfarin: true,
      onAmiodarone: true,
      payerPlan: 'Medicaid Managed Care',
      hookTrigger: 'order-select',
    },
  },
];

export function evaluateKnartToCdsHooks(
  input: PatientSimulationInput
): {
  cards: CdsHookCard[];
  priorAuth: DaVinciPriorAuthResult;
  firedKnartIds: string[];
} {
  const cards: CdsHookCard[] = [];
  const firedKnartIds: string[] = [];

  // 1. KNART-CARDIO-HF-SGLT2I-2026: HFrEF (LVEF <= 40%) missing SGLT2i with eGFR >= 20
  if (input.lvefPercent <= 40 && !input.onSglt2i && input.egfr >= 20) {
    firedKnartIds.push('KNART-CARDIO-HF-SGLT2I-2026');
    cards.push({
      uuid: 'card-hf-sglt2i-001',
      knartRuleId: 'KNART-CARDIO-HF-SGLT2I-2026',
      specialty: 'Cardiology · Heart Failure',
      summary: `Add SGLT2i (Empagliflozin 10 mg) for HFrEF (LVEF ${input.lvefPercent}%)`,
      detail: `Patient has LVEF ${input.lvefPercent}% (<= 40%) and eGFR ${input.egfr} mL/min/1.73m2 (>= 20) without an active SGLT2 inhibitor. 2022 AHA/ACC/HFSA Guidelines assign Class 1A recommendation to reduce CV death and HF hospitalization.`,
      indicator: input.bnp >= 400 ? 'warning' : 'info',
      source: {
        label: 'AHA/ACC/HFSA Heart Failure KNART Pathway',
        url: 'https://www.ahajournals.org/doi/10.1161/CIR.0000000000001063',
        topic: 'HFrEF GDMT Pillar 4 Initiation',
      },
      hti1Transparency: {
        interventionType: 'Evidence-Based Rule',
        favesCompliance: 'HTI-1 §170.315(b)(11) Verified · Deterministic ECA Rule (Zero Black-Box ML)',
        evidenceCitation: '2022 AHA/ACC/HFSA Guideline for the Management of Heart Failure (Class 1A)',
        biasMitigation: 'Uses race-free CKD-EPI 2021 eGFR (LOINC 98979-8) threshold >= 20 mL/min/1.73m2.',
      },
      suggestions: [
        {
          label: 'Order Empagliflozin 10 mg PO Daily',
          uuid: 'sug-empagliflozin-10',
          isRecommended: true,
          actions: [
            {
              type: 'create',
              description: 'Create FHIR R4 MedicationRequest for Empagliflozin 10 mg Oral Tablet',
              resource: {
                resourceType: 'MedicationRequest',
                status: 'draft',
                intent: 'order',
                medicationCodeableConcept: {
                  coding: [
                    {
                      system: 'http://www.nlm.nih.gov/research/umls/rxnorm',
                      code: '1545653',
                      display: 'empagliflozin 10 MG Oral Tablet',
                    },
                  ],
                },
                dosageInstruction: [
                  {
                    text: 'Take 1 tablet (10 mg) by mouth once daily',
                    timing: { repeat: { frequency: 1, period: 1, periodUnit: 'd' } },
                  },
                ],
              },
            },
          ],
        },
      ],
      overrideReasons: [
        { code: 'pt-declined', display: 'Patient declined therapy after shared decision-making' },
        { code: 'cost-barrier', display: 'Formulary / out-of-pocket cost barrier documented' },
      ],
    });
  }

  // 2. KNART-CARDIO-HF-MRA-SAFETY-2026: Hyperkalemia / Renal Hold on MRA or Initiation
  if (input.onMra && (input.potassium > 5.0 || input.egfr < 30)) {
    firedKnartIds.push('KNART-CARDIO-HF-MRA-SAFETY-2026');
    cards.push({
      uuid: 'card-hf-mra-hold-002',
      knartRuleId: 'KNART-CARDIO-HF-MRA-SAFETY-2026',
      specialty: 'Cardiology · Pharmacy Safety',
      summary: `Hold MRA (Spironolactone) — K+ ${input.potassium} mmol/L, eGFR ${input.egfr}`,
      detail: `Active Mineralocorticoid Receptor Antagonist detected with Serum Potassium ${input.potassium} mmol/L (> 5.0) or eGFR ${input.egfr} (< 30). Immediate potassium-lowering review or MRA discontinuation advised to prevent life-threatening hyperkalemia.`,
      indicator: 'critical',
      source: {
        label: 'Cardio-Renal Electrolyte KNART Guardrail',
        url: 'https://hl7.org/fhir/us/cds-hooks/',
        topic: 'Electrolyte Contraindication Gate',
      },
      hti1Transparency: {
        interventionType: 'Evidence-Based Rule',
        favesCompliance: 'HTI-1 §170.315(b)(11) Verified · Deterministic Electrolyte Threshold',
        evidenceCitation: 'ACC Expert Consensus Decision Pathway for HFrEF (K+ > 5.0 mmol/L hold)',
        biasMitigation: 'Evaluates objective LOINC 2823-3 potassium and LOINC 98979-8 race-free eGFR.',
      },
      suggestions: [
        {
          label: 'Discontinue Active Spironolactone Order & Order BMP',
          uuid: 'sug-hold-mra',
          isRecommended: true,
          actions: [
            {
              type: 'delete',
              description: 'Discontinue active MRA MedicationRequest',
              resource: {
                resourceType: 'MedicationRequest',
                id: 'active-mra-order',
                status: 'stopped',
              },
            },
            {
              type: 'create',
              description: 'Order Basic Metabolic Panel (LOINC 24321-2) recheck in 48 hours',
              resource: {
                resourceType: 'ServiceRequest',
                status: 'draft',
                intent: 'order',
                code: {
                  coding: [{ system: 'http://loinc.org', code: '24321-2', display: 'Basic metabolic 2000 panel' }],
                },
              },
            },
          ],
        },
      ],
      overrideReasons: [
        { code: 'repeat-lab-pending', display: 'Hemolyzed specimen suspected; stat repeat K+ ordered' },
        { code: 'potassium-binder', display: 'Concurrent potassium binder (patiromer/SZC) initiated' },
      ],
    });
  } else if (input.lvefPercent <= 40 && !input.onMra && input.potassium <= 5.0 && input.egfr >= 30) {
    firedKnartIds.push('KNART-CARDIO-HF-MRA-ADD-2026');
    cards.push({
      uuid: 'card-hf-mra-add-003',
      knartRuleId: 'KNART-CARDIO-HF-MRA-ADD-2026',
      specialty: 'Cardiology · Heart Failure',
      summary: 'Eligible for MRA Pillar (Spironolactone 25 mg) — Safe K+ & eGFR',
      detail: `LVEF ${input.lvefPercent}% with safe K+ (${input.potassium} mmol/L <= 5.0) and eGFR (${input.egfr} >= 30). Adding MRA completes 4-pillar GDMT.`,
      indicator: 'info',
      source: {
        label: 'AHA/ACC/HFSA Heart Failure KNART Pathway',
        url: 'https://www.ahajournals.org/doi/10.1161/CIR.0000000000001063',
        topic: 'GDMT MRA Optimization',
      },
      hti1Transparency: {
        interventionType: 'Evidence-Based Rule',
        favesCompliance: 'HTI-1 §170.315(b)(11) Verified · Deterministic Rule',
        evidenceCitation: 'RALES / EMPHASIS-HF Trial Criteria',
        biasMitigation: 'Equitable eligibility evaluation across all demographic groups.',
      },
      suggestions: [
        {
          label: 'Order Spironolactone 25 mg PO Daily',
          uuid: 'sug-mra-25',
          isRecommended: true,
          actions: [
            {
              type: 'create',
              description: 'Create FHIR R4 MedicationRequest for Spironolactone 25 mg',
              resource: {
                resourceType: 'MedicationRequest',
                status: 'draft',
                intent: 'order',
                medicationCodeableConcept: {
                  coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code: '198223', display: 'spironolactone 25 MG Oral Tablet' }],
                },
              },
            },
          ],
        },
      ],
      overrideReasons: [{ code: 'bp-low', display: 'Systolic BP < 90 mmHg precludes addition' }],
    });
  }

  // 3. KNART-ENDO-T2D-RENAL-2026: UACR >= 30 or A1c >= 7.5% missing GLP-1 / SGLT2i
  if (input.hba1c >= 7.5 || input.uacr >= 30) {
    if (!input.onGlp1 && input.hba1c >= 7.5) {
      firedKnartIds.push('KNART-ENDO-T2D-GLP1-2026');
      cards.push({
        uuid: 'card-endo-glp1-004',
        knartRuleId: 'KNART-ENDO-T2D-GLP1-2026',
        specialty: 'Endocrinology · Type 2 Diabetes',
        summary: `HbA1c ${input.hba1c}% (Above Target) — Consider GLP-1 RA (Semaglutide)`,
        detail: `HbA1c is ${input.hba1c}% with UACR ${input.uacr} mg/g. ADA 2026 Standards of Care recommend a GLP-1 RA with proven CV/renal benefit when glycemic targets are unmet or cardiorenal risk is elevated. Note: Prior Authorization required under ${input.payerPlan}.`,
        indicator: 'warning',
        source: {
          label: 'ADA Standards of Care 2026 KNART',
          url: 'https://diabetesjournals.org/care',
          topic: 'T2D Cardiorenal Glycemic Escalation',
        },
        hti1Transparency: {
          interventionType: 'Evidence-Based Rule',
          favesCompliance: 'HTI-1 §170.315(b)(11) Verified · Explicit A1c & UACR Cutoffs',
          evidenceCitation: 'ADA Standards of Medical Care in Diabetes — 2026 Pharmacologic Approaches',
          biasMitigation: 'Includes automated SDOH cost-barrier screening prompt before prescribing high-tier agents.',
        },
        suggestions: [
          {
            label: 'Order Semaglutide 0.25 mg SC Weekly (Titration Starter) + Trigger CRD/PAS',
            uuid: 'sug-semaglutide-start',
            isRecommended: true,
            actions: [
              {
                type: 'create',
                description: 'Create FHIR R4 MedicationRequest for Semaglutide + Da Vinci CRD Coverage Check',
                resource: {
                  resourceType: 'MedicationRequest',
                  status: 'draft',
                  intent: 'order',
                  medicationCodeableConcept: {
                    coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code: '2200644', display: 'semaglutide 1.34 MG/ML Pen Injector' }],
                  },
                },
              },
            ],
          },
        ],
        overrideReasons: [
          { code: 'mtc-history', display: 'Personal/family history of medullary thyroid carcinoma' },
          { code: 'gi-intolerance', display: 'Prior severe GI intolerance to GLP-1 class' },
        ],
      });
    }
  }

  // 4. KNART-RX-METFORMIN-RENAL-2026: Metformin contraindicated when eGFR < 30
  if (input.onMetformin && input.egfr < 30) {
    firedKnartIds.push('KNART-RX-METFORMIN-RENAL-2026');
    cards.push({
      uuid: 'card-rx-metformin-005',
      knartRuleId: 'KNART-RX-METFORMIN-RENAL-2026',
      specialty: 'Pharmacy Vertical · Renal Dosing',
      summary: `CRITICAL: Discontinue Metformin (eGFR ${input.egfr} < 30 mL/min/1.73m2)`,
      detail: `FDA Boxed Warning & KDIGO 2024/2026 guidelines contraindicate Metformin below eGFR 30 due to fatal lactic acidosis accumulation risk. Race-free CKD-EPI 2021 eGFR is ${input.egfr}.`,
      indicator: 'critical',
      source: {
        label: 'Pharmacy Renal Dosing KNART',
        url: 'https://kdigo.org/guidelines/diabetes-ckd/',
        topic: 'Metformin eGFR Contraindication',
      },
      hti1Transparency: {
        interventionType: 'Evidence-Based Rule',
        favesCompliance: 'HTI-1 §170.315(b)(11) Verified · FDA Black-Box Renal Gate',
        evidenceCitation: 'FDA Metformin Labeling / KDIGO Diabetes in CKD Guideline',
        biasMitigation: 'Strictly enforces race-free LOINC 98979-8 eGFR calculation.',
      },
      suggestions: [
        {
          label: 'Stop Metformin & Substitute Linagliptin 5 mg (No Renal Dose Adj.)',
          uuid: 'sug-stop-metformin',
          isRecommended: true,
          actions: [
            {
              type: 'delete',
              description: 'Discontinue active Metformin MedicationRequest',
              resource: { resourceType: 'MedicationRequest', id: 'active-metformin', status: 'stopped' },
            },
            {
              type: 'create',
              description: 'Order Linagliptin 5 mg PO Daily (non-renal clearance)',
              resource: {
                resourceType: 'MedicationRequest',
                status: 'draft',
                intent: 'order',
                medicationCodeableConcept: {
                  coding: [{ system: 'http://www.nlm.nih.gov/research/umls/rxnorm', code: '1100700', display: 'linagliptin 5 MG Oral Tablet' }],
                },
              },
            },
          ],
        },
      ],
      overrideReasons: [{ code: 'transient-aki', display: 'Acute transient dehydration; repeat BMP pending' }],
    });
  }

  // 5. KNART-RX-DDI-WARFARIN-AMIODARONE-2026: Major CYP2C9 DDI
  if (input.onWarfarin && input.onAmiodarone) {
    firedKnartIds.push('KNART-RX-DDI-WARFARIN-AMIODARONE-2026');
    cards.push({
      uuid: 'card-rx-ddi-006',
      knartRuleId: 'KNART-RX-DDI-WARFARIN-AMIODARONE-2026',
      specialty: 'Pharmacy Vertical · CYP450 DDI',
      summary: 'MAJOR DDI: Warfarin + Amiodarone (CYP2C9 Inhibition — Bleeding Risk)',
      detail: 'Amiodarone strongly inhibits CYP2C9 and CYP3A4, reducing S-warfarin clearance by 30–50% with prolonged half-life. Empiric 25–50% Warfarin dose reduction and INR monitoring every 3–5 days recommended.',
      indicator: 'critical',
      source: {
        label: 'Pharmacy Anticoagulation DDI Knowledge Graph',
        url: 'https://dailymed.nlm.nih.gov/',
        topic: 'CYP2C9 Major Drug Interaction',
      },
      hti1Transparency: {
        interventionType: 'Evidence-Based Rule',
        favesCompliance: 'HTI-1 §170.315(b)(11) Verified · Deterministic Graph Traversal',
        evidenceCitation: 'CHEST Antithrombotic Guidelines & FDA Drug Interaction Table',
        biasMitigation: 'Applies uniformly across all patient cohorts.',
      },
      suggestions: [
        {
          label: 'Reduce Warfarin Dose by 33% & Order STAT + Day-4 INR Panel',
          uuid: 'sug-warfarin-reduce',
          isRecommended: true,
          actions: [
            {
              type: 'update',
              description: 'Adjust Warfarin daily dose (-33%)',
              resource: { resourceType: 'MedicationRequest', id: 'active-warfarin', status: 'active' },
            },
            {
              type: 'create',
              description: 'Order Coagulation INR (LOINC 6301-6) in 72 hours',
              resource: {
                resourceType: 'ServiceRequest',
                status: 'draft',
                intent: 'order',
                code: { coding: [{ system: 'http://loinc.org', code: '6301-6', display: 'INR in Platelet poor plasma' }] },
              },
            },
          ],
        },
      ],
      overrideReasons: [
        { code: 'already-adjusted', display: 'Warfarin dose already empirically reduced for Amiodarone' },
        { code: 'anticoag-clinic', display: 'Managed actively by Anticoagulation Stewardship Clinic' },
      ],
    });
  }

  // Da Vinci CRD -> DTR -> PAS Prior Auth Simulation (CMS-0057-F)
  const needsPaForGlp1 = !input.onGlp1 && input.hba1c >= 7.5;
  const needsPaForSglt2 = input.lvefPercent <= 40 && !input.onSglt2i && input.payerPlan === 'Medicaid Managed Care';

  let priorAuth: DaVinciPriorAuthResult;
  if (needsPaForGlp1) {
    const autoApprove = input.onMetformin || input.uacr >= 30;
    priorAuth = {
      crdCoverageStatus: 'Covered — Prior Auth Required',
      questionnaireRequired: true,
      dtrQuestionnaireId: 'Questionnaire/davinci-dtr-glp1-t2d-2026',
      pasClaimStatus: autoApprove ? 'Approved (Auto-Adjudicated)' : 'Pended for Clinical Review',
      cms0057Turnaround: autoApprove ? '1.4s Real-Time FHIR PAS $submit' : '72h Expedited (CMS-0057-F SLA)',
      rationale: autoApprove
        ? `${input.payerPlan} CRD hook confirmed PA requirement for Semaglutide. DTR auto-populated LOINC 4548-4 (HbA1c ${input.hba1c}%) and LOINC 9318-7 (UACR ${input.uacr} mg/g), enabling instant PAS auto-approval.`
        : `${input.payerPlan} step-therapy policy requires documented Metformin trial or cardiorenal albuminuria (>= 30 mg/g). Pended for clinician attestation via DTR.`,
      fhirClaimResponse: {
        resourceType: 'ClaimResponse',
        id: 'pas-resp-glp1-2026',
        status: 'active',
        type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/claim-type', code: 'pharmacy' }] },
        use: 'preauthorization',
        outcome: autoApprove ? 'complete' : 'queued',
        disposition: autoApprove
          ? 'Prior Authorization Certified — Auth #PA-2026-88412'
          : 'Pended — Step therapy documentation required',
        preAuthRef: autoApprove ? 'PA-2026-88412' : undefined,
      },
    };
  } else if (needsPaForSglt2) {
    priorAuth = {
      crdCoverageStatus: 'Conditional Step Therapy',
      questionnaireRequired: true,
      dtrQuestionnaireId: 'Questionnaire/davinci-dtr-hfref-sglt2i',
      pasClaimStatus: 'Approved (Auto-Adjudicated)',
      cms0057Turnaround: '0.9s Real-Time FHIR PAS $submit',
      rationale: `Medicaid Managed Care requires LVEF <= 40% verification for Empagliflozin. DTR automatically extracted Echo LOINC 10230-1 (${input.lvefPercent}%) and certified PA.`,
      fhirClaimResponse: {
        resourceType: 'ClaimResponse',
        id: 'pas-resp-sglt2-2026',
        status: 'active',
        use: 'preauthorization',
        outcome: 'complete',
        disposition: 'Auto-Approved via LVEF <= 40% FHIR Observation attachment',
        preAuthRef: 'PA-2026-44109',
      },
    };
  } else {
    priorAuth = {
      crdCoverageStatus: 'Covered — No PA Required',
      questionnaireRequired: false,
      dtrQuestionnaireId: 'None (CRD Bypass)',
      pasClaimStatus: 'Approved (Auto-Adjudicated)',
      cms0057Turnaround: '0.3s CRD Coverage Check',
      rationale: `${input.payerPlan} formulary tier covers current draft regimen without prior authorization; no DTR questionnaire or PAS Claim ($submit) needed.`,
      fhirClaimResponse: {
        resourceType: 'ClaimResponse',
        id: 'crd-bypass-2026',
        status: 'active',
        use: 'preauthorization',
        outcome: 'complete',
        disposition: 'No Prior Authorization Required per CRD Coverage-Information Extension',
      },
    };
  }

  return { cards, priorAuth, firedKnartIds };
}
