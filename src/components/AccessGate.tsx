import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, UserCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_PATH } from '../lib/seedData';
import type { UserRole } from '../types';

export function AccessGate({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: React.ReactNode;
}) {
  const { authReady, activeRole, signInWithGoogle, enterDemoRole, firebaseUser } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FBF7EC] text-sm text-[#5C534A]">
        Checking session...
      </div>
    );
  }

  const authorized =
    requiredRole === 'CUSTOMER'
      ? activeRole === 'CUSTOMER' || activeRole === 'ADMIN'
      : activeRole === 'ADMIN';

  if (authorized) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#FBF7EC] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-[#242424]/15 rounded-xl p-8 text-center">
        <img
          src={BRAND_LOGO_PATH}
          alt="Ayam Penyet 88 logo"
          referrerPolicy="no-referrer"
          className="w-16 h-16 rounded-lg object-cover mx-auto"
        />
        <h1 className="mt-5 font-display text-2xl font-semibold text-[#242424]">
          {requiredRole === 'ADMIN' ? 'Admin Workspace Sign In' : 'Customer Portal Sign In'}
        </h1>
        <p className="mt-2 text-sm text-[#5C534A] leading-relaxed">
          {firebaseUser && activeRole !== 'ADMIN' && requiredRole === 'ADMIN'
            ? 'Your signed-in Google account has CUSTOMER access only. Admin routes require an authorized admin account.'
            : requiredRole === 'ADMIN'
              ? 'Sign in with an authorized Google admin account to manage Firestore records, or explore the clearly labeled Demo Admin preview.'
              : 'Sign in with Google to track your saved orders and reservations, or explore the Demo Customer preview.'}
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-2.5 px-4 rounded-lg bg-[#861319] text-[#F8F0D9] text-sm font-semibold hover:bg-[#630c11] transition-colors flex items-center justify-center gap-2"
          >
            {requiredRole === 'ADMIN' ? <ShieldCheck className="w-4 h-4" /> : <UserCircle className="w-4 h-4" />}
            Continue with Google
          </button>

          <button
            type="button"
            onClick={() => enterDemoRole(requiredRole)}
            className="w-full py-2.5 px-4 rounded-lg border border-[#242424]/20 text-[#242424] text-sm font-medium hover:bg-[#F8F0D9] transition-colors"
          >
            Explore {requiredRole === 'ADMIN' ? 'Demo Admin' : 'Demo Customer'} Preview
          </button>
        </div>

        <p className="mt-5 text-xs text-[#5C534A]">
          Demo preview keeps changes inside this browser session without altering real database records.
        </p>

        <Link to="/" className="mt-4 inline-block text-xs font-medium text-[#861319] hover:underline">
          Back to storefront
        </Link>
      </div>
    </div>
  );
}
