import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  evaluateKnartToCdsHooks,
  SIMULATION_PRESETS,
} from '../data/knartCdsEngine';
import { PatientSimulationInput } from '../types/interop';
import { CodeBlock } from './CodeBlock';

export function CdsKnartSimulatorView() {
  const [patientInput, setPatientInput] = useState<PatientSimulationInput>(
    SIMULATION_PRESETS[0].input
  );
  const [acceptedActionIds, setAcceptedActionIds] = useState<string[]>([]);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const evaluation = useMemo(
    () => evaluateKnartToCdsHooks(patientInput),
    [patientInput]
  );

  const applyPreset = (presetId: string) => {
    const found = SIMULATION_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setPatientInput(found.input);
      setAcceptedActionIds([]);
    }
  };

  const updateField = <K extends keyof PatientSimulationInput>(
    key: K,
    val: PatientSimulationInput[K]
  ) => {
    setPatientInput((prev) => ({ ...prev, [key]: val }));
  };

  const handleAcceptSuggestion = (uuid: string) => {
    setAcceptedActionIds((prev) =>
      prev.includes(uuid) ? prev : [...prev, uuid]
    );
  };

  return (
    <div className="space-y-8">
      {/* Header & Preset Selector */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <div className="text-xs text-slate-500">
              HL7 KNART Authoring · CDS Hooks v2.0 · HTI-1 DSI Transparency · Da Vinci CRD/PAS
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Live KNART to CDS Hooks &amp; Da Vinci Prior-Auth Simulator
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Adjust patient biomarkers and active medications below. Computable KNART
              Event-Condition-Action rules evaluate in real time to emit CDS Hooks cards,
              HTI-1 FAVES algorithm transparency metadata, and CMS-0057-F Da Vinci prior
              authorization decisions.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg shrink-0">
            {SIMULATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  patientInput.patientName === preset.input.patientName
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Split: Patient Clinical Context Controls vs Evaluated CDS Cards & PAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Clinical Inputs */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Patient Context &amp; Labs
              </h2>
              <div className="text-xs text-slate-500">
                {patientInput.patientName} · Age {patientInput.age}
              </div>
            </div>
            <select
              value={patientInput.hookTrigger}
              onChange={(e) =>
                updateField(
                  'hookTrigger',
                  e.target.value as PatientSimulationInput['hookTrigger']
                )
              }
              aria-label="CDS Hook Trigger"
              className="text-xs font-mono bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none focus:border-sky-600"
            >
              <option value="patient-view">Hook: patient-view</option>
              <option value="order-select">Hook: order-select</option>
              <option value="order-sign">Hook: order-sign</option>
            </select>
          </div>

          {/* Numeric Biomarkers */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">LVEF (10230-1)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.lvefPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={70}
                  step={1}
                  value={patientInput.lvefPercent}
                  onChange={(e) => updateField('lvefPercent', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">eGFR (98979-8)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.egfr}
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={105}
                  step={1}
                  value={patientInput.egfr}
                  onChange={(e) => updateField('egfr', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">Serum K+ (2823-3)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.potassium.toFixed(1)}
                  </span>
                </div>
                <input
                  type="range"
                  min={3.2}
                  max={6.2}
                  step={0.1}
                  value={patientInput.potassium}
                  onChange={(e) => updateField('potassium', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">HbA1c (4548-4)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.hba1c.toFixed(1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5.2}
                  max={12.0}
                  step={0.1}
                  value={patientInput.hba1c}
                  onChange={(e) => updateField('hba1c', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">UACR (9318-7)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.uacr} mg/g
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={450}
                  step={5}
                  value={patientInput.uacr}
                  onChange={(e) => updateField('uacr', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-700 font-medium">BNP (30934-4)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {patientInput.bnp} pg/mL
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={1800}
                  step={20}
                  value={patientInput.bnp}
                  onChange={(e) => updateField('bnp', Number(e.target.value))}
                  className="w-full accent-sky-700 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Active Regimen Checkboxes */}
          <div className="pt-3 border-t border-slate-200 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900">
              Active MedicationStatement / MedicationRequest Context
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(
                [
                  ['onAceArbArni', 'ARNI / ACEi'],
                  ['onBetaBlocker', 'Beta-Blocker (GDMT)'],
                  ['onSglt2i', 'SGLT2i (Empagliflozin)'],
                  ['onMra', 'MRA (Spironolactone)'],
                  ['onMetformin', 'Metformin ER'],
                  ['onGlp1', 'GLP-1 RA (Semaglutide)'],
                  ['onWarfarin', 'Warfarin (CYP2C9)'],
                  ['onAmiodarone', 'Amiodarone (Inhibitor)'],
                ] as Array<[keyof PatientSimulationInput, string]>
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center gap-2 p-2 rounded border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(patientInput[field])}
                    onChange={(e) => updateField(field, e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-sky-700 cursor-pointer"
                  />
                  <span className="text-slate-800 truncate">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Payer Plan */}
          <div className="pt-3 border-t border-slate-200">
            <label className="block text-xs font-semibold text-slate-900 mb-1.5">
              Active Coverage Resource (Da Vinci CRD / PAS Payer)
            </label>
            <select
              value={patientInput.payerPlan}
              onChange={(e) =>
                updateField(
                  'payerPlan',
                  e.target.value as PatientSimulationInput['payerPlan']
                )
              }
              className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 text-slate-800 focus:outline-none focus:border-sky-600"
            >
              <option value="Medicare Part D">Medicare Part D</option>
              <option value="Commercial PPO">Commercial PPO</option>
              <option value="Medicaid Managed Care">Medicaid Managed Care</option>
            </select>
          </div>
        </section>

        {/* Right: CDS Hooks Cards & Da Vinci Prior Auth Output */}
        <section className="lg:col-span-7 space-y-5">
          {/* Da Vinci CRD / DTR / PAS Status Strip */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <div className="text-xs text-slate-500">
                  CMS-0057-F Automated Prior Authorization · Da Vinci CRD / DTR / PAS
                </div>
                <h2 className="text-base font-semibold text-slate-900">
                  {evaluation.priorAuth.crdCoverageStatus}
                </h2>
              </div>
              <span
                className={`text-xs font-mono font-semibold px-2.5 py-1 rounded border ${
                  evaluation.priorAuth.pasClaimStatus.includes('Approved')
                    ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                    : 'text-amber-800 bg-amber-50 border-amber-200'
                }`}
              >
                {evaluation.priorAuth.pasClaimStatus}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {evaluation.priorAuth.rationale}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500">DTR Questionnaire</div>
                <div className="font-mono text-slate-900 truncate mt-0.5">
                  {evaluation.priorAuth.dtrQuestionnaireId}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500">PAS Turnaround</div>
                <div className="font-mono tabular-nums text-slate-900 mt-0.5">
                  {evaluation.priorAuth.cms0057Turnaround}
                </div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                <div className="text-slate-500">KNART Rules Fired</div>
                <div className="font-mono tabular-nums text-slate-900 mt-0.5">
                  {evaluation.firedKnartIds.length} Active Cards
                </div>
              </div>
            </div>
          </div>

          {/* CDS Hooks Cards Header */}
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              CDS Hooks v2.0 Response Cards ({evaluation.cards.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showRawJson ? 'Show Clinician Cards' : 'Inspect Raw CDS Hooks JSON'}
            </button>
          </div>

          {showRawJson ? (
            <CodeBlock
              title={`POST /cds-services/cardiorenal-knart (${patientInput.hookTrigger})`}
              language="json"
              code={JSON.stringify(
                {
                  cards: evaluation.cards,
                  coverageInformation: evaluation.priorAuth.fhirClaimResponse,
                },
                null,
                2
              )}
              maxHeightClass="max-h-[560px]"
            />
          ) : evaluation.cards.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">
                No Active Contraindications or GDMT Care Gaps Detected
              </div>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Adjust LVEF, eGFR, Potassium, HbA1c, or toggle active medications on the left
                to trigger KNART clinical decision support rules.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {evaluation.cards.map((card) => {
                const isCritical = card.indicator === 'critical';
                const isWarning = card.indicator === 'warning';

                return (
                  <article
                    key={card.uuid}
                    className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-2.5">
                        {isCritical ? (
                          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        ) : isWarning ? (
                          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                        ) : (
                          <Info className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono text-slate-700">
                              {card.knartRuleId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{card.specialty}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-semibold uppercase ${
                                isCritical
                                  ? 'text-red-700'
                                  : isWarning
                                    ? 'text-amber-700'
                                    : 'text-sky-700'
                              }`}
                            >
                              {card.indicator}
                            </span>
                          </div>
                          <h3 className="text-base font-semibold text-slate-900 mt-1">
                            {card.summary}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-slate-600 leading-relaxed">{card.detail}</p>

                    {/* HTI-1 DSI Source Transparency Box (hairline divider, no cards-within-cards) */}
                    <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500">HTI-1 DSI Classification: </span>
                        <span className="font-medium text-slate-800">
                          {card.hti1Transparency.favesCompliance}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Bias &amp; Equity Control: </span>
                        <span className="text-slate-700">
                          {card.hti1Transparency.biasMitigation}
                        </span>
                      </div>
                    </div>

                    {/* Actionable CDS Hooks Suggestions */}
                    <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {card.suggestions.map((sug) => {
                          const accepted = acceptedActionIds.includes(sug.uuid);
                          return (
                            <button
                              key={sug.uuid}
                              type="button"
                              onClick={() => handleAcceptSuggestion(sug.uuid)}
                              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                accepted
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-sky-700 text-white hover:bg-sky-800'
                              }`}
                            >
                              {accepted ? `Staged: ${sug.label}` : sug.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="text-xs text-slate-500">
                        Source: {card.source.label}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
