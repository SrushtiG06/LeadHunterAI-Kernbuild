import { X } from 'lucide-react';
import Button from './Button';

interface SendEmailConfirmModalProps {
  companyName: string;
  recipient: string;
  sending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function SendEmailConfirmModal({
  companyName,
  recipient,
  sending,
  onCancel,
  onConfirm,
}: SendEmailConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-smoke-dark/60 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="send-email-title"
        className="w-full max-w-md animate-rise space-y-4 rounded-2xl border border-white/15 bg-smoke/95 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="send-email-title" className="text-lg font-semibold">Confirm email</h2>
            <p className="mt-2 text-sm text-champagne/75">
              Send this email to <strong className="text-champagne-light">{recipient}</strong>?
              After it sends successfully, <strong className="text-champagne-light">{companyName}</strong> will move to Contacted.
            </p>
          </div>
          <button type="button" aria-label="Close confirmation" onClick={onCancel} disabled={sending}
            className="rounded-lg p-1 text-champagne/70 hover:bg-white/10 disabled:opacity-50">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={sending}>Cancel</Button>
          <Button type="button" onClick={onConfirm} disabled={sending}>
            {sending ? 'Sending…' : 'Send email and move to Contacted'}
          </Button>
        </div>
      </section>
    </div>
  );
}
