import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { BOOKINGS_EVENT, readBookings, writeBookings } from '../utils/classSchedule';

const subscribe = (callback) => {
  window.addEventListener(BOOKINGS_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(BOOKINGS_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
};

// The signed-in member's class bookings, shared by every page so they always agree.
export const useBookings = () => {
  const { user } = useAuth();
  const userId = user?.id || 'guest';
  const snapshot = useSyncExternalStore(subscribe, () => JSON.stringify(readBookings(userId)), () => '{}');
  const bookings = useMemo(() => JSON.parse(snapshot), [snapshot]);

  const setBookings = useCallback(
    (next) => {
      writeBookings(userId, next);
      window.dispatchEvent(new Event(BOOKINGS_EVENT));
    },
    [userId]
  );

  return { bookings, setBookings };
};
