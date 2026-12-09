import React, { useContext } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { AuthShowcase, BrandMark } from '../components/AuthFields';

const FEATURES = [
  { icon: '⚡', text: 'Real-time messages with read receipts' },
  { icon: '🌍', text: 'A global room to meet new people' },
  { icon: '📍', text: 'Share photos and your location' },
];

export const WelcomePage: React.FC = () => {
  const authContext = useContext(AuthContext);

  if (authContext?.isValid === undefined) {
    return <LoadingSpinner />;
  }

  if (authContext.isValid) {
    return <Navigate to="/homepage" replace />;
  }

  return (
    <main className="min-h-dvh w-full flex flex-col md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] bg-gray-50 dark:bg-[#202224] text-gray-900 dark:text-gray-100">
      <div className="relative md:hidden overflow-hidden bg-gradient-to-br from-[#ffb74d] via-[#ff9800] to-[#ef6c00] text-white px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-14">
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-white/10" />
        <BrandMark className="relative [&_img]:brightness-0 [&_img]:invert" />
        <p className="relative mt-6 poppins-bold text-3xl leading-tight">Chat with friends<br />in real time.</p>
      </div>

      <section className="relative -mt-6 md:mt-0 flex flex-1 flex-col md:justify-center rounded-t-3xl md:rounded-none bg-gray-50 dark:bg-[#202224] px-6 pt-8 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-10 md:py-10 md:items-center">
        <div className="w-full max-w-sm mx-auto flex flex-1 md:flex-none flex-col">
          <BrandMark className="hidden md:flex mb-12 text-gray-900 dark:text-white" />

          <h1 className="poppins-bold text-3xl sm:text-4xl">Welcome to TalkMate</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Talk one-on-one or jump into the global room. It's free.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((f) => (
              <li key={f.text} className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
                <span className="flex w-9 h-9 shrink-0 items-center justify-center rounded-xl bg-[#ff9800]/15" aria-hidden="true">
                  {f.icon}
                </span>
                {f.text}
              </li>
            ))}
          </ul>

          <div className="mt-auto md:mt-10 pt-10 md:pt-0 space-y-3">
            <Link
              to="/login"
              className="flex w-full items-center justify-center rounded-xl bg-[#ff9800] px-4 py-3 font-semibold text-white shadow-sm hover:bg-[#f08c00] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9800] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#202224] transition"
            >
              Log in
            </Link>
            <Link
              to="/sign-up"
              className="flex w-full items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9800] focus-visible:ring-offset-2 dark:border-white/15 dark:bg-transparent dark:text-gray-100 dark:hover:bg-white/5 dark:focus-visible:ring-offset-[#202224] transition"
            >
              Create an account
            </Link>
          </div>
        </div>
      </section>

      <AuthShowcase
        title="Your conversations, live."
        subtitle="See when friends are online and when they've read your message."
      />
    </main>
  );
};
