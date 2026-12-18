import { useState } from 'react';
import {
  REUSABLE_PATTERN_LAYERS,
  SPECIALTIES_DATA,
} from '../data/specialtiesData';
import { SpecialtyId } from '../types/interop';
import { CodeBlock } from './CodeBlock';

type ArtifactTab =
  | 'relational'
  | 'graph'
  | 'terminology'
  | 'cdm'
  | 'ccda'
  | 'knart';

export function SpecialtyArchitectureView() {
  const [selectedSpecialtyId, setSelectedSpecialtyId] =
    useState<SpecialtyId>('cardiology-hf');
  const [activeTab, setActiveTab] = useState<ArtifactTab>('relational');

  const specialty =
    SPECIALTIES_DATA.find((s) => s.id === selectedSpecialtyId) ||
    SPECIALTIES_DATA[0];

  const tabs: Array<{ id: ArtifactTab; label: string }> = [
    { id: 'relational', label: 'Relational SQL' },
    { id: 'graph', label: 'Graph Cypher' },
    { id: 'terminology', label: 'Terminology Bindings' },
    { id: 'cdm', label: 'OMOP / PCORnet' },
    { id: 'ccda', label: 'C-CDA to FHIR' },
    { id: 'knart', label: 'HL7 KNART XML' },
  ];

  return (
    <div className="space-y-8">
      {/* Reusable Pattern Overview */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="max-w-3xl space-y-1.5">
          <div className="text-xs text-slate-500">
            Canonical Interoperability Pattern · Multi-Specialty Extensibility
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Reusable Specialty Data &amp; Knowledge Architecture
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Instead of hand-building isolated databases per medical specialty, extend a single
            canonical clinical core using modular specialty tables, graph overlays, versioned
            ValueSets, OMOP/PCORnet crosswalks, and computable KNART artifacts.
          </p>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4 font-medium w-64">Architectural Layer</th>
                <th className="py-2.5 px-4 font-medium">Canonical Core Responsibility</th>
                <th className="py-2.5 px-4 font-medium">Specialty Extension Mechanism</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {REUSABLE_PATTERN_LAYERS.map((row) => (
                <tr key={row.layer} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900 align-top">
                    {row.layer}
                  </td>
                  <td className="py-3 px-4 text-slate-600 align-top leading-relaxed">
                    {row.purpose}
                  </td>
                  <td className="py-3 px-4 text-slate-700 align-top leading-relaxed">
                    {row.extensionMechanism}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Specialty Switcher + Artifact Inspector */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Specialty Implementation Matrix
            </h2>
            <p className="text-sm text-slate-600">
              Inspect worked-through implementations across Cardiology, Endocrinology, and the
              Pharmacy vertical.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {SPECIALTIES_DATA.map((spec) => (
              <button
                key={spec.id}
                type="button"
                onClick={() => setSelectedSpecialtyId(spec.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedSpecialtyId === spec.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {spec.id === 'cardiology-hf'
                  ? 'Cardiology · Heart Failure'
                  : spec.id === 'endocrinology-t2d'
                    ? 'Endocrinology · Type 2 Diabetes'
                    : 'Pharmacy · DDI & Prior Auth'}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
          {/* Specialty Context Banner */}
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1 max-w-3xl">
              <h3 className="text-lg font-semibold text-slate-900">{specialty.name}</h3>
              <p className="text-sm text-slate-600">{specialty.clinicalFocus}</p>
              <p className="text-xs text-slate-500 pt-1">
                Pattern Fit: {specialty.reusablePatternNotes}
              </p>
            </div>
            <div className="flex items-center gap-6 shrink-0 text-xs font-mono tabular-nums text-slate-600">
              <div>
                <div className="text-slate-400">Terminology</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {specialty.terminologyBindings.length} Bindings
                </div>
              </div>
              <div>
                <div className="text-slate-400">CDM Crosswalk</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {specialty.cdmMappings.length} Mappings
                </div>
              </div>
              <div>
                <div className="text-slate-400">C-CDA Rules</div>
                <div className="text-slate-900 font-semibold mt-0.5">
                  {specialty.ccdaMappings.length} Sections
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Artifact Tabs */}
          <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-sky-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Artifact Viewport */}
          {activeTab === 'relational' && (
            <CodeBlock
              title={`${specialty.name} — Relational DDL (Clarity / PostgreSQL)`}
              language="sql"
              code={specialty.relationalSql}
              maxHeightClass="max-h-[480px]"
            />
          )}

          {activeTab === 'graph' && (
            <CodeBlock
              title={`${specialty.name} — Property Graph Schema & Traversal (Cypher)`}
              language="cypher"
              code={specialty.graphCypher}
              maxHeightClass="max-h-[480px]"
            />
          )}

          {activeTab === 'terminology' && (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Clinical Concept</th>
                    <th className="py-2.5 px-4 font-medium">Code System</th>
                    <th className="py-2.5 px-4 font-medium">Code</th>
                    <th className="py-2.5 px-4 font-medium">Official Display</th>
                    <th className="py-2.5 px-4 font-medium">FHIR R4 Target</th>
                    <th className="py-2.5 px-4 font-medium">USCDI v3 Class</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {specialty.terminologyBindings.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">{row.concept}</td>
                      <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                        {row.system}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-sky-800 whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{row.display}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{row.fhirResource}</td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {row.uscdiV3Class}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'cdm' && (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Clinical Element</th>
                    <th className="py-2.5 px-4 font-medium">Source Column</th>
                    <th className="py-2.5 px-4 font-medium">OMOP v5.4 Table</th>
                    <th className="py-2.5 px-4 font-medium">OMOP Concept ID</th>
                    <th className="py-2.5 px-4 font-medium">PCORnet Table</th>
                    <th className="py-2.5 px-4 font-medium">PCORnet Field</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {specialty.cdmMappings.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row.clinicalElement}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{row.sourceColumn}</td>
                      <td className="py-3 px-4 font-mono text-sky-800">{row.omopTable}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                        {row.omopConceptId}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-800">{row.pcornetTable}</td>
                      <td className="py-3 px-4 font-mono text-slate-600">{row.pcornetField}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'ccda' && (
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">C-CDA R2.1 Section</th>
                    <th className="py-2.5 px-4 font-medium">Template OID</th>
                    <th className="py-2.5 px-4 font-medium">US Core 6.1.0 Profile</th>
                    <th className="py-2.5 px-4 font-medium">FHIR Path</th>
                    <th className="py-2.5 px-4 font-medium">Transformation Logic</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {specialty.ccdaMappings.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {row.ccdaSection}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                        {row.ccdaTemplateOid}
                      </td>
                      <td className="py-3 px-4 text-sky-800 font-medium">{row.fhirProfile}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{row.fhirPath}</td>
                      <td className="py-3 px-4 text-slate-600 leading-relaxed">
                        {row.transformationRule}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'knart' && (
            <CodeBlock
              title={`${specialty.name} — HL7 CDS Knowledge Artifact (KNART)`}
              language="xml"
              code={specialty.knartExcerptXml}
              maxHeightClass="max-h-[480px]"
            />
          )}
        </div>
      </section>
    </div>
  );
}
