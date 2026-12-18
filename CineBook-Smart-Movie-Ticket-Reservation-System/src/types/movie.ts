export interface User {
  id: string;
  name: string;
  email: string;
  city: string;
  createdAt: string;
}

export interface Movie {
  id: string;
  title: string;
  director: string;
  genre: string;
  secondaryGenre?: string;
  runtimeMinutes: number;
  rating: string;
  language: string;
  releaseYear: number;
  synopsis: string;
  cast: string[];
  posterUrl: string;
  basePrice: number;
  featured?: boolean;
}

export interface Theater {
  id: string;
  name: string;
  city: string;
  address: string;
  screens: number;
  formats: string[];
  amenities: string[];
}

export interface Showtime {
  id: string;
  movieId: string;
  theaterId: string;
  city: string;
  theaterName: string;
  dateLabel: string;
  time: string;
  format: 'Standard 4K' | 'IMAX Laser' | 'Dolby Atmos';
  priceMultiplier: number;
  totalSeats: number;
  availableSeats?: number;
}

export interface SeatInfo {
  id: string;
  row: string;
  number: number;
  tier: 'Standard' | 'Prime' | 'VIP Recliner';
  price: number;
  occupied: boolean;
}

export interface EmailConfirmation {
  messageId: string;
  to: string;
  subject: string;
  sentAt: string;
  channel: string;
  summaryLines: string[];
}

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  userName: string;
  userEmail: string;
  movieId: string;
  movieTitle: string;
  posterUrl: string;
  showtimeId: string;
  theaterName: string;
  city: string;
  dateLabel: string;
  time: string;
  format: string;
  seats: string[];
  ticketSubtotal: number;
  convenienceFee: number;
  totalAmount: number;
  status: 'Confirmed' | 'Cancelled';
  createdAt: string;
  emailConfirmation: EmailConfirmation;
}
