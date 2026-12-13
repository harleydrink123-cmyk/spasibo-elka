import { useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getErrorMessage, plural } from '../../lib/format';
import type { BulkEmployeeInput } from '../../types';
import { Modal } from '../Modal';

interface BulkImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

function parseRows(text: string): BulkEmployeeInput[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[;\t]/).map((part) => part.trim());
      return {
        fullName: parts[0] ?? '',
        position: parts[1] ?? '',
        about: parts[2] ?? '',
      };
    })
    .filter((row) => row.fullName.length >= 2);
}

export function BulkImportModal({
  open,
  onClose,
  onImported,
}: BulkImportModalProps) {
  const { api, showToast } = useApp();
  const [text, setText] = useState('');
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => parseRows(text), [text]);

  const handleImport = async () => {
    if (rows.length === 0) return;
    setImporting(true);
    setError(null);
    try {
      const count = await api.admin.bulkCreateEmployees(rows);
      showToast(
        count > 0
          ? `Добавлено ${count} ${plural(count, 'сотрудник', 'сотрудника', 'сотрудников')}.`
          : 'Новых сотрудников не появилось — возможно, они уже в списке.',
        count > 0 ? 'success' : 'info',
      );
      setText('');
      onImported();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!importing) onClose();
      }}
      title="Импорт сотрудников"
      subtitle="Вставьте список — по одному человеку на строку. Формат: ФИО;Должность;О себе."
      wide
    >
      <div className="admin-form">
        <div className="field">
          <label className="field__label" htmlFor="bulk-import">
            Список сотрудников
            <span className="field__counter">{rows.length} строк</span>
          </label>
          <textarea
            id="bulk-import"
            className="textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            rows={8}
            placeholder={'Анна Морозова;HR-директор;Собираю людей и хорошее настроение\nДмитрий Соколов;Ведущий разработчик;Пишу код и иногда шучу в комментариях'}
          />
        </div>

        <div className="note">
          <Upload size={14} aria-hidden="true" />
          <span>
            Дубликаты по имени пропускаются. Порядок в списке сохранится,
            фото можно добавить позже в карточке сотрудника.
          </span>
        </div>

        {rows.length > 0 && (
          <div className="admin-preview">
            <strong>Будут добавлены:</strong>
            <ul style={{ marginTop: 6 }}>
              {rows.slice(0, 6).map((row, index) => (
                <li key={`${row.fullName}-${index}`}>
                  {row.fullName}
                  {row.position ? ` — ${row.position}` : ''}
                </li>
              ))}
              {rows.length > 6 && <li>…и ещё {rows.length - 6}</li>}
            </ul>
          </div>
        )}

        {error && (
          <div className="alert alert--error" role="alert">
            {error}
          </div>
        )}

        <div className="form-actions">
          <button
            type="button"
            className="btn btn--quiet"
            onClick={onClose}
            disabled={importing}
          >
            Отмена
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void handleImport()}
            disabled={importing || rows.length === 0}
          >
            {importing ? (
              <span className="spinner" aria-hidden="true" />
            ) : (
              <Upload size={15} aria-hidden="true" />
            )}
            Импортировать {rows.length > 0 ? rows.length : ''}
          </button>
        </div>
      </div>
    </Modal>
  );
}
