import { useState, useRef, useEffect } from 'react';
import { ChevronDown, LogOut, Ticket, User as UserIcon } from 'lucide-react';
import type { User } from '../types/movie.ts';

export type ActiveTab = 'movies' | 'theaters' | 'tickets' | 'architecture';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: User | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  user,
  onOpenAuth,
  onSignOut,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'movies', label: 'Now Showing' },
    { id: 'theaters', label: 'Theaters' },
    { id: 'tickets', label: 'My Tickets' },
    { id: 'architecture', label: 'Architecture' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#0B0D12]/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('movies')}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] rounded"
        >
          Movie Magic
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] rounded ${
                  isActive
                    ? 'text-white'
                    : 'text-[#9CA3AF] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#C81E3A]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0" ref={menuRef}>
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#141821] border border-white/15 rounded-lg hover:bg-[#1B202C] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A]"
              >
                <UserIcon className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-[#141821] border border-white/10 rounded-lg shadow-xl py-1.5 z-50">
                  <div className="px-4 py-2.5 border-b border-white/10">
                    <p className="text-sm font-medium text-white truncate">{user.name}</p>
                    <p className="text-xs text-[#9CA3AF] truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSelectTab('tickets');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#D1D5DB] hover:bg-white/5 hover:text-white transition-colors text-left"
                  >
                    <Ticket className="w-4 h-4 text-[#9CA3AF]" aria-hidden="true" />
                    <span>My Tickets</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#F87171] hover:bg-white/5 transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#C81E3A] hover:bg-[#A61730] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C81E3A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D12]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Mobile secondary compact tab row (hidden on md+) */}
      <div className="md:hidden border-t border-white/10 px-4 flex items-center justify-between gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-[#C81E3A] text-white'
                  : 'border-transparent text-[#9CA3AF]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
