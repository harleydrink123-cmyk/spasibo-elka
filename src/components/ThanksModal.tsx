import { Snowflake } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Thanks } from '../types';
import { Modal } from './Modal';
import { ThanksCard } from './ThanksCard';

interface ThanksModalProps {
  thanks: Thanks | null;
  onClose: () => void;
  onGiveThanks: (toId: string) => void;
}

export function ThanksModal({ thanks, onClose, onGiveThanks }: ThanksModalProps) {
  const { state } = useApp();
  if (!state) return null;

  const canGive =
    Boolean(thanks) &&
    thanks?.toId !== state.me.id &&
    state.phase === 'active' &&
    state.myStats.remaining > 0 &&
    (state.myStats.givenTo[thanks?.toId ?? ''] ?? 0) <
      state.settings.maxThanksPerRecipient;

  return (
    <Modal
      open={Boolean(thanks)}
      onClose={onClose}
      title="Тёплое слово"
      subtitle="Маленькая история с общей ёлки"
      wide
    >
      {thanks && (
        <>
          <ThanksCard
            thanks={thanks}
            variant="modal"
            viewerId={state.me.id}
          />
          {canGive && (
            <div className="form-actions" style={{ paddingTop: 18 }}>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => onGiveThanks(thanks.toId)}
              >
                <Snowflake size={16} aria-hidden="true" />
                Сказать спасибо коллеге
              </button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
