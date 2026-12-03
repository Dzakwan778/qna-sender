import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Send } from 'lucide-react';

const MAX_SENDER_LENGTH = 50;
const MAX_MESSAGE_LENGTH = 1000;

interface SubmitSuccessState {
  senderName: string;
}

export function MessageForm() {
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmitSuccessState | null>(null);

  const trimmedMessageLength = message.trim().length;
  const isOverLimit = message.length > MAX_MESSAGE_LENGTH;
  const canSubmit = trimmedMessageLength > 0 && !isOverLimit && !isSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) {
      if (trimmedMessageLength === 0) {
        setErrorMessage('Tuliskan pesan atau pertanyaan terlebih dahulu.');
      }
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          senderName: senderName.trim() || undefined,
          message: message.trim(),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        senderName?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setErrorMessage(
          payload.error || 'Terjadi kendala saat mengirim pesan. Silakan coba lagi.',
        );
        return;
      }

      setSubmitted({
        senderName: payload.senderName || 'Anonim',
      });
      setSenderName('');
      setMessage('');
    } catch {
      setErrorMessage('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setSubmitted(null);
    setErrorMessage(null);
  }

  if (submitted) {
    return (
      <div
        className="rounded-3xl border border-slate-200/90 bg-white p-6 text-center shadow-[0_10px_30px_rgba(15,23,42,0.05)] sm:p-8"
        role="status"
        aria-live="polite"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0066CC]/10 text-[#0066CC]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 className="mt-4 font-display text-xl font-bold tracking-tight text-slate-900">
          Pesan terkirim
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Tersimpan sebagai{' '}
          <span className="font-semibold text-slate-900">{submitted.senderName}</span> di kotak
          masuk pribadi pemilik.
        </p>

        <button
          type="button"
          onClick={handleReset}
          className="mt-6 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#0066CC] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0052A3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC] active:scale-[0.99]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Kirim pesan lagi</span>
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-[0_10px_30px_rgba(15,23,42,0.05)] sm:p-7"
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="sender-name" className="block text-sm font-medium text-slate-800">
            Nama / Inisial (Opsional)
          </label>
          <input
            id="sender-name"
            name="senderName"
            type="text"
            maxLength={MAX_SENDER_LENGTH}
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="Kosongkan jika ingin anonim..."
            autoComplete="off"
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-[#0066CC] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0066CC]/15"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="message-body" className="block text-sm font-medium text-slate-800">
            Pesan Kamu
          </label>
          <textarea
            id="message-body"
            name="message"
            rows={4}
            maxLength={MAX_MESSAGE_LENGTH}
            required
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (errorMessage) {
                setErrorMessage(null);
              }
            }}
            placeholder="Tulis pesanmu di sini..."
            className="min-h-[132px] w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:border-[#0066CC] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0066CC]/15"
          />
          <div className="flex justify-end">
            <span
              className={`font-mono-tabular text-xs ${
                isOverLimit ? 'font-medium text-red-600' : 'text-slate-400'
              }`}
            >
              {message.length} / {MAX_MESSAGE_LENGTH}
            </span>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#0066CC] px-6 py-3 text-[15px] font-semibold text-white transition-all duration-150 hover:bg-[#0052A3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0066CC] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mengirim...</span>
            </>
          ) : (
            <>
              <span>Kirim Pesan</span>
              <Send className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
