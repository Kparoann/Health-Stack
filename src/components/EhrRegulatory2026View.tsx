import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import {
  CERTIFICATION_TRACKS,
  EHR_VENDOR_LAYERS,
  REGULATORY_2026_REQUIREMENTS,
} from '../data/ehrAndRegulatory2026';

export function EhrRegulatory2026View() {
  const [certFilter, setCertFilter] = useState<
    'All' | 'Vendor-Neutral' | 'Epic Proprietary' | 'FHIR & Analytics'
  >('All');

  const filteredCerts =
    certFilter === 'All'
      ? CERTIFICATION_TRACKS
      : CERTIFICATION_TRACKS.filter((c) => c.category === certFilter);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-2">
        <div className="text-xs text-slate-500">
          Hospital EHR Topology · 2026 ONC &amp; CMS Mandates · Security &amp; Credentials
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          2026 EHR Architecture, Regulatory Mandates &amp; Career Tracks
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
          Production healthcare engineering requires knowing why you cannot run SQL directly
          against Epic Chronicles, how USCDI v3 and SMART v2 changed ONC certification on
          January 1, 2026, and which certifications are portable versus employer-sponsored.
        </p>
      </section>

      {/* EHR Layered Database Architecture Matrix */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            01. Hospital EHR Layered Storage &amp; Interface Architecture
          </h2>
          <p className="text-sm text-slate-600">
            Side-by-side comparison of operational stores, relational reporting mirrors,
            enterprise data warehouses, and interface engines.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {EHR_VENDOR_LAYERS.map((ehr) => (
            <div
              key={ehr.vendor}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 flex flex-col"
            >
              <div className="border-b border-slate-200 pb-3">
                <h3 className="text-base font-semibold text-slate-900">{ehr.vendor}</h3>
                <p className="text-xs text-slate-600 mt-1">{ehr.marketRole}</p>
              </div>

              <div className="space-y-3 text-xs flex-1">
                <div>
                  <div className="font-semibold text-slate-900">
                    1. Operational Store: {ehr.operationalStore.name}
                  </div>
                  <div className="text-slate-600 mt-0.5">{ehr.operationalStore.engine}</div>
                  <div className="text-slate-500 mt-1">
                    Access: {ehr.operationalStore.accessPattern}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="font-semibold text-slate-900">
                    2. Relational Reporting: {ehr.relationalReporting.name}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    {ehr.relationalReporting.engine}
                  </div>
                  <div className="text-slate-500 mt-1">
                    Refresh: {ehr.relationalReporting.cadence}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="font-semibold text-slate-900">
                    3. Enterprise Warehouse: {ehr.enterpriseWarehouse.name}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    {ehr.enterpriseWarehouse.analyticsLayer}
                  </div>
                  <div className="font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded p-2 mt-1.5">
                    {ehr.enterpriseWarehouse.commonSqlJoin}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200">
                  <div className="font-semibold text-slate-900">
                    4. Interface &amp; FHIR Layer
                  </div>
                  <div className="text-slate-600 mt-0.5">{ehr.interfaceEngine}</div>
                  <div className="text-slate-600 mt-1">{ehr.fhirCapabilities}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 text-xs text-slate-700">
                <span className="font-semibold text-slate-900">DBA Track: </span>
                {ehr.dbaTrack}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2026 Regulatory Landscape */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            02. 2026 Regulatory &amp; Compliance Matrix
          </h2>
          <p className="text-sm text-slate-600">
            Active federal rules shaping FHIR APIs, SMART authorization, predictive CDS, and
            bi-directional exchange.
          </p>
        </div>

        <div className="space-y-4">
          {REGULATORY_2026_REQUIREMENTS.map((reg) => (
            <div
              key={reg.id}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums text-slate-700">
                      Effective {reg.effectiveDate}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-sky-800">{reg.mandatoryStatus}</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    {reg.regulation}
                  </h3>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{reg.summary}</p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-1">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-900">
                    Engineering &amp; Schema Impact
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {reg.engineeringImpact.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono text-slate-400 tabular-nums mt-0.5">
                          0{i + 1}
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-900">
                    Production Validation Checklist
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {reg.validationChecklist.map((chk, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{chk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications & Security Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              03. Certifications &amp; Sponsorship Pathways
            </h2>
            <p className="text-sm text-slate-600">
              Filter by portable vendor-neutral credentials versus employer-sponsored Epic
              certifications.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              ['All', 'Vendor-Neutral', 'FHIR & Analytics', 'Epic Proprietary'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCertFilter(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  certFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4 font-medium">Credential</th>
                <th className="py-2.5 px-4 font-medium">Issuer</th>
                <th className="py-2.5 px-4 font-medium">Sponsorship</th>
                <th className="py-2.5 px-4 font-medium">Target Roles</th>
                <th className="py-2.5 px-4 font-medium">Core Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCerts.map((cert) => (
                <tr key={cert.credential} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {cert.credential}
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {cert.issuer}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap font-medium">
                    {cert.sponsorshipRequired ? (
                      <span className="text-amber-700">Employer Sponsored</span>
                    ) : (
                      <span className="text-emerald-700">Self-Study / Open</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{cert.targetRoles}</td>
                  <td className="py-3 px-4 text-slate-600 leading-relaxed">
                    {cert.coreFocus}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
