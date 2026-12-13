import { Link } from 'react-router-dom';
import { Snowflake } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="container section">
        <EmptyState
          icon={<Snowflake size={26} strokeWidth={1.6} />}
          title="Снежная буря унесла страницу"
          text="Такой страницы нет. Но ёлка, коллеги и тёплые слова — на месте."
          action={
            <Link to="/" className="btn btn--primary">
              Вернуться на ёлку
            </Link>
          }
        />
      </div>
    </div>
  );
}
