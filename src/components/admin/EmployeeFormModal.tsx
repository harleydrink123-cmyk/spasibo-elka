import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { Trash2, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getErrorMessage, newId } from '../../lib/format';
import type { AdminEmployee } from '../../types';
import { Avatar } from '../Avatar';
import { Modal } from '../Modal';

interface EmployeeFormModalProps {
  open: boolean;
  employee: AdminEmployee | null;
  nextSortOrder: number;
  onClose: () => void;
  onSaved: () => void;
}

export function EmployeeFormModal({
  open,
  employee,
  nextSortOrder,
  onClose,
  onSaved,
}: EmployeeFormModalProps) {
  const { api, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState('');
  const [about, setAbout] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFullName(employee?.fullName ?? '');
    setPosition(employee?.position ?? '');
    setAbout(employee?.about ?? '');
    setIsActive(employee?.isActive ?? true);
    setSortOrder(employee?.sortOrder ?? nextSortOrder);
    setPhotoUrl(employee?.photoUrl ?? null);
    setPhotoFile(null);
    setPreviewUrl(null);
    setError(null);
    setSaving(false);
  }, [employee, nextSortOrder, open]);

  useEffect(() => {
    if (!photoFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const displayPhoto = previewUrl ?? photoUrl;

  const handleFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Выберите файл изображения.');
      return;
    }
    setPhotoFile(file);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setError('Укажите имя и фамилию сотрудника.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      let finalPhoto = photoUrl;
      if (photoFile) {
        finalPhoto = await api.admin.uploadPhoto(
          employee?.id ?? newId(),
          photoFile,
        );
      }
      const payload = {
        fullName: cleanName,
        position: position.trim(),
        about: about.trim(),
        isActive,
        sortOrder: Number.isFinite(sortOrder) ? Math.max(0, sortOrder) : 0,
        photoUrl: finalPhoto,
      };
      if (employee) {
        await api.admin.updateEmployee(employee.id, payload);
        showToast('Сотрудник обновлён.', 'success');
      } else {
        await api.admin.createEmployee(payload);
        showToast('Сотрудник добавлен.', 'success');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!saving) onClose();
      }}
      title={employee ? 'Редактировать сотрудника' : 'Новый сотрудник'}
      subtitle="Фото автоматически сжимается. Если фото нет, будет новогодний аватар с инициалами."
    >
      <form className="admin-form" onSubmit={handleSubmit}>
        <div className="admin-photo-row">
          <div className="admin-photo-preview">
            <Avatar
              name={fullName || 'Новый коллега'}
              photoUrl={displayPhoto}
              size="lg"
              decorative
            />
          </div>
          <div className="admin-photo-actions">
            <div className="flex flex-wrap gap-8">
              <button
                type="button"
                className="btn btn--small btn--quiet"
                onClick={() => fileRef.current?.click()}
                disabled={saving}
              >
                <Upload size={14} aria-hidden="true" />
                Загрузить фото
              </button>
              {displayPhoto && (
                <button
                  type="button"
                  className="btn btn--small btn--danger"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoUrl(null);
                  }}
                  disabled={saving}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Удалить
                </button>
              )}
            </div>
            <span className="hint">
              Лучше всего — квадратное фото. Максимум 640×640 после сжатия.
            </span>
          </div>
          <input
            ref={fileRef}
            className="admin-file-input"
            type="file"
            accept="image/*"
            onChange={(event) => {
              handleFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="admin-full-name">
            Имя и фамилия
          </label>
          <input
            id="admin-full-name"
            className="input"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={120}
            placeholder="Например: Анна Морозова"
            required
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="admin-position">
            Должность
          </label>
          <input
            id="admin-position"
            className="input"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            maxLength={120}
            placeholder="Например: продуктовый дизайнер"
          />
        </div>

        <div className="field">
          <label className="field__label" htmlFor="admin-about">
            О себе
            <span className="field__counter">{about.length} / 300</span>
          </label>
          <textarea
            id="admin-about"
            className="textarea"
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Короткая фраза, которая помогает узнать коллегу"
          />
        </div>

        <div className="admin-form__row">
          <div className="field">
            <label className="field__label" htmlFor="admin-sort">
              Порядок в списке
            </label>
            <input
              id="admin-sort"
              className="input"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(event) => setSortOrder(Number(event.target.value))}
            />
          </div>
          <label className="switch" style={{ alignSelf: 'end', paddingBottom: 10 }}>
            <input
              className="switch__input"
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <span className="switch__track" aria-hidden="true" />
            <span className="switch__copy">
              <span className="switch__title">Участвует в игре</span>
              <span className="switch__hint">
                Неактивные профили не видны коллегам.
              </span>
            </span>
          </label>
        </div>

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
            disabled={saving}
          >
            Отмена
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving && <span className="spinner" aria-hidden="true" />}
            {employee ? 'Сохранить' : 'Добавить'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
