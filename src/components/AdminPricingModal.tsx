import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminAuthMode,
  DEFAULT_FEATURED_PLANS,
  FeaturedPromoPlan,
  ListingPricingConfig,
  ListingPricingTier,
  claimAdminPasscode,
  fetchAdminStatus,
  formatPricingTimestamp,
  getScalingSavingsPercent,
  getUnitPricePerListing,
  loginAdmin,
  logoutAdmin,
  resetAdminPricingConfig,
  saveAdminPricingConfig,
} from '../services/listingPricing';
import {
  ListingReport,
  fetchAdminReports,
  formatReportTimestamp,
  getReportReasonLabel,
  moderateListingReport,
} from '../services/listingReports';

type AdminModalTab = 'reports' | 'pricing';
type ReportFilterTab = 'pending' | 'hidden' | 'dismissed' | 'all';

interface AdminPricingModalProps {
  pricingConfig: ListingPricingConfig;
  adminToken: string | null;
  initialTab?: AdminModalTab;
  onChangeAdminToken: (token: string | null) => void;
  onPricingUpdated: (next: ListingPricingConfig) => void;
  onHiddenListingsChanged?: (hiddenIds: string[], feedbackMessage?: string) => void;
  onInspectListing?: (equipmentId: string) => void;
  onClose: () => void;
}

export function AdminPricingModal({
  pricingConfig,
  adminToken,
  initialTab = 'reports',
  onChangeAdminToken,
  onPricingUpdated,
  onHiddenListingsChanged,
  onInspectListing,
  onClose,
}: AdminPricingModalProps) {
  const [activeTab, setActiveTab] = useState<AdminModalTab>(initialTab);
  const [authMode, setAuthMode] = useState<AdminAuthMode | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(adminToken));
  const [statusLoading, setStatusLoading] = useState(true);

  // Auth form state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Reports moderation state
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);
  const [reportsNotice, setReportsNotice] = useState<string | null>(null);
  const [reportFilter, setReportFilter] = useState<ReportFilterTab>('pending');
  const [noteByReportId, setNoteByReportId] = useState<Record<string, string>>({});
  const [moderatingReportId, setModeratingReportId] = useState<string | null>(null);

  // Pricing moderation form state
  const [draftTiers, setDraftTiers] = useState<ListingPricingTier[]>(() =>
    pricingConfig.tiers.map((t) => ({ ...t }))
  );
  const [draftFeaturedPlans, setDraftFeaturedPlans] = useState<FeaturedPromoPlan[]>(() =>
    (pricingConfig.featuredPlans?.length ? pricingConfig.featuredPlans : DEFAULT_FEATURED_PLANS).map(
      (p) => ({ ...p })
    )
  );
  const [singleExtraPrice, setSingleExtraPrice] = useState<string>(
    String(pricingConfig.singleExtraListingPriceRsd)
  );
  const [indicativeNotice, setIndicativeNotice] = useState<string>(
    pricingConfig.indicativeNotice
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setDraftTiers(pricingConfig.tiers.map((t) => ({ ...t })));
    setDraftFeaturedPlans(
      (pricingConfig.featuredPlans?.length
        ? pricingConfig.featuredPlans
        : DEFAULT_FEATURED_PLANS
      ).map((p) => ({ ...p }))
    );
    setSingleExtraPrice(String(pricingConfig.singleExtraListingPriceRsd));
    setIndicativeNotice(pricingConfig.indicativeNotice);
  }, [pricingConfig]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    setStatusLoading(true);
    fetchAdminStatus(adminToken)
      .then((status) => {
        if (!active) return;
        setAuthMode(status.mode);
        setIsAuthenticated(status.authenticated);
        if (!status.authenticated && adminToken) {
          onChangeAdminToken(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Greška pri proveri administratorskog pristupa.'
        );
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [adminToken, onChangeAdminToken]);

  const loadReports = useCallback(
    async (token: string) => {
      setReportsLoading(true);
      setReportsError(null);
      try {
        const result = await fetchAdminReports(token);
        setReports(result.reports);
        setHiddenIds(result.hiddenListingIds);
        onHiddenListingsChanged?.(result.hiddenListingIds);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Učitavanje prijava nije uspelo.';
        setReportsError(msg);
        if (msg.toLowerCase().includes('administratorska prijava')) {
          onChangeAdminToken(null);
          setIsAuthenticated(false);
        }
      } finally {
        setReportsLoading(false);
      }
    },
    [onChangeAdminToken, onHiddenListingsChanged]
  );

  useEffect(() => {
    if (isAuthenticated && adminToken) {
      void loadReports(adminToken);
    }
  }, [isAuthenticated, adminToken, loadReports]);

  const hiddenIdSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const reportCounts = useMemo(() => {
    let pending = 0;
    let hidden = 0;
    let dismissed = 0;
    for (const r of reports) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'hidden') hidden += 1;
      else if (r.status === 'dismissed') dismissed += 1;
    }
    return {
      pending,
      hidden,
      dismissed,
      all: reports.length,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const handleModerateReport = async (
    report: ListingReport,
    action: 'hide' | 'dismiss' | 'restore'
  ) => {
    if (!adminToken) return;
    setReportsError(null);
    setReportsNotice(null);
    setModeratingReportId(report.id);

    try {
      const note = noteByReportId[report.id];
      const result = await moderateListingReport(adminToken, report.id, action, note);
      setReports(result.reports);
      setHiddenIds(result.hiddenListingIds);

      const feedback =
        action === 'hide'
          ? `Oglas „${report.equipmentTitle}“ je sakriven iz javnog kataloga.`
          : action === 'restore'
            ? `Oglas „${report.equipmentTitle}“ je ponovo vidljiv u javnom katalogu.`
            : `Prijava ${report.id} je odbačena, a oglas ostaje vidljiv.`;

      setReportsNotice(feedback);
      onHiddenListingsChanged?.(result.hiddenListingIds, feedback);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Moderatorska akcija nije uspela.';
      setReportsError(msg);
      if (msg.toLowerCase().includes('administratorska prijava')) {
        onChangeAdminToken(null);
        setIsAuthenticated(false);
      }
    } finally {
      setModeratingReportId(null);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.trim().length < 8) {
      setError('Administratorska lozinka mora imati najmanje 8 karaktera.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Lozinke se ne poklapaju.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const result = await claimAdminPasscode(password);
      onChangeAdminToken(result.token);
      setAuthMode(result.mode);
      setIsAuthenticated(true);
      setPassword('');
      setConfirmPassword('');
      setSuccessMsg('Administratorski pristup je podešen i aktivan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri podešavanju lozinke.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!password.trim()) {
      setError('Unesite administratorsku lozinku.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const result = await loginAdmin(password);
      onChangeAdminToken(result.token);
      setAuthMode(result.mode);
      setIsAuthenticated(true);
      setPassword('');
      setSuccessMsg(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Prijava nije uspela.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin(adminToken);
    onChangeAdminToken(null);
    setIsAuthenticated(false);
    setReports([]);
    setSuccessMsg(null);
    setReportsNotice(null);
    setError(null);
    setReportsError(null);
  };

  const handleTierFieldChange = (
    tierId: ListingPricingTier['id'],
    field: 'name' | 'monthlyPriceRsd' | 'description',
    rawValue: string
  ) => {
    setDraftTiers((prev) =>
      prev.map((tier) => {
        if (tier.id !== tierId) return tier;
        if (field === 'monthlyPriceRsd') {
          if (tier.isFreeTier) return { ...tier, monthlyPriceRsd: 0 };
          const cleaned = rawValue.replace(/[^\d]/g, '');
          const parsed = cleaned === '' ? 0 : Math.min(10_000_000, Number(cleaned));
          return { ...tier, monthlyPriceRsd: parsed };
        }
        return { ...tier, [field]: rawValue };
      })
    );
    setSuccessMsg(null);
  };

  const handleFeaturedPlanChange = (
    planId: FeaturedPromoPlan['id'],
    field: 'name' | 'priceRsd' | 'description',
    rawValue: string
  ) => {
    setDraftFeaturedPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        if (field === 'priceRsd') {
          const cleaned = rawValue.replace(/[^\d]/g, '');
          const parsed = cleaned === '' ? 0 : Math.min(500_000, Number(cleaned));
          return { ...plan, priceRsd: parsed };
        }
        return { ...plan, [field]: rawValue };
      })
    );
    setSuccessMsg(null);
  };

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setError(null);
    setSuccessMsg(null);

    const parsedExtra = Number(singleExtraPrice);
    if (!Number.isFinite(parsedExtra) || !Number.isInteger(parsedExtra) || parsedExtra < 0) {
      setError('Cena pojedinačnog dodatnog oglasa mora biti ceo nenegativan broj.');
      return;
    }

    setSaving(true);
    try {
      const updated = await saveAdminPricingConfig(adminToken, {
        singleExtraListingPriceRsd: parsedExtra,
        indicativeNotice: indicativeNotice.trim(),
        tiers: draftTiers,
        featuredPlans: draftFeaturedPlans,
      });
      onPricingUpdated(updated);
      setSuccessMsg('Cenovnik je uspešno ažuriran i odmah primenjen za sve oglašivače.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Greška pri čuvanju cena.';
      setError(msg);
      if (msg.toLowerCase().includes('administratorska prijava')) {
        onChangeAdminToken(null);
        setIsAuthenticated(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!adminToken) return;
    setError(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const reset = await resetAdminPricingConfig(adminToken);
      onPricingUpdated(reset);
      setSuccessMsg('Vraćene su podrazumevane orijentacione cene paketa.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vraćanje podrazumevanih cena nije uspelo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-pricing-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/60 dark:bg-black/75 backdrop-blur-[2px] overflow-y-auto"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl shadow-2xl w-full max-w-4xl my-auto overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="admin-pricing-modal-title"
                className="text-base sm:text-lg font-bold text-[#111827] dark:text-[#F9FAFB] truncate"
              >
                Moderacija sajta · Administrator
              </h2>
              <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                Pregled prijavljenih oglasa i upravljanje cenovnikom paketa
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#4B5563] dark:text-[#D1D5DB] hover:text-[#B91C1C] dark:hover:text-[#F87171] border border-[#E5E7EB] dark:border-[#263244] rounded-lg transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Odjavi se
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Zatvori moderatorski panel"
              className="p-2 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Authenticated section tabs */}
        {!statusLoading && isAuthenticated && (
          <div className="px-6 pt-2.5 border-b border-[#E5E7EB] dark:border-[#263244] flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'reports'
                  ? 'border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Prijavljeni oglasi</span>
              {reportCounts.pending > 0 && (
                <span className="font-mono tabular-nums text-xs text-[#B91C1C] dark:text-[#F87171]">
                  ({reportCounts.pending})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pricing')}
              className={`pb-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'pricing'
                  ? 'border-[#1D4ED8] dark:border-[#60A5FA] text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cenovnik i paketi</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="max-h-[76vh] overflow-y-auto p-6">
          {statusLoading ? (
            <div className="py-12 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              Provera administratorskog pristupa...
            </div>
          ) : !isAuthenticated ? (
            <div className="max-w-md mx-auto py-4 space-y-5">
              {authMode === 'unclaimed' ? (
                <form onSubmit={(e) => void handleClaimAdmin(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      Prvo podešavanje administratora sajta
                    </div>
                    <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                      Postavite administratorsku lozinku
                    </h3>
                    <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      Lozinka se čuva zaštićena na serveru i omogućava samo administratoru sajta da
                      pregleda prijave oglasa i menja cenovnik paketa.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="admin-claim-password"
                        className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                      >
                        Nova administratorska lozinka (najmanje 8 karaktera)
                      </label>
                      <input
                        id="admin-claim-password"
                        type="password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Unesite jaku lozinku..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="admin-claim-confirm"
                        className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                      >
                        Potvrdite lozinku
                      </label>
                      <input
                        id="admin-claim-confirm"
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Ponovite lozinku..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                      />
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Lock className="w-4 h-4" aria-hidden="true" />
                    {authSubmitting ? 'Podešavanje...' : 'Postavi lozinku i otvori moderaciju'}
                  </button>
                </form>
              ) : (
                <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      Zaštićen administratorski pristup
                    </div>
                    <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                      Prijava administratora sajta
                    </h3>
                    <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                      Unesite administratorsku lozinku da biste pregledali prijave oglasa ili
                      moderirali cene paketa.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-login-password"
                      className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] mb-1.5"
                    >
                      Administratorska lozinka
                    </label>
                    <input
                      id="admin-login-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      placeholder="Unesite lozinku..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Shield className="w-4 h-4" aria-hidden="true" />
                    {authSubmitting ? 'Provera...' : 'Prijavi se kao administrator'}
                  </button>
                </form>
              )}
            </div>
          ) : activeTab === 'reports' ? (
            <div className="space-y-5">
              {/* Filter bar + refresh */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center flex-wrap gap-1 p-1 bg-[#F3F4F6] dark:bg-[#161F2E] rounded-lg">
                  {(
                    [
                      { id: 'pending', label: `Na čekanju (${reportCounts.pending})` },
                      { id: 'hidden', label: `Sakriveni (${reportCounts.hidden})` },
                      { id: 'dismissed', label: `Odbačene (${reportCounts.dismissed})` },
                      { id: 'all', label: `Sve (${reportCounts.all})` },
                    ] as { id: ReportFilterTab; label: string }[]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setReportFilter(tab.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums ${
                        reportFilter === tab.id
                          ? 'bg-white dark:bg-[#0B0F17] text-[#111827] dark:text-[#F9FAFB] shadow-sm'
                          : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={reportsLoading || !adminToken}
                  onClick={() => {
                    if (adminToken) void loadReports(adminToken);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${reportsLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Osveži listu
                </button>
              </div>

              {reportsError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 text-xs font-medium text-[#B91C1C] dark:text-[#F87171]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{reportsError}</span>
                </div>
              )}

              {reportsNotice && (
                <div
                  role="status"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{reportsNotice}</span>
                </div>
              )}

              {reportsLoading && reports.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                  Učitavanje pristiglih prijava...
                </div>
              ) : filteredReports.length === 0 ? (
                <div className="py-12 text-center border-t border-[#E5E7EB] dark:border-[#263244] space-y-1.5">
                  <p className="text-sm font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {reportFilter === 'pending'
                      ? 'Trenutno nema prijava na čekanju'
                      : 'Nema prijava u izabranom filteru'}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Kada korisnici prijave sporan oglas, prijava će se odmah pojaviti ovde za
                    moderatorski pregled.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E5E7EB] dark:divide-[#263244] border-t border-b border-[#E5E7EB] dark:border-[#263244]">
                  {filteredReports.map((report) => {
                    const isCurrentlyHidden = hiddenIdSet.has(report.equipmentId);
                    const isBusy = moderatingReportId === report.id;
                    const noteValue = noteByReportId[report.id] ?? report.moderatorNote ?? '';

                    return (
                      <article key={report.id} className="py-5 space-y-3.5">
                        {/* Top metadata row: ID · date · status */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-[#6B7280] dark:text-[#9CA3AF]">
                            <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {report.id}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {formatReportTimestamp(report.createdAt)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{report.category}</span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                              report.status === 'pending'
                                ? 'text-[#B45309] dark:text-[#FBBF24]'
                                : report.status === 'hidden'
                                  ? 'text-[#B91C1C] dark:text-[#F87171]'
                                  : report.status === 'restored'
                                    ? 'text-[#047857] dark:text-[#34D399]'
                                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {report.status === 'pending' ? (
                              <>
                                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Na čekanju
                              </>
                            ) : report.status === 'hidden' ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Oglas sakriven
                              </>
                            ) : report.status === 'restored' ? (
                              <>
                                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Oglas vraćen
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Prijava odbačena
                              </>
                            )}
                          </span>
                        </div>

                        {/* Listing title & advertiser */}
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                          <div className="min-w-0 space-y-0.5">
                            <h3 className="text-sm sm:text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {report.equipmentTitle}
                            </h3>
                            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                              Oglašivač: {report.ownerName} · {report.city}
                              {isCurrentlyHidden ? ' · Trenutno sakriven iz javnog kataloga' : ''}
                            </p>
                          </div>

                          {onInspectListing && !isCurrentlyHidden && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onInspectListing(report.equipmentId);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                            >
                              Otvori oglas
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>

                        {/* Reason & reporter description */}
                        <div className="space-y-1.5 text-sm">
                          <div className="text-xs font-semibold text-[#B91C1C] dark:text-[#F87171]">
                            Razlog: {getReportReasonLabel(report.reason)}
                          </div>
                          <p className="text-sm text-[#374151] dark:text-[#D1D5DB] leading-relaxed whitespace-pre-wrap">
                            {report.description}
                          </p>
                          {report.reporterEmail && (
                            <div className="inline-flex items-center gap-1.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] pt-0.5">
                              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Kontakt podnosioca:</span>
                              <span className="font-mono text-[#111827] dark:text-[#F9FAFB]">
                                {report.reporterEmail}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Moderator note + action controls */}
                        <div className="pt-2 flex flex-col md:flex-row md:items-center gap-3">
                          <input
                            type="text"
                            maxLength={300}
                            aria-label={`Napomena moderatora za prijavu ${report.id}`}
                            value={noteValue}
                            onChange={(e) =>
                              setNoteByReportId((prev) => ({
                                ...prev,
                                [report.id]: e.target.value,
                              }))
                            }
                            placeholder="Interna napomena moderatora (opciono)..."
                            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] dark:placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                          />

                          <div className="flex items-center flex-wrap gap-2 shrink-0">
                            {!isCurrentlyHidden ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleModerateReport(report, 'hide')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] dark:bg-[#DC2626] dark:hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                              >
                                <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                {isBusy ? 'Obrada...' : 'Sakrij oglas'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleModerateReport(report, 'restore')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399] bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#047857] hover:bg-[#D1FAE5] dark:hover:bg-[#064E3B]/55 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                              >
                                <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                {isBusy ? 'Obrada...' : 'Vrati oglas u katalog'}
                              </button>
                            )}

                            {report.status !== 'dismissed' && !isCurrentlyHidden && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleModerateReport(report, 'dismiss')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                Odbaci prijavu
                              </button>
                            )}
                          </div>
                        </div>

                        {report.reviewedAt && (
                          <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                            Obrađeno:{' '}
                            <span className="font-mono tabular-nums">
                              {formatReportTimestamp(report.reviewedAt)}
                            </span>
                            {report.moderatorNote ? ` · Beleška: ${report.moderatorNote}` : ''}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={(e) => void handleSavePricing(e)} className="space-y-6">
              {/* Tiers editing table */}
              <div className="overflow-x-auto border border-[#E5E7EB] dark:border-[#263244] rounded-xl">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-[#F7F8FA] dark:bg-[#161F2E] border-b border-[#E5E7EB] dark:border-[#263244] text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                      <th className="py-3 px-4">Kvota</th>
                      <th className="py-3 px-4">Naziv paketa</th>
                      <th className="py-3 px-4">Mesečna cena (RSD)</th>
                      <th className="py-3 px-4">Jedinična cena</th>
                      <th className="py-3 px-4">Opis paketa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#1F2937] text-sm">
                    {draftTiers.map((tier) => {
                      const unitPrice = getUnitPricePerListing(tier);
                      const savingsPct = getScalingSavingsPercent(tier, draftTiers);
                      return (
                        <tr key={tier.id} className="align-top">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                              {tier.maxListings} oglasa
                            </div>
                            <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                              {tier.isFreeTier ? 'Besplatna osnova' : 'Plaćeni paket'}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 w-40">
                            <input
                              type="text"
                              aria-label={`Naziv paketa za ${tier.maxListings} oglasa`}
                              value={tier.name}
                              maxLength={48}
                              onChange={(e) =>
                                handleTierFieldChange(tier.id, 'name', e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 text-xs sm:text-sm font-semibold bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                            />
                          </td>

                          <td className="py-3.5 px-4 w-44">
                            {tier.isFreeTier ? (
                              <div className="px-3 py-1.5 text-xs sm:text-sm font-mono tabular-nums font-bold text-[#047857] dark:text-[#34D399] bg-[#ECFDF5] dark:bg-[#064E3B]/35 border border-[#A7F3D0] dark:border-[#047857] rounded-lg">
                                0 RSD (Besplatno)
                              </div>
                            ) : (
                              <div className="relative">
                                <input
                                  type="number"
                                  min={0}
                                  max={10000000}
                                  step={100}
                                  aria-label={`Mesečna cena u RSD za ${tier.maxListings} oglasa`}
                                  value={tier.monthlyPriceRsd}
                                  onChange={(e) =>
                                    handleTierFieldChange(
                                      tier.id,
                                      'monthlyPriceRsd',
                                      e.target.value
                                    )
                                  }
                                  className="w-full pl-3 pr-11 py-1.5 text-xs sm:text-sm font-mono tabular-nums font-semibold bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF] pointer-events-none">
                                  RSD
                                </span>
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="text-xs font-mono tabular-nums font-semibold text-[#111827] dark:text-[#F9FAFB]">
                              {tier.isFreeTier
                                ? '0 RSD / oglas'
                                : `${unitPrice.toLocaleString('sr-RS')} RSD / oglas`}
                            </div>
                            {savingsPct > 0 && (
                              <div className="text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                                -{savingsPct}% vs 20
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <input
                              type="text"
                              aria-label={`Opis paketa za ${tier.maxListings} oglasa`}
                              value={tier.description}
                              maxLength={180}
                              onChange={(e) =>
                                handleTierFieldChange(tier.id, 'description', e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#374151] dark:text-[#D1D5DB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Featured homepage promotion plans moderation */}
              <div className="space-y-2.5">
                <div>
                  <h3 className="text-xs font-bold text-[#111827] dark:text-[#F9FAFB]">
                    Cene istaknutih (plaćenih) oglasa na naslovnoj strani
                  </h3>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    Promocija oglasa u sekciji „Istaknuti oglasi” na naslovnoj strani (7, 14 i 30
                    dana).
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {draftFeaturedPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="p-3.5 rounded-xl bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#111827] dark:text-[#F9FAFB]">
                          {plan.durationDays} dana
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                          ~{Math.round(plan.priceRsd / plan.durationDays).toLocaleString('sr-RS')}{' '}
                          RSD/dan
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          max={500000}
                          step={50}
                          aria-label={`Cena za isticanje ${plan.durationDays} dana (RSD)`}
                          value={plan.priceRsd}
                          onChange={(e) =>
                            handleFeaturedPlanChange(plan.id, 'priceRsd', e.target.value)
                          }
                          className="w-full pl-3 pr-11 py-1.5 text-sm font-mono tabular-nums font-semibold bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF] pointer-events-none">
                          RSD
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extra listing price & indicative notice */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 space-y-1.5">
                  <label
                    htmlFor="admin-single-extra-price"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
                  >
                    Cena za +1 pojedinačni dodatni oglas (RSD)
                  </label>
                  <input
                    id="admin-single-extra-price"
                    type="number"
                    min={0}
                    max={500000}
                    step={50}
                    value={singleExtraPrice}
                    onChange={(e) => {
                      setSingleExtraPrice(e.target.value);
                      setSuccessMsg(null);
                    }}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>

                <div className="md:col-span-8 space-y-1.5">
                  <label
                    htmlFor="admin-indicative-notice"
                    className="block text-xs font-semibold text-[#374151] dark:text-[#D1D5DB]"
                  >
                    Napomena za oglašivače (orijentacione cene)
                  </label>
                  <input
                    id="admin-indicative-notice"
                    type="text"
                    maxLength={260}
                    value={indicativeNotice}
                    onChange={(e) => {
                      setIndicativeNotice(e.target.value);
                      setSuccessMsg(null);
                    }}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-[#0B0F17] border border-[#E5E7EB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-[#B91C1C] dark:text-[#F87171]">
                  {error}
                </p>
              )}

              {successMsg && (
                <p
                  role="status"
                  className="text-xs font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {successMsg}
                </p>
              )}

              {/* Footer bar inside authenticated form */}
              <div className="pt-4 border-t border-[#E5E7EB] dark:border-[#263244] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Poslednja izmena:{' '}
                  <span className="font-mono tabular-nums">
                    {formatPricingTimestamp(pricingConfig.updatedAt)}
                  </span>{' '}
                  · {pricingConfig.updatedBy}
                </div>

                <div className="flex items-center flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleResetDefaults()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#374151] dark:text-[#D1D5DB] bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Vrati podrazumevane cene
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    {saving ? 'Čuvanje...' : 'Sačuvaj cene'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
