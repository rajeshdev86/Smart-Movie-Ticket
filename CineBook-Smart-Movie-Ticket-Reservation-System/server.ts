import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { MOVIES, SHOWTIMES, THEATERS } from './src/data/catalog.ts';
import type { Booking, SeatInfo, User } from './src/types/movie.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.join(__dirname, '.data');
const STORE_PATH = path.join(DATA_DIR, 'moviemagic-store.json');
const KEY_PATH = path.join(DATA_DIR, 'session.key');

const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
const SEATS_PER_ROW = 10;

interface StoredUser extends User {
  passwordHash: string;
}

interface StoreState {
  users: StoredUser[];
  bookings: Booking[];
  occupiedByShowtime: Record<string, string[]>;
}

interface AuthenticatedRequest extends Request {
  user?: User;
}

function loadOrCreateSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(KEY_PATH)) {
      const existing = fs.readFileSync(KEY_PATH, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(KEY_PATH, generated, 'utf8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const TOKEN_SECRET = loadOrCreateSecret();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, iat: Date.now() }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { uid: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.uid === 'string') return { uid: parsed.uid };
    return null;
  } catch {
    return null;
  }
}

function buildInitialOccupiedSeats(): Record<string, string[]> {
  const presets = [
    ['D4', 'D5', 'D6', 'E5', 'E6', 'F4', 'F5', 'G7', 'G8'],
    ['C5', 'C6', 'D4', 'D5', 'E4', 'E5', 'E6', 'F6', 'F7', 'H5', 'H6'],
    ['B4', 'B5', 'D5', 'D6', 'D7', 'E5', 'E6', 'G4', 'G5'],
    ['D3', 'D4', 'E4', 'E5', 'E6', 'E7', 'F5', 'F6'],
  ];
  const map: Record<string, string[]> = {};
  SHOWTIMES.forEach((st, idx) => {
    map[st.id] = [...presets[idx % presets.length]];
  });
  return map;
}

function createSeedState(): StoreState {
  const demoUser: StoredUser = {
    id: 'usr-demo-001',
    name: 'Alex Rivera',
    email: 'alex.rivera@moviemagic.example',
    city: 'New York',
    createdAt: '2026-12-01T18:00:00.000Z',
    passwordHash: hashPassword('cinema2026'),
  };

  return {
    users: [demoUser],
    bookings: [],
    occupiedByShowtime: buildInitialOccupiedSeats(),
  };
}

function loadStore(): StoreState {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.bookings)) {
        // Ensure any newly added showtimes exist in occupiedByShowtime
        const defaults = buildInitialOccupiedSeats();
        for (const st of SHOWTIMES) {
          if (!Array.isArray(parsed.occupiedByShowtime[st.id])) {
            parsed.occupiedByShowtime[st.id] = defaults[st.id] || [];
          }
        }
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh store
  }
  const initial = createSeedState();
  persistStore(initial);
  return initial;
}

function persistStore(state: StoreState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore read-only filesystem errors in ephemeral environments
  }
}

const store: StoreState = loadStore();

function sanitizeUser(u: StoredUser): User {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    city: u.city,
    createdAt: u.createdAt,
  };
}

function isValidSeatId(seatId: string): boolean {
  return /^[A-H](10|[1-9])$/.test(seatId);
}

function getSeatTierAndPrice(
  row: string,
  basePrice: number,
  multiplier: number
): { tier: SeatInfo['tier']; price: number } {
  const scaled = basePrice * multiplier;
  if (row === 'A' || row === 'B') {
    return { tier: 'Standard', price: Math.round(scaled) };
  }
  if (row === 'G' || row === 'H') {
    return { tier: 'VIP Recliner', price: Math.round(scaled + 6) };
  }
  return { tier: 'Prime', price: Math.round(scaled + 3) };
}

function buildSeatMap(showtimeId: string): SeatInfo[] | null {
  const showtime = SHOWTIMES.find((s) => s.id === showtimeId);
  if (!showtime) return null;
  const movie = MOVIES.find((m) => m.id === showtime.movieId);
  if (!movie) return null;

  const occupiedSet = new Set(store.occupiedByShowtime[showtimeId] || []);
  const seats: SeatInfo[] = [];

  for (const row of ROWS) {
    for (let num = 1; num <= SEATS_PER_ROW; num += 1) {
      const id = `${row}${num}`;
      const { tier, price } = getSeatTierAndPrice(
        row,
        movie.basePrice,
        showtime.priceMultiplier
      );
      seats.push({
        id,
        row,
        number: num,
        tier,
        price,
        occupied: occupiedSet.has(id),
      });
    }
  }
  return seats;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  const user = store.users.find((u) => u.id === decoded.uid);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please sign in again.' });
    return;
  }
  req.user = sanitizeUser(user);
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'movie-magic-api' });
  });

  // Register
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    const city =
      typeof req.body?.city === 'string' && req.body.city.trim()
        ? req.body.city.trim()
        : 'New York';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const exists = store.users.some((u) => u.email === email);
    if (exists) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      city,
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password),
    };

    store.users.push(newUser);
    persistStore(store);

    const token = signToken(newUser.id);
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  // Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email =
      typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : '';
    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';

    const found = store.users.find((u) => u.email === email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken(found.id);
    res.json({ token, user: sanitizeUser(found) });
  });

  // Current user
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.user });
  });

  // Search movies by location, genre, and title
  app.get('/api/movies', (req: Request, res: Response) => {
    const location =
      typeof req.query.location === 'string' ? req.query.location.trim() : '';
    const genre =
      typeof req.query.genre === 'string' ? req.query.genre.trim() : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';

    const enriched = MOVIES.map((movie) => {
      const movieShowtimes = SHOWTIMES.filter((st) => {
        if (st.movieId !== movie.id) return false;
        if (location && location !== 'All' && st.city !== location) return false;
        return true;
      }).map((st) => {
        const occupiedCount = (store.occupiedByShowtime[st.id] || []).length;
        return {
          ...st,
          availableSeats: Math.max(0, st.totalSeats - occupiedCount),
        };
      });

      return {
        ...movie,
        showtimes: movieShowtimes,
      };
    }).filter((movie) => {
      if (
        genre &&
        genre !== 'All' &&
        movie.genre !== genre &&
        movie.secondaryGenre !== genre
      ) {
        return false;
      }
      if (location && location !== 'All' && movie.showtimes.length === 0) {
        return false;
      }
      if (q) {
        const hay = `${movie.title} ${movie.director} ${movie.genre} ${movie.cast.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.json({ movies: enriched });
  });

  // Theaters directory
  app.get('/api/theaters', (_req: Request, res: Response) => {
    const theaters = THEATERS.map((theater) => {
      const activeScreenings = SHOWTIMES.filter(
        (st) => st.theaterId === theater.id
      ).length;
      return { ...theater, activeScreenings };
    });
    res.json({ theaters });
  });

  // Live seat availability for a showtime
  app.get('/api/showtimes/:showtimeId/seats', (req: Request, res: Response) => {
    const showtimeId = String(req.params.showtimeId || '');
    const showtime = SHOWTIMES.find((s) => s.id === showtimeId);
    const seats = buildSeatMap(showtimeId);

    if (!showtime || !seats) {
      res.status(404).json({ error: 'Showtime not found.' });
      return;
    }

    const availableCount = seats.filter((s) => !s.occupied).length;
    res.json({
      showtime: {
        ...showtime,
        availableSeats: availableCount,
      },
      seats,
    });
  });

  // Create booking + confirmation email record
  app.post('/api/bookings', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const showtimeId =
      typeof req.body?.showtimeId === 'string' ? req.body.showtimeId.trim() : '';
    const requestedSeats: unknown[] = Array.isArray(req.body?.seats)
      ? req.body.seats
      : [];

    const uniqueSeats = Array.from(
      new Set(
        requestedSeats
          .filter((s): s is string => typeof s === 'string')
          .map((s) => s.trim().toUpperCase())
      )
    );

    if (uniqueSeats.length === 0 || uniqueSeats.length > 8) {
      res.status(400).json({ error: 'Select between 1 and 8 seats per booking.' });
      return;
    }
    if (!uniqueSeats.every(isValidSeatId)) {
      res.status(400).json({ error: 'Invalid seat selection.' });
      return;
    }

    const showtime = SHOWTIMES.find((s) => s.id === showtimeId);
    if (!showtime) {
      res.status(404).json({ error: 'Showtime not found.' });
      return;
    }
    const movie = MOVIES.find((m) => m.id === showtime.movieId);
    if (!movie) {
      res.status(404).json({ error: 'Movie not found.' });
      return;
    }

    const occupied = new Set(store.occupiedByShowtime[showtimeId] || []);
    const conflict = uniqueSeats.filter((s) => occupied.has(s));
    if (conflict.length > 0) {
      res.status(409).json({
        error: `Seats ${conflict.join(', ')} were just booked. Please select different seats.`,
        conflictSeats: conflict,
      });
      return;
    }

    // Reserve seats
    for (const seat of uniqueSeats) {
      occupied.add(seat);
    }
    store.occupiedByShowtime[showtimeId] = Array.from(occupied);

    // Calculate pricing
    let ticketSubtotal = 0;
    for (const seatId of uniqueSeats) {
      const row = seatId.charAt(0);
      const { price } = getSeatTierAndPrice(
        row,
        movie.basePrice,
        showtime.priceMultiplier
      );
      ticketSubtotal += price;
    }
    const convenienceFee = Number((uniqueSeats.length * 1.5).toFixed(2));
    const totalAmount = Number((ticketSubtotal + convenienceFee).toFixed(2));

    const bookingCode = `MM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();
    const messageId = `sns-${crypto.randomUUID().slice(0, 12)}`;

    const booking: Booking = {
      id: `bkg-${crypto.randomUUID().slice(0, 8)}`,
      bookingCode,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      movieId: movie.id,
      movieTitle: movie.title,
      posterUrl: movie.posterUrl,
      showtimeId: showtime.id,
      theaterName: showtime.theaterName,
      city: showtime.city,
      dateLabel: showtime.dateLabel,
      time: showtime.time,
      format: showtime.format,
      seats: uniqueSeats.sort(),
      ticketSubtotal,
      convenienceFee,
      totalAmount,
      status: 'Confirmed',
      createdAt,
      emailConfirmation: {
        messageId,
        to: user.email,
        subject: `Booking Confirmed: ${movie.title} (${bookingCode})`,
        sentAt: createdAt,
        channel: 'Movie Magic Notification Service (SNS Email Dispatch)',
        summaryLines: [
          `Hello ${user.name},`,
          `Your tickets for ${movie.title} are confirmed.`,
          `Confirmation Code: ${bookingCode}`,
          `Cinema: ${showtime.theaterName}, ${showtime.city}`,
          `Showtime: ${showtime.dateLabel} at ${showtime.time} (${showtime.format})`,
          `Seats: ${uniqueSeats.sort().join(', ')}`,
          `Total Paid: $${totalAmount.toFixed(2)}`,
        ],
      },
    };

    store.bookings.unshift(booking);
    persistStore(store);

    res.status(201).json({ booking });
  });

  // User bookings list
  app.get('/api/bookings', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const userBookings = store.bookings.filter((b) => b.userId === user.id);
    res.json({ bookings: userBookings });
  });

  // Cancel booking & release seats
  app.delete('/api/bookings/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const bookingId = String(req.params.id || '');
    const booking = store.bookings.find((b) => b.id === bookingId);

    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (booking.userId !== user.id) {
      res.status(403).json({ error: 'You do not have permission to cancel this booking.' });
      return;
    }
    if (booking.status === 'Cancelled') {
      res.json({ booking });
      return;
    }

    booking.status = 'Cancelled';
    const currentOccupied = new Set(store.occupiedByShowtime[booking.showtimeId] || []);
    for (const s of booking.seats) {
      currentOccupied.delete(s);
    }
    store.occupiedByShowtime[booking.showtimeId] = Array.from(currentOccupied);
    persistStore(store);

    res.json({ booking });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Movie Magic server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Movie Magic server:', err);
  process.exit(1);
});
