-- Skrip database BankSampah (Supabase / PostgreSQL)
-- Jalankan bertahap di SQL Editor Supabase, urut dari atas ke bawah.
-- Belum diuji pada proyek nyata: jalankan per bagian dan perbaiki bila ada error.

-- ============================================================
-- BAGIAN 1: TABEL, DATA AWAL, VIEW
-- ============================================================
-- 1. Urutan nomor dan fungsi pembuat kode (tidak terpotong bila > 9999)
create sequence seq_nasabah; create sequence seq_setoran;
create sequence seq_penarikan; create sequence seq_penjualan;

create or replace function buat_kode(p_prefix text, p_n bigint, p_len int)
returns text language sql immutable as $$
  select p_prefix || lpad(p_n::text, greatest(p_len, length(p_n::text)), '0');
$$;

-- 2. Tabel
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  role text not null default 'nasabah' check (role in ('petugas','nasabah')),
  created_at timestamptz not null default now()
);

create table nasabah (
  id bigint generated always as identity primary key,
  profile_id uuid unique references profiles(id),
  kode_nasabah text unique not null
    default buat_kode('NSB-', nextval('seq_nasabah'), 3),
  nama text not null,
  email text,
  alamat text,
  no_hp text,
  saldo numeric(12,2) not null default 0 check (saldo >= 0),
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table jenis_sampah (
  id bigint generated always as identity primary key,
  nama_sampah text unique not null,
  satuan text not null check (satuan in ('kg','liter')),
  harga_per_satuan numeric(10,2) not null check (harga_per_satuan > 0),
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pengaturan (
  kunci text primary key,
  nilai numeric not null,
  keterangan text
);

create table setoran (
  id bigint generated always as identity primary key,
  kode_setoran text unique not null,
  nasabah_id bigint not null references nasabah(id),
  petugas_id uuid not null references profiles(id),
  tanggal timestamptz not null default now(),
  total_nilai numeric(12,2) not null default 0
);

create table detail_setoran (
  id bigint generated always as identity primary key,
  setoran_id bigint not null references setoran(id) on delete cascade,
  jenis_sampah_id bigint not null references jenis_sampah(id),
  jumlah numeric(8,2) not null check (jumlah > 0),
  harga_per_satuan numeric(10,2) not null,
  subtotal numeric(12,2) not null
);

create table penarikan (
  id bigint generated always as identity primary key,
  kode_penarikan text unique not null,
  nasabah_id bigint not null references nasabah(id),
  petugas_id uuid references profiles(id),
  tanggal timestamptz not null default now(),
  jumlah numeric(12,2) not null check (jumlah > 0),
  status text not null default 'menunggu'
    check (status in ('menunggu','selesai','ditolak')),
  keterangan text
);

create table penjualan_pengepul (
  id bigint generated always as identity primary key,
  kode_penjualan text unique not null,
  petugas_id uuid not null references profiles(id),
  tanggal timestamptz not null default now(),
  nama_pengepul text not null,
  total_modal numeric(12,2) not null default 0,
  total_jual numeric(12,2) not null default 0,
  laba numeric(12,2) not null default 0
);

create table detail_penjualan (
  id bigint generated always as identity primary key,
  penjualan_id bigint not null references penjualan_pengepul(id)
    on delete cascade,
  jenis_sampah_id bigint not null references jenis_sampah(id),
  jumlah numeric(8,2) not null check (jumlah > 0),
  harga_modal numeric(10,2) not null,
  harga_jual numeric(10,2) not null,
  subtotal_jual numeric(12,2) not null
);

create table kas_operasional (
  id bigint generated always as identity primary key,
  penjualan_id bigint references penjualan_pengepul(id),
  tanggal timestamptz not null default now(),
  jenis text not null check (jenis in ('masuk','keluar')),
  sumber text not null,
  nominal numeric(12,2) not null check (nominal > 0),
  keterangan text
);

-- 3. Data awal
insert into pengaturan (kunci, nilai, keterangan) values
  ('min_penarikan', 20000, 'Minimal nominal penarikan'),
  ('saldo_endap', 5000, 'Saldo yang harus tersisa setelah penarikan'),
  ('laba_per_satuan', 500, 'Laba penjualan ke pengepul per kg/liter');

insert into jenis_sampah (nama_sampah, satuan, harga_per_satuan) values
  ('Kardus', 'kg', 1500),
  ('Kertas HVS', 'kg', 2000),
  ('Botol plastik', 'kg', 3000),
  ('Gelas plastik', 'kg', 2500),
  ('Besi', 'kg', 4000),
  ('Kaleng/aluminium', 'kg', 8000),
  ('Minyak jelantah', 'liter', 4000);

-- 4. Stok per jenis = total setoran - total penjualan
create view stok_sampah with (security_invoker = true) as
select j.id, j.nama_sampah, j.satuan,
  coalesce((select sum(d.jumlah) from detail_setoran d
            where d.jenis_sampah_id = j.id), 0)
  - coalesce((select sum(p.jumlah) from detail_penjualan p
              where p.jenis_sampah_id = j.id), 0) as stok
from jenis_sampah j;

-- 5. Saldo kas operasional = total masuk - total keluar
create view saldo_kas with (security_invoker = true) as
select coalesce(sum(case when jenis = 'masuk' then nominal
                         else -nominal end), 0) as saldo
from kas_operasional;

-- 6. Perbarui updated_at jenis_sampah saat harga berubah
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger jenis_updated before update on jenis_sampah
for each row execute function set_updated_at();

-- ============================================================
-- BAGIAN 2: TRIGGER AKUN, UBAH PROFIL, SETORAN
-- ============================================================
-- 5. Fungsi bantu: apakah pengguna saat ini berperan petugas
create or replace function is_petugas() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles
                 where id = auth.uid() and role = 'petugas');
$$;

-- 6. Trigger buat akun: membuat profil + data nasabah (atau menautkan)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_nama text; v_nid bigint;
begin
  v_nama := coalesce(new.raw_user_meta_data->>'nama',
                     split_part(new.email, '@', 1));
  insert into profiles (id, nama, role) values (new.id, v_nama, 'nasabah');

  select id into v_nid from nasabah
  where lower(email) = lower(new.email) and profile_id is null limit 1;

  if v_nid is not null then
    update nasabah set profile_id = new.id where id = v_nid;
  else
    insert into nasabah (profile_id, nama, email, alamat, no_hp)
    values (new.id, v_nama, new.email,
            new.raw_user_meta_data->>'alamat',
            new.raw_user_meta_data->>'no_hp');
  end if;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- 7. Ubah profil sendiri (nasabah tidak boleh mengubah role atau saldo)
create or replace function ubah_profil(
  p_nama text, p_no_hp text, p_alamat text)
returns void language plpgsql security definer
set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Belum login';
  end if;
  if p_nama is null or length(trim(p_nama)) = 0 then
    raise exception 'Nama wajib diisi';
  end if;
  update profiles set nama = trim(p_nama) where id = auth.uid();
  update nasabah set nama = trim(p_nama), no_hp = p_no_hp, alamat = p_alamat
  where profile_id = auth.uid();
end $$;

-- 8. Setoran: p_items = [{"jenis_sampah_id":1,"jumlah":10}, ...]
create or replace function simpan_setoran(p_nasabah_id bigint, p_items jsonb)
returns bigint language plpgsql security definer
set search_path = public as $$
declare
  v_id bigint; v_total numeric := 0; it jsonb;
  v_jenis bigint; v_jumlah numeric; v_harga numeric;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh mencatat setoran';
  end if;
  perform 1 from nasabah where id = p_nasabah_id and aktif for update;
  if not found then
    raise exception 'Nasabah tidak ditemukan atau nonaktif';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Setoran minimal berisi satu item';
  end if;

  insert into setoran (kode_setoran, nasabah_id, petugas_id)
  values (buat_kode('STR-' || to_char(now(), 'YYYYMMDD') || '-',
          nextval('seq_setoran'), 4),
          p_nasabah_id, auth.uid())
  returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_jenis := (it->>'jenis_sampah_id')::bigint;
    v_jumlah := (it->>'jumlah')::numeric;
    if v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Jumlah harus lebih dari 0';
    end if;
    select harga_per_satuan into v_harga from jenis_sampah
    where id = v_jenis and aktif;
    if v_harga is null then
      raise exception 'Jenis sampah tidak ditemukan atau nonaktif';
    end if;
    insert into detail_setoran
      (setoran_id, jenis_sampah_id, jumlah, harga_per_satuan, subtotal)
    values (v_id, v_jenis, v_jumlah, v_harga, v_jumlah * v_harga);
    v_total := v_total + v_jumlah * v_harga;
  end loop;

  update setoran set total_nilai = v_total where id = v_id;
  update nasabah set saldo = saldo + v_total where id = p_nasabah_id;
  return v_id;
end $$;

-- ============================================================
-- BAGIAN 3: PENARIKAN DAN PENUTUPAN REKENING
-- ============================================================
-- 9. Pengajuan penarikan oleh nasabah (status: menunggu)
create or replace function ajukan_penarikan(p_jumlah numeric)
returns bigint language plpgsql security definer
set search_path = public as $$
declare
  v_nid bigint; v_saldo numeric; v_pending numeric;
  v_min numeric; v_endap numeric; v_id bigint;
begin
  select id, saldo into v_nid, v_saldo from nasabah
  where profile_id = auth.uid() and aktif;
  if v_nid is null then
    raise exception 'Data nasabah tidak ditemukan atau nonaktif';
  end if;
  select nilai into v_min from pengaturan where kunci = 'min_penarikan';
  select nilai into v_endap from pengaturan where kunci = 'saldo_endap';
  select coalesce(sum(jumlah), 0) into v_pending from penarikan
  where nasabah_id = v_nid and status = 'menunggu';

  if p_jumlah < v_min then
    raise exception 'Minimal penarikan Rp%', v_min;
  end if;
  if v_saldo - v_pending - p_jumlah < v_endap then
    raise exception 'Saldo yang tersisa minimal Rp%', v_endap;
  end if;

  insert into penarikan (kode_penarikan, nasabah_id, jumlah, status)
  values (buat_kode('PNR-' || to_char(now(), 'YYYYMMDD') || '-',
          nextval('seq_penarikan'), 4),
          v_nid, p_jumlah, 'menunggu')
  returning id into v_id;
  return v_id;
end $$;

-- 10. Petugas mengonfirmasi atau menolak pengajuan
create or replace function proses_penarikan(
  p_id bigint, p_setuju boolean, p_keterangan text default null)
returns void language plpgsql security definer
set search_path = public as $$
declare
  v_p penarikan%rowtype; v_saldo numeric; v_min numeric; v_endap numeric;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh memproses penarikan';
  end if;
  select * into v_p from penarikan
  where id = p_id and status = 'menunggu' for update;
  if not found then
    raise exception 'Pengajuan tidak ditemukan atau sudah diproses';
  end if;

  if not p_setuju then
    update penarikan set status = 'ditolak', petugas_id = auth.uid(),
      keterangan = coalesce(p_keterangan, keterangan) where id = p_id;
    return;
  end if;

  select nilai into v_min from pengaturan where kunci = 'min_penarikan';
  select nilai into v_endap from pengaturan where kunci = 'saldo_endap';
  select saldo into v_saldo from nasabah
  where id = v_p.nasabah_id for update;

  if v_p.jumlah < v_min then
    raise exception 'Minimal penarikan Rp%', v_min;
  end if;
  if v_saldo - v_p.jumlah < v_endap then
    raise exception 'Saldo yang tersisa minimal Rp%', v_endap;
  end if;

  update nasabah set saldo = saldo - v_p.jumlah where id = v_p.nasabah_id;
  update penarikan set status = 'selesai', petugas_id = auth.uid(),
    tanggal = now(), keterangan = coalesce(p_keterangan, keterangan)
  where id = p_id;
end $$;

-- 11. Penarikan langsung oleh petugas (aturan yang sama)
create or replace function simpan_penarikan(
  p_nasabah_id bigint, p_jumlah numeric, p_keterangan text default null)
returns bigint language plpgsql security definer
set search_path = public as $$
declare
  v_saldo numeric; v_min numeric; v_endap numeric; v_id bigint;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh mencatat penarikan';
  end if;
  select nilai into v_min from pengaturan where kunci = 'min_penarikan';
  select nilai into v_endap from pengaturan where kunci = 'saldo_endap';
  select saldo into v_saldo from nasabah
  where id = p_nasabah_id and aktif for update;
  if v_saldo is null then
    raise exception 'Nasabah tidak ditemukan atau nonaktif';
  end if;
  if p_jumlah < v_min then
    raise exception 'Minimal penarikan Rp%', v_min;
  end if;
  if v_saldo - p_jumlah < v_endap then
    raise exception 'Saldo yang tersisa minimal Rp%', v_endap;
  end if;

  insert into penarikan (kode_penarikan, nasabah_id, petugas_id, jumlah,
                         status, keterangan)
  values (buat_kode('PNR-' || to_char(now(), 'YYYYMMDD') || '-',
          nextval('seq_penarikan'), 4),
          p_nasabah_id, auth.uid(), p_jumlah, 'selesai', p_keterangan)
  returning id into v_id;
  update nasabah set saldo = saldo - p_jumlah where id = p_nasabah_id;
  return v_id;
end $$;

-- 12. Penutupan rekening: seluruh saldo ditarik, nasabah dinonaktifkan
create or replace function tutup_rekening(
  p_nasabah_id bigint, p_keterangan text)
returns bigint language plpgsql security definer
set search_path = public as $$
declare v_saldo numeric; v_id bigint;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh menutup rekening';
  end if;
  select saldo into v_saldo from nasabah
  where id = p_nasabah_id and aktif for update;
  if v_saldo is null then
    raise exception 'Nasabah tidak ditemukan atau sudah nonaktif';
  end if;

  update penarikan set status = 'ditolak',
    keterangan = 'Dibatalkan: rekening ditutup'
  where nasabah_id = p_nasabah_id and status = 'menunggu';

  if v_saldo > 0 then
    insert into penarikan (kode_penarikan, nasabah_id, petugas_id, jumlah,
                           status, keterangan)
    values (buat_kode('PNR-' || to_char(now(), 'YYYYMMDD') || '-',
            nextval('seq_penarikan'), 4),
            p_nasabah_id, auth.uid(), v_saldo, 'selesai',
            'Penutupan rekening: ' || coalesce(p_keterangan, '-'))
    returning id into v_id;
  end if;
  update nasabah set saldo = 0, aktif = false where id = p_nasabah_id;
  return v_id;
end $$;

-- ============================================================
-- BAGIAN 4: PENJUALAN PENGEPUL DAN KAS
-- ============================================================
-- 13. Penjualan ke pengepul (tiap 2 minggu)
-- p_items = [{"jenis_sampah_id":1,"jumlah":100,"harga_jual":2000}, ...]
create or replace function simpan_penjualan(
  p_nama_pengepul text, p_items jsonb)
returns bigint language plpgsql security definer
set search_path = public as $$
declare
  v_id bigint; it jsonb; v_jenis bigint; v_jumlah numeric;
  v_jual numeric; v_modal numeric; v_stok numeric;
  v_tm numeric := 0; v_tj numeric := 0;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh mencatat penjualan';
  end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Penjualan minimal berisi satu item';
  end if;

  insert into penjualan_pengepul (kode_penjualan, nama_pengepul, petugas_id)
  values (buat_kode('PJL-' || to_char(now(), 'YYYYMMDD') || '-',
          nextval('seq_penjualan'), 4),
          p_nama_pengepul, auth.uid())
  returning id into v_id;

  for it in select * from jsonb_array_elements(p_items) loop
    v_jenis := (it->>'jenis_sampah_id')::bigint;
    v_jumlah := (it->>'jumlah')::numeric;
    v_jual := (it->>'harga_jual')::numeric;
    if v_jumlah is null or v_jumlah <= 0 then
      raise exception 'Jumlah harus lebih dari 0';
    end if;
    select stok into v_stok from stok_sampah where id = v_jenis;
    if v_stok is null then
      raise exception 'Jenis sampah tidak ditemukan';
    end if;
    if v_jumlah > v_stok then
      raise exception 'Stok tidak cukup (jenis id %)', v_jenis;
    end if;
    select harga_per_satuan into v_modal from jenis_sampah
    where id = v_jenis;
    if v_jual is null or v_jual < v_modal then
      raise exception 'Harga jual tidak boleh di bawah harga modal';
    end if;

    insert into detail_penjualan (penjualan_id, jenis_sampah_id, jumlah,
                                  harga_modal, harga_jual, subtotal_jual)
    values (v_id, v_jenis, v_jumlah, v_modal, v_jual, v_jumlah * v_jual);
    v_tm := v_tm + v_jumlah * v_modal;
    v_tj := v_tj + v_jumlah * v_jual;
  end loop;

  update penjualan_pengepul
  set total_modal = v_tm, total_jual = v_tj, laba = v_tj - v_tm
  where id = v_id;

  if v_tj - v_tm > 0 then
    insert into kas_operasional (penjualan_id, jenis, sumber, nominal,
                                 keterangan)
    values (v_id, 'masuk', 'Laba penjualan pengepul', v_tj - v_tm,
            p_nama_pengepul);
  end if;
  return v_id;
end $$;

-- 14. Pengeluaran kas operasional (saldo kas tidak boleh negatif)
create or replace function catat_kas_keluar(
  p_sumber text, p_nominal numeric, p_keterangan text default null)
returns bigint language plpgsql security definer
set search_path = public as $$
declare v_saldo numeric; v_id bigint;
begin
  if not is_petugas() then
    raise exception 'Hanya petugas yang boleh mencatat pengeluaran kas';
  end if;
  if p_nominal is null or p_nominal <= 0 then
    raise exception 'Nominal harus lebih dari 0';
  end if;
  lock table kas_operasional in share row exclusive mode;
  select saldo into v_saldo from saldo_kas;
  if p_nominal > v_saldo then
    raise exception 'Saldo kas tidak cukup (Rp%)', v_saldo;
  end if;
  insert into kas_operasional (jenis, sumber, nominal, keterangan)
  values ('keluar', p_sumber, p_nominal, p_keterangan)
  returning id into v_id;
  return v_id;
end $$;

-- ============================================================
-- BAGIAN 5: RLS, HAK AKSES KOLOM, HAK EKSEKUSI
-- ============================================================
-- 15. Row Level Security
alter table profiles enable row level security;
alter table nasabah enable row level security;
alter table jenis_sampah enable row level security;
alter table pengaturan enable row level security;
alter table setoran enable row level security;
alter table detail_setoran enable row level security;
alter table penarikan enable row level security;
alter table penjualan_pengepul enable row level security;
alter table detail_penjualan enable row level security;
alter table kas_operasional enable row level security;

-- Profil: hanya dibaca (perubahan lewat fungsi ubah_profil)
create policy profiles_select on profiles for select
  using (id = auth.uid() or is_petugas());

-- Nasabah: baca milik sendiri; petugas menambah dan mengubah
create policy nasabah_select on nasabah for select
  using (profile_id = auth.uid() or is_petugas());
create policy nasabah_insert on nasabah for insert
  with check (is_petugas());
create policy nasabah_update on nasabah for update
  using (is_petugas()) with check (is_petugas());

-- Jenis sampah dan pengaturan: semua pengguna login boleh membaca
create policy jenis_select on jenis_sampah for select
  using (auth.uid() is not null);
create policy jenis_insert on jenis_sampah for insert
  with check (is_petugas());
create policy jenis_update on jenis_sampah for update
  using (is_petugas()) with check (is_petugas());
create policy atur_select on pengaturan for select
  using (auth.uid() is not null);
create policy atur_update on pengaturan for update
  using (is_petugas());

-- Setoran dan penarikan: milik sendiri atau petugas (tulis via fungsi)
create policy setoran_select on setoran for select using (
  is_petugas() or nasabah_id in
    (select id from nasabah where profile_id = auth.uid()));
create policy dsetoran_select on detail_setoran for select using (
  is_petugas() or setoran_id in
    (select s.id from setoran s join nasabah n on n.id = s.nasabah_id
     where n.profile_id = auth.uid()));
create policy penarikan_select on penarikan for select using (
  is_petugas() or nasabah_id in
    (select id from nasabah where profile_id = auth.uid()));

-- Penjualan, detail, dan kas: hanya petugas
create policy jual_select on penjualan_pengepul for select
  using (is_petugas());
create policy djual_select on detail_penjualan for select
  using (is_petugas());
create policy kas_select on kas_operasional for select
  using (is_petugas());

-- 16. Hak akses kolom: saldo dan role tidak bisa diubah dari klien
revoke insert, update, delete on profiles, nasabah, setoran,
  detail_setoran, penarikan, penjualan_pengepul, detail_penjualan,
  kas_operasional from anon, authenticated;
revoke delete on jenis_sampah, pengaturan from anon, authenticated;
grant insert (nama, email, alamat, no_hp) on nasabah to authenticated;
grant update (nama, email, alamat, no_hp, aktif) on nasabah to authenticated;

-- 17. Hak eksekusi fungsi: hanya pengguna yang sudah login
revoke execute on function
  simpan_setoran(bigint, jsonb), ajukan_penarikan(numeric),
  proses_penarikan(bigint, boolean, text),
  simpan_penarikan(bigint, numeric, text), tutup_rekening(bigint, text),
  simpan_penjualan(text, jsonb), catat_kas_keluar(text, numeric, text),
  ubah_profil(text, text, text)
from public, anon;
grant execute on function
  simpan_setoran(bigint, jsonb), ajukan_penarikan(numeric),
  proses_penarikan(bigint, boolean, text),
  simpan_penarikan(bigint, numeric, text), tutup_rekening(bigint, text),
  simpan_penjualan(text, jsonb), catat_kas_keluar(text, numeric, text),
  ubah_profil(text, text, text)
to authenticated;
