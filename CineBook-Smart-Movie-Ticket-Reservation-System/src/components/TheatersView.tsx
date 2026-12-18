import { ArrowRight, MapPin } from 'lucide-react';
import type { TheaterWithCount } from '../lib/api.ts';

interface TheatersViewProps {
  theaters: TheaterWithCount[];
  onFilterByCity: (city: string) => void;
}

export function TheatersView({ theaters, onFilterByCity }: TheatersViewProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="pb-6 border-b border-white/10">
        <h1 className="font-display text-3xl font-bold text-white">Cinema Locations</h1>
        <p className="text-sm text-[#9CA3AF] mt-1.5">
          Five partner auditoriums equipped with IMAX Laser, Dolby Atmos, and reserved recliner seating.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {theaters.map((theater) => (
          <article
            key={theater.id}
            className="p-6 bg-[#141821] border border-white/10 rounded-xl flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
                <span className="flex items-center gap-1.5 text-white font-medium">
                  <MapPin className="w-3.5 h-3.5 text-[#C81E3A]" aria-hidden="true" />
                  {theater.city}
                </span>
                <span className="tabular-nums">{theater.screens} screens</span>
              </div>

              <h2 className="font-display text-xl font-bold text-white">{theater.name}</h2>
              <p className="text-xs text-[#9CA3AF]">{theater.address}</p>

              <div className="pt-3 border-t border-white/10 space-y-2 text-xs">
                <p className="text-[#D1D5DB]">
                  <span className="text-[#9CA3AF]">Formats:</span>{' '}
                  {theater.formats.join(' · ')}
                </p>
                <p className="text-[#D1D5DB]">
                  <span className="text-[#9CA3AF]">Amenities:</span>{' '}
                  {theater.amenities.join(' · ')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onFilterByCity(theater.city)}
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0B0D12] hover:bg-[#C81E3A] border border-white/10 hover:border-[#C81E3A] rounded-lg transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Browse {theater.city} Showtimes</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
