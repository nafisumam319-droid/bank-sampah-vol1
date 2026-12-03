'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { kembali, teks } from './util';

async function asalSitus() {
  const h = await headers();
  return h.get('origin') || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
}

export async function login(formData) {
  const email = teks(formData, 'email');
  const password = String(formData.get('password') ?? '');
  if (!email || !password) kembali('/login', { error: 'Email dan password wajib diisi' });
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'email_not_confirmed' || /not confirmed/i.test(error.message)) {
      kembali('/login', { error: 'belum_verifikasi', email });
    }
    kembali('/login', { error: 'Email atau password salah!' });
  }
  redirect('/');
}

export async function daftar(formData) {
  const nama = teks(formData, 'nama');
  const email = teks(formData, 'email');
  const password = String(formData.get('password') ?? '');
  const no_hp = teks(formData, 'no_hp');
  const alamat = teks(formData, 'alamat');
  if (!nama || !email || !no_hp || !alamat) kembali('/daftar', { error: 'Semua kolom wajib diisi' });
  if (password.length < 8) kembali('/daftar', { error: 'Password minimal 8 karakter' });

  const supabase = await createClient();
  const origin = await asalSitus();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm`, data: { nama, no_hp, alamat } },
  });
  if (error) {
    if (/registered|already/i.test(error.message)) {
      kembali('/daftar', { error: 'Email sudah terdaftar! Silakan gunakan email lain atau login.' });
    }
    kembali('/daftar', { error: error.message });
  }
  // Supabase mengembalikan identities kosong bila email sudah terdaftar (verifikasi email aktif)
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    kembali('/daftar', { error: 'Email sudah terdaftar! Silakan gunakan email lain atau login.' });
  }
  if (data.session) redirect('/'); // verifikasi email dimatikan (mode demo)
  kembali('/daftar', { sukses: '1', email });
}

export async function kirimUlangVerifikasi(formData) {
  const email = teks(formData, 'email');
  if (!email) kembali('/login', { error: 'Email wajib diisi' });
  const supabase = await createClient();
  const origin = await asalSitus();
  const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${origin}/auth/confirm` } });
  if (error) kembali('/login', { error: 'Gagal mengirim ulang: ' + error.message });
  kembali('/login', { ok: 'Link verifikasi dikirim ulang. Periksa email Anda (juga folder Spam).' });
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
