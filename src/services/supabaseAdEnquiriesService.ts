import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { AdEnquiry } from '../types';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface SupabaseAdEnquiryRecord {
  id: string;
  company_name?: string | null;
  contact_name?: string | null;
  email?: string | null;
  placement_interest?: string | null;
  budget_range?: string | null;
  message?: string | null;
  status?: string | null;
  submitted_at?: string | null;
  created_at?: string | null;
  [key: string]: unknown;
}

export interface AdEnquiriesConnectionResult {
  status: SupabaseConnectionStatus;
  enquiries: AdEnquiry[];
  error: string | null;
  testedAt: string;
}

function firstString(...values: unknown[]): string {
  for (const val of values) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return '';
}

function normalizeAdEnquiryStatus(raw?: string | null): AdEnquiry['status'] {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('review') || lower.includes('under_review')) return 'Under Review';
  if (lower.includes('approve')) return 'Approved';
  if (lower.includes('decline') || lower.includes('reject')) return 'Declined';
  return 'New';
}

export function mapRowToAdEnquiry(row: SupabaseAdEnquiryRecord): AdEnquiry {
  return {
    id: String(row.id),
    companyName: firstString(row.company_name) || 'Independent',
    contactName: firstString(row.contact_name) || 'Anonymous',
    email: firstString(row.email) || 'noreply@gospelnewshouse.com',
    placementInterest: firstString(row.placement_interest) || 'Header Banner',
    budgetRange: firstString(row.budget_range) || 'Standard',
    message: firstString(row.message) || '',
    status: normalizeAdEnquiryStatus(row.status),
    submittedAt: firstString(row.submitted_at, row.created_at) || new Date().toISOString(),
  };
}

export async function testAndFetchAdEnquiries(): Promise<AdEnquiriesConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      enquiries: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('ad_enquiries')
      .select('*')
      .limit(200);

    if (error) {
      return {
        status: 'error',
        enquiries: [],
        error: error.message || 'Failed to query public.ad_enquiries.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseAdEnquiryRecord[]) : [];
    const enquiries = rows
      .map(mapRowToAdEnquiry)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    return {
      status: 'connected',
      enquiries,
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      enquiries: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.ad_enquiries.',
      testedAt,
    };
  }
}

export async function submitAdEnquiryInSupabase(input: {
  companyName: string;
  contactName: string;
  email: string;
  placementInterest: string;
  budgetRange: string;
  message: string;
}): Promise<{ ok: boolean; enquiry?: AdEnquiry; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  const payload = {
    company_name: input.companyName.trim(),
    contact_name: input.contactName.trim(),
    email: input.email.trim().toLowerCase(),
    placement_interest: input.placementInterest.trim(),
    budget_range: input.budgetRange.trim(),
    message: input.message.trim(),
    status: 'New',
    submitted_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('ad_enquiries')
      .insert([payload])
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to submit advertising enquiry to Supabase.' };
    }

    return { ok: true, enquiry: mapRowToAdEnquiry(data as SupabaseAdEnquiryRecord) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error during advertising enquiry submission.',
    };
  }
}

async function verifyStaffSession(): Promise<{ authorized: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      authorized: false,
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
    };
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session?.user) {
    return {
      authorized: false,
      error: 'Authentication required: sign in as an admin or editor to manage advertising enquiries.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized || (verification.role !== 'admin' && verification.role !== 'editor')) {
    return {
      authorized: false,
      error: 'Only administrators and editors can manage advertising enquiries.',
    };
  }

  return { authorized: true };
}

export async function updateAdEnquiryStatusInSupabase(
  id: string,
  status: AdEnquiry['status'],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyStaffSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase
      .from('ad_enquiries')
      .update({ status })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message || 'Failed to update advertising enquiry status.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error updating status.',
    };
  }
}

export async function deleteAdEnquiryInSupabase(id: string): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyStaffSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('ad_enquiries').delete().eq('id', id);
    if (error) {
      return { ok: false, error: error.message || 'Failed to delete advertising enquiry.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error deleting advertising enquiry.',
    };
  }
}
