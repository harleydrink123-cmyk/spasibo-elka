import { Lock, Snowflake } from 'lucide-react';
import type { PodiumEntry } from '../types';
import { Avatar } from './Avatar';

interface PodiumProps {
  top: PodiumEntry[] | null;
  finale: boolean;
  lockNote?: string;
}

const PLACE_ORDER = [2, 1, 3];

export function Podium({
  top,
  finale,
  lockNote = 'Имена и места откроются в финале',
}: PodiumProps) {
  if (!finale || !top) {
    return (
      <div className="podium-block">
        <div
          className="podium podium--locked"
          role="img"
          aria-label="Секретный подиум. Имена откроются в финале."
        >
          {PLACE_ORDER.map((place) => (
            <div
              key={place}
              className={`podium__place podium__place--${place}`}
            >
              <div className="podium__winners">
                <div className="podium__winner">
                  <div className="podium__silhouette" aria-hidden="true">
                    <Lock size={20} strokeWidth={1.6} />
                  </div>
                  <span className="podium__name">?</span>
                  <span className="podium__position">Имя откроется</span>
                </div>
              </div>
              <div className="podium__pedestal">
                <span className="podium__place-number">{place}</span>
                <span className="podium__place-label">место</span>
              </div>
            </div>
          ))}
        </div>
        <div className="podium__lock-note">
          <Lock size={13} aria-hidden="true" />
          {lockNote}
        </div>
      </div>
    );
  }

  if (top.length === 0) {
    return (
      <div className="podium__lock-note">
        <Snowflake size={14} aria-hidden="true" />
        В этом году ещё нет благодарностей — всё впереди.
      </div>
    );
  }

  return (
    <div className="podium" role="list" aria-label="Подиум победителей">
      {PLACE_ORDER.map((place) => {
        const winners = top.filter((entry) => entry.rank === place);
        return (
          <div
            key={place}
            className={`podium__place podium__place--${place}`}
            role="listitem"
          >
            <div className="podium__winners">
              {winners.length > 0 ? (
                winners.map((winner) => (
                  <div className="podium__winner" key={winner.id}>
                    <div className="podium__avatar-wrap">
                      <Avatar
                        name={winner.fullName}
                        photoUrl={winner.photoUrl}
                        size={place === 1 ? 'lg' : 'md'}
                        ring={place === 1}
                        decorative
                      />
                      <span className="podium__medal" aria-hidden="true">
                        {place}
                      </span>
                    </div>
                    <span className="podium__name" title={winner.fullName}>
                      {winner.fullName}
                    </span>
                    <span className="podium__position" title={winner.position}>
                      {winner.position || 'Коллега'}
                    </span>
                    <span className="podium__count">
                      <Snowflake size={11} aria-hidden="true" />
                      {winner.receivedCount}
                    </span>
                  </div>
                ))
              ) : (
                <div className="podium__winner">
                  <div className="podium__silhouette" aria-hidden="true">
                    <Lock size={18} strokeWidth={1.6} />
                  </div>
                  <span className="podium__name">—</span>
                </div>
              )}
            </div>
            <div className="podium__pedestal">
              <span className="podium__place-number">{place}</span>
              <span className="podium__place-label">место</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
