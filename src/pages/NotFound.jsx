import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

const NotFound = () => {
  const { user } = useAuth();

  return (
    <div className="fx-app min-h-screen bg-[#050505] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 pt-32 pb-20">
        <p className="text-primary text-[11px] font-bold tracking-[0.3em] uppercase mb-4">Error 404</p>
        <h1 className="font-heading text-8xl md:text-[10rem] leading-none uppercase tracking-tighter">
          Page <span className="text-primary">not found</span>
        </h1>
        <p className="text-white/50 max-w-md mt-6 mb-10 font-light">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            to="/"
            className="bg-primary text-black hover:bg-white transition-colors px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm"
          >
            Back to home
          </Link>
          <Link
            to={user ? '/dashboard' : '/register'}
            className="border border-white/20 hover:border-primary hover:text-primary transition-colors px-8 py-4 text-[11px] font-bold tracking-[0.2em] uppercase rounded-sm"
          >
            {user ? 'Open dashboard' : 'Join ForgeX'}
          </Link>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
