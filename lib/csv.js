// Pembaca CSV sederhana untuk impor nasabah. Kolom: nama, email, no_hp, alamat (baris pertama boleh judul kolom).
function pecahBaris(baris) {
  const hasil = [];
  let cur = '', kutip = false;
  for (let i = 0; i < baris.length; i++) {
    const c = baris[i];
    if (kutip) {
      if (c === '"' && baris[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') kutip = false;
      else cur += c;
    } else if (c === '"') kutip = true;
    else if (c === ',' || c === ';') { hasil.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  hasil.push(cur.trim());
  return hasil;
}
export function bacaCsvNasabah(teks) {
  const baris = String(teks || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter((b) => b.trim() !== '');
  const valid = [], tidakValid = [];
  baris.forEach((b, i) => {
    const kol = pecahBaris(b);
    if (i === 0 && /^nama$/i.test(kol[0])) return; // baris judul
    const [nama, email, no_hp, alamat] = kol;
    if (!nama) { tidakValid.push({ baris: i + 1, alasan: 'Nama kosong' }); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { tidakValid.push({ baris: i + 1, alasan: 'Format email salah' }); return; }
    valid.push({ nama, email: email || null, no_hp: no_hp || null, alamat: alamat || null });
  });
  return { valid, tidakValid };
}
