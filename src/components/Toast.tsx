import { useEffect } from 'react';

type Props = {
  kind: 'success' | 'error' | 'info';
  message: string;
  onClose: () => void;
};

export default function Toast({ kind, message, onClose }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4500);
    return () => window.clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast toast-${kind}`} role="status">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label="Fechar aviso">
        ×
      </button>
    </div>
  );
}
