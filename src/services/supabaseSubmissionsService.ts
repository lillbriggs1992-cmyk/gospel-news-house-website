import { isSupabaseConfigured, supabase, supabaseConfigError } from '../lib/supabase';
import { StorySubmission, SubmissionType } from '../types';
import { verifyStaffProfile } from './supabaseAuthService';
import { SupabaseConnectionStatus } from './supabaseCategoriesService';

export interface SupabaseSubmissionRecord {
  id: string;
  submitter_name?: string | null;
  email?: string | null;
  phone?: string | null;
  organisation?: string | null;
  submission_type?: string | null;
  title?: string | null;
  description?: string | null;
  media_url?: string | null;
  website_url?: string | null;
  status?: string | null;
  editor_notes?: string | null;
  submitted_at?: string | null;
  reviewed_at?: string | null;
  [key: string]: unknown;
}

export interface SubmissionsConnectionResult {
  status: SupabaseConnectionStatus;
  submissions: StorySubmission[];
  schemaWarnings: string[];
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

export function dbTypeToFriendly(dbType?: string | null): SubmissionType {
  const lower = (dbType || '').trim().toLowerCase();
  if (lower === 'music_release') return 'Music Release';
  if (lower === 'event') return 'Event Announcement';
  if (lower === 'press_release') return 'Press Release';
  if (lower === 'interview') return 'Interview Request';
  if (lower === 'news') return 'News Tip';
  return 'Artist Information';
}

export function friendlyTypeToDb(friendly: SubmissionType): string {
  const lower = (friendly || '').toLowerCase();
  if (lower.includes('music') || lower.includes('release')) return 'music_release';
  if (lower.includes('event')) return 'event';
  if (lower.includes('press')) return 'press_release';
  if (lower.includes('interview')) return 'interview';
  if (lower.includes('news') || lower.includes('tip')) return 'news';
  return 'other';
}

export function dbStatusToFriendly(dbStatus?: string | null): StorySubmission['status'] {
  const lower = (dbStatus || '').trim().toLowerCase();
  if (lower === 'under_review') return 'Under Consideration';
  if (lower === 'approved') return 'Approved';
  if (lower === 'rejected') return 'Rejected';
  if (lower === 'published') return 'Published';
  return 'Pending Review';
}

export function friendlyStatusToDb(friendly: StorySubmission['status']): string {
  switch (friendly) {
    case 'Under Consideration': return 'under_review';
    case 'Approved': return 'approved';
    case 'Rejected': return 'rejected';
    case 'Published': return 'published';
    case 'Pending Review':
    default:
      return 'pending';
  }
}

export function mapRowToSubmission(row: SupabaseSubmissionRecord): StorySubmission {
  const title = firstString(row.title, row.submission_type) || 'Untitled Submission';
  const description = firstString(row.description, row.title);
  
  // Extract country or attachment if stored in description trailer
  let country = 'International';
  let attachmentName: string | undefined = undefined;

  const countryMatch = description.match(/\[Country:\s*([^\]]+)\]/i);
  if (countryMatch?.[1]) {
    country = countryMatch[1].trim();
  }

  const attachMatch = description.match(/\[Attachment:\s*([^\]]+)\]/i);
  if (attachMatch?.[1]) {
    attachmentName = attachMatch[1].trim();
  }

  const cleanDetails = description
    .replace(/\[Country:\s*[^\]]+\]/gi, '')
    .replace(/\[Attachment:\s*[^\]]+\]/gi, '')
    .trim();

  return {
    id: String(row.id),
    submissionType: dbTypeToFriendly(row.submission_type),
    title,
    contactName: firstString(row.submitter_name) || 'Anonymous Submitter',
    contactEmail: firstString(row.email) || 'noreply@gospelnewshouse.com',
    organizationOrLabel: firstString(row.organisation) || 'Independent',
    country,
    details: cleanDetails || title,
    mediaUrl: firstString(row.media_url) || undefined,
    attachmentName,
    status: dbStatusToFriendly(row.status),
    submittedAt: firstString(row.submitted_at) || new Date().toISOString(),
  };
}

export async function testAndFetchSubmissions(): Promise<SubmissionsConnectionResult> {
  const testedAt = new Date().toISOString();

  if (!isSupabaseConfigured || !supabase) {
    return {
      status: 'unconfigured',
      submissions: [],
      schemaWarnings: [],
      error:
        supabaseConfigError ??
        'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.',
      testedAt,
    };
  }

  try {
    const { data, error } = await supabase
      .from('story_submissions')
      .select('*')
      .limit(200);

    if (error) {
      return {
        status: 'error',
        submissions: [],
        schemaWarnings: [],
        error: error.message || 'Failed to query public.story_submissions.',
        testedAt,
      };
    }

    const rows = Array.isArray(data) ? (data as SupabaseSubmissionRecord[]) : [];
    const submissions = rows
      .map(mapRowToSubmission)
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

    return {
      status: 'connected',
      submissions,
      schemaWarnings: [],
      error: null,
      testedAt,
    };
  } catch (err) {
    return {
      status: 'error',
      submissions: [],
      schemaWarnings: [],
      error:
        err instanceof Error
          ? err.message
          : 'Unexpected network error while reading public.story_submissions.',
      testedAt,
    };
  }
}

export async function createSubmissionInSupabase(input: {
  submissionType: SubmissionType;
  title: string;
  contactName: string;
  contactEmail: string;
  organizationOrLabel?: string;
  country?: string;
  details: string;
  mediaUrl?: string;
  attachmentName?: string;
}): Promise<{ ok: boolean; submission?: StorySubmission; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'Supabase client unavailable.' };
  }

  // Build description preserving country and attachment metadata since those columns do not exist in DB
  let fullDescription = input.details.trim();
  if (input.country?.trim()) {
    fullDescription += ` [Country: ${input.country.trim()}]`;
  }
  if (input.attachmentName?.trim()) {
    fullDescription += ` [Attachment: ${input.attachmentName.trim()}]`;
  }

  const dbSubmissionType = friendlyTypeToDb(input.submissionType);
  const dbStatus = friendlyStatusToDb('Pending Review');

  const payload = {
    submitter_name: input.contactName.trim(),
    email: input.contactEmail.trim().toLowerCase(),
    organisation: input.organizationOrLabel?.trim() || 'Independent',
    submission_type: dbSubmissionType,
    title: input.title.trim(),
    description: fullDescription,
    media_url: input.mediaUrl?.trim() || null,
    website_url: null,
    status: dbStatus,
    submitted_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('story_submissions')
      .insert([payload])
      .select('*')
      .single();

    if (error || !data) {
      return { ok: false, error: error?.message || 'Failed to insert story submission into Supabase.' };
    }

    return { ok: true, submission: mapRowToSubmission(data as SupabaseSubmissionRecord) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error during story submission.',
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
      error: 'Authentication required: sign in as an admin or editor to manage submissions.',
    };
  }

  const verification = await verifyStaffProfile(sessionData.session.user);
  if (!verification.authorized || (verification.role !== 'admin' && verification.role !== 'editor')) {
    return {
      authorized: false,
      error: 'Only administrators and editors can manage story submissions.',
    };
  }

  return { authorized: true };
}

export async function updateSubmissionStatusInSupabase(
  id: string,
  friendlyStatus: StorySubmission['status'],
): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyStaffSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  const dbStatus = friendlyStatusToDb(friendlyStatus);

  try {
    const { error } = await supabase
      .from('story_submissions')
      .update({ status: dbStatus })
      .eq('id', id);

    if (error) {
      return { ok: false, error: error.message || 'Failed to update submission status.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error updating status.',
    };
  }
}

export async function deleteSubmissionInSupabase(id: string): Promise<{ ok: boolean; error?: string }> {
  const auth = await verifyStaffSession();
  if (!auth.authorized || !supabase) {
    return { ok: false, error: auth.error };
  }

  try {
    const { error } = await supabase.from('story_submissions').delete().eq('id', id);
    if (error) {
      return { ok: false, error: error.message || 'Failed to delete submission.' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unexpected error deleting submission.',
    };
  }
}
