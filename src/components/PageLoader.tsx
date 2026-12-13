export function PageLoader({ text = 'Загружаем…' }: { text?: string }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <span className="spinner spinner--large" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
