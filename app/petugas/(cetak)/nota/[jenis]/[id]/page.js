import { notFound } from 'next/navigation';
import { wajibPeran } from '@/lib/auth';
import { rupiah, angka, tanggalJam } from '@/lib/format';
import PrintButton from '@/components/PrintButton';

export const metadata = { title: 'Nota | BankSampah' };

function Baris({ k, v, tebal }) {
  return <div className={`flex justify-between gap-3 py-0.5 text-sm ${tebal ? 'font-bold' : ''}`}><span>{k}</span><span className="text-right">{v}</span></div>;
}

export default async function Nota({ params }) {
  const { jenis, id } = await params;
  const { supabase } = await wajibPeran('petugas');
  if (!['setoran', 'penarikan'].includes(jenis)) notFound();

  let isi = null;
  if (jenis === 'setoran') {
    const { data } = await supabase.from('setoran').select('kode_setoran, tanggal, total_nilai, nasabah(nama, kode_nasabah, saldo), profiles(nama), detail_setoran(jumlah, harga_per_satuan, subtotal, jenis_sampah(nama_sampah, satuan))').eq('id', id).single();
    if (!data) notFound();
    isi = (
      <>
        <Baris k="No. Transaksi" v={data.kode_setoran} />
        <Baris k="Tanggal" v={tanggalJam(data.tanggal)} />
        <Baris k="Nasabah" v={`${data.nasabah?.nama} (${data.nasabah?.kode_nasabah})`} />
        <Baris k="Petugas" v={data.profiles?.nama} />
        <hr className="my-2 border-dashed" />
        {(data.detail_setoran || []).map((d, i) => (
          <div key={i} className="py-0.5 text-sm">
            <div>{d.jenis_sampah?.nama_sampah}</div>
            <div className="flex justify-between text-gray-600"><span>{angka(d.jumlah)} {d.jenis_sampah?.satuan} x {rupiah(d.harga_per_satuan)}</span><span>{rupiah(d.subtotal)}</span></div>
          </div>
        ))}
        <hr className="my-2 border-dashed" />
        <Baris k="Total setoran" v={rupiah(data.total_nilai)} tebal />
        <Baris k="Saldo sekarang" v={rupiah(data.nasabah?.saldo)} />
      </>
    );
  } else {
    const { data } = await supabase.from('penarikan').select('kode_penarikan, tanggal, jumlah, status, keterangan, nasabah(nama, kode_nasabah, saldo), profiles(nama)').eq('id', id).single();
    if (!data) notFound();
    isi = (
      <>
        <Baris k="No. Transaksi" v={data.kode_penarikan} />
        <Baris k="Tanggal" v={tanggalJam(data.tanggal)} />
        <Baris k="Nasabah" v={`${data.nasabah?.nama} (${data.nasabah?.kode_nasabah})`} />
        <Baris k="Petugas" v={data.profiles?.nama || '-'} />
        <hr className="my-2 border-dashed" />
        <Baris k="Jumlah penarikan" v={rupiah(data.jumlah)} tebal />
        {data.keterangan ? <Baris k="Keterangan" v={data.keterangan} /> : null}
        <Baris k="Saldo sekarang" v={rupiah(data.nasabah?.saldo)} />
      </>
    );
  }

  return (
    <div className="font-mono">
      <div className="text-center">
        <div className="text-lg font-bold">BankSampah</div>
        <div className="text-xs">Menabung sampah, menjaga lingkungan</div>
        <div className="mt-2 text-sm font-bold">{jenis === 'setoran' ? 'NOTA SETORAN SAMPAH' : 'NOTA PENARIKAN SALDO'}</div>
      </div>
      <hr className="my-2 border-dashed" />
      {isi}
      <div className="mt-8 grid grid-cols-2 gap-6 text-center text-xs">
        <div><div className="h-10 border-b border-gray-500" />Petugas</div>
        <div><div className="h-10 border-b border-gray-500" />Nasabah</div>
      </div>
      <p className="mt-4 text-center text-xs">Simpan nota ini sebagai bukti transaksi.<br />Terima kasih telah menjaga lingkungan!</p>
      <div className="mt-4 text-center"><PrintButton /></div>
    </div>
  );
}
