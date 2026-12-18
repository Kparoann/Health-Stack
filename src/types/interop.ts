export type WorkspaceSection =
  | 'portfolio-blueprint'
  | 'specialty-architecture'
  | 'cds-knart-simulator'
  | 'ehr-regulatory-2026';

export type SpecialtyId = 'cardiology-hf' | 'endocrinology-t2d' | 'pharmacy-vertical';

export interface TerminologyBinding {
  concept: string;
  system: 'SNOMED CT' | 'LOINC' | 'RxNorm' | 'ICD-10-CM' | 'UCUM' | 'X12 / NCPDP';
  code: string;
  display: string;
  fhirResource: string;
  uscdiV3Class: string;
}

export interface CdmMappingRow {
  clinicalElement: string;
  sourceColumn: string;
  omopTable: string;
  omopColumn: string;
  omopConceptId: string;
  pcornetTable: string;
  pcornetField: string;
}

export interface CcdaFhirMappingRow {
  ccdaSection: string;
  ccdaTemplateOid: string;
  ccdaXpath: string;
  fhirProfile: string;
  fhirPath: string;
  transformationRule: string;
}

export interface SpecialtyArchitecture {
  id: SpecialtyId;
  name: string;
  clinicalFocus: string;
  reusablePatternNotes: string;
  relationalSql: string;
  graphCypher: string;
  terminologyBindings: TerminologyBinding[];
  cdmMappings: CdmMappingRow[];
  ccdaMappings: CcdaFhirMappingRow[];
  knartExcerptXml: string;
}

export interface PatientSimulationInput {
  patientName: string;
  age: number;
  lvefPercent: number;
  egfr: number;
  potassium: number;
  bnp: number;
  hba1c: number;
  uacr: number;
  onAceArbArni: boolean;
  onBetaBlocker: boolean;
  onSglt2i: boolean;
  onMra: boolean;
  onMetformin: boolean;
  onGlp1: boolean;
  onWarfarin: boolean;
  onAmiodarone: boolean;
  payerPlan: 'Medicare Part D' | 'Commercial PPO' | 'Medicaid Managed Care';
  hookTrigger: 'patient-view' | 'order-select' | 'order-sign';
}

export interface CdsHookSuggestion {
  label: string;
  uuid: string;
  isRecommended: boolean;
  actions: Array<{
    type: 'create' | 'update' | 'delete';
    description: string;
    resource: Record<string, unknown>;
  }>;
}

export interface CdsHookCard {
  uuid: string;
  knartRuleId: string;
  specialty: string;
  summary: string;
  detail: string;
  indicator: 'critical' | 'warning' | 'info';
  source: {
    label: string;
    url: string;
    topic: string;
  };
  hti1Transparency: {
    interventionType: 'Predictive' | 'Evidence-Based Rule';
    favesCompliance: string;
    evidenceCitation: string;
    biasMitigation: string;
  };
  suggestions: CdsHookSuggestion[];
  overrideReasons: Array<{
    code: string;
    display: string;
  }>;
}

export interface DaVinciPriorAuthResult {
  crdCoverageStatus: 'Covered — Prior Auth Required' | 'Covered — No PA Required' | 'Conditional Step Therapy';
  questionnaireRequired: boolean;
  dtrQuestionnaireId: string;
  pasClaimStatus: 'Approved (Auto-Adjudicated)' | 'Pended for Clinical Review' | 'Additional Documentation Needed';
  cms0057Turnaround: string;
  rationale: string;
  fhirClaimResponse: Record<string, unknown>;
}

export interface EhrVendorLayer {
  vendor: 'Epic Systems' | 'Oracle Health (Cerner)' | 'MEDITECH';
  marketRole: string;
  operationalStore: {
    name: string;
    engine: string;
    accessPattern: string;
  };
  relationalReporting: {
    name: string;
    engine: string;
    cadence: string;
  };
  enterpriseWarehouse: {
    name: string;
    analyticsLayer: string;
    commonSqlJoin: string;
  };
  interfaceEngine: string;
  fhirCapabilities: string;
  dbaTrack: string;
}

export interface RegulatoryRequirement2026 {
  id: string;
  regulation: string;
  effectiveDate: string;
  mandatoryStatus: 'Mandatory Baseline' | 'Active Enforcement' | 'Final Rule Phase-In';
  summary: string;
  engineeringImpact: string[];
  validationChecklist: string[];
}

export interface CertificationTrack {
  credential: string;
  issuer: string;
  category: 'Vendor-Neutral' | 'Epic Proprietary' | 'FHIR & Analytics';
  sponsorshipRequired: boolean;
  targetRoles: string;
  coreFocus: string;
}

export interface PortfolioLayerSpec {
  id: string;
  stepNumber: string;
  title: string;
  standards: string;
  objective: string;
  whyHiringManagersCare: string;
  implementationDetails: string[];
  codeSnippetTitle: string;
  codeLanguage: 'typescript' | 'sql' | 'json';
  codeSnippet: string;
  deliverables: string[];
}

export interface PortfolioChecklistItem {
  id: string;
  layer: string;
  task: string;
  verificationCriteria: string;
}
