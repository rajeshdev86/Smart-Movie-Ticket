import { useState, useEffect, useCallback } from 'react';
import { Navbar, type ActiveTab } from './components/Navbar.tsx';
import { HeroSpotlight } from './components/HeroSpotlight.tsx';
import { MovieCatalog } from './components/MovieCatalog.tsx';
import { SeatBookingModal } from './components/SeatBookingModal.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { MyTicketsView } from './components/MyTicketsView.tsx';
import { TheatersView } from './components/TheatersView.tsx';
import { ArchitectureView } from './components/ArchitectureView.tsx';
import {
  fetchCurrentUser,
  fetchMovies,
  fetchMyBookings,
  fetchTheaters,
  setStoredToken,
  type MovieWithShowtimes,
  type TheaterWithCount,
} from './lib/api.ts';
import type { Booking, Showtime, User } from './types/movie.ts';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('movies');
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState('All');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [movies, setMovies] = useState<MovieWithShowtimes[]>([]);
  const [featuredMovie, setFeaturedMovie] = useState<MovieWithShowtimes | undefined>(
    undefined
  );
  const [moviesLoading, setMoviesLoading] = useState(true);
  const [moviesError, setMoviesError] = useState<string | null>(null);

  const [theaters, setTheaters] = useState<TheaterWithCount[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const [bookingTarget, setBookingTarget] = useState<{
    movie: MovieWithShowtimes;
    showtime?: Showtime;
  } | null>(null);

  // Restore session + load theaters & initial featured movie on boot
  useEffect(() => {
    fetchCurrentUser().then((u) => {
      if (u) setUser(u);
    });
    fetchTheaters()
      .then(setTheaters)
      .catch(() => {});
    fetchMovies({})
      .then((all) => {
        const feat = all.find((m) => m.featured) || all[0];
        setFeaturedMovie(feat);
      })
      .catch(() => {});
  }, []);

  const loadFilteredMovies = useCallback(async () => {
    setMoviesLoading(true);
    setMoviesError(null);
    try {
      const list = await fetchMovies({
        location: selectedLocation,
        genre: selectedGenre,
        q: searchQuery,
      });
      setMovies(list);
    } catch (err) {
      setMoviesError(
        err instanceof Error ? err.message : 'Unable to load screenings.'
      );
    } finally {
      setMoviesLoading(false);
    }
  }, [selectedLocation, selectedGenre, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadFilteredMovies();
    }, 120);
    return () => clearTimeout(timer);
  }, [loadFilteredMovies]);

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const list = await fetchMyBookings();
      setBookings(list);
    } catch {
      // Handled silently if session expired
    } finally {
      setBookingsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  function handleSignOut() {
    setStoredToken(null);
    setUser(null);
    setBookings([]);
  }

  function handleResetFilters() {
    setSelectedLocation('All');
    setSelectedGenre('All');
    setSearchQuery('');
  }

  function handleJumpToCatalog() {
    const el = document.getElementById('catalog-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleFilterByCityFromTheaters(city: string) {
    setSelectedLocation(city);
    setSelectedGenre('All');
    setActiveTab('movies');
    setTimeout(() => {
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }

  function handleBookingCompleted(newBooking: Booking) {
    setBookings((prev) => [newBooking, ...prev]);
    loadFilteredMovies();
  }

  function handleBookingUpdated(updated: Booking) {
    setBookings((prev) =>
      prev.map((b) => (b.id === updated.id ? updated : b))
    );
    loadFilteredMovies();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F4F4F6]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {activeTab === 'movies' && (
          <>
            <HeroSpotlight
              featuredMovie={featuredMovie}
              onSelectMovie={(movie) => setBookingTarget({ movie })}
              onJumpToCatalog={handleJumpToCatalog}
            />
            <MovieCatalog
              movies={movies}
              loading={moviesLoading}
              error={moviesError}
              selectedLocation={selectedLocation}
              selectedGenre={selectedGenre}
              searchQuery={searchQuery}
              onLocationChange={setSelectedLocation}
              onGenreChange={setSelectedGenre}
              onSearchChange={setSearchQuery}
              onSelectMovie={(movie, showtime) =>
                setBookingTarget({ movie, showtime })
              }
              onResetFilters={handleResetFilters}
            />
          </>
        )}

        {activeTab === 'theaters' && (
          <TheatersView
            theaters={theaters}
            onFilterByCity={handleFilterByCityFromTheaters}
          />
        )}

        {activeTab === 'tickets' && (
          <MyTicketsView
            user={user}
            bookings={bookings}
            loading={bookingsLoading}
            onOpenAuth={() => setAuthModalOpen(true)}
            onBrowseMovies={() => setActiveTab('movies')}
            onBookingUpdated={handleBookingUpdated}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureView />}
      </main>

      <footer className="border-t border-white/10 bg-[#0B0D12] py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9CA3AF]">
          <p>© {new Date().getFullYear()} Movie Magic. Cloud Cinema Ticketing.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setActiveTab('movies')}
              className="hover:text-white transition-colors"
            >
              Now Showing
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('theaters')}
              className="hover:text-white transition-colors"
            >
              Theaters
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tickets')}
              className="hover:text-white transition-colors"
            >
              My Tickets
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('architecture')}
              className="hover:text-white transition-colors"
            >
              Cloud Architecture
            </button>
          </div>
        </div>
      </footer>

      <SeatBookingModal
        movie={bookingTarget?.movie ?? null}
        initialShowtime={bookingTarget?.showtime}
        user={user}
        onClose={() => setBookingTarget(null)}
        onRequireAuth={() => setAuthModalOpen(true)}
        onBookingCompleted={handleBookingCompleted}
        onGoToMyTickets={() => setActiveTab('tickets')}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(signedInUser) => setUser(signedInUser)}
      />
    </div>
  );
}
