import {
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  parseHl7v2ToFhirBundle,
  PORTFOLIO_CHECKLIST,
  PORTFOLIO_LAYERS,
  SAMPLE_HL7_MESSAGES,
} from '../data/portfolioProjectData';
import { CodeBlock } from './CodeBlock';

interface PortfolioBlueprintViewProps {
  completedChecklistIds: string[];
  onToggleChecklist: (id: string) => void;
}

export function PortfolioBlueprintView({
  completedChecklistIds,
  onToggleChecklist,
}: PortfolioBlueprintViewProps) {
  const [selectedHl7Id, setSelectedHl7Id] = useState<string>(SAMPLE_HL7_MESSAGES[0].id);
  const [hl7Input, setHl7Input] = useState<string>(SAMPLE_HL7_MESSAGES[0].rawHl7);
  const [selectedLayerId, setSelectedLayerId] = useState<string>(PORTFOLIO_LAYERS[0].id);

  // Real Web Crypto PKCE S256 Generator for SMART on FHIR v2 Demonstration
  const [pkceVerifier, setPkceVerifier] = useState<string>(
    'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk-smart-v2-demo'
  );
  const [pkceChallenge, setPkceChallenge] = useState<string>('Computing S256...');
  const [selectedScopes, setSelectedScopes] = useState<string[]>([
    'launch',
    'openid',
    'fhirUser',
    'patient/Patient.rs',
    'patient/Observation.rs?category=laboratory',
    'patient/MedicationRequest.rs',
  ]);

  const availableV2Scopes = [
    'launch',
    'openid',
    'fhirUser',
    'patient/Patient.rs',
    'patient/Condition.rs',
    'patient/Observation.rs?category=laboratory',
    'patient/MedicationRequest.rs',
    'patient/Coverage.rs',
    'offline_access',
  ];

  useEffect(() => {
    let active = true;
    async function computeChallenge() {
      try {
        const data = new TextEncoder().encode(pkceVerifier);
        const hash = await crypto.subtle.digest('SHA-256', data);
        const bytes = new Uint8Array(hash);
        const base64 = btoa(String.fromCharCode(...bytes))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');
        if (active) setPkceChallenge(base64);
      } catch {
        if (active) setPkceChallenge('Unavailable in current context');
      }
    }
    computeChallenge();
    return () => {
      active = false;
    };
  }, [pkceVerifier]);

  const regeneratePkce = () => {
    const raw = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, '');
    setPkceVerifier(raw.slice(0, 56));
  };

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const parsedResult = useMemo(() => parseHl7v2ToFhirBundle(hl7Input), [hl7Input]);
  const activeLayer =
    PORTFOLIO_LAYERS.find((l) => l.id === selectedLayerId) || PORTFOLIO_LAYERS[0];

  const handleSelectPreset = (id: string) => {
    setSelectedHl7Id(id);
    const found = SAMPLE_HL7_MESSAGES.find((m) => m.id === id);
    if (found) setHl7Input(found.rawHl7);
  };

  const smartLaunchUrl = `https://fhir.epic.com/interconnect-fhir-oauth/oauth2/authorize?response_type=code&client_id=cardiobridge-smart-v2&redirect_uri=${encodeURIComponent(
    'https://app.example.org/callback'
  )}&aud=${encodeURIComponent(
    'https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4'
  )}&code_challenge=${pkceChallenge}&code_challenge_method=S256&scope=${encodeURIComponent(
    selectedScopes.join(' ')
  )}`;

  return (
    <div className="space-y-8">
      {/* Executive Header Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>FHIR Interface Engineering Portfolio Specification</span>
              <span aria-hidden="true">·</span>
              <span>2026 Production Standard</span>
              <span aria-hidden="true">·</span>
              <span>HL7 v2 + FHIR R4 + SMART v2 + Da Vinci</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              What a Strong FHIR Interface Engineering Portfolio Project Requires
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              A compelling health-IT engineering portfolio goes far beyond calling{' '}
              <code className="font-mono text-xs text-slate-800 bg-slate-100 px-1 py-0.5 rounded">
                GET /Patient/123
              </code>
              . Hiring managers look for proof that you can bridge legacy HL7 v2 hospital streams
              into USCDI v3-compliant FHIR R4 resources, authenticate with mandatory SMART on FHIR
              v2 PKCE, execute computable CDS Hooks / Da Vinci Prior Auth rules, and land clean
              data in a relational warehouse (Clarity / OMOP CDM).
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6">
            <div>
              <div className="text-xs text-slate-500">Auth Standard</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                SMART v2 PKCE
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Baseline Profile</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                USCDI v3 / 6.1.0
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Decision Layer</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                KNART + CDS 2.0
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Readiness Progress</div>
              <div className="text-sm font-semibold text-sky-700 font-mono tabular-nums mt-0.5">
                {completedChecklistIds.length} / {PORTFOLIO_CHECKLIST.length} Milestones
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Architectural Layers Selector */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              01. Core Four-Layer Reference Architecture
            </h2>
            <p className="text-sm text-slate-600">
              Select a layer to inspect the required engineering deliverables, standards, and reference code.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {PORTFOLIO_LAYERS.map((layer) => {
            const isActive = layer.id === selectedLayerId;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedLayerId(layer.id)}
                className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-sky-50/60 border-sky-600 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums mb-1.5">
                  <span>Layer {layer.stepNumber}</span>
                  {isActive && <span className="text-sky-700 font-medium">Active</span>}
                </div>
                <div className="text-sm font-semibold text-slate-900 leading-snug">
                  {layer.title}
                </div>
                <div className="text-xs text-slate-500 mt-2 line-clamp-2">{layer.standards}</div>
              </button>
            );
          })}
        </div>

        {/* Active Layer Detail */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div>
                <div className="text-xs text-slate-500 mb-1">
                  Layer {activeLayer.stepNumber} · {activeLayer.standards}
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{activeLayer.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {activeLayer.objective}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200">
                <div className="text-xs font-semibold text-slate-900 mb-1">
                  Why Hiring Managers Evaluate This
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {activeLayer.whyHiringManagersCare}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-900">
                  Required Implementation Mechanics
                </div>
                <ul className="space-y-2">
                  {activeLayer.implementationDetails.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <span className="font-mono text-xs text-slate-400 tabular-nums mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-900">
                  Repository Deliverables
                </div>
                <ul className="space-y-1.5">
                  {activeLayer.deliverables.map((deliv, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{deliv}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6">
              <CodeBlock
                title={activeLayer.codeSnippetTitle}
                language={activeLayer.codeLanguage}
                code={activeLayer.codeSnippet}
                maxHeightClass="max-h-[420px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Live HL7 v2 -> FHIR R4 + USCDI v3 Transformer */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              02. Live HL7 v2.5.1 to FHIR R4 &amp; USCDI v3 Transformer Sandbox
            </h2>
            <p className="text-sm text-slate-600">
              Test how an interface engine parses pipe-delimited HL7 v2 messages into a US Core
              6.1.0 Transaction Bundle and checks 2026 USCDI v3 invariants. Edit segments live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
            {SAMPLE_HL7_MESSAGES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedHl7Id === preset.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {preset.id === 'oru-hf-bnp'
                  ? 'ORU^R01 Heart Failure'
                  : preset.id === 'oru-t2d-a1c'
                    ? 'ORU^R01 Diabetes'
                    : 'ADT^A01 Admission'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-900">Raw HL7 v2 Input Stream</span>
              <span className="font-mono tabular-nums">
                {parsedResult.messageType} · {parsedResult.sendingApp}
              </span>
            </div>
            <textarea
              value={hl7Input}
              onChange={(e) => setHl7Input(e.target.value)}
              rows={9}
              aria-label="Raw HL7 v2 Input Stream"
              className="w-full p-3.5 text-xs font-mono leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600 focus:bg-white transition-colors"
            />

            {/* USCDI v3 Validation Results */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-slate-900">
                Automated USCDI v3 / US Core 6.1.0 Gate Checks
              </div>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                {parsedResult.uscdiV3Checks.map((check, i) => (
                  <div key={i} className="p-3 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {check.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-medium text-slate-900">{check.rule}</div>
                        <div className="text-xs text-slate-600 mt-0.5">{check.detail}</div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-mono font-medium whitespace-nowrap shrink-0 ${
                        check.passed ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {check.passed ? 'PASS' : 'WARN'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CodeBlock
              title={`Generated FHIR R4 Transaction Bundle (${parsedResult.patientName})`}
              language="json"
              code={JSON.stringify(parsedResult.fhirBundle, null, 2)}
              maxHeightClass="max-h-[420px]"
            />
          </div>
        </div>
      </section>

      {/* Interactive SMART on FHIR v2 PKCE S256 Handshake Builder */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              03. SMART on FHIR v2 PKCE S256 &amp; Granular Scope Debugger
            </h2>
            <p className="text-sm text-slate-600">
              SMART v2 became the mandatory ONC baseline on January 1, 2026. Generate a live
              SHA-256 PKCE challenge and inspect least-privilege granular scopes.
            </p>
          </div>
          <button
            type="button"
            onClick={regeneratePkce}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
            <span>Regenerate PKCE Verifier</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Select SMART v2 Granular Scopes (Replacing v1 patient/*.read)
              </label>
              <div className="flex flex-wrap gap-2">
                {availableV2Scopes.map((scope) => {
                  const active = selectedScopes.includes(scope);
                  return (
                    <button
                      key={scope}
                      type="button"
                      onClick={() => toggleScope(scope)}
                      className={`px-2.5 py-1.5 text-xs font-mono rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-700 text-white border-sky-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {scope}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 pt-2">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                  <span>code_verifier (Client Session Secret)</span>
                </div>
                <div className="font-mono text-xs text-slate-900 mt-1 break-all">
                  {pkceVerifier}
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-xs font-medium text-slate-700">
                  code_challenge (BASE64URL(SHA256(verifier)) · method=S256)
                </div>
                <div className="font-mono text-xs text-sky-800 mt-1 break-all">
                  {pkceChallenge}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <CodeBlock
              title="Constructed Epic Sandbox SMART v2 Authorization Request"
              language="http"
              code={smartLaunchUrl}
              maxHeightClass="max-h-44"
            />
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2 px-3 font-medium">Dimension</th>
                    <th className="py-2 px-3 font-medium">SMART v1 (Retired)</th>
                    <th className="py-2 px-3 font-medium">SMART v2 (2026 Required)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2 px-3 font-medium text-slate-900">PKCE</td>
                    <td className="py-2 px-3 text-slate-600">Optional</td>
                    <td className="py-2 px-3 font-mono text-emerald-700">Mandatory S256</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium text-slate-900">Scope Syntax</td>
                    <td className="py-2 px-3 font-mono text-slate-500">patient/*.read</td>
                    <td className="py-2 px-3 font-mono text-slate-900">
                      patient/Observation.rs?category=laboratory
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium text-slate-900">Backend Auth</td>
                    <td className="py-2 px-3 text-slate-600">Static shared secret</td>
                    <td className="py-2 px-3 font-mono text-slate-900">
                      Asymmetric private_key_jwt (JWKS)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Portfolio Readiness Checklist */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              04. Portfolio Verification &amp; Readiness Checklist
            </h2>
            <p className="text-sm text-slate-600">
              Track your build milestones before publishing your repository or interviewing for
              FHIR / Interface Engineer roles.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap shrink-0">
            {completedChecklistIds.length} of {PORTFOLIO_CHECKLIST.length} Complete
          </div>
        </div>

        <div className="divide-y divide-slate-200">
          {PORTFOLIO_CHECKLIST.map((item) => {
            const checked = completedChecklistIds.includes(item.id);
            return (
              <label
                key={item.id}
                className="flex items-start gap-3 py-3.5 cursor-pointer hover:bg-slate-50/70 px-2 rounded transition-colors"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleChecklist(item.id)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600 cursor-pointer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-medium text-slate-700">{item.layer}</span>
                    <span aria-hidden="true">·</span>
                    <span>{checked ? 'Verified' : 'Pending'}</span>
                  </div>
                  <div
                    className={`text-sm font-medium mt-0.5 ${
                      checked ? 'text-slate-500 line-through' : 'text-slate-900'
                    }`}
                  >
                    {item.task}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Acceptance: {item.verificationCriteria}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </section>
    </div>
  );
}
