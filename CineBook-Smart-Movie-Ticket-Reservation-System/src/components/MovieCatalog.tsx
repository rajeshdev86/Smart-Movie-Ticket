import { useState } from 'react';
import { Film, MapPin, Search, X } from 'lucide-react';
import { CITIES, GENRES } from '../data/catalog.ts';
import type { MovieWithShowtimes } from '../lib/api.ts';
import type { Showtime } from '../types/movie.ts';

interface MovieCatalogProps {
  movies: MovieWithShowtimes[];
  loading: boolean;
  error: string | null;
  selectedLocation: string;
  selectedGenre: string;
  searchQuery: string;
  onLocationChange: (loc: string) => void;
  onGenreChange: (genre: string) => void;
  onSearchChange: (q: string) => void;
  onSelectMovie: (movie: MovieWithShowtimes, showtime?: Showtime) => void;
  onResetFilters: () => void;
}

function MoviePosterImage({
  posterUrl,
  title,
  genre,
}: {
  posterUrl: string;
  title: string;
  genre: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#1B202C] to-[#11141C] p-6 text-center">
        <Film className="w-8 h-8 text-[#9CA3AF] mb-3" aria-hidden="true" />
        <p className="font-display text-lg font-semibold text-white">{title}</p>
        <p className="text-xs text-[#9CA3AF] mt-1">{genre}</p>
      </div>
    );
  }

  return (
    <img
      src={posterUrl}
      alt={`${title} movie poster`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
    />
  );
}

export function MovieCatalog({
  movies,
  loading,
  error,
  selectedLocation,
  selectedGenre,
  searchQuery,
  onLocationChange,
  onGenreChange,
  onSearchChange,
  onSelectMovie,
  onResetFilters,
}: MovieCatalogProps) {
  return (
    <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      {/* Section Header + Search & Location Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Now Showing
          </h2>
          <p className="text-sm text-[#9CA3AF] mt-1.5">
            Filter screenings by city, genre, or title to inspect live seat availability.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* City / Location Selector */}
          <div className="relative">
            <MapPin
              className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by theater location"
              value={selectedLocation}
              onChange={(e) => onLocationChange(e.target.value)}
              className="w-full sm:w-48 pl-10 pr-8 py-2.5 text-sm bg-[#141821] text-white border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C81E3A] appearance-none cursor-pointer"
            >
              <option value="All">All Locations</option>
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search movies by title, director, or cast"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title or director..."
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#141821] text-white placeholder-[#6B7280] border border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C81E3A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9CA3AF] hover:text-white"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Genre Segmented Filter Row */}
      <div className="py-5 flex items-center justify-between gap-4 overflow-x-auto">
        <div
          role="group"
          aria-label="Filter movies by genre"
          className="inline-flex items-center gap-1 p-1 bg-[#141821] border border-white/10 rounded-lg"
        >
          {['All', ...GENRES].map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => onGenreChange(genre)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#C81E3A] text-white'
                    : 'text-[#9CA3AF] hover:text-white hover:bg-white/5'
                }`}
              >
                {genre === 'All' ? 'All Genres' : genre}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#9CA3AF] whitespace-nowrap shrink-0 tabular-nums">
          {movies.length} {movies.length === 1 ? 'film' : 'films'} available
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="my-8 p-6 bg-[#141821] border border-red-500/30 rounded-xl flex items-center justify-between gap-4">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-medium text-white bg-white/10 hover:bg-white/15 rounded-lg whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="space-y-4 animate-pulse">
              <div className="aspect-[3/4] rounded-xl bg-[#141821]" />
              <div className="h-4 w-1/2 bg-[#141821] rounded" />
              <div className="h-6 w-3/4 bg-[#141821] rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && movies.length === 0 && (
        <div className="my-12 py-16 px-6 text-center bg-[#141821] border border-white/10 rounded-xl">
          <Film className="w-8 h-8 text-[#9CA3AF] mx-auto mb-3" aria-hidden="true" />
          <h3 className="font-display text-lg font-semibold text-white">
            No matching screenings found
          </h3>
          <p className="text-sm text-[#9CA3AF] mt-1 max-w-md mx-auto">
            Try switching to another city, clearing your genre filter, or searching for a different title.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 px-5 py-2.5 text-sm font-medium text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* 3-Column Uniform Movie Grid */}
      {!loading && !error && movies.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-4">
          {movies.map((movie) => {
            const visibleShowtimes = movie.showtimes.slice(0, 3);
            return (
              <article
                key={movie.id}
                className="group flex flex-col bg-[#141821] border border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Uniform 3:4 Poster */}
                <button
                  type="button"
                  onClick={() => onSelectMovie(movie)}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-[#0E1117] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C81E3A]"
                >
                  <MoviePosterImage
                    posterUrl={movie.posterUrl}
                    title={movie.title}
                    genre={movie.genre}
                  />
                </button>

                {/* Card Body */}
                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    {/* Unboxed inline metadata with typographic separators */}
                    <div className="flex items-center justify-between gap-2 text-xs text-[#9CA3AF]">
                      <div className="flex items-center gap-1.5 truncate">
                        <span>{movie.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{movie.runtimeMinutes} min</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.rating}</span>
                      </div>
                      <span className="font-medium text-white tabular-nums shrink-0">
                        From ${movie.basePrice}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold text-white">
                      <button
                        type="button"
                        onClick={() => onSelectMovie(movie)}
                        className="text-left hover:text-[#F43F5E] transition-colors focus-visible:outline-none"
                      >
                        {movie.title}
                      </button>
                    </h3>

                    <p className="text-sm text-[#9CA3AF] line-clamp-2 leading-relaxed">
                      {movie.synopsis}
                    </p>
                  </div>

                  {/* Quick Showtime Picker & Primary Action */}
                  <div className="space-y-3 pt-4 border-t border-white/10">
                    <div className="flex flex-wrap gap-2">
                      {visibleShowtimes.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => onSelectMovie(movie, st)}
                          className="px-2.5 py-1.5 text-xs bg-[#0B0D12] hover:bg-white/10 border border-white/10 rounded-md text-[#E5E7EB] transition-colors tabular-nums whitespace-nowrap"
                          title={`${st.theaterName} (${st.city}) — ${st.availableSeats ?? st.totalSeats} seats left`}
                        >
                          {st.time} · {st.city === 'San Francisco' ? 'SF' : st.city}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectMovie(movie, visibleShowtimes[0])}
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap"
                    >
                      View Seats &amp; Book
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
