import { Award, CheckCircle2, Layers, MessageSquare, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_FEATURED_PLANS,
  DEFAULT_LISTING_PRICING_CONFIG,
  ListingPricingConfig,
} from '../services/listingPricing';

interface TrustProposalViewProps {
  pricingConfig?: ListingPricingConfig;
  onBrowseCatalog: () => void;
  onGoToMyListings: () => void;
  onOpenPromoteModal: () => void;
  onOpenAdminModeration?: () => void;
}

export function TrustProposalView({
  pricingConfig = DEFAULT_LISTING_PRICING_CONFIG,
  onBrowseCatalog,
  onGoToMyListings,
  onOpenPromoteModal,
  onOpenAdminModeration,
}: TrustProposalViewProps) {
  const featuredPlans = pricingConfig.featuredPlans?.length
    ? pricingConfig.featuredPlans
    : DEFAULT_FEATURED_PLANS;

  const platformRules = [
    {
      num: '01',
      title: 'Direktan kontakt bez naplate robe',
      detail:
        'Rentirajme.rs je oglasna platforma i ne posreduje u novčanim transakcijama za robu, iznajmljivanje niti usluge. Dogovor oko cene, depozita i preuzimanja obavlja se direktno između korisnika i oglašivača.',
    },
    {
      num: '02',
      title: '0% provizije na najam, prodaju i usluge',
      detail:
        'Platforma ne naplaćuje proviziju na ostvarene najmove, prodaje artikala ili izvršene usluge. Sav dogovoreni iznos ostaje u potpunosti oglašivaču.',
    },
    {
      num: '03',
      title: 'Jedine uplate su zakup oglasnog prostora',
      detail:
        'Jedine transakcije koje se mogu obavljati na sajtu jesu plaćanja oglašivača prema vlasniku/moderatoru sajta za isticanje oglasa na naslovnoj strani i pakete za više od 10 oglasa.',
    },
    {
      num: '04',
      title: 'Verifikovani telefoni i javne ocene',
      detail:
        'Kupci i zakupci imaju jasan uvid u verifikaciju broja telefona, istoriju ocena oglašivača, broj pregleda i favorita, kao i alat za upoređivanje oglasa pre kontakta.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Editorial header */}
      <section className="max-w-3xl space-y-4">
        <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
          Pravila platforme i transparentan cenovnik oglašavanja
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] leading-tight">
          Direktan dogovor korisnika i zakup oglasnog prostora
        </h1>
        <p className="text-base text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
          Na Rentirajme.rs nema online naplate robe ni posredovanja u plaćanju između korisnika.
          Jedine finansijske transakcije na platformi odnose se na zakup oglasnih usluga kod
          vlasnika sajta — isticanje oglasa na naslovnoj strani i proširenje kvote iznad 10
          besplatnih oglasa.
        </p>
      </section>

      {/* 4 Core Rules */}
      <section className="space-y-6">
        <div className="border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[#111827] dark:text-[#F9FAFB]">
            01. Kako funkcioniše saradnja na sajtu
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {platformRules.map((step) => (
            <div
              key={step.num}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 space-y-3"
            >
              <div className="text-sm font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                {step.num}.
              </div>
              <h3 className="text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                {step.title}
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                {step.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Paid Advertising Transaction 1: Listing Quota Plans (> 10 listings) */}
      <section className="space-y-6">
        <div className="border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              <Layers className="w-4 h-4" aria-hidden="true" />
              Zakup oglasnih paketa (oglašivač → vlasnik sajta)
            </div>
            <h2 className="text-xl font-bold text-[#111827] dark:text-[#F9FAFB]">
              02. Paketi za više od {pricingConfig.freeListingsLimit} postavljenih oglasa
            </h2>
          </div>
          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Prvih {pricingConfig.freeListingsLimit} oglasa po oglašivaču je besplatno · Cene moderira
            administrator sajta
          </span>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-[#263244] bg-[#F7F8FA] dark:bg-[#161F2E] text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                <th className="py-3.5 px-5">Paket</th>
                <th className="py-3.5 px-5">Maksimalan broj oglasa</th>
                <th className="py-3.5 px-5">Orijentaciona cena (mesečno)</th>
                <th className="py-3.5 px-5">Opis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#263244] text-sm">
              {pricingConfig.tiers.map((tier) => (
                <tr key={tier.id} className="align-middle">
                  <td className="py-4 px-5 font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {tier.name}
                  </td>
                  <td className="py-4 px-5 font-mono tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                    Do {tier.maxListings} oglasa
                  </td>
                  <td className="py-4 px-5 font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                    {tier.isFreeTier
                      ? '0 RSD (Besplatno)'
                      : `${tier.monthlyPriceRsd.toLocaleString('sr-RS')} RSD / mes`}
                  </td>
                  <td className="py-4 px-5 text-[#4B5563] dark:text-[#9CA3AF]">
                    {tier.description}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#F7F8FA]/60 dark:bg-[#161F2E]/50">
                <td className="py-4 px-5 font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  Pojedinačni dodatni oglas (+1 slot)
                </td>
                <td className="py-4 px-5 font-mono tabular-nums text-[#374151] dark:text-[#D1D5DB]">
                  +1 oglas preko kvote
                </td>
                <td className="py-4 px-5 font-mono tabular-nums font-bold text-[#111827] dark:text-[#F9FAFB]">
                  {pricingConfig.singleExtraListingPriceRsd.toLocaleString('sr-RS')} RSD jednokratno
                </td>
                <td className="py-4 px-5 text-[#4B5563] dark:text-[#9CA3AF]">
                  Kada vam treba samo jedan dodatni oglas iznad trenutnog paketa
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Paid Advertising Transaction 2: Featured Homepage Listings */}
      <section className="space-y-6">
        <div className="border-b border-[#E5E7EB] dark:border-[#1F2937] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
              <Award className="w-4 h-4" aria-hidden="true" />
              Zakup promocije oglasa (oglašivač → vlasnik sajta)
            </div>
            <h2 className="text-xl font-bold text-[#111827] dark:text-[#F9FAFB]">
              03. Istaknuti oglasi na naslovnoj strani
            </h2>
          </div>
          <span className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Prikaz u izdvojenoj sekciji iznad kataloga na naslovnoj strani
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredPlans.map((plan) => (
            <div
              key={plan.id}
              className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24] font-mono tabular-nums">
                  {plan.durationDays} dana promocije
                </div>
                <h3 className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB]">
                  {plan.name}
                </h3>
                <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
                  {plan.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[#F3F4F6] dark:border-[#1F2937] flex items-baseline justify-between gap-3">
                <span className="text-2xl font-bold font-mono tabular-nums text-[#111827] dark:text-[#F9FAFB]">
                  {plan.priceRsd.toLocaleString('sr-RS')} RSD
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Naslovna strana
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Action footer */}
      <section className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            Upravljanje oglasima i zakupom promocija
          </div>
          <h2 className="text-lg font-bold text-[#111827] dark:text-[#F9FAFB]">
            Aktivirajte paket ili istaknite svoj oglas
          </h2>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] leading-relaxed">
            Svi paketi oglašavanja i promocije oglasa aktiviraju se direktno prema vlasniku sajta,
            dok se cene po potrebi uređuju kroz administratorsku moderaciju.
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-3 shrink-0">
          {onOpenAdminModeration && (
            <button
              type="button"
              onClick={onOpenAdminModeration}
              className="px-4 py-2.5 text-sm font-semibold text-[#374151] dark:text-[#D1D5DB] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap"
            >
              Moderacija cena (Admin)
            </button>
          )}
          <button
            type="button"
            onClick={onGoToMyListings}
            className="px-4 py-2.5 text-sm font-semibold text-[#111827] dark:text-[#F9FAFB] border border-[#D1D5DB] dark:border-[#334155] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B] rounded-lg transition-colors whitespace-nowrap"
          >
            Moji oglasi i paketi
          </button>
          <button
            type="button"
            onClick={onOpenPromoteModal}
            className="px-4 py-2.5 text-sm font-semibold text-[#B45309] dark:text-[#FBBF24] bg-[#FFFBEB] dark:bg-[#78350F]/30 border border-[#FCD34D] dark:border-[#B45309] hover:bg-[#FEF3C7] dark:hover:bg-[#78350F]/45 rounded-lg transition-colors whitespace-nowrap"
          >
            Istakni svoj oglas
          </button>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap"
          >
            Pregledaj oglase
          </button>
        </div>
      </section>
    </div>
  );
}
