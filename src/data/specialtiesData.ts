import { SpecialtyArchitecture } from '../types/interop';

export const REUSABLE_PATTERN_LAYERS = [
  {
    layer: '01. Canonical Clinical Core (Relational)',
    purpose: 'Shared Patient, Encounter, Observation, Condition, and Medication tables modeled after Clarity / US Core invariants.',
    extensionMechanism: 'Specialty-specific attribute tables (e.g., LVEF, HbA1c, CYP450 DDI) hang via foreign keys without altering core encounter or patient identity tables.'
  },
  {
    layer: '02. Terminology & ValueSet Binding Layer',
    purpose: 'Decouples local EHR codes (Epic IMB/SER/EAP) from SNOMED CT, LOINC, RxNorm, and ICD-10-CM using versioned ValueSet expansions.',
    extensionMechanism: 'Swap specialty ValueSet OIDs in configuration rather than hardcoding diagnosis or lab codes in SQL or API handlers.'
  },
  {
    layer: '03. Property Graph Knowledge Overlay',
    purpose: 'Represents multi-hop clinical contraindications, guideline therapy eligibility, and polypharmacy interactions.',
    extensionMechanism: 'Add specialty Condition -> TherapyClass -> Contraindication edges using the same Patient and Observation node schema.'
  },
  {
    layer: '04. Research & Reporting CDM Crosswalk',
    purpose: 'Deterministic ETL mapping from operational FHIR / Clarity tables into OMOP CDM v5.4 and PCORnet CDM.',
    extensionMechanism: 'Parameterized concept_id lookup tables map new specialty LOINC/RxNorm codes automatically during nightly batch loads.'
  },
  {
    layer: '05. Computable KNART -> CDS Hooks Engine',
    purpose: 'VA/HL7 KNART XML/JSON artifacts express Event-Condition-Action rules compiled directly into CDS Hooks v2.0 card evaluators.',
    extensionMechanism: 'Author a new KNART document per clinical pathway; the hook router evaluates all active specialty artifacts against the FHIR prefetch bundle.'
  }
];

export const SPECIALTIES_DATA: SpecialtyArchitecture[] = [
  {
    id: 'cardiology-hf',
    name: 'Cardiology: Heart Failure (HFrEF & HFpEF)',
    clinicalFocus: 'Guideline-Directed Medical Therapy (GDMT) 4-pillar titration, LVEF phenotype stratification, renal/potassium safety gates, and readmission risk.',
    reusablePatternNotes:
      'Extends core Observation & Medication tables with a normalized Echo LVEF table and GDMT therapeutic class rollup so Cardiology logic never forks the base patient schema.',
    relationalSql: `-- Reusable Core Extension: Cardiology Heart Failure (Clarity / PostgreSQL Compatible)
-- Inherits core.patient(pat_id), core.encounter(pat_enc_csn_id), core.med_order(order_med_id)

CREATE TABLE spec_cardio_hf_registry (
    hf_episode_id       BIGINT PRIMARY KEY,
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    hf_phenotype        VARCHAR(16) NOT NULL CHECK (hf_phenotype IN ('HFrEF', 'HFmrEF', 'HFpEF', 'HFimpEF')),
    nyha_class          SMALLINT CHECK (nyha_class BETWEEN 1 AND 4),
    aha_acc_stage       CHAR(1) CHECK (aha_acc_stage IN ('A', 'B', 'C', 'D')),
    index_icd10_code    VARCHAR(16) NOT NULL, -- e.g. I50.22 (Chronic systolic HF)
    snomed_concept_id   VARCHAR(32) NOT NULL, -- e.g. 703272007
    onset_utc           TIMESTAMPTZ NOT NULL,
    last_gdmt_audit_utc TIMESTAMPTZ
);

CREATE TABLE spec_cardio_echo_lvef (
    echo_obs_id         BIGINT PRIMARY KEY,
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    pat_enc_csn_id      BIGINT REFERENCES core.encounter(pat_enc_csn_id),
    loinc_code          VARCHAR(16) NOT NULL DEFAULT '10230-1',
    lvef_percent        NUMERIC(4,1) NOT NULL CHECK (lvef_percent BETWEEN 5.0 AND 85.0),
    measurement_method  VARCHAR(32) NOT NULL, -- '2D-Simpson-Biplane', '3D-Echo', 'CMR'
    recorded_utc        TIMESTAMPTZ NOT NULL
);

CREATE TABLE spec_cardio_gdmt_pillar_status (
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    pillar_class        VARCHAR(24) NOT NULL CHECK (pillar_class IN ('ARNI_ACE_ARB', 'BETA_BLOCKER', 'MRA', 'SGLT2I')),
    rxnorm_ingredient   VARCHAR(32),
    target_dose_pct     NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    contraindication_id VARCHAR(32), -- SNOMED CT reason if held (e.g. hyperkalemia)
    evaluated_utc       TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (pat_id, pillar_class)
);

CREATE INDEX idx_hf_registry_phenotype ON spec_cardio_hf_registry (hf_phenotype, nyha_class);
CREATE INDEX idx_echo_lvef_latest ON spec_cardio_echo_lvef (pat_id, recorded_utc DESC);`,
    graphCypher: `// Neo4j Property Graph Schema — Cardiology Heart Failure GDMT Graph
// Reuses (:Patient), (:Observation), (:Medication) base labels

MERGE (p:Patient {fhirId: "pat-hf-8841"})
MERGE (c:Condition {
  snomed: "703272007",
  icd10: "I50.22",
  label: "Heart failure with reduced ejection fraction"
})
MERGE (echo:Observation {
  loinc: "10230-1",
  value: 32.0,
  unit: "%",
  effectiveDate: "2026-10-18"
})
MERGE (kLab:Observation {
  loinc: "2823-3",
  value: 4.3,
  unit: "mmol/L"
})
MERGE (egfrLab:Observation {
  loinc: "98979-8",
  value: 48.0,
  unit: "mL/min/1.73m2"
})

MERGE (arni:MedicationClass {name: "ARNI", rxnorm: "1656340", target: "Sacubitril/Valsartan 97/103mg BID"})
MERGE (sglt2:MedicationClass {name: "SGLT2i", rxnorm: "1545653", target: "Empagliflozin 10mg QD"})
MERGE (mra:MedicationClass {name: "MRA", rxnorm: "9997", target: "Spironolactone 25mg QD"})

MERGE (p)-[:HAS_CONDITION {status: "active"}]->(c)
MERGE (p)-[:HAS_OBSERVATION]->(echo)
MERGE (p)-[:HAS_OBSERVATION]->(kLab)
MERGE (p)-[:HAS_OBSERVATION]->(egfrLab)
MERGE (c)-[:INDICATES_PILLAR {guideline: "2022-AHA-ACC-HFSA", classOfRec: "1A"}]->(arni)
MERGE (c)-[:INDICATES_PILLAR {guideline: "2022-AHA-ACC-HFSA", classOfRec: "1A"}]->(sglt2)
MERGE (c)-[:INDICATES_PILLAR {guideline: "2022-AHA-ACC-HFSA", classOfRec: "1A"}]->(mra)

// Safety Gate Query: Find eligible GDMT pillars not active & not contraindicated
MATCH (p:Patient {fhirId: "pat-hf-8841"})-[:HAS_CONDITION]->(c:Condition)-[:INDICATES_PILLAR]->(pill:MedicationClass)
WHERE NOT (p)-[:ACTIVE_PRESCRIPTION]->(pill)
  AND NOT EXISTS {
    MATCH (p)-[:HAS_OBSERVATION]->(lab:Observation)
    WHERE (pill.name = "MRA" AND lab.loinc = "2823-3" AND lab.value > 5.0)
       OR (pill.name = "MRA" AND lab.loinc = "98979-8" AND lab.value < 30.0)
  }
RETURN pill.name AS MissingPillar, pill.target AS RecommendedRegimen;`,
    terminologyBindings: [
      {
        concept: 'Heart Failure with Reduced Ejection Fraction',
        system: 'SNOMED CT',
        code: '703272007',
        display: 'Heart failure with reduced ejection fraction (disorder)',
        fhirResource: 'Condition.code',
        uscdiV3Class: 'Problems'
      },
      {
        concept: 'Chronic Systolic Heart Failure',
        system: 'ICD-10-CM',
        code: 'I50.22',
        display: 'Chronic systolic (congestive) heart failure',
        fhirResource: 'Condition.code',
        uscdiV3Class: 'Problems'
      },
      {
        concept: 'Left Ventricular Ejection Fraction (LVEF)',
        system: 'LOINC',
        code: '10230-1',
        display: 'Left ventricular Ejection fraction',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Clinical Tests / Vital Signs'
      },
      {
        concept: 'NT-proBNP Quantitative',
        system: 'LOINC',
        code: '33762-6',
        display: 'Natriuretic peptide.B prohormone N-Terminal [Mass/volume] in Serum or Plasma',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Laboratory'
      },
      {
        concept: 'Sacubitril / Valsartan (ARNI)',
        system: 'RxNorm',
        code: '1656340',
        display: 'sacubitril / valsartan',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      },
      {
        concept: 'Empagliflozin 10 MG Oral Tablet',
        system: 'RxNorm',
        code: '1545653',
        display: 'empagliflozin 10 MG Oral Tablet',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      }
    ],
    cdmMappings: [
      {
        clinicalElement: 'HFrEF Diagnosis',
        sourceColumn: 'spec_cardio_hf_registry.snomed_concept_id',
        omopTable: 'condition_occurrence',
        omopColumn: 'condition_concept_id',
        omopConceptId: '44782718 (SNOMED 703272007)',
        pcornetTable: 'CONDITION',
        pcornetField: 'CONDITION (I50.22)'
      },
      {
        clinicalElement: 'Echo LVEF %',
        sourceColumn: 'spec_cardio_echo_lvef.lvef_percent',
        omopTable: 'measurement',
        omopColumn: 'measurement_concept_id / value_as_number',
        omopConceptId: '3027172 (LOINC 10230-1)',
        pcornetTable: 'OBS_CLIN',
        pcornetField: 'OBSCLIN_CODE / OBSCLIN_RESULT_NUM'
      },
      {
        clinicalElement: 'NT-proBNP Lab',
        sourceColumn: 'core.lab_result.numeric_val',
        omopTable: 'measurement',
        omopColumn: 'measurement_concept_id',
        omopConceptId: '3029187 (LOINC 33762-6)',
        pcornetTable: 'LAB_RESULT_CM',
        pcornetField: 'LAB_LOINC / RESULT_NUM'
      },
      {
        clinicalElement: 'Sacubitril/Valsartan',
        sourceColumn: 'spec_cardio_gdmt_pillar_status.rxnorm_ingredient',
        omopTable: 'drug_exposure',
        omopColumn: 'drug_concept_id',
        omopConceptId: '46276186 (RxNorm 1656340)',
        pcornetTable: 'PRESCRIBING',
        pcornetField: 'RXNORM_CUI'
      }
    ],
    ccdaMappings: [
      {
        ccdaSection: 'Problem Section (entries required)',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.5.1',
        ccdaXpath: 'entry/act/entryRelationship/observation/value[@code]',
        fhirProfile: 'US Core Condition Problems & Health Concerns',
        fhirPath: 'Condition.code.coding',
        transformationRule: 'Map @codeSystem 2.16.840.1.113883.6.96 to http://snomed.info/sct; preserve I50.22 translation as secondary coding.'
      },
      {
        ccdaSection: 'Results Section (Echo / BNP)',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.3.1',
        ccdaXpath: 'entry/organizer/component/observation',
        fhirProfile: 'US Core Laboratory Result / Clinical Test Observation',
        fhirPath: 'Observation.valueQuantity',
        transformationRule: 'Extract LOINC 10230-1 with UCUM unit "%"; link DiagnosticReport.result[] to preserve echo study grouping.'
      },
      {
        ccdaSection: 'Medications Section',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.1.1',
        ccdaXpath: 'entry/substanceAdministration/consumable/manufacturedProduct',
        fhirProfile: 'US Core MedicationRequest',
        fhirPath: 'MedicationRequest.medicationCodeableConcept',
        transformationRule: 'Translate RxNorm @codeSystem 2.16.840.1.113883.6.88; normalize effectiveTime/doseQuantity to dosageInstruction.'
      }
    ],
    knartExcerptXml: `<!-- HL7 KNART (VA Knowledge Artifact) — HFrEF SGLT2i Initiation Rule -->
<knowledgeDocument xmlns="urn:hl7-org:knowledgeartifact:r1">
  <metadata>
    <identifiers><identifier root="2.16.840.1.113883.4.642" extension="KNART-CARDIO-HF-SGLT2I-2026"/></identifiers>
    <title value="HFrEF Guideline-Directed SGLT2 Inhibitor Initiation"/>
    <status value="Active"/>
  </metadata>
  <externalData>
    <def name="ActiveHFrEF"><expression xsi:type="Retrieve" dataType="fhir:Condition" codeProperty="code" codes="703272007"/></def>
    <def name="LatestLVEF"><expression xsi:type="Retrieve" dataType="fhir:Observation" codeProperty="code" codes="10230-1"/></def>
    <def name="LatesteGFR"><expression xsi:type="Retrieve" dataType="fhir:Observation" codeProperty="code" codes="98979-8"/></def>
  </externalData>
  <conditions>
    <condition>
      <logic xsi:type="And">
        <operand xsi:type="Exists"><operand xsi:type="ExpressionRef" name="ActiveHFrEF"/></operand>
        <operand xsi:type="LessOrEqual"><operand xsi:type="Property" path="LatestLVEF.value"/><operand xsi:type="Literal" valueType="xs:decimal" value="40"/></operand>
        <operand xsi:type="GreaterOrEqual"><operand xsi:type="Property" path="LatesteGFR.value"/><operand xsi:type="Literal" valueType="xs:decimal" value="20"/></operand>
      </logic>
    </condition>
  </conditions>
  <actionGroup>
    <behaviors><behavior xsi:type="GroupSelectionBehavior" value="OneOrMore"/></behaviors>
    <subElements>
      <simpleAction xsi:type="CreateAction">
        <textEquivalent value="Initiate Empagliflozin 10 mg PO once daily (Class 1A GDMT)"/>
        <actionSentence xsi:type="ObjectExpression" objectType="fhir:MedicationRequest"/>
      </simpleAction>
    </subElements>
  </actionGroup>
</knowledgeDocument>`
  },
  {
    id: 'endocrinology-t2d',
    name: 'Endocrinology: Type 2 Diabetes Mellitus',
    clinicalFocus: 'Glycemic control (HbA1c), cardiorenal protection (UACR + race-free CKD-EPI eGFR), GLP-1 RA / SGLT2i selection, and USCDI v3 SDOH barriers.',
    reusablePatternNotes:
      'Uses the exact same core Observation and Medication pattern as Cardiology, adding a specialty renal-albuminuria screening table and USCDI v3 SDOH Assessment linkage.',
    relationalSql: `-- Reusable Core Extension: Endocrinology Type 2 Diabetes (Clarity / PostgreSQL Compatible)
-- Reuses core.patient, core.encounter, core.lab_result, and core.sdoh_assessment

CREATE TABLE spec_endo_t2d_cohort (
    t2d_episode_id      BIGINT PRIMARY KEY,
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    icd10_code          VARCHAR(16) NOT NULL, -- E11.65 (Hyperglycemia), E11.22 (CKD)
    snomed_concept_id   VARCHAR(32) NOT NULL DEFAULT '44054006',
    latest_a1c_pct      NUMERIC(4,2),
    latest_a1c_utc      TIMESTAMPTZ,
    a1c_target_pct      NUMERIC(4,2) NOT NULL DEFAULT 7.00,
    cvd_or_ckd_risk     BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE spec_endo_renal_screening (
    screening_id        BIGINT PRIMARY KEY,
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    uacr_mg_g           NUMERIC(8,2), -- LOINC 9318-7 (Urine Albumin/Creatinine Ratio)
    egfr_ckd_epi_2021   NUMERIC(5,1), -- LOINC 98979-8 (Race-free CKD-EPI 2021)
    kdigo_risk_tier     VARCHAR(16) CHECK (kdigo_risk_tier IN ('Low', 'Moderate', 'High', 'Very High')),
    measured_utc        TIMESTAMPTZ NOT NULL
);

CREATE TABLE spec_endo_sdoh_barriers (
    barrier_id          BIGINT PRIMARY KEY,
    pat_id              VARCHAR(64) NOT NULL REFERENCES core.patient(pat_id),
    loinc_panel_code    VARCHAR(16) NOT NULL, -- '96777-8' PRAPARE / AHC-HRSN
    domain              VARCHAR(32) NOT NULL CHECK (domain IN ('Food Insecurity', 'Medication Cost', 'Transportation')),
    snomed_finding      VARCHAR(32) NOT NULL, -- e.g. 733423003 (Food insecurity)
    screened_utc        TIMESTAMPTZ NOT NULL
);`,
    graphCypher: `// Neo4j Property Graph Schema — Endocrinology T2D Cardiorenal & SDOH Graph

MERGE (p:Patient {fhirId: "pat-t2d-3092"})
MERGE (dm:Condition {snomed: "44054006", icd10: "E11.65", label: "Type 2 diabetes mellitus"})
MERGE (a1c:Observation {loinc: "4548-4", value: 8.6, unit: "%"})
MERGE (uacr:Observation {loinc: "9318-7", value: 185.0, unit: "mg/g"})
MERGE (egfr:Observation {loinc: "98979-8", value: 54.0, unit: "mL/min/1.73m2"})
MERGE (sdoh:Observation {loinc: "88122-7", category: "sdoh", label: "Food insecurity"})

MERGE (glp1:MedicationClass {name: "GLP-1 RA", rxnorm: "2200644", target: "Semaglutide 1mg SC weekly"})
MERGE (sglt2:MedicationClass {name: "SGLT2i", rxnorm: "1545653", target: "Empagliflozin 10mg QD"})

MERGE (p)-[:HAS_CONDITION]->(dm)
MERGE (p)-[:HAS_OBSERVATION]->(a1c)
MERGE (p)-[:HAS_OBSERVATION]->(uacr)
MERGE (p)-[:HAS_OBSERVATION]->(egfr)
MERGE (p)-[:HAS_SDOH_BARRIER]->(sdoh)

// Cardiorenal Escalation Query: Identify T2D patients with albuminuria >= 30 mg/g missing SGLT2i
MATCH (p:Patient)-[:HAS_CONDITION]->(:Condition {snomed: "44054006"})
MATCH (p)-[:HAS_OBSERVATION]->(u:Observation {loinc: "9318-7"})
WHERE u.value >= 30.0
  AND NOT (p)-[:ACTIVE_PRESCRIPTION]->(:MedicationClass {name: "SGLT2i"})
RETURN p.fhirId AS PatientId, u.value AS UACR_mg_g;`,
    terminologyBindings: [
      {
        concept: 'Type 2 Diabetes Mellitus',
        system: 'SNOMED CT',
        code: '44054006',
        display: 'Diabetes mellitus type 2 (disorder)',
        fhirResource: 'Condition.code',
        uscdiV3Class: 'Problems'
      },
      {
        concept: 'Type 2 DM with Diabetic CKD',
        system: 'ICD-10-CM',
        code: 'E11.22',
        display: 'Type 2 diabetes mellitus with diabetic chronic kidney disease',
        fhirResource: 'Condition.code',
        uscdiV3Class: 'Problems'
      },
      {
        concept: 'Hemoglobin A1c / Total Hgb',
        system: 'LOINC',
        code: '4548-4',
        display: 'Hemoglobin A1c/Hemoglobin.total in Blood',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Laboratory'
      },
      {
        concept: 'Urine Albumin / Creatinine Ratio',
        system: 'LOINC',
        code: '9318-7',
        display: 'Albumin/Creatinine [Mass Ratio] in Urine',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Laboratory'
      },
      {
        concept: 'eGFR CKD-EPI 2021 (Race-Free)',
        system: 'LOINC',
        code: '98979-8',
        display: 'Glomerular filtration rate/1.73 sq M.predicted [Volume Rate/Area] in Serum, Plasma or Blood by Creatinine-based formula (CKD-EPI 2021)',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Laboratory'
      },
      {
        concept: 'Semaglutide 1 MG/0.75 ML Pen',
        system: 'RxNorm',
        code: '2200644',
        display: 'semaglutide 1.34 MG/ML Pen Injector',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      }
    ],
    cdmMappings: [
      {
        clinicalElement: 'T2D Diagnosis',
        sourceColumn: 'spec_endo_t2d_cohort.snomed_concept_id',
        omopTable: 'condition_occurrence',
        omopColumn: 'condition_concept_id',
        omopConceptId: '201826 (SNOMED 44054006)',
        pcornetTable: 'DIAGNOSIS',
        pcornetField: 'DX (E11.65 / E11.22)'
      },
      {
        clinicalElement: 'Hemoglobin A1c %',
        sourceColumn: 'spec_endo_t2d_cohort.latest_a1c_pct',
        omopTable: 'measurement',
        omopColumn: 'measurement_concept_id',
        omopConceptId: '3004410 (LOINC 4548-4)',
        pcornetTable: 'LAB_RESULT_CM',
        pcornetField: 'LAB_LOINC / RESULT_NUM'
      },
      {
        clinicalElement: 'UACR mg/g',
        sourceColumn: 'spec_endo_renal_screening.uacr_mg_g',
        omopTable: 'measurement',
        omopColumn: 'measurement_concept_id',
        omopConceptId: '3001802 (LOINC 9318-7)',
        pcornetTable: 'LAB_RESULT_CM',
        pcornetField: 'LAB_LOINC / RESULT_NUM'
      },
      {
        clinicalElement: 'SDOH Food Insecurity',
        sourceColumn: 'spec_endo_sdoh_barriers.snomed_finding',
        omopTable: 'observation',
        omopColumn: 'observation_concept_id',
        omopConceptId: '4051466 (LOINC 88122-7)',
        pcornetTable: 'OBS_GEN',
        pcornetField: 'OBSGEN_CODE (SDOH)'
      }
    ],
    ccdaMappings: [
      {
        ccdaSection: 'Social History Section (SDOH USCDI v3)',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.17',
        ccdaXpath: 'entry/observation[templateId/@root="2.16.840.1.113883.10.20.22.4.38"]',
        fhirProfile: 'US Core Observation Screening Assessment (SDOH)',
        fhirPath: 'Observation (category: sdoh)',
        transformationRule: 'Bind Gravity Project LOINC screening question/answer pairs; emit category="sdoh" required by USCDI v3.'
      },
      {
        ccdaSection: 'Results Section (HbA1c / Renal Panel)',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.3.1',
        ccdaXpath: 'entry/organizer/component/observation',
        fhirProfile: 'US Core Laboratory Result Observation',
        fhirPath: 'Observation.valueQuantity',
        transformationRule: 'Ensure LOINC 98979-8 replaces deprecated race-adjusted eGFR codes during USCDI v3 validation.'
      }
    ],
    knartExcerptXml: `<!-- HL7 KNART — T2D Diabetic Kidney Disease Protection -->
<knowledgeDocument xmlns="urn:hl7-org:knowledgeartifact:r1">
  <metadata>
    <identifiers><identifier root="2.16.840.1.113883.4.642" extension="KNART-ENDO-T2D-RENAL-2026"/></identifiers>
    <title value="T2D Albuminuria Cardiorenal Protection (ADA 2026)"/>
    <status value="Active"/>
  </metadata>
  <conditions>
    <condition>
      <logic xsi:type="And">
        <operand xsi:type="GreaterOrEqual"><operand xsi:type="Property" path="LatestUACR.value"/><operand xsi:type="Literal" valueType="xs:decimal" value="30"/></operand>
        <operand xsi:type="GreaterOrEqual"><operand xsi:type="Property" path="LatesteGFR.value"/><operand xsi:type="Literal" valueType="xs:decimal" value="20"/></operand>
      </logic>
    </condition>
  </conditions>
  <actionGroup>
    <subElements>
      <simpleAction xsi:type="CreateAction">
        <textEquivalent value="Add SGLT2i (Empagliflozin 10 mg) regardless of baseline A1c for CKD progression protection"/>
      </simpleAction>
    </subElements>
  </actionGroup>
</knowledgeDocument>`
  },
  {
    id: 'pharmacy-vertical',
    name: 'Pharmacy Vertical: DDI, Renal Dosing & Da Vinci Prior Auth',
    clinicalFocus: 'Cross-specialty drug-drug interaction (DDI) checking, CYP450 / QTc safety, renal dose adjustments, and CMS-0057-F automated Da Vinci CRD/DTR/PAS prior authorization.',
    reusablePatternNotes:
      'Operates as a horizontal safety & fulfillment layer subscribed to MedicationRequest order-select and order-sign hooks from every clinical specialty.',
    relationalSql: `-- Reusable Pharmacy Vertical Extension: DDI, Renal Dosing & Da Vinci PAS
-- Joins core.med_order across Cardiology, Endocrinology, and Primary Care

CREATE TABLE spec_rx_ddi_knowledge_base (
    ddi_rule_id         BIGINT PRIMARY KEY,
    object_rxnorm_cui   VARCHAR(32) NOT NULL, -- e.g. 11289 (Warfarin)
    precipitant_rxnorm  VARCHAR(32) NOT NULL, -- e.g. 703 (Amiodarone)
    severity_tier       VARCHAR(16) NOT NULL CHECK (severity_tier IN ('Contraindicated', 'Major', 'Moderate')),
    mechanism           TEXT NOT NULL,        -- 'CYP2C9 & CYP3A4 inhibition increases INR'
    recommended_action  TEXT NOT NULL
);

CREATE TABLE spec_rx_renal_dose_threshold (
    dose_rule_id        BIGINT PRIMARY KEY,
    rxnorm_ingredient   VARCHAR(32) NOT NULL, -- e.g. 6809 (Metformin)
    min_egfr_allowed    NUMERIC(5,1) NOT NULL, -- 30.0 mL/min/1.73m2
    max_daily_dose_mg   NUMERIC(8,2) NOT NULL,
    clinical_rationale  TEXT NOT NULL
);

CREATE TABLE spec_rx_davinci_pas_audit (
    pas_claim_id        UUID PRIMARY KEY,
    order_med_id        BIGINT NOT NULL,
    payer_org_id        VARCHAR(64) NOT NULL,
    crd_pa_required     BOOLEAN NOT NULL,
    dtr_questionnaire   VARCHAR(128),
    x12_278_tracking_no VARCHAR(64),
    pas_disposition     VARCHAR(32) CHECK (pas_disposition IN ('Certified', 'Pended', 'Denied', 'Auto-Approved')),
    submitted_utc       TIMESTAMPTZ NOT NULL,
    responded_utc       TIMESTAMPTZ
);`,
    graphCypher: `// Neo4j Property Graph Schema — Pharmacy DDI & Payer Coverage Graph

MERGE (w:Ingredient {rxnorm: "11289", name: "Warfarin"})
MERGE (a:Ingredient {rxnorm: "703", name: "Amiodarone"})
MERGE (cyp:Enzyme {name: "CYP2C9"})
MERGE (ddi:InteractionRule {
  severity: "Major",
  effect: "30-50% reduction in Warfarin clearance; bleeding risk",
  action: "Reduce Warfarin dose 25-50% and check INR in 3-5 days"
})

MERGE (a)-[:INHIBITS {potency: "Strong"}]->(cyp)
MERGE (w)-[:METABOLIZED_BY]->(cyp)
MERGE (w)-[:HAS_DDI_WITH]->(ddi)<-[:HAS_DDI_WITH]-(a)

// Real-time Order-Sign Safety Traversal
MATCH (active:Ingredient)-[:HAS_DDI_WITH]->(rule:InteractionRule)<-[:HAS_DDI_WITH]-(draft:Ingredient {rxnorm: "703"})
WHERE active.rxnorm IN ["11289"]
RETURN active.name AS ExistingMed, draft.name AS OrderedMed, rule.severity AS Severity, rule.action AS Mitigation;`,
    terminologyBindings: [
      {
        concept: 'Warfarin Sodium (Anticoagulant)',
        system: 'RxNorm',
        code: '11289',
        display: 'warfarin',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      },
      {
        concept: 'Amiodarone Hydrochloride',
        system: 'RxNorm',
        code: '703',
        display: 'amiodarone',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      },
      {
        concept: 'Metformin Hydrochloride',
        system: 'RxNorm',
        code: '6809',
        display: 'metformin',
        fhirResource: 'MedicationRequest.medicationCodeableConcept',
        uscdiV3Class: 'Medications'
      },
      {
        concept: 'INR in Platelet poor plasma',
        system: 'LOINC',
        code: '6301-6',
        display: 'INR in Platelet poor plasma by Coagulation assay',
        fhirResource: 'Observation.code',
        uscdiV3Class: 'Laboratory'
      },
      {
        concept: 'Prior Authorization Request (PAS)',
        system: 'X12 / NCPDP',
        code: 'X12-278 / PA-Submit',
        display: 'Da Vinci PAS Claim ($submit) mapped to X12 278',
        fhirResource: 'Claim (PAS Profile)',
        uscdiV3Class: 'Health Insurance Information'
      }
    ],
    cdmMappings: [
      {
        clinicalElement: 'Outpatient Dispense',
        sourceColumn: 'rx_dispense.ndc_11',
        omopTable: 'drug_exposure',
        omopColumn: 'drug_concept_id / quantity / days_supply',
        omopConceptId: 'RxNorm -> Standard Ingredient Rollup',
        pcornetTable: 'DISPENSING',
        pcornetField: 'NDC / DISPENSE_SUP / DISPENSE_AMT'
      },
      {
        clinicalElement: 'Medication Order',
        sourceColumn: 'core.med_order.rxnorm_cui',
        omopTable: 'drug_exposure',
        omopColumn: 'drug_source_value',
        omopConceptId: '1503297 (Metformin)',
        pcornetTable: 'PRESCRIBING',
        pcornetField: 'RXNORM_CUI / RX_DOSE_ORDERED'
      }
    ],
    ccdaMappings: [
      {
        ccdaSection: 'Medications Section (Discharge / Ambulatory)',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.1.1',
        ccdaXpath: 'entry/substanceAdministration',
        fhirProfile: 'US Core MedicationRequest & MedicationDispense',
        fhirPath: 'MedicationRequest.dosageInstruction',
        transformationRule: 'Separate intent="order" (MedicationRequest) from completed supply events (MedicationDispense) with NDC + RxNorm dual coding.'
      },
      {
        ccdaSection: 'Payers Section',
        ccdaTemplateOid: '2.16.840.1.113883.10.20.22.2.18',
        ccdaXpath: 'entry/act/entryRelationship/act/participant',
        fhirProfile: 'US Core Coverage (USCDI v3)',
        fhirPath: 'Coverage.subscriberId / Coverage.payor',
        transformationRule: 'Extract Member ID, Group ID, and Payer Relationship required for Da Vinci CRD/PAS prior-auth hooks.'
      }
    ],
    knartExcerptXml: `<!-- HL7 KNART — Pharmacy Vertical: Metformin Renal Gate & Warfarin-Amiodarone DDI -->
<knowledgeDocument xmlns="urn:hl7-org:knowledgeartifact:r1">
  <metadata>
    <identifiers><identifier root="2.16.840.1.113883.4.642" extension="KNART-RX-SAFETY-GATE-2026"/></identifiers>
    <title value="Cross-Specialty Renal & DDI Pharmacy Safety Gate"/>
    <status value="Active"/>
  </metadata>
  <conditions>
    <condition>
      <logic xsi:type="And">
        <operand xsi:type="Equal"><operand xsi:type="Property" path="DraftOrder.rxnorm"/><operand xsi:type="Literal" valueType="xs:string" value="6809"/></operand>
        <operand xsi:type="Less"><operand xsi:type="Property" path="LatesteGFR.value"/><operand xsi:type="Literal" valueType="xs:decimal" value="30"/></operand>
      </logic>
    </condition>
  </conditions>
  <actionGroup>
    <subElements>
      <simpleAction xsi:type="RemoveAction">
        <textEquivalent value="CONTRAINDICATED: Discontinue Metformin when eGFR < 30 mL/min/1.73m2 (Lactic Acidosis Risk)"/>
      </simpleAction>
    </subElements>
  </actionGroup>
</knowledgeDocument>`
  }
];
