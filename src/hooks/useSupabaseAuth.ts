import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import {
  signInWithEmailPassword,
  signOutStaffSession,
  StaffProfile,
  StaffRole,
  verifyStaffProfile,
} from '../services/supabaseAuthService';

export interface SupabaseAuthState {
  configured: boolean;
  initializing: boolean;
  submitting: boolean;
  session: Session | null;
  user: User | null;
  profile: StaffProfile | null;
  role: StaffRole | null;
  isAuthorized: boolean;
  error: string | null;
  successMessage: string | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearMessages: () => void;
}

export function useSupabaseAuth(): SupabaseAuthState {
  const [initializing, setInitializing] = useState<boolean>(isSupabaseConfigured);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(
    isSupabaseConfigured ? null : supabaseConfigError,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const applySessionAndVerify = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    const nextUser = nextSession?.user ?? null;
    setUser(nextUser);

    if (!nextUser) {
      setProfile(null);
      setRole(null);
      setIsAuthorized(false);
      return false;
    }

    const verification = await verifyStaffProfile(nextUser);
    setProfile(verification.profile);
    setRole(verification.role);
    setIsAuthorized(verification.authorized);
    setError(verification.error);
    return verification.authorized;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setInitializing(false);
      return;
    }

    const client = supabase;
    let active = true;

    const loadInitialSession = async () => {
      setInitializing(true);
      try {
        const { data, error: sessionError } = await client.auth.getSession();
        if (!active) return;
        if (sessionError) {
          setError(sessionError.message);
          setInitializing(false);
          return;
        }
        await applySessionAndVerify(data.session);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to verify existing authentication session.',
        );
      } finally {
        if (active) setInitializing(false);
      }
    };

    void loadInitialSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      void applySessionAndVerify(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [applySessionAndVerify]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setSubmitting(true);
      setError(null);
      setSuccessMessage(null);

      const res = await signInWithEmailPassword(email, password);
      if (res.error || !res.session) {
        setError(res.error ?? 'Sign-in could not be completed.');
        setSubmitting(false);
        return false;
      }

      const authorized = await applySessionAndVerify(res.session);
      if (authorized) {
        setSuccessMessage('Signed in and staff role verified.');
      }
      setSubmitting(false);
      return authorized;
    },
    [applySessionAndVerify],
  );

  const signOut = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    const res = await signOutStaffSession();
    if (res.error) {
      setError(res.error);
    } else {
      setSession(null);
      setUser(null);
      setProfile(null);
      setRole(null);
      setIsAuthorized(false);
      setSuccessMessage('You have been signed out.');
    }
    setSubmitting(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    setInitializing(true);
    setError(null);
    await applySessionAndVerify(session);
    setInitializing(false);
  }, [applySessionAndVerify, session, user]);

  const clearMessages = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    configured: isSupabaseConfigured,
    initializing,
    submitting,
    session,
    user,
    profile,
    role,
    isAuthorized,
    error,
    successMessage,
    signIn,
    signOut,
    refreshProfile,
    clearMessages,
  };
}
