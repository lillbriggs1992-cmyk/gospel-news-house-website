import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ExternalLink, MapPin } from 'lucide-react';
import { GospelEvent } from '../types';
import { formatEditorialDate } from '../services/contentRepository';
import { getEffectiveTicketLink, isPastEvent } from '../services/supabaseEventsService';

interface EventCalendarProps {
  events: GospelEvent[];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseMonthYear(isoDate?: string): { year: number; month: number } {
  const now = new Date();
  if (!isoDate) return { year: now.getFullYear(), month: now.getMonth() };
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length === 3 && parts[0] > 1900 && parts[1] >= 1 && parts[1] <= 12) {
    return { year: parts[0], month: parts[1] - 1 };
  }
  return { year: now.getFullYear(), month: now.getMonth() };
}

export const EventCalendar: React.FC<EventCalendarProps> = ({ events }) => {
  const initialFocus = useMemo(() => {
    const firstUpcoming = events.find((e) => !isPastEvent(e) && e.status !== 'cancelled');
    return parseMonthYear(firstUpcoming?.date || events[0]?.date);
  }, [events]);

  const [cursorYear, setCursorYear] = useState<number>(initialFocus.year);
  const [cursorMonth, setCursorMonth] = useState<number>(initialFocus.month);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);

  const monthPrefix = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}`;

  const eventsByDate = useMemo(() => {
    const map = new Map<string, GospelEvent[]>();
    events.forEach((evt) => {
      const key = (evt.date || '').slice(0, 10);
      if (!key) return;
      const existing = map.get(key) || [];
      existing.push(evt);
      map.set(key, existing);
    });
    return map;
  }, [events]);

  const monthEvents = useMemo(
    () =>
      events
        .filter((e) => (e.date || '').startsWith(monthPrefix))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [events, monthPrefix],
  );

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(cursorYear, cursorMonth, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(cursorYear, cursorMonth + 1, 0).getDate();

    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${cursorYear}-${String(cursorMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, iso: null });
    }
    return cells;
  }, [cursorYear, cursorMonth]);

  const monthLabel = new Date(cursorYear, cursorMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const goPrevMonth = () => {
    setSelectedDayIso(null);
    if (cursorMonth === 0) {
      setCursorYear((y) => y - 1);
      setCursorMonth(11);
    } else {
      setCursorMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    setSelectedDayIso(null);
    if (cursorMonth === 11) {
      setCursorYear((y) => y + 1);
      setCursorMonth(0);
    } else {
      setCursorMonth((m) => m + 1);
    }
  };

  const displayedEvents = selectedDayIso
    ? eventsByDate.get(selectedDayIso) || []
    : monthEvents;

  const jumpMonths = useMemo(() => {
    const unique = new Map<string, string>();
    events.forEach((evt) => {
      const ym = (evt.date || '').slice(0, 7);
      if (ym.length === 7 && !unique.has(ym)) {
        const [y, m] = ym.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        });
        unique.set(ym, label);
      }
    });
    return Array.from(unique.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [events]);

  return (
    <div className="bg-white border border-[#E4E0D8]">
      {/* Calendar Header */}
      <div className="px-5 py-4 border-b border-[#E4E0D8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FAF8F4]">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-[#8B1E2D]" />
          <h2 className="font-editorial text-2xl font-bold text-[#161513]">
            {monthLabel}
          </h2>
          <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#5C5852] ml-2">
            ({monthEvents.length} event{monthEvents.length === 1 ? '' : 's'})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {jumpMonths.length > 0 && (
            <select
              aria-label="Jump to event month"
              value={monthPrefix}
              onChange={(e) => {
                const [y, m] = e.target.value.split('-').map(Number);
                if (y && m) {
                  setCursorYear(y);
                  setCursorMonth(m - 1);
                  setSelectedDayIso(null);
                }
              }}
              className="border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs font-mono"
            >
              {!jumpMonths.some(([ym]) => ym === monthPrefix) && (
                <option value={monthPrefix}>{monthLabel}</option>
              )}
              {jumpMonths.map(([ym, label]) => (
                <option key={ym} value={ym}>
                  {label}
                </option>
              ))}
            </select>
          )}
          <div className="inline-flex border border-[#E4E0D8] bg-white">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-2 hover:bg-[#FAF8F4] border-r border-[#E4E0D8]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-2 hover:bg-[#FAF8F4]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid + Day Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-4 sm:p-5 lg:border-r border-[#E4E0D8]">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono uppercase tracking-[0.14em] text-[#5C5852] pb-2">
            {WEEKDAYS.map((day) => (
              <div key={day}>{day}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-16 sm:h-20 bg-[#FAF8F4]/50" />;
              }
              const dayEvents = eventsByDate.get(cell.iso) || [];
              const hasEvents = dayEvents.length > 0;
              const isSelected = selectedDayIso === cell.iso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDayIso((prev) => (prev === cell.iso ? null : cell.iso))
                  }
                  className={`h-16 sm:h-20 p-1.5 border text-left flex flex-col justify-between transition-colors ${
                    isSelected
                      ? 'bg-[#161513] text-white border-[#161513]'
                      : hasEvents
                        ? 'bg-[#FFF9F9] border-[#8B1E2D]/40 hover:border-[#8B1E2D]'
                        : 'bg-white border-[#E4E0D8] hover:border-[#161513]/40'
                  }`}
                >
                  <span
                    className={`text-xs font-mono font-semibold ${
                      isSelected ? 'text-[#D7B36A]' : hasEvents ? 'text-[#8B1E2D]' : 'text-[#161513]'
                    }`}
                  >
                    {cell.day}
                  </span>

                  {hasEvents && (
                    <div className="space-y-0.5 overflow-hidden">
                      <span
                        className={`block text-[9px] font-mono uppercase truncate px-1 py-0.5 ${
                          isSelected
                            ? 'bg-[#8B1E2D] text-white'
                            : 'bg-[#8B1E2D] text-white'
                        }`}
                      >
                        {dayEvents.length === 1
                          ? dayEvents[0].title
                          : `${dayEvents.length} Events`}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day or Month Schedule List */}
        <div className="lg:col-span-5 p-4 sm:p-5 bg-[#FAF8F4]/40 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E0D8]">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#8B1E2D] font-semibold">
                {selectedDayIso
                  ? `Schedule for ${formatEditorialDate(selectedDayIso)}`
                  : `${monthLabel} Events`}
              </p>
              {selectedDayIso && (
                <button
                  type="button"
                  onClick={() => setSelectedDayIso(null)}
                  className="text-[10px] font-mono uppercase text-[#5C5852] hover:text-[#161513]"
                >
                  Show Whole Month
                </button>
              )}
            </div>

            {displayedEvents.length === 0 ? (
              <p className="mt-5 text-sm text-[#5C5852]">
                {selectedDayIso
                  ? 'No events scheduled on this date.'
                  : 'No gospel events scheduled in this month.'}
              </p>
            ) : (
              <div className="mt-3 divide-y divide-[#E4E0D8]">
                {displayedEvents.map((evt) => {
                  const ticketHref = getEffectiveTicketLink(evt);
                  const cancelled = evt.status === 'cancelled';

                  return (
                    <div key={evt.id} className="py-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.12em]">
                        <span className="text-[#8B1E2D] font-semibold">
                          {evt.category} · {formatEditorialDate(evt.date)}
                        </span>
                        {cancelled && <span className="text-[#8B1E2D]">Cancelled</span>}
                      </div>
                      <Link
                        to={`/events/${evt.slug}`}
                        className="block font-editorial text-base font-bold text-[#161513] hover:text-[#8B1E2D]"
                      >
                        {evt.title}
                      </Link>
                      <p className="text-xs text-[#5C5852] flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#8B1E2D] shrink-0" />
                        <span>
                          {evt.venue}, {evt.city}, {evt.country}
                        </span>
                      </p>
                      <div className="pt-1 flex items-center gap-3 text-[10px] font-mono uppercase tracking-[0.12em]">
                        <Link
                          to={`/events/${evt.slug}`}
                          className="text-[#161513] underline hover:text-[#8B1E2D]"
                        >
                          Event Details
                        </Link>
                        {!cancelled && !isPastEvent(evt) && ticketHref && (
                          <a
                            href={ticketHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#8B1E2D] hover:underline"
                          >
                            <span>Tickets</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
