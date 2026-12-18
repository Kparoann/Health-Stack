import {
  CertificationTrack,
  EhrVendorLayer,
  RegulatoryRequirement2026,
} from '../types/interop';

export const EHR_VENDOR_LAYERS: EhrVendorLayer[] = [
  {
    vendor: 'Epic Systems',
    marketRole: 'Dominant US acute & ambulatory EHR (>38% acute hospitals, >50% beds)',
    operationalStore: {
      name: 'Chronicles',
      engine: 'Hierarchical MUMPS key-value database on InterSystems IRIS (migrated from Caché starting Aug 2020)',
      accessPattern: 'INI Master Files (EPT Patient, ORD Orders, EAF Facility) accessed via MUMPS globals & Epic APIs — never direct SQL in production.',
    },
    relationalReporting: {
      name: 'Clarity',
      engine: 'Normalized relational SQL Server or Oracle database (thousands of tables)',
      cadence: 'Nightly ETL extract from Chronicles (T-1 latency); primary domain for SQL report writers & clinical registries.',
    },
    enterpriseWarehouse: {
      name: 'Caboodle / Cogito',
      analyticsLayer: 'Kimball star-schema Enterprise Data Warehouse (Caboodle) + Cogito BI/SlicerDicer analytics',
      commonSqlJoin: 'PATIENT_DIM -> ENCOUNTER_FACT -> DIAGNOSIS_BRIDGE / MEDICATION_ORDER_FACT',
    },
    interfaceEngine: 'Epic Bridges (native HL7 v2, X12, FHIR routing) paired with Cloverleaf, Rhapsody, or Mirth Connect',
    fhirCapabilities: '700+ open.epic FHIR R4 APIs, SMART on FHIR v2, CDS Hooks, Da Vinci CRD/DTR/PAS, Bulk FHIR ($export)',
    dbaTrack: 'Epic Cache/IRIS DBA & Operational Database Administrator (ODBA) — employer-sponsored certification required',
  },
  {
    vendor: 'Oracle Health (Cerner)',
    marketRole: 'Major federal (VA/DoD MHS GENESIS), academic & regional health system EHR',
    operationalStore: {
      name: 'Millennium',
      engine: 'Oracle RDBMS backed with proprietary CCL (Cerner Command Language) object layer',
      accessPattern: 'Open Engine / CCL scripts & Ignite FHIR R4 APIs; strict read-only separation for custom reporting.',
    },
    relationalReporting: {
      name: 'Millennium Read Replicas / CCL',
      engine: 'Oracle SQL & Cerner Command Language (CCL) report extracts',
      cadence: 'Near real-time operational replicas + scheduled Discern Analytics extracts.',
    },
    enterpriseWarehouse: {
      name: 'HealtheIntent & Oracle Health Data Intelligence',
      analyticsLayer: 'Cloud-native longitudinal population health & multi-source normalization platform',
      commonSqlJoin: 'ph_m_person -> ph_f_encounter -> ph_f_condition / ph_f_result',
    },
    interfaceEngine: 'Cerner Open Engine / Cloverleaf / Mirth Connect',
    fhirCapabilities: 'Ignite APIs for FHIR R4, SMART v2, VA/DoD KNART authoring ecosystem, Bulk Data',
    dbaTrack: 'Oracle RAC DBA + Millennium System Engineer / CCL Developer',
  },
  {
    vendor: 'MEDITECH',
    marketRole: 'Strong footprint in community hospitals, rural health networks, and HCA facilities',
    operationalStore: {
      name: 'Expanse Operational Store',
      engine: 'NPR / M-AT (MEDITECH Advanced Technology) proprietary object store',
      accessPattern: 'Web-native Expanse UI + Traverse Exchange FHIR gateway & Greenfield APIs.',
    },
    relationalReporting: {
      name: 'Data Repository (DR)',
      engine: 'Microsoft SQL Server relational mirror',
      cadence: 'Near real-time / 15-minute to nightly SQL transfer from operational modules.',
    },
    enterpriseWarehouse: {
      name: 'Business & Clinical Analytics (BCA) / Traverse',
      analyticsLayer: 'Normalized SQL Server cubes + Traverse Interoperability network',
      commonSqlJoin: 'AbstractData -> AdmVisits -> LabSpecimens / PhaRxOrders',
    },
    interfaceEngine: 'MEDITECH HL7 Engine / Corepoint / Mirth Connect',
    fhirCapabilities: 'Greenfield FHIR R4 APIs, SMART v2 launch, Traverse TEFCA QHIN connectivity',
    dbaTrack: 'MEDITECH DR SQL Engineer & Traverse Interface Analyst',
  },
];

export const REGULATORY_2026_REQUIREMENTS: RegulatoryRequirement2026[] = [
  {
    id: 'uscdi-v3',
    regulation: 'USCDI v3 Mandatory Baseline (HTI-1)',
    effectiveDate: 'January 1, 2026',
    mandatoryStatus: 'Mandatory Baseline',
    summary:
      'Replaced USCDI v1 as the mandatory floor for ONC-certified Health IT APIs (g)(10) and C-CDA exchange. Expands clinical, equity, specimen, and payer coverage data classes.',
    engineeringImpact: [
      'Race/Ethnicity & Sexual Orientation / Gender Identity (SOGI) expanded with OMB/HL7 granular value sets',
      'New SDOH Assessments, Problems, Goals, and Interventions (Gravity Project LOINC/SNOMED bindings)',
      'Health Insurance Information (Coverage resource: Member ID, Group ID, Payer, Relationship)',
      'Laboratory Specimen (Specimen.type, sourceSite, collection) & Result Interpretation',
      'Health Status Assessments (Disability Status, Functional Status, Mental/Cognitive Status)',
    ],
    validationChecklist: [
      'Audit all HL7 v2 -> FHIR transformers for US Core 6.1.0 profile conformance',
      'Replace legacy race-adjusted eGFR LOINC codes with race-free CKD-EPI 2021 (LOINC 98979-8)',
      'Verify Coverage resource population for downstream Da Vinci prior-auth readiness',
    ],
  },
  {
    id: 'smart-v2',
    regulation: 'SMART on FHIR v2 Exclusive Certification',
    effectiveDate: 'January 1, 2026',
    mandatoryStatus: 'Mandatory Baseline',
    summary:
      'SMART App Launch v2.0 became the sole permitted standard in the ONC Health IT Certification Program, retiring SMART v1 wildcard scopes and weak public client flows.',
    engineeringImpact: [
      'Mandatory OAuth 2.0 PKCE (Proof Key for Code Exchange) with S256 code_challenge_method for all apps',
      'Granular resource-level & category scopes: patient/Observation.rs?category=laboratory instead of patient/*.read',
      'Asymmetric client authentication (private_key_jwt via JWKS) required for confidential backend services',
      'Finer-grained CRUD permissions (.cruds: create, read, update, delete, search) replacing .read/.write',
    ],
    validationChecklist: [
      'Eliminate all SMART v1 .read/.write scope strings in OAuth authorization requests',
      'Implement PKCE S256 verifier generation + state CSRF validation in launch client',
      'Publish /.well-known/smart-configuration with code_challenge_methods_supported: ["S256"]',
    ],
  },
  {
    id: 'hti1-dsi',
    regulation: 'HTI-1 Decision Support Interventions (DSI) & Patient Restrictions',
    effectiveDate: 'Active 2025–2026 Enforcement',
    mandatoryStatus: 'Active Enforcement',
    summary:
      'Establishes federal algorithm transparency ("FAVES": Fair, Appropriate, Valid, Effective, Safe) for predictive and evidence-based CDS inside certified EHRs, plus patient-requested EHI restrictions.',
    engineeringImpact: [
      '31 required Source Attributes exposed to clinicians (training cohort demographics, external validation, funding, update cadence)',
      'CDS Hooks cards must carry transparent attribution & override-reason capture',
      'EHR APIs must enforce patient-requested privacy flags (Consent / security meta tags) before outbound FHIR/TEFCA release',
    ],
    validationChecklist: [
      'Attach structured evidence citation, intended use, and bias mitigation metadata to every CDS card',
      'Persist user override reasons with timestamp and practitioner ID for HTI-1 intervention risk management',
    ],
  },
  {
    id: 'cms-0057-f',
    regulation: 'CMS-0057-F Prior Authorization & Da Vinci FHIR APIs',
    effectiveDate: '2026–2027 Payer API Deadlines',
    mandatoryStatus: 'Final Rule Phase-In',
    summary:
      'Mandates electronic prior authorization automation bridging EHR order entry to payer adjudication via HL7 Da Vinci Implementation Guides, cutting standard PA turnaround to 7 days (72h urgent).',
    engineeringImpact: [
      'CRD (Coverage Requirements Discovery): CDS Hooks invoked at order-select/order-sign returning coverage-information',
      'DTR (Documentation Templates & Rules): SMART app auto-populates payer QuestionnaireResponse from FHIR/Clarity data',
      'PAS (Prior Authorization Support): Submits FHIR Claim ($submit) translated at payer gateway to/from X12 278',
    ],
    validationChecklist: [
      'Support CDS Hooks coverage-information extension on order-select',
      'Map C-CDA / Clarity clinical labs directly into DTR CQL pre-population expressions',
    ],
  },
  {
    id: 'tefca-info-blocking',
    regulation: 'TEFCA QHIN Exchange & Information Blocking ($1M Penalties)',
    effectiveDate: 'Active 2026',
    mandatoryStatus: 'Active Enforcement',
    summary:
      'TEFCA ties directly into CMS Promoting Interoperability scoring while OIG enforces up to $1,000,000 civil monetary penalties per Information Blocking violation.',
    engineeringImpact: [
      'Bi-directional QHIN document & FHIR query exchange for Treatment, Payment, Operations, and IAS (Individual Access)',
      'Strict SLA logging and exception documentation (e.g., Preventing Harm, Privacy, Security) to defend Info Blocking audits',
      'Cloud-native PHI governance (HITRUST CSF, BAA-covered AWS/Azure/Snowflake/Databricks pipelines)',
    ],
    validationChecklist: [
      'Verify USCDI v3 export completeness across patient portal, Bulk FHIR, and TEFCA IAS endpoints',
      'Audit release-of-information (ROI) delays and automated portal lab release rules',
    ],
  },
];

export const CERTIFICATION_TRACKS: CertificationTrack[] = [
  {
    credential: 'CPHIMS (Certified Professional in Healthcare Information & Management Systems)',
    issuer: 'HIMSS',
    category: 'Vendor-Neutral',
    sponsorshipRequired: false,
    targetRoles: 'Senior Interface Engineer, Clinical Systems Architect, Health-IT Lead',
    coreFocus: 'Vendor-neutral gold standard covering clinical systems analysis, interoperability architecture, HIPAA/HITRUST security, and IT leadership.',
  },
  {
    credential: 'HL7 FHIR R4 Proficiency Certification',
    issuer: 'HL7 International',
    category: 'FHIR & Analytics',
    sponsorshipRequired: false,
    targetRoles: 'FHIR Integration Engineer, API Architect, Interoperability Developer',
    coreFocus: 'Validates hands-on competency in FHIR RESTful APIs, resource modeling, profiling (US Core), extensions, search parameters, and terminology.',
  },
  {
    credential: 'Epic Clarity / Caboodle / Bridges / IRIS DBA',
    issuer: 'Epic Systems (Verona, WI)',
    category: 'Epic Proprietary',
    sponsorshipRequired: true,
    targetRoles: 'Clarity Report Writer, Bridges Interface Engineer, Epic ODBA (Chronicles/IRIS)',
    coreFocus: 'Employer-sponsored deep mastery of Chronicles MUMPS/IRIS operations, nightly Clarity SQL normalization, Caboodle star schemas, or Bridges HL7 routing.',
  },
  {
    credential: 'AHIMA CHDA (Certified Health Data Analyst)',
    issuer: 'AHIMA',
    category: 'FHIR & Analytics',
    sponsorshipRequired: false,
    targetRoles: 'Clinical Data Warehouse Engineer, OMOP/PCORnet ETL Lead, Quality Analytics',
    coreFocus: 'Clinical data governance, SQL warehouse modeling, quality measure logic (eCQM), and research common data models.',
  },
  {
    credential: 'HITRUST CSF Practitioner (CCSFP)',
    issuer: 'HITRUST Alliance',
    category: 'Vendor-Neutral',
    sponsorshipRequired: false,
    targetRoles: 'Healthcare Cloud Architect, DevSecOps / PHI Platform Engineer',
    coreFocus: 'Operationalizing HIPAA Security Rule, NIST CSF, and cloud PHI controls across CI/CD, API gateways, and Snowflake/Databricks lakes.',
  },
];
