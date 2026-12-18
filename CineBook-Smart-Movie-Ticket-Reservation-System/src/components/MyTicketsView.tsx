import { useState } from 'react';
import { CheckCircle2, Mail, Ticket, XCircle } from 'lucide-react';
import { cancelBooking } from '../lib/api.ts';
import type { Booking, User } from '../types/movie.ts';

interface MyTicketsViewProps {
  user: User | null;
  bookings: Booking[];
  loading: boolean;
  onOpenAuth: () => void;
  onBrowseMovies: () => void;
  onBookingUpdated: (updated: Booking) => void;
}

export function MyTicketsView({
  user,
  bookings,
  loading,
  onOpenAuth,
  onBrowseMovies,
  onBookingUpdated,
}: MyTicketsViewProps) {
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <div className="p-10 bg-[#141821] border border-white/10 rounded-xl space-y-4">
          <Ticket className="w-9 h-9 text-[#C81E3A] mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-white">
            Sign in to view your cinema passes
          </h1>
          <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
            Access your confirmed movie tickets, reserved seats, and email confirmation receipts.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors"
          >
            Sign In or Register
          </button>
        </div>
      </section>
    );
  }

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    setError(null);
    try {
      const updated = await cancelBooking(bookingId);
      onBookingUpdated(updated);
      setConfirmCancelId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">My Tickets</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            Digital passes and email confirmations for {user.name} ({user.email})
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseMovies}
          className="px-4 py-2 text-sm font-medium text-white bg-[#141821] hover:bg-[#1B202C] border border-white/10 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Book Another Movie
        </button>
      </div>

      {error && (
        <div className="p-4 text-sm text-red-200 bg-red-950/50 border border-red-500/30 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#9CA3AF]">
          Loading your bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="py-16 px-6 text-center bg-[#141821] border border-white/10 rounded-xl space-y-3">
          <Ticket className="w-8 h-8 text-[#9CA3AF] mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-white">
            No bookings yet
          </h2>
          <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
            Browse Now Showing to choose a theater, pick your seats, and receive your first digital pass.
          </p>
          <button
            type="button"
            onClick={onBrowseMovies}
            className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors"
          >
            Browse Movies
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'Cancelled';
            const emailOpen = expandedEmailId === booking.id;
            const confirmingCancel = confirmCancelId === booking.id;

            return (
              <article
                key={booking.id}
                className="bg-[#141821] border border-white/10 rounded-xl overflow-hidden"
              >
                <div className="p-6 flex flex-col md:flex-row gap-6 justify-between">
                  <div className="flex gap-5">
                    <img
                      src={booking.posterUrl}
                      alt={`${booking.movieTitle} poster`}
                      referrerPolicy="no-referrer"
                      className="w-20 h-28 object-cover rounded-lg border border-white/10 shrink-0 hidden sm:block"
                    />
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isCancelled ? 'text-[#9CA3AF]' : 'text-emerald-400'
                          }`}
                        >
                          {isCancelled ? (
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          <span>{booking.status}</span>
                        </span>
                        <span aria-hidden="true" className="text-[#4B5563]">·</span>
                        <span className="font-mono text-white">{booking.bookingCode}</span>
                        <span aria-hidden="true" className="text-[#4B5563]">·</span>
                        <span className="text-[#9CA3AF]">{booking.format}</span>
                      </div>

                      <h2 className="font-display text-xl font-bold text-white">
                        {booking.movieTitle}
                      </h2>

                      <p className="text-sm text-[#D1D5DB]">
                        {booking.theaterName}, {booking.city} ·{' '}
                        <span className="tabular-nums">
                          {booking.dateLabel} at {booking.time}
                        </span>
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#9CA3AF] pt-1">
                        <span>
                          Seats:{' '}
                          <strong className="font-mono text-white">
                            {booking.seats.join(', ')}
                          </strong>
                        </span>
                        <span className="tabular-nums">
                          Total Paid:{' '}
                          <strong className="text-white">
                            ${booking.totalAmount.toFixed(2)}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-row md:flex-col items-start md:items-end justify-between gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedEmailId(emailOpen ? null : booking.id)
                      }
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#E5E7EB] bg-[#0B0D12] hover:bg-white/5 border border-white/10 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
                      <span>{emailOpen ? 'Hide Email Receipt' : 'View Email Receipt'}</span>
                    </button>

                    {!isCancelled && (
                      <div>
                        {confirmingCancel ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={cancellingId === booking.id}
                              onClick={() => handleCancel(booking.id)}
                              className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-600 rounded-md transition-colors whitespace-nowrap"
                            >
                              {cancellingId === booking.id ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(null)}
                              className="px-2.5 py-1.5 text-xs text-[#9CA3AF] hover:text-white"
                            >
                              Keep
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking.id)}
                            className="text-xs text-[#9CA3AF] hover:text-red-400 transition-colors"
                          >
                            Cancel Booking
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {emailOpen && (
                  <div className="px-6 py-4 bg-[#0B0D12] border-t border-white/10 text-xs space-y-2">
                    <p className="text-[#9CA3AF]">
                      <span className="text-[#6B7280]">To:</span>{' '}
                      <span className="text-white">{booking.emailConfirmation.to}</span>{' '}
                      · <span className="text-[#6B7280]">Subject:</span>{' '}
                      <span className="text-white">{booking.emailConfirmation.subject}</span>
                    </p>
                    <div className="space-y-1 text-[#D1D5DB] pt-1">
                      {booking.emailConfirmation.summaryLines.map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
