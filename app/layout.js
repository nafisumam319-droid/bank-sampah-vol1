import './globals.css';

export const metadata = {
  title: 'BankSampah',
  description: 'Menabung sampah, menjaga lingkungan',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
