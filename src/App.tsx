import {
  Activity,
  Database,
  Download,
  FileCode2,
  Layers,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { CdsKnartSimulatorView } from './components/CdsKnartSimulatorView';
import { EhrRegulatory2026View } from './components/EhrRegulatory2026View';
import { PortfolioBlueprintView } from './components/PortfolioBlueprintView';
import { SpecialtyArchitectureView } from './components/SpecialtyArchitectureView';
import { EHR_VENDOR_LAYERS, REGULATORY_2026_REQUIREMENTS } from './data/ehrAndRegulatory2026';
import { PORTFOLIO_CHECKLIST, PORTFOLIO_LAYERS } from './data/portfolioProjectData';
import { SPECIALTIES_DATA } from './data/specialtiesData';
import { WorkspaceSection } from './types/interop';

const NAV_ITEMS: Array<{
  id: WorkspaceSection;
  label: string;
  subtitle: string;
  icon: typeof FileCode2;
}> = [
  {
    id: 'portfolio-blueprint',
    label: 'FHIR Portfolio Blueprint',
    subtitle: 'HL7 v2, SMART v2 & Testing',
    icon: FileCode2,
  },
  {
    id: 'specialty-architecture',
    label: 'Specialty Data Stack',
    subtitle: 'SQL, Graph, OMOP, C-CDA',
    icon: Database,
  },
  {
    id: 'cds-knart-simulator',
    label: 'KNART & CDS Hooks',
    subtitle: 'Live Rules & Da Vinci PAS',
    icon: Activity,
  },
  {
    id: 'ehr-regulatory-2026',
    label: '2026 EHR & Regulations',
    subtitle: 'Epic, USCDI v3, HTI-1, TEFCA',
    icon: ShieldCheck,
  },
];

const CHECKLIST_STORAGE_KEY = 'clinical_interop_portfolio_checklist_v1';

export default function App() {
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>('portfolio-blueprint');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [completedChecklistIds, setCompletedChecklistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : ['chk-1'];
    } catch {
      return ['chk-1'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify(completedChecklistIds)
      );
    } catch {
      // Ignore storage quota restrictions
    }
  }, [completedChecklistIds]);

  const toggleChecklist = (id: string) => {
    setCompletedChecklistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExportSpec = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      workbench: 'Clinical Interop Workbench',
      portfolioBlueprint: {
        layers: PORTFOLIO_LAYERS,
        checklistProgress: `${completedChecklistIds.length}/${PORTFOLIO_CHECKLIST.length}`,
        completedIds: completedChecklistIds,
      },
      specialties: SPECIALTIES_DATA.map((s) => ({
        id: s.id,
        name: s.name,
        terminologyBindings: s.terminologyBindings,
        cdmMappings: s.cdmMappings,
        ccdaMappings: s.ccdaMappings,
      })),
      regulatory2026: REGULATORY_2026_REQUIREMENTS,
      ehrTopologies: EHR_VENDOR_LAYERS,
    };

    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clinical-interop-architecture-spec-2026.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentNav =
    NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];

  const handleSelectSection = (section: WorkspaceSection) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-sky-700 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Clinical Interop
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg flex items-start gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 text-sky-900'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    active ? 'text-sky-700' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight truncate">
                    {item.label}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-medium text-slate-700">2026 Compliance Baseline</div>
          <div>USCDI v3 · SMART v2 · HTI-1 · CMS-0057-F</div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-full bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-sky-700" />
                <span className="font-display text-base font-bold text-slate-900">
                  Clinical Interop
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeSection;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-start gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-50 text-sky-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        active ? 'text-sky-700' : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div className="text-sm font-semibold">{item.label}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded border border-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                Architecture Workbench
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportSpec}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Spec JSON</span>
          </button>
        </header>

        {/* Scrollable Content Canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {activeSection === 'portfolio-blueprint' && (
            <PortfolioBlueprintView
              completedChecklistIds={completedChecklistIds}
              onToggleChecklist={toggleChecklist}
            />
          )}
          {activeSection === 'specialty-architecture' && (
            <SpecialtyArchitectureView />
          )}
          {activeSection === 'cds-knart-simulator' && <CdsKnartSimulatorView />}
          {activeSection === 'ehr-regulatory-2026' && (
            <EhrRegulatory2026View />
          )}
        </main>
      </div>
    </div>
  );
}
