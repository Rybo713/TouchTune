import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  Menu,
  MonitorSmartphone,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  X,
} from 'lucide-react';
import { OverviewView } from './components/OverviewView';
import { SuiteConfiguratorView } from './components/SuiteConfiguratorView';
import { SimulatorView } from './components/SimulatorView';
import { AndroidAutoView } from './components/AndroidAutoView';
import { PerformanceView } from './components/PerformanceView';
import { PayloadView } from './components/PayloadView';
import { TestsBenchView } from './components/TestsBenchView';
import { DocsView } from './components/DocsView';
import { TOUCHTUNE_CONSTANTS } from './data/touchtuneData';
import { DocItem, NavView, OptimizationMetrics, PayloadResponse } from './types';

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'suite', label: 'Feature Suite', icon: SlidersHorizontal },
  { id: 'simulator', label: 'CMU Simulator', icon: MonitorSmartphone },
  { id: 'android-auto', label: 'Android Auto', icon: Smartphone },
  { id: 'performance', label: 'CMU Optimization', icon: Gauge },
  { id: 'payload', label: 'Payload & Verifier', icon: ShieldCheck },
  { id: 'tests', label: 'Tests & Bench', icon: FlaskConical },
  { id: 'docs', label: 'Docs & Safety', icon: BookOpen },
];

export default function App() {
  const [view, setView] = useState<NavView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [payload, setPayload] = useState<PayloadResponse | null>(null);
  const [docs, setDocs] = useState<DocItem[]>([]);
  const [metrics, setMetrics] = useState<OptimizationMetrics | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const loadPayload = useCallback(async () => {
    try {
      const res = await fetch('/api/payload');
      if (res.ok) setPayload(await res.json());
    } catch {
      // Leave current state intact on transient network failure.
    }
  }, []);

  useEffect(() => {
    loadPayload();
    fetch('/api/docs')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.docs) setDocs(data.docs);
      })
      .catch(() => {});
    fetch('/api/optimization-metrics')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setMetrics(data);
      })
      .catch(() => {});
  }, [loadPayload]);

  const handleDownloadZip = async () => {
    setDownloading(true);
    setDownloadNotice(null);
    try {
      const res = await fetch('/api/release/download');
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Download failed' }));
        setDownloadNotice(`Package error: ${err.error || 'Unknown error'}`);
        return;
      }
      const digest = res.headers.get('X-TouchTune-SHA256');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TouchTune-${TOUCHTUNE_CONSTANTS.version}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      if (digest) {
        setDownloadNotice(`Downloaded TouchTune-${TOUCHTUNE_CONSTANTS.version}.zip · SHA-256 ${digest.slice(0, 16)}…`);
      }
    } catch {
      setDownloadNotice('Unable to build the release ZIP right now.');
    } finally {
      setDownloading(false);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === view) ?? NAV_ITEMS[0];

  const selectView = (next: NavView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => selectView('overview')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            TouchTune
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectView(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-5 border-t border-slate-200 text-xs text-slate-500 space-y-1">
          <div className="font-mono text-slate-700">v{TOUCHTUNE_CONSTANTS.version} · 74.00.324A</div>
          <div>Open source · GPL-3.0-or-later</div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="text-lg font-bold tracking-tight text-slate-900">TouchTune</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectView(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline">TouchTune</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">{activeNav.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadZip}
            disabled={downloading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Packaging...' : 'Download ZIP'}
          </button>
        </header>

        {downloadNotice && (
          <div className="bg-slate-900 text-slate-100 px-4 sm:px-6 lg:px-8 py-2.5 text-xs flex items-center justify-between gap-4">
            <span className="font-mono truncate">{downloadNotice}</span>
            <button
              type="button"
              onClick={() => setDownloadNotice(null)}
              className="text-slate-300 hover:text-white shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {view === 'overview' && (
            <OverviewView
              payload={payload}
              onNavigate={selectView}
              onDownloadZip={handleDownloadZip}
              downloading={downloading}
            />
          )}
          {view === 'suite' && <SuiteConfiguratorView />}
          {view === 'simulator' && <SimulatorView />}
          {view === 'android-auto' && <AndroidAutoView />}
          {view === 'performance' && <PerformanceView metrics={metrics} />}
          {view === 'payload' && (
            <PayloadView
              payload={payload}
              onRefresh={loadPayload}
              onDownloadZip={handleDownloadZip}
              downloading={downloading}
            />
          )}
          {view === 'tests' && <TestsBenchView />}
          {view === 'docs' && <DocsView docs={docs} />}
        </main>

        <footer className="border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-5 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3">
          <span>TouchTune by Miatafy · GPL-3.0-or-later, no warranty</span>
          <a
            href={TOUCHTUNE_CONSTANTS.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:text-slate-900 underline underline-offset-4"
          >
            github.com/Miatafy/TouchTune
          </a>
        </footer>
      </div>
    </div>
  );
}
