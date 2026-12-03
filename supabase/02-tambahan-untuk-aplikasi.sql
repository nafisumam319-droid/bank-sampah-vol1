-- Tambahan untuk aplikasi web. Jalankan SETELAH 01-skrip-database.sql.

-- 1. Ringkasan untuk dashboard petugas (mengikuti RLS pemanggil)
create or replace view ringkasan_bank with (security_invoker = true) as
select
  (select count(*) from nasabah where aktif) as nasabah_aktif,
  (select coalesce(sum(saldo), 0) from nasabah) as total_saldo,
  (select coalesce(sum(d.jumlah), 0) from detail_setoran d
     join jenis_sampah j on j.id = d.jenis_sampah_id where j.satuan = 'kg') as total_kg,
  (select coalesce(sum(d.jumlah), 0) from detail_setoran d
     join jenis_sampah j on j.id = d.jenis_sampah_id where j.satuan = 'liter') as total_liter,
  (select saldo from saldo_kas) as saldo_kas;

-- 2. Menjadikan sebuah akun sebagai petugas.
-- Langkah: buat akun di Supabase (Authentication > Users > Add user), lalu jalankan:
--   select jadikan_petugas('email-petugas@contoh.com');
create or replace function jadikan_petugas(p_email text) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'Akun % belum ada di Supabase Auth', p_email;
  end if;
  update profiles set role = 'petugas' where id = v_id;
  delete from nasabah where profile_id = v_id and saldo = 0;
end $$;
revoke execute on function jadikan_petugas(text) from public, anon, authenticated;

-- 3. Hak pakai urutan nomor agar kode nasabah otomatis dapat dibuat saat petugas menambah/mengimpor nasabah
grant usage on sequence seq_nasabah to authenticated;
