import { useState, useEffect } from 'react';
import {
  Check,
  CheckCircle2,
  Mail,
  MapPin,
  Ticket,
  X,
} from 'lucide-react';
import {
  createBooking,
  fetchShowtimeSeats,
  type MovieWithShowtimes,
} from '../lib/api.ts';
import type { Booking, SeatInfo, Showtime, User } from '../types/movie.ts';

interface SeatBookingModalProps {
  movie: MovieWithShowtimes | null;
  initialShowtime?: Showtime;
  user: User | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onBookingCompleted: (booking: Booking) => void;
  onGoToMyTickets: () => void;
}

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;

export function SeatBookingModal({
  movie,
  initialShowtime,
  user,
  onClose,
  onRequireAuth,
  onBookingCompleted,
  onGoToMyTickets,
}: SeatBookingModalProps) {
  const [selectedShowtimeId, setSelectedShowtimeId] = useState<string>('');
  const [seats, setSeats] = useState<SeatInfo[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatError, setSeatError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [showEmailPreview, setShowEmailPreview] = useState(true);

  useEffect(() => {
    if (!movie) return;
    const defaultShowtime = initialShowtime || movie.showtimes[0];
    setSelectedShowtimeId(defaultShowtime ? defaultShowtime.id : '');
    setSelectedSeatIds([]);
    setConfirmedBooking(null);
    setSeatError(null);
  }, [movie, initialShowtime]);

  useEffect(() => {
    if (!movie || !selectedShowtimeId || confirmedBooking) return;
    let cancelled = false;
    setLoadingSeats(true);
    setSeatError(null);

    fetchShowtimeSeats(selectedShowtimeId)
      .then((res) => {
        if (!cancelled) {
          setSeats(res.seats);
          // Prune any selected seats that became occupied
          const occupiedSet = new Set(
            res.seats.filter((s) => s.occupied).map((s) => s.id)
          );
          setSelectedSeatIds((prev) => prev.filter((id) => !occupiedSet.has(id)));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSeatError(
            err instanceof Error ? err.message : 'Unable to load seat map.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSeats(false);
      });

    return () => {
      cancelled = true;
    };
  }, [movie, selectedShowtimeId, confirmedBooking]);

  useEffect(() => {
    if (!movie) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [movie, onClose]);

  if (!movie) return null;

  const activeShowtime = movie.showtimes.find((s) => s.id === selectedShowtimeId);
  const selectedSeatObjects = seats.filter((s) => selectedSeatIds.includes(s.id));
  const ticketSubtotal = selectedSeatObjects.reduce((sum, s) => sum + s.price, 0);
  const convenienceFee = selectedSeatObjects.length * 1.5;
  const totalAmount = ticketSubtotal + convenienceFee;
  const availableCount = seats.filter((s) => !s.occupied).length;

  function toggleSeat(seat: SeatInfo) {
    if (seat.occupied) return;
    setSeatError(null);
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= 8) {
        setSeatError('You can reserve up to 8 seats per booking.');
        return prev;
      }
      return [...prev, seat.id];
    });
  }

  async function handleConfirmBooking() {
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!activeShowtime || selectedSeatIds.length === 0) return;

    setSubmitting(true);
    setSeatError(null);
    try {
      const booking = await createBooking({
        showtimeId: activeShowtime.id,
        seats: selectedSeatIds,
      });
      setConfirmedBooking(booking);
      onBookingCompleted(booking);
    } catch (err) {
      setSeatError(err instanceof Error ? err.message : 'Booking failed.');
      // Refresh seat map in case of conflict
      fetchShowtimeSeats(activeShowtime.id)
        .then((res) => setSeats(res.seats))
        .catch(() => {});
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
    >
      <div className="w-full max-w-5xl bg-[#141821] border border-white/15 rounded-xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
              <span>{movie.genre}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{movie.runtimeMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span>{movie.rating}</span>
              <span aria-hidden="true">·</span>
              <span>Directed by {movie.director}</span>
            </div>
            <h2 id="booking-modal-title" className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              {movie.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close seat selection"
            className="p-2 text-[#9CA3AF] hover:text-white rounded-lg hover:bg-white/5 transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Confirmed State */}
        {confirmedBooking ? (
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div className="flex items-start gap-3.5">
                <CheckCircle2
                  className="w-7 h-7 text-emerald-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-medium text-emerald-400 uppercase tracking-wider">
                    Booking Confirmed
                  </p>
                  <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                    Your seats are reserved
                  </h3>
                  <p className="text-sm text-[#9CA3AF] mt-1">
                    Confirmation code{' '}
                    <span className="font-mono font-semibold text-white">
                      {confirmedBooking.bookingCode}
                    </span>{' '}
                    has been emailed to{' '}
                    <span className="text-white">{confirmedBooking.userEmail}</span>.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToMyTickets();
                  }}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap"
                >
                  Open My Tickets
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Digital Pass Card */}
              <div className="p-6 bg-[#0B0D12] border border-white/10 rounded-xl space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Ticket className="w-4 h-4 text-[#C81E3A]" aria-hidden="true" />
                    <span>Digital Cinema Pass</span>
                  </div>
                  <span className="font-mono text-sm font-semibold text-white">
                    {confirmedBooking.bookingCode}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Film</p>
                    <p className="font-medium text-white mt-0.5">
                      {confirmedBooking.movieTitle}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Format</p>
                    <p className="font-medium text-white mt-0.5">
                      {confirmedBooking.format}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Cinema</p>
                    <p className="font-medium text-white mt-0.5">
                      {confirmedBooking.theaterName} ({confirmedBooking.city})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Showtime</p>
                    <p className="font-medium text-white mt-0.5 tabular-nums">
                      {confirmedBooking.dateLabel} · {confirmedBooking.time}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Reserved Seats</p>
                    <p className="font-mono font-semibold text-white mt-0.5">
                      {confirmedBooking.seats.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9CA3AF]">Total Paid</p>
                    <p className="font-semibold text-white mt-0.5 tabular-nums">
                      ${confirmedBooking.totalAmount.toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Crisp SVG Barcode */}
                <div className="pt-4 border-t border-white/10 flex flex-col items-center">
                  <svg
                    viewBox="0 0 240 44"
                    className="w-full max-w-[240px] h-11 text-white"
                    role="img"
                    aria-label={`Ticket barcode for ${confirmedBooking.bookingCode}`}
                  >
                    {[4, 10, 14, 22, 26, 33, 40, 44, 52, 58, 66, 70, 78, 84, 92, 96, 104, 112, 118, 126, 132, 140, 148, 152, 160, 168, 174, 182, 188, 196, 204, 210, 218, 226, 232].map(
                      (x, i) => (
                        <rect
                          key={x}
                          x={x}
                          y={2}
                          width={i % 3 === 0 ? 3.5 : 1.8}
                          height={40}
                          fill="currentColor"
                          opacity={i % 2 === 0 ? 0.92 : 0.65}
                        />
                      )
                    )}
                  </svg>
                  <p className="font-mono text-[11px] text-[#9CA3AF] mt-1.5">
                    {confirmedBooking.bookingCode} · SCAN AT AUDITORIUM ENTRY
                  </p>
                </div>
              </div>

              {/* Email Confirmation Receipt */}
              <div className="p-6 bg-[#0B0D12] border border-white/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Mail className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                    <span>Email Confirmation Dispatched</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowEmailPreview((p) => !p)}
                    className="text-xs text-[#9CA3AF] hover:text-white underline"
                  >
                    {showEmailPreview ? 'Hide preview' : 'Show preview'}
                  </button>
                </div>

                {showEmailPreview && (
                  <div className="space-y-3 text-xs">
                    <div className="space-y-1 pb-3 border-b border-white/10 text-[#9CA3AF]">
                      <p>
                        <span className="text-[#6B7280]">To:</span>{' '}
                        <span className="text-white">{confirmedBooking.emailConfirmation.to}</span>
                      </p>
                      <p>
                        <span className="text-[#6B7280]">Subject:</span>{' '}
                        <span className="text-white">
                          {confirmedBooking.emailConfirmation.subject}
                        </span>
                      </p>
                      <p>
                        <span className="text-[#6B7280]">Delivery:</span>{' '}
                        <span>{confirmedBooking.emailConfirmation.channel}</span>
                      </p>
                    </div>

                    <div className="space-y-1.5 text-[#D1D5DB] leading-relaxed">
                      {confirmedBooking.emailConfirmation.summaryLines.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Active Seat Selection Flow */
          <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 overflow-y-auto">
            {/* Left 8 Columns: Showtime Switcher + Auditorium Seat Map */}
            <div className="lg:col-span-8 p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-white/10">
              {/* Showtime Picker */}
              <div>
                <p className="text-xs font-medium text-[#9CA3AF] mb-2.5">
                  1. Select Cinema &amp; Showtime
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {movie.showtimes.map((st) => {
                    const isSelected = st.id === selectedShowtimeId;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setSelectedShowtimeId(st.id);
                          setSelectedSeatIds([]);
                        }}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          isSelected
                            ? 'bg-[#C81E3A]/15 border-[#C81E3A] text-white'
                            : 'bg-[#0B0D12] border-white/10 text-[#D1D5DB] hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-sm">
                            {st.dateLabel} · <span className="tabular-nums">{st.time}</span>
                          </span>
                          <span className="text-xs text-[#9CA3AF]">{st.format}</span>
                        </div>
                        <p className="text-xs text-[#9CA3AF] mt-1 flex items-center gap-1.5 truncate">
                          <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>
                            {st.theaterName}, {st.city}
                          </span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Seat Map */}
              <div>
                <div className="flex items-center justify-between gap-4 mb-4">
                  <p className="text-xs font-medium text-[#9CA3AF]">
                    2. Choose Seats ({availableCount} of 80 available)
                  </p>
                  {selectedSeatIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedSeatIds([])}
                      className="text-xs text-[#9CA3AF] hover:text-white underline"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                {/* Screen Indicator */}
                <div className="mb-6 text-center">
                  <div className="mx-auto w-4/5 h-2 rounded-full bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                  <p className="text-[11px] tracking-[0.2em] uppercase text-[#9CA3AF] mt-2">
                    Auditorium Screen
                  </p>
                </div>

                {loadingSeats ? (
                  <div className="py-16 text-center text-sm text-[#9CA3AF]">
                    Loading live auditorium seats...
                  </div>
                ) : (
                  <div className="overflow-x-auto pb-2">
                    <div className="min-w-[460px] space-y-2 mx-auto max-w-lg">
                      {ROWS.map((row) => {
                        const rowSeats = seats.filter((s) => s.row === row);
                        const tierLabel =
                          row === 'A'
                            ? 'Standard'
                            : row === 'C'
                            ? 'Prime'
                            : row === 'G'
                            ? 'VIP Recliner'
                            : null;

                        return (
                          <div key={row}>
                            {tierLabel && (
                              <p className="text-[11px] text-[#9CA3AF] mb-1.5 mt-3 pl-7">
                                {tierLabel} · $
                                {rowSeats[0]?.price ?? movie.basePrice}
                              </p>
                            )}
                            <div className="flex items-center gap-2">
                              <span className="w-5 text-xs font-mono text-[#9CA3AF] text-right shrink-0">
                                {row}
                              </span>
                              <div className="flex-1 grid grid-cols-10 gap-1.5">
                                {rowSeats.map((seat) => {
                                  const isPicked = selectedSeatIds.includes(seat.id);
                                  const addAisleGap = seat.number === 6 ? 'ml-2' : '';

                                  return (
                                    <button
                                      key={seat.id}
                                      type="button"
                                      disabled={seat.occupied}
                                      aria-disabled={seat.occupied}
                                      aria-pressed={isPicked}
                                      aria-label={`Seat ${seat.id}, ${seat.tier}, $${seat.price}, ${
                                        seat.occupied
                                          ? 'Occupied'
                                          : isPicked
                                          ? 'Selected'
                                          : 'Available'
                                      }`}
                                      onClick={() => toggleSeat(seat)}
                                      className={`h-8 rounded text-[11px] font-mono flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] ${addAisleGap} ${
                                        seat.occupied
                                          ? 'bg-[#1F2430] text-[#4B5563] border border-white/5 cursor-not-allowed'
                                          : isPicked
                                          ? 'bg-[#C81E3A] text-white border border-[#F43F5E] font-semibold'
                                          : 'bg-[#0B0D12] text-[#D1D5DB] border border-white/20 hover:border-white/60 hover:bg-white/5'
                                      }`}
                                    >
                                      {seat.occupied ? (
                                        <X className="w-3 h-3" aria-hidden="true" />
                                      ) : isPicked ? (
                                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                      ) : (
                                        seat.number
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Accessible Legend (Icon + Text + Color) */}
                <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 text-xs text-[#D1D5DB]">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#0B0D12] border border-white/25 inline-flex items-center justify-center text-[10px] font-mono">
                      1
                    </span>
                    <span>Available</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#C81E3A] border border-[#F43F5E] inline-flex items-center justify-center text-white">
                      <Check className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span>Selected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-[#1F2430] border border-white/5 inline-flex items-center justify-center text-[#6B7280]">
                      <X className="w-3 h-3" aria-hidden="true" />
                    </span>
                    <span>Booked</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 4 Columns: Contiguous Summary & Checkout */}
            <div className="lg:col-span-4 p-6 bg-[#0E1117] flex flex-col justify-between gap-6">
              <div className="space-y-5">
                <h3 className="font-display text-lg font-semibold text-white">
                  Booking Summary
                </h3>

                {activeShowtime && (
                  <div className="space-y-2 text-sm pb-4 border-b border-white/10">
                    <p className="font-medium text-white">{activeShowtime.theaterName}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {activeShowtime.city} · {activeShowtime.dateLabel} at{' '}
                      <span className="tabular-nums">{activeShowtime.time}</span>
                    </p>
                    <p className="text-xs text-[#9CA3AF]">{activeShowtime.format}</p>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                    <span>Selected Seats</span>
                    <span className="tabular-nums">{selectedSeatIds.length} / 8 max</span>
                  </div>
                  {selectedSeatObjects.length === 0 ? (
                    <p className="text-sm text-[#6B7280]">
                      Click any available seat on the map to begin.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedSeatObjects.map((seat) => (
                        <div
                          key={seat.id}
                          className="flex items-center justify-between text-sm text-[#E5E7EB]"
                        >
                          <span className="font-mono">
                            {seat.id}{' '}
                            <span className="font-sans text-xs text-[#9CA3AF]">
                              ({seat.tier})
                            </span>
                          </span>
                          <span className="tabular-nums">${seat.price.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10 space-y-2 text-sm">
                  <div className="flex items-center justify-between text-[#9CA3AF]">
                    <span>Tickets Subtotal</span>
                    <span className="tabular-nums">${ticketSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#9CA3AF]">
                    <span>Booking Fee</span>
                    <span className="tabular-nums">${convenienceFee.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-base font-semibold text-white pt-2 border-t border-white/10">
                    <span>Total</span>
                    <span className="tabular-nums">${totalAmount.toFixed(2)}</span>
                  </div>
                </div>

                {seatError && (
                  <div className="p-3 text-xs text-red-200 bg-red-950/50 border border-red-500/30 rounded-lg">
                    {seatError}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {user ? (
                  <>
                    <p className="text-xs text-[#9CA3AF]">
                      Confirmation pass will be sent to{' '}
                      <span className="text-white">{user.email}</span>
                    </p>
                    <button
                      type="button"
                      disabled={selectedSeatIds.length === 0 || submitting}
                      onClick={handleConfirmBooking}
                      className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors"
                    >
                      {submitting
                        ? 'Confirming Reservation...'
                        : selectedSeatIds.length === 0
                        ? 'Select Seats to Continue'
                        : `Confirm & Pay $${totalAmount.toFixed(2)}`}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors"
                  >
                    Sign In to Book Tickets
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
