import { useEffect, useState } from 'react';
import { Lock, MessageCircle } from 'lucide-react';
import { MessageForm } from './components/MessageForm';

export default function App() {
  const [ownerName, setOwnerName] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ownerName?: string } | null) => {
        if (active && typeof data?.ownerName === 'string') {
          setOwnerName(data.ownerName);
        }
      })
      .catch(() => {
        // Keep default title silently on transient network error
      });
    return () => {
      active = false;
    };
  }, []);

  const headingText = ownerName ? `Tanya Apa Saja ke ${ownerName}` : 'Kirim Pesan Anonim';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-10 text-slate-900">
      <div className="w-full max-w-[440px]">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#0066CC] shadow-[0_6px_20px_rgba(0,102,204,0.12)] ring-1 ring-slate-200/80">
            <MessageCircle className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 text-balance sm:text-[28px]">
            {headingText}
          </h1>

          <p className="mx-auto mt-2 max-w-[340px] text-sm leading-relaxed text-slate-500">
            Kirim pesan, curhat, atau pertanyaan tanpa diketahui identitasmu.
          </p>
        </div>

        <MessageForm />

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-slate-500">
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>Anonim · Pesan hanya bisa dibaca oleh pemilik</span>
        </p>
      </div>
    </main>
  );
}
