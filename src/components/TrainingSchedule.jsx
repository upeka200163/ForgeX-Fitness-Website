import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BellRing, CalendarCheck, CheckCircle2, ChevronRight, Clock, Hourglass, MapPin } from 'lucide-react';
import { useBookings } from '../hooks/useBookings';
import { countUpcomingBooked, dayLabel, toKey, upcomingSessions } from '../utils/classSchedule';

// What the card's button does depends on the member's booking for that session.
const actionFor = ({ booking, cls, date }) => {
  const base = `/classes?date=${toKey(date)}`;
  if (booking?.type === 'booked') return { to: base, label: 'View booking', tone: 'secondary' };
  if (booking?.type === 'waitlist') return { to: base, label: 'On waitlist', tone: 'secondary' };
  if (cls.spotsLeft === 0) return { to: base, label: 'Join waitlist', tone: 'secondary' };
  return { to: `${base}&book=${cls.id}`, label: 'Book now', tone: 'primary' };
};

const StatusPill = ({ booking, cls }) => {
  if (booking?.type === 'booked') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-green-500/30 bg-green-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-green-500">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Booked
      </span>
    );
  }
  if (booking?.type === 'waitlist') {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-primary">
        <Hourglass className="h-3 w-3" aria-hidden="true" /> Waitlist
      </span>
    );
  }
  if (cls.spotsLeft === 0) {
    return <span className="whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/50">Full</span>;
  }
  return (
    <span className="whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/60">
      {cls.spotsLeft} spots left
    </span>
  );
};

// The member's next sessions, linked to the Classes page (bookings are shared with it).
const TrainingSchedule = () => {
  const { bookings } = useBookings();
  const now = new Date();
  const sessions = upcomingSessions(bookings, { now, limit: 4 });
  const bookedCount = countUpcomingBooked(bookings, now);
  const month = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="schedule-title"
      className="relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] p-6 backdrop-blur-xl sm:p-10"
    >
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id="schedule-title" className="font-heading text-2xl uppercase tracking-widest text-white">Your Training Schedule</h3>
          <div className="mt-2 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
            <span>{month}</span>
            <span className="h-1 w-1 rounded-full bg-white/30" aria-hidden="true" />
            <span className={bookedCount ? 'text-green-500' : ''}>
              {bookedCount} booked
            </span>
          </div>
        </div>
        <Link
          to="/classes"
          className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-white/60 transition-all hover:border-primary hover:bg-primary hover:text-black"
        >
          Manage sessions <CalendarCheck className="h-4 w-4 transition-transform group-hover:scale-110" aria-hidden="true" />
        </Link>
      </div>

      <ul className="grid gap-4 md:grid-cols-2">
        {sessions.map(({ key, date, cls, booking }) => {
          const label = dayLabel(date, now);
          const isToday = label === 'Today';
          const action = actionFor({ booking, cls, date });
          return (
            <li
              key={key}
              className={`relative flex flex-col gap-5 overflow-hidden rounded-3xl border p-6 transition-colors ${
                isToday ? 'border-primary/30 bg-primary/5' : 'border-white/10 bg-white/[0.03] hover:border-white/25'
              }`}
            >
              <span className={`absolute inset-y-0 left-0 w-1 ${cls.accent}`} aria-hidden="true" />
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className={`whitespace-nowrap text-[11px] font-black uppercase tracking-[0.2em] ${isToday ? 'text-primary' : 'text-white/40'}`}>
                    {label}
                  </div>
                  <StatusPill booking={booking} cls={cls} />
                </div>
                <h4 className="mt-3 font-heading text-3xl uppercase leading-none tracking-tight text-white">{cls.title}</h4>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/50">
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{cls.start} - {cls.end}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />{cls.location}</span>
                {booking?.type === 'booked' && (
                  <span className="flex items-center gap-1.5">
                    <BellRing className={`h-3.5 w-3.5 ${booking.reminder ? 'text-primary' : 'text-white/25'}`} aria-hidden="true" />
                    {booking.reminder ? `Reminder ${booking.reminder} min before` : 'No reminder'}
                  </span>
                )}
              </div>

              <Link
                to={action.to}
                aria-label={`${action.label}: ${cls.title}, ${label} at ${cls.start}`}
                className={`flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-all ${
                  action.tone === 'primary'
                    ? 'bg-primary text-black hover:bg-white'
                    : 'border border-white/15 bg-white/5 text-white hover:border-primary hover:text-primary'
                }`}
              >
                {action.label} <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </motion.section>
  );
};

export default TrainingSchedule;
