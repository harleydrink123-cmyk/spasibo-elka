import { TreePine } from 'lucide-react';

export function LoadingScreen({ text = 'Зажигаем огоньки…' }: { text?: string }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-screen__inner">
        <div className="loading-screen__mark" aria-hidden="true">
          <TreePine size={34} strokeWidth={1.5} />
        </div>
        <div>
          <div className="loading-screen__title">Ёлка тёплых слов</div>
          <div className="loading-screen__text">{text}</div>
        </div>
        <span className="spinner" aria-hidden="true" />
      </div>
    </div>
  );
}
