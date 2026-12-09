import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'New' | 'Read' | 'Resolved';
  submittedAt: string;
}

export interface SupabaseContactRecord {
  id: string;
  full_name?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  subject?: string | null;
  message?: string | null;
  status?: string | null;
  submitted_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface ContactConnectionResult {
  status: SupabaseConnectionStatus;
  messages: ContactMessage[];
  error: string | null;
  testedAt: string;
}

export function mapRowToContactMessage(row: SupabaseContactRecord): ContactMessage {
  const fullName = firstString(row.full_name, row.name) || 'Anonymous Visitor';
  const email = firstString(row.email) || 'noreply@gospelnewshouse.com';
  const subject = firstString(row.subject) || 'General Enquiry';
  const message = firstString(row.message) || '';
  const rawStatus = firstString(row.status);
  let status: ContactMessage['status'] = 'New';
  if (rawStatus.toLowerCase().includes('read')) status = 'Read';
  if (rawStatus.toLowerCase().includes('resolve')) status = 'Resolved';

  return {
    id: String(row.id),
    fullName,
    email,
    phone: firstString(row.phone) || undefined,
    subject,
    message,
    status,
    submittedAt: firstString(row.submitted_at, row.created_at) || new Date().toISOString(),
  };
}

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

export async function testAndFetchContactMessages(): Promise<ContactConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      messages: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .limit(200);

    if (error) {
      return {
        status: 'error',
        messages: [],
        error: error.message || 'Failed to query contact_messages table.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseContactRecord[]) : [];
    const messages = rows
      .map(mapRowToContactMessage)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    return {
      status: 'connected',
      messages,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      messages: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading contact_messages.',
      testedAt,
    };
  }
}

export async function submitContactMessageInSupabase(input: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; message?: ContactMessage; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  const payload: Record<string, unknown> = {
    full_name: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone?.trim() || null,
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'New',
    submitted_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .insert([payload])
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to submit contact message.' };
    }

    return { ok: true, message: mapRowToContactMessage(data as SupabaseContactRecord) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error submitting contact message.',
    };
  }
}

export async function updateContactMessageStatusInSupabase(
  id: string,
  status: ContactMessage['status'],
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  try {
    const { error } = await supabase
      .from('contact_messages')
      .update({ status })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message || 'Failed to update contact message status.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error updating message status.',
    };
  }
}

export async function deleteContactMessageInSupabase(id: string): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  try {
    const { error } = await supabase.from('contact_messages').delete().eq('id', id);
    if (error) {
      return { ok: false, error: error.message || 'Failed to delete contact message.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error deleting contact message.',
    };
  }
}
