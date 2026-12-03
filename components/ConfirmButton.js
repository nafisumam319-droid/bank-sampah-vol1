'use client';

// Tombol kirim form yang meminta konfirmasi dulu
export default function ConfirmButton({ pesan, className, children, disabled }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className={className}
      onClick={(e) => {
        if (!window.confirm(pesan)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
