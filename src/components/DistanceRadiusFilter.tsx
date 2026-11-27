import { AlertCircle, Loader2, LocateFixed, Navigation, RefreshCw, X } from 'lucide-react';
import {
  GeoCoords,
  GeolocationStatus,
  findNearestReferenceCity,
  formatDistanceKm,
} from '../services/geolocation';

export const RADIUS_PRESETS_KM = [5, 10, 25, 50, 100, 250] as const;
export const MIN_RADIUS_KM = 5;
export const MAX_RADIUS_KM = 300;

interface DistanceRadiusFilterProps {
  status: GeolocationStatus;
  userCoords: GeoCoords | null;
  radiusKm: number;
  errorMessage: string | null;
  matchingCount: number;
  nearestListingKm: number | null;
  onRequestLocation: () => void;
  onChangeRadius: (radiusKm: number) => void;
  onDisable: () => void;
}

export function DistanceRadiusFilter({
  status,
  userCoords,
  radiusKm,
  errorMessage,
  matchingCount,
  nearestListingKm,
  onRequestLocation,
  onChangeRadius,
  onDisable,
}: DistanceRadiusFilterProps) {
  const isLoading = status === 'loading';
  const isActive = status === 'active' && userCoords !== null;

  const nearestArea = userCoords ? findNearestReferenceCity(userCoords) : null;
  const locationContextLabel = nearestArea
    ? nearestArea.distanceKm <= 35
      ? `Blizu: ${nearestArea.name}`
      : `${userCoords!.lat.toFixed(2)}°N, ${userCoords!.lng.toFixed(2)}°E · najbliži grad ${nearestArea.name} (${formatDistanceKm(nearestArea.distanceKm)})`
    : null;

  return (
    <div
      className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl px-4 py-3.5 sm:px-5 sm:py-4"
      aria-label="Filtriranje oglasa po udaljenosti od vaše lokacije"
    >
      {!isActive ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <LocateFixed
              className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Filtriraj po udaljenosti od trenutne lokacije
              </div>
              {errorMessage ? (
                <p
                  role="alert"
                  className="text-xs text-[#B91C1C] dark:text-[#F87171] inline-flex items-start gap-1.5"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </p>
              ) : (
                <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Prikažite samo oglase dostupne u izabranom radijusu oko vas.
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestLocation}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Određivanje lokacije...
              </>
            ) : (
              <>
                <Navigation className="w-4 h-4" aria-hidden="true" />
                {errorMessage ? 'Pokušaj ponovo' : 'Uključi moju lokaciju'}
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Top row: Active status, location context & controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <Navigation
                className="w-4 h-4 text-[#047857] dark:text-[#34D399] shrink-0 mt-0.5 sm:mt-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs sm:text-sm">
                  <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    Radijus pretrage:{' '}
                    <span className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                      do {radiusKm} km
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#334155]">
                    ·
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#047857] dark:text-[#34D399] font-semibold">
                    {matchingCount}{' '}
                    {matchingCount === 1 ? 'oglas u radijusu' : 'oglasa u radijusu'}
                  </span>
                </div>
                {locationContextLabel && (
                  <div className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF] mt-0.5 truncate">
                    {locationContextLabel}
                    {matchingCount === 0 && nearestListingKm !== null && (
                      <>
                        {' · '}
                        Najbliži oglas u ovoj sekciji je na{' '}
                        <span className="font-mono tabular-nums font-semibold text-[#111827] dark:text-[#E5E7EB]">
                          {formatDistanceKm(nearestListingKm)}
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onRequestLocation}
                disabled={isLoading}
                title="Osveži trenutnu lokaciju"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#CBD5E1] dark:hover:border-[#334155] rounded-lg transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Osveži
              </button>
              <button
                type="button"
                onClick={onDisable}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#7F1D1D]/25 rounded-lg transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Isključi
              </button>
            </div>
          </div>

          {/* Bottom row: Preset radius buttons + smooth range slider */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 lg:gap-6 pt-2.5 border-t border-[#F3F4F6] dark:border-[#1F2937]">
            <div
              role="group"
              aria-label="Brzi izbor radijusa u kilometrima"
              className="inline-flex items-center flex-wrap gap-1 p-1 bg-[#F3F4F6] dark:bg-[#1E293B] rounded-lg self-start shrink-0"
            >
              {RADIUS_PRESETS_KM.map((preset) => {
                const isSelected = radiusKm === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeRadius(preset)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white dark:bg-[#111827] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                        : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB]'
                    }`}
                  >
                    {preset} km
                  </button>
                );
              })}
            </div>

            <div className="flex-1 flex items-center gap-3 min-w-0">
              <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                {MIN_RADIUS_KM} km
              </span>
              <input
                type="range"
                min={MIN_RADIUS_KM}
                max={MAX_RADIUS_KM}
                step={5}
                value={radiusKm}
                onChange={(e) => onChangeRadius(Number(e.target.value))}
                aria-label="Maksimalna udaljenost u kilometrima"
                aria-valuetext={`${radiusKm} kilometara`}
                className="flex-1 h-1.5 accent-[#1D4ED8] dark:accent-[#3B82F6] bg-[#E5E7EB] dark:bg-[#263244] rounded-full cursor-pointer"
              />
              <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap">
                {MAX_RADIUS_KM} km
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
