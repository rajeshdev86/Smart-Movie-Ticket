import type { Booking, Movie, SeatInfo, Showtime, Theater, User } from '../types/movie.ts';

const TOKEN_KEY = 'mm_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage restriction
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

export interface MovieWithShowtimes extends Movie {
  showtimes: Showtime[];
}

export interface TheaterWithCount extends Theater {
  activeScreenings: number;
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  city: string;
}): Promise<{ token: string; user: User }> {
  const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setStoredToken(res.token);
  return res;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ token: string; user: User }> {
  const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  setStoredToken(res.token);
  return res;
}

export async function fetchCurrentUser(): Promise<User | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await apiFetch<{ user: User }>('/api/auth/me');
    return res.user;
  } catch {
    setStoredToken(null);
    return null;
  }
}

export async function fetchMovies(filters: {
  location?: string;
  genre?: string;
  q?: string;
}): Promise<MovieWithShowtimes[]> {
  const params = new URLSearchParams();
  if (filters.location && filters.location !== 'All') {
    params.set('location', filters.location);
  }
  if (filters.genre && filters.genre !== 'All') {
    params.set('genre', filters.genre);
  }
  if (filters.q && filters.q.trim()) {
    params.set('q', filters.q.trim());
  }
  const queryString = params.toString();
  const res = await apiFetch<{ movies: MovieWithShowtimes[] }>(
    `/api/movies${queryString ? `?${queryString}` : ''}`
  );
  return res.movies;
}

export async function fetchTheaters(): Promise<TheaterWithCount[]> {
  const res = await apiFetch<{ theaters: TheaterWithCount[] }>('/api/theaters');
  return res.theaters;
}

export async function fetchShowtimeSeats(
  showtimeId: string
): Promise<{ showtime: Showtime; seats: SeatInfo[] }> {
  return apiFetch<{ showtime: Showtime; seats: SeatInfo[] }>(
    `/api/showtimes/${encodeURIComponent(showtimeId)}/seats`
  );
}

export async function createBooking(input: {
  showtimeId: string;
  seats: string[];
}): Promise<Booking> {
  const res = await apiFetch<{ booking: Booking }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.booking;
}

export async function fetchMyBookings(): Promise<Booking[]> {
  const res = await apiFetch<{ bookings: Booking[] }>('/api/bookings');
  return res.bookings;
}

export async function cancelBooking(bookingId: string): Promise<Booking> {
  const res = await apiFetch<{ booking: Booking }>(
    `/api/bookings/${encodeURIComponent(bookingId)}`,
    { method: 'DELETE' }
  );
  return res.booking;
}
