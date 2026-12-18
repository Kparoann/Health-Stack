import {
  PortfolioChecklistItem,
  PortfolioLayerSpec,
} from '../types/interop';

export interface SampleHl7Message {
  id: string;
  label: string;
  eventType: string;
  specialtyContext: string;
  rawHl7: string;
}

export const SAMPLE_HL7_MESSAGES: SampleHl7Message[] = [
  {
    id: 'oru-hf-bnp',
    label: 'ORU^R01 — Heart Failure NT-proBNP & LVEF',
    eventType: 'ORU^R01 (Unsolicited Observation Result)',
    specialtyContext: 'Cardiology · Triggers KNART HFrEF Risk Evaluation',
    rawHl7: `MSH|^~\\&|ECHO_LAB|EPIC_BRIDGES|FHIR_INGEST|CARDIO_HUB|20261114142200||ORU^R01|MSG-20261114-001|P|2.5.1
PID|1||MRN-884120^^^EPIC^MR||VANCE^ELEANOR^M||19580412|F|||412 Oak Ridge Ln^^Boston^MA^02115
PV1|1|O|CARDIO_CLINIC^EXAM-4||||1245890123^CHEN^DAVID^^^MD
OBR|1|ORD-99210|RES-44102|10230-1^Transthoracic Echocardiogram Panel^LN|||20261114135000
OBX|1|NM|10230-1^Left ventricular Ejection fraction^LN||32|%|>=55|L|||F|||20261114141000
OBX|2|NM|33762-6^Natriuretic peptide.B prohormone N-Terminal^LN||1840|pg/mL|<125|HH|||F|||20261114141000
OBX|3|NM|98979-8^eGFR CKD-EPI 2021^LN||48|mL/min/1.73m2|>=60|L|||F|||20261114141000`,
  },
  {
    id: 'oru-t2d-a1c',
    label: 'ORU^R01 — Endocrinology HbA1c & UACR',
    eventType: 'ORU^R01 (Unsolicited Lab Result)',
    specialtyContext: 'Endocrinology · USCDI v3 Race-Free Renal & Glycemic Panel',
    rawHl7: `MSH|^~\\&|QUEST_LAB|MIRTH_CONN|FHIR_INGEST|ENDO_HUB|20261114091500||ORU^R01|MSG-20261114-042|P|2.5.1
PID|1||MRN-309211^^^EPIC^MR||HOLLOWAY^MARCUS^J||19630922|M|||88 Harbor Way^^Seattle^WA^98101
PV1|1|O|ENDO_OUTPT^ROOM-2||||1987654321^PATEL^PRIYA^^^MD
OBR|1|ORD-77102|RES-88219|24321-2^Diabetes & Renal Monitoring Panel^LN|||20261114083000
OBX|1|NM|4548-4^Hemoglobin A1c/Hemoglobin.total^LN||8.9|%|<5.7|H|||F|||20261114091000
OBX|2|NM|9318-7^Albumin/Creatinine [Mass Ratio] in Urine^LN||240|mg/g|<30|HH|||F|||20261114091000
OBX|3|NM|98979-8^eGFR CKD-EPI 2021^LN||26|mL/min/1.73m2|>=60|LL|||F|||20261114091000`,
  },
  {
    id: 'adt-a01-hf',
    label: 'ADT^A01 — Acute HF Inpatient Admission',
    eventType: 'ADT^A01 (Admit/Visit Notification)',
    specialtyContext: 'Care Transitions · Triggers Encounter + Condition + TEFCA Notice',
    rawHl7: `MSH|^~\\&|EPIC_ADT|EPIC_BRIDGES|FHIR_INGEST|HIE_GATEWAY|20261114210500||ADT^A01|MSG-20261114-909|P|2.5.1
EVN|A01|20261114210500
PID|1||MRN-771005^^^EPIC^MR||PENDELTON^ARTHUR^R||19520118|M|||19 Maple St^^Chicago^IL^60611
PV1|1|I|CCU_EAST^BED-12||||1122334455^OKAFOR^CHIDI^^^MD|||CAR||||1|||1122334455^OKAFOR^CHIDI^^^MD|INP
DG1|1|I10|I50.23^Acute on chronic systolic heart failure^I10|20261114210000|A`,
  },
];

export interface ParsedFhirConversionResult {
  messageType: string;
  sendingApp: string;
  patientName: string;
  mrn: string;
  uscdiV3Checks: Array<{
    rule: string;
    passed: boolean;
    detail: string;
  }>;
  fhirBundle: Record<string, unknown>;
}

export function parseHl7v2ToFhirBundle(rawHl7: string): ParsedFhirConversionResult {
  const lines = rawHl7
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let messageType = 'UNKNOWN';
  let sendingApp = 'UNKNOWN';
  let msgId = 'msg-000';
  let patientName = 'Unknown Patient';
  let given = 'Unknown';
  let family = 'Unknown';
  let birthDate = '1970-01-01';
  let gender: 'male' | 'female' | 'unknown' = 'unknown';
  let mrn = 'MRN-UNKNOWN';
  let encounterClass = 'AMB';
  let locationDisplay = 'Outpatient Clinic';
  const observations: Array<{
    code: string;
    display: string;
    value: string;
    unit: string;
    interp: string;
    effective: string;
  }> = [];
  const diagnoses: Array<{ code: string; display: string }> = [];

  for (const line of lines) {
    const fields = line.split('|');
    const seg = fields[0];

    if (seg === 'MSH') {
      sendingApp = fields[2] || 'EHR_BRIDGE';
      messageType = fields[8] || 'UNKNOWN';
      msgId = fields[9] || 'msg-001';
    } else if (seg === 'PID') {
      const idComp = (fields[3] || '').split('^');
      mrn = idComp[0] || mrn;
      const nameComp = (fields[5] || '').split('^');
      family = nameComp[0] || 'Unknown';
      given = nameComp[1] || 'Unknown';
      patientName = `${given} ${family}`;
      const dobRaw = fields[7] || '';
      if (dobRaw.length >= 8) {
        birthDate = `${dobRaw.slice(0, 4)}-${dobRaw.slice(4, 6)}-${dobRaw.slice(6, 8)}`;
      }
      const sex = (fields[8] || '').toUpperCase();
      gender = sex === 'M' ? 'male' : sex === 'F' ? 'female' : 'unknown';
    } else if (seg === 'PV1') {
      const cls = (fields[2] || 'O').toUpperCase();
      encounterClass = cls === 'I' ? 'IMP' : cls === 'E' ? 'EMER' : 'AMB';
      locationDisplay = (fields[3] || 'Clinic').replace(/\^/g, ' · ');
    } else if (seg === 'OBX') {
      const codeComp = (fields[3] || '').split('^');
      const code = codeComp[0] || '00000-0';
      const display = codeComp[1] || 'Clinical Observation';
      const value = fields[5] || '';
      const unit = fields[6] || '';
      const interp = fields[8] || 'N';
      const ts = fields[14] || '20261114120000';
      const iso =
        ts.length >= 14
          ? `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}T${ts.slice(8, 10)}:${ts.slice(10, 12)}:${ts.slice(12, 14)}Z`
          : '2026-11-14T12:00:00Z';
      observations.push({ code, display, value, unit, interp, effective: iso });
    } else if (seg === 'DG1') {
      const dxComp = (fields[3] || '').split('^');
      diagnoses.push({
        code: dxComp[0] || 'R69',
        display: dxComp[1] || 'Unspecified diagnosis',
      });
    }
  }

  const patientUuid = `urn:uuid:pat-${mrn.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const encounterUuid = `urn:uuid:enc-${msgId.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

  const entries: Array<Record<string, unknown>> = [
    {
      fullUrl: patientUuid,
      resource: {
        resourceType: 'Patient',
        meta: {
          profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-patient'],
        },
        identifier: [
          {
            type: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0203', code: 'MR' }] },
            system: 'urn:oid:1.2.840.114350.1.13.0.1.7.5.737384.14',
            value: mrn,
          },
        ],
        name: [{ use: 'official', family, given: [given] }],
        gender,
        birthDate,
      },
      request: { method: 'PUT', url: `Patient?identifier=${mrn}` },
    },
    {
      fullUrl: encounterUuid,
      resource: {
        resourceType: 'Encounter',
        meta: {
          profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-encounter'],
        },
        status: encounterClass === 'IMP' ? 'in-progress' : 'finished',
        class: {
          system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
          code: encounterClass,
        },
        subject: { reference: patientUuid },
        location: [{ location: { display: locationDisplay } }],
      },
      request: { method: 'POST', url: 'Encounter' },
    },
  ];

  for (const [idx, obs] of observations.entries()) {
    const numVal = Number(obs.value);
    entries.push({
      fullUrl: `urn:uuid:obs-${idx + 1}`,
      resource: {
        resourceType: 'Observation',
        meta: {
          profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab'],
        },
        status: 'final',
        category: [
          {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                code: 'laboratory',
              },
            ],
          },
        ],
        code: {
          coding: [{ system: 'http://loinc.org', code: obs.code, display: obs.display }],
        },
        subject: { reference: patientUuid },
        encounter: { reference: encounterUuid },
        effectiveDateTime: obs.effective,
        valueQuantity: Number.isNaN(numVal)
          ? undefined
          : {
              value: numVal,
              unit: obs.unit,
              system: 'http://unitsofmeasure.org',
              code: obs.unit,
            },
        interpretation: [
          {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
                code: obs.interp,
              },
            ],
          },
        ],
      },
      request: { method: 'POST', url: 'Observation' },
    });
  }

  for (const [idx, dx] of diagnoses.entries()) {
    entries.push({
      fullUrl: `urn:uuid:cond-${idx + 1}`,
      resource: {
        resourceType: 'Condition',
        meta: {
          profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-condition-encounter-diagnosis'],
        },
        clinicalStatus: {
          coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active' }],
        },
        code: {
          coding: [{ system: 'http://hl7.org/fhir/sid/icd-10-cm', code: dx.code, display: dx.display }],
        },
        subject: { reference: patientUuid },
        encounter: { reference: encounterUuid },
      },
      request: { method: 'POST', url: 'Condition' },
    });
  }

  const hasLegacyEgfr = observations.some((o) => o.code === '33914-3' || o.code === '48642-3');
  const uscdiV3Checks = [
    {
      rule: 'US Core 6.1.0 Patient Identity (MRN + Name + DOB + Gender)',
      passed: mrn !== 'MRN-UNKNOWN' && given !== 'Unknown',
      detail: mrn !== 'MRN-UNKNOWN' ? `Verified MRN ${mrn}` : 'Missing PID-3 MRN identifier',
    },
    {
      rule: 'LOINC + UCUM Standardized Coding on Observations',
      passed: observations.length === 0 || observations.every((o) => o.code !== '00000-0' && o.unit.length > 0),
      detail:
        observations.length > 0
          ? `${observations.length} OBX segments normalized to LOINC/UCUM`
          : 'No OBX segments in ADT message (Condition/Encounter mapped)',
    },
    {
      rule: 'USCDI v3 Race-Free eGFR Compliance (LOINC 98979-8)',
      passed: !hasLegacyEgfr,
      detail: hasLegacyEgfr
        ? 'WARNING: Deprecated race-stratified eGFR code detected; map to 98979-8'
        : 'Compliant (CKD-EPI 2021 race-free LOINC enforced)',
    },
  ];

  return {
    messageType,
    sendingApp,
    patientName,
    mrn,
    uscdiV3Checks,
    fhirBundle: {
      resourceType: 'Bundle',
      id: msgId,
      type: 'transaction',
      timestamp: '2026-11-14T22:20:00Z',
      entry: entries,
    },
  };
}

export const PORTFOLIO_LAYERS: PortfolioLayerSpec[] = [
  {
    id: 'layer-1-hl7-ingest',
    stepNumber: '01',
    title: 'HL7 v2 Interface Engine Ingestion & Canonical Normalization',
    standards: 'HL7 v2.5.1 (ADT^A01, ORU^R01, ORM^O01) · MLLP / TLS · Mirth Connect / Bridges',
    objective:
      'Receive real-time MLLP streams from an EHR simulator (or Mirth Connect channel), parse pipe-delimited segments with ACK/NAK handling, and map into canonical FHIR R4 transaction Bundles.',
    whyHiringManagersCare:
      'Hospital interface engineers spend 70% of their time bridging legacy HL7 v2 feeds (Epic Bridges, Cloverleaf, Mirth) into modern FHIR APIs without dropping segments, timezone offsets, or encoding characters.',
    implementationDetails: [
      'Implement MLLP listener (0x0B start / 0x1C 0x0D end) returning deterministic HL7 ACK (AA/AE/AR) with MSH-10 control ID correlation.',
      'Normalize local facility lab codes to LOINC and UCUM units via an in-memory/Postgres ConceptMap lookup.',
      'Route unparseable or unmapped segments to a Dead-Letter Queue (DLQ) with replay capability rather than silent failure.',
    ],
    codeSnippetTitle: 'Mirth Connect / TypeScript HL7 v2 -> FHIR R4 Transaction Builder',
    codeLanguage: 'typescript',
    codeSnippet: `// Extract OBX segments and emit a US Core 6.1.0 Observation inside a FHIR Transaction Bundle
export function mapObxToFhirObservation(obxFields: string[], patientRef: string) {
  const [loincCode, display] = (obxFields[3] || '').split('^');
  const numericVal = Number(obxFields[5]);
  const ucumUnit = obxFields[6] || '';

  if (!loincCode || Number.isNaN(numericVal)) {
    throw new Error(\`DLQ_ERR_UNMAPPED_OBX: Missing LOINC or non-numeric value [\${obxFields[3]}]\`);
  }

  return {
    resourceType: 'Observation',
    meta: { profile: ['http://hl7.org/fhir/us/core/StructureDefinition/us-core-observation-lab'] },
    status: obxFields[11] === 'C' ? 'corrected' : 'final',
    category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }] }],
    code: { coding: [{ system: 'http://loinc.org', code: loincCode, display }] },
    subject: { reference: patientRef },
    valueQuantity: { value: numericVal, unit: ucumUnit, system: 'http://unitsofmeasure.org', code: ucumUnit }
  };
}`,
    deliverables: [
      'Dockerized Mirth Connect channel XML + TypeScript/Node transformation microservice',
      '100+ Synthea-generated HL7 v2 ORU^R01 & ADT^A01 test fixtures',
      'Dead-letter queue error taxonomy & replay CLI',
    ],
  },
  {
    id: 'layer-2-smart-v2',
    stepNumber: '02',
    title: 'SMART on FHIR v2 (PKCE + Granular Scopes) Embedded EHR App',
    standards: 'SMART App Launch v2.0 (2026 ONC Baseline) · OAuth 2.0 PKCE S256 · OpenID Connect',
    objective:
      'Build an EHR-launchable clinician cockpit tested directly against Epic open.epic.com Sandbox and Inferno ONC test suite using mandatory SMART v2 security.',
    whyHiringManagersCare:
      'SMART v1 became non-compliant for ONC Certification on Jan 1, 2026. Proving you understand PKCE S256, granular category scopes (patient/Observation.rs?category=laboratory), and JWKS private_key_jwt immediately separates you from outdated tutorials.',
    implementationDetails: [
      'Discover authorization/token endpoints dynamically from /.well-known/smart-configuration (never hardcode Epic URLs).',
      'Generate 256-bit cryptographically random code_verifier + SHA-256 Base64URL code_challenge.',
      'Request least-privilege SMART v2 scopes: launch patient/Patient.rs patient/Condition.rs patient/Observation.rs?category=laboratory.',
    ],
    codeSnippetTitle: 'SMART v2 PKCE S256 Authorization & Well-Known Discovery',
    codeLanguage: 'typescript',
    codeSnippet: `// Mandatory SMART v2 PKCE S256 Handshake (ONC Jan 1, 2026 Baseline)
export async function buildSmartV2AuthUrl(iss: string, clientId: string, redirectUri: string) {
  const smartConfig = await fetch(\`\${iss}/.well-known/smart-configuration\`).then((r) => r.json());
  const codeVerifier = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(codeVerifier));
  const codeChallenge = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    aud: iss,
    launch: new URLSearchParams(window.location.search).get('launch') || '',
    state: crypto.randomUUID(),
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    scope: 'launch openid fhirUser patient/Patient.rs patient/Observation.rs?category=laboratory patient/MedicationRequest.rs'
  });

  return { authUrl: \`\${smartConfig.authorization_endpoint}?\${params.toString()}\`, codeVerifier };
}`,
    deliverables: [
      'Working SMART v2 launch client tested against Epic open.epic.com R4 sandbox',
      'Asymmetric JWKS endpoint for Backend Services Bulk FHIR ($export)',
      'Screenshot/video walkthrough of live EHR iframe launch',
    ],
  },
  {
    id: 'layer-3-uscdi-cds-davinci',
    stepNumber: '03',
    title: 'USCDI v3 Validator, KNART CDS Hooks & Da Vinci Prior Auth',
    standards: 'US Core 6.1.0 / USCDI v3 · CDS Hooks v2.0 · HTI-1 DSI · Da Vinci CRD / PAS',
    objective:
      'Expose a CDS Hooks discovery & evaluation endpoint backed by computable KNART rules, HTI-1 FAVES source attributes, and Da Vinci Prior Authorization (Claim $submit -> X12 278).',
    whyHiringManagersCare:
      'This demonstrates end-to-end command of the 2026 regulatory frontier: CMS-0057-F prior-auth automation, HTI-1 algorithm transparency, and USCDI v3 equity/SDOH compliance.',
    implementationDetails: [
      'Implement GET /cds-services discovery returning prefetch templates for Patient, Condition, Observation (LOINC 10230-1, 98979-8, 4548-4), and Coverage.',
      'Evaluate KNART ECA rules and emit CDS Hooks cards with FHIR MedicationRequest create/delete suggestions and mandatory HTI-1 override reason logging.',
      'Map order-sign MedicationRequest + Coverage into Da Vinci CRD coverage-information and mock payer PAS $submit adjudication.',
    ],
    codeSnippetTitle: 'CDS Hooks Discovery + HTI-1 FAVES Transparency Card Payload',
    codeLanguage: 'json',
    codeSnippet: `{
  "services": [
    {
      "hook": "order-select",
      "title": "Cardio-Renal KNART & Da Vinci CRD Prior-Auth Gate",
      "description": "Evaluates HFrEF GDMT, Metformin eGFR >= 30 gate, and CMS-0057-F coverage requirements.",
      "id": "cardiorenal-knart-crd-2026",
      "prefetch": {
        "patient": "Patient/{{context.patientId}}",
        "labs": "Observation?patient={{context.patientId}}&category=laboratory&_count=50",
        "coverage": "Coverage?beneficiary=Patient/{{context.patientId}}&status=active"
      }
    }
  ]
}`,
    deliverables: [
      'Express/Fastify CDS Hooks API tested in sandbox.cds-hooks.org',
      'Da Vinci CRD/DTR/PAS JSON collection (Postman / Bruno) with X12 278 mapping doc',
      'HTI-1 31-attribute Decision Support Intervention Fact Sheet in repository /docs',
    ],
  },
  {
    id: 'layer-4-warehouse-omop',
    stepNumber: '04',
    title: 'Clarity-Style Relational Warehouse + OMOP CDM v5.4 Pipeline',
    standards: 'PostgreSQL / dbt · OMOP CDM v5.4 · USCDI v3 Audit · PHI Security (HIPAA/HITRUST)',
    objective:
      'Persist normalized FHIR resources into a Clarity-inspired relational schema, run dbt SQL models to populate OMOP CDM tables, and enforce PHI de-identification & audit logging.',
    whyHiringManagersCare:
      'Bridging transactional FHIR APIs with analytical SQL warehouses (Clarity/Caboodle/OMOP/Snowflake) proves you are both an interface engineer and a healthcare data engineer.',
    implementationDetails: [
      'Create idempotent upsert pipelines storing raw FHIR JSONB alongside normalized relational tables (patient, encounter, observation, medication_order).',
      'Write dbt SQL transformations mapping SNOMED/LOINC/RxNorm into OMOP condition_occurrence, measurement, and drug_exposure.',
      'Implement HIPAA Safe Harbor de-identification (date shifting, ZIP3 truncation, MRN hashing) and immutable IHE ATNA audit logs.',
    ],
    codeSnippetTitle: 'dbt / PostgreSQL OMOP CDM v5.4 Measurement Transform',
    codeLanguage: 'sql',
    codeSnippet: `-- Transform normalized clinical observations into OMOP CDM v5.4 measurement table
INSERT INTO omop.measurement (
  measurement_id, person_id, measurement_concept_id,
  measurement_date, value_as_number, unit_source_value, measurement_source_value
)
SELECT
  obs.obs_id,
  pat.omop_person_id,
  cmap.target_concept_id AS measurement_concept_id,
  obs.effective_utc::date,
  obs.numeric_value,
  obs.ucum_unit,
  obs.loinc_code
FROM core.lab_observation obs
JOIN core.patient_crosswalk pat ON pat.pat_id = obs.pat_id
JOIN vocab.concept_map cmap
  ON cmap.source_vocabulary = 'LOINC'
 AND cmap.source_code = obs.loinc_code
WHERE obs.status IN ('final', 'amended', 'corrected');`,
    deliverables: [
      'PostgreSQL schema migrations + dbt project transforming FHIR -> OMOP',
      'HL7 Inferno / Touchstone US Core 6.1.0 validation report in GitHub Actions CI',
      'Architecture Decision Records (ADRs) explaining MUMPS/Clarity vs FHIR vs OMOP trade-offs',
    ],
  },
];

export const PORTFOLIO_CHECKLIST: PortfolioChecklistItem[] = [
  {
    id: 'chk-1',
    layer: '01. HL7 v2 -> FHIR',
    task: 'Build MLLP/REST parser converting ORU^R01 & ADT^A01 into FHIR R4 Transaction Bundles',
    verificationCriteria: 'Passes FHIR R4 structure validation with zero dropped OBX segments and DLQ replay support',
  },
  {
    id: 'chk-2',
    layer: '02. SMART v2',
    task: 'Implement SMART App Launch v2.0 with PKCE S256 & granular .rs scopes',
    verificationCriteria: 'Successfully launches and fetches Patient + Observation in open.epic.com sandbox',
  },
  {
    id: 'chk-3',
    layer: '03. USCDI v3',
    task: 'Enforce US Core 6.1.0 & USCDI v3 (SDOH, Coverage, Race-Free eGFR 98979-8)',
    verificationCriteria: 'Validated against ONC Inferno US Core v6.1.0 test suite in CI pipeline',
  },
  {
    id: 'chk-4',
    layer: '04. CDS + Da Vinci',
    task: 'Deploy CDS Hooks service from KNART rules with HTI-1 FAVES metadata & CRD/PAS mock',
    verificationCriteria: 'Returns valid cards[] with FHIR MedicationRequest suggestion in CDS Hooks Sandbox',
  },
  {
    id: 'chk-5',
    layer: '05. Warehouse & Security',
    task: 'Land normalized records into PostgreSQL + OMOP CDM v5.4 with ATNA audit logs',
    verificationCriteria: 'Includes HIPAA Safe Harbor de-identification script and CI automated tests',
  },
];
