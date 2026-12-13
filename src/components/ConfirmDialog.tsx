import type { ReactNode } from 'react';
import { cn } from '../lib/format';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  text: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <div className="admin-confirm-text">{text}</div>
      <div className="admin-confirm-actions">
        <button
          type="button"
          className="btn btn--quiet"
          onClick={onCancel}
          disabled={loading}
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          className={cn('btn', danger ? 'btn--danger' : 'btn--primary')}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading && <span className="spinner" aria-hidden="true" />}
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
