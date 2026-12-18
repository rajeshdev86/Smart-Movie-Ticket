import { useState } from 'react';
import { ArrowRight, Film, MapPin } from 'lucide-react';
import type { MovieWithShowtimes } from '../lib/api.ts';

interface HeroSpotlightProps {
  featuredMovie: MovieWithShowtimes | undefined;
  onSelectMovie: (movie: MovieWithShowtimes) => void;
  onJumpToCatalog: () => void;
}

export function HeroSpotlight({
  featuredMovie,
  onSelectMovie,
  onJumpToCatalog,
}: HeroSpotlightProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="border-b border-white/10 bg-[#0B0D12]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Narrative Column */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wider uppercase text-[#9CA3AF]">
                Now Playing Across Five Cities
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-white leading-[1.08] [text-wrap:balance] max-w-2xl">
                Reserve your cinema seat before the curtain rises.
              </h1>
              <p className="text-base sm:text-lg text-[#9CA3AF] leading-relaxed max-w-xl">
                Discover curated screenings by city and genre, inspect real-time auditorium
                seat availability, and receive instant confirmation passes straight to your inbox.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {featuredMovie && (
                <button
                  type="button"
                  onClick={() => onSelectMovie(featuredMovie)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D12]"
                >
                  <span>Book {featuredMovie.title}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onJumpToCatalog}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#E5E7EB] bg-[#141821] hover:bg-[#1B202C] border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A]"
              >
                <span>Explore All Showtimes</span>
              </button>
            </div>
          </div>

          {/* Right Featured Film Showcase */}
          {featuredMovie && (
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() => onSelectMovie(featuredMovie)}
                className="group relative w-full h-full min-h-[340px] max-h-[430px] overflow-hidden rounded-xl bg-[#141821] border border-white/10 text-left block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A]"
              >
                {!imgError ? (
                  <img
                    src={featuredMovie.posterUrl}
                    alt={`${featuredMovie.title} theatrical poster`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#1B202C] to-[#0B0D12] p-8 text-center">
                    <Film className="w-10 h-10 text-[#C81E3A] mb-3" aria-hidden="true" />
                    <span className="font-display text-2xl font-bold text-white">
                      {featuredMovie.title}
                    </span>
                  </div>
                )}

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/35 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-[#D1D5DB]">
                      <span>Featured Screening</span>
                      <span aria-hidden="true">·</span>
                      <span>{featuredMovie.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{featuredMovie.runtimeMinutes} min</span>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {featuredMovie.title}
                    </h2>
                    <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C81E3A]" aria-hidden="true" />
                      <span>
                        {featuredMovie.showtimes.length} live showtimes · From $
                        {featuredMovie.basePrice}
                      </span>
                    </p>
                  </div>
                  <span className="px-3.5 py-2 text-xs font-semibold text-white bg-[#C81E3A] group-hover:bg-[#A61730] rounded-md transition-colors whitespace-nowrap shrink-0">
                    Select Seats
                  </span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Full-width 4-column cinema highlights strip */}
        <div className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-display text-2xl font-bold text-white tabular-nums">5 Cities</p>
            <p className="text-xs text-[#9CA3AF] mt-1">
              New York, San Francisco, Austin, Chicago, Seattle
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-white tabular-nums">80 Seats</p>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Interactive Standard, Prime, and VIP Recliner tiers
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-white">IMAX &amp; Dolby</p>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Dual-laser projection and 12-channel spatial audio
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-white">Instant Dispatch</p>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Digital barcode pass and email confirmation receipt
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
