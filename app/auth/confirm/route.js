import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Tujuan tautan verifikasi email. Mendukung alur PKCE (?code=) dan templat token_hash.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const supabase = await createClient();

  let galat = null;
  if (code) {
    ({ error: galat } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type) {
    ({ error: galat } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash }));
  } else {
    galat = new Error('Tautan tidak valid');
  }

  const tujuan = new URL('/login', origin);
  if (galat) {
    tujuan.searchParams.set('error', 'Tautan verifikasi tidak valid atau sudah kedaluwarsa');
  } else {
    await supabase.auth.signOut(); // minta login manual setelah verifikasi
    tujuan.searchParams.set('ok', 'Email berhasil diverifikasi! Silakan login.');
  }
  return NextResponse.redirect(tujuan);
}
