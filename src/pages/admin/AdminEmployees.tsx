import { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  downloadCsv,
  getErrorMessage,
  plural,
} from '../../lib/format';
import type { AdminData, AdminEmployee } from '../../types';
import { Avatar } from '../../components/Avatar';
import { BulkImportModal } from '../../components/admin/BulkImportModal';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmployeeFormModal } from '../../components/admin/EmployeeFormModal';

interface AdminEmployeesProps {
  data: AdminData;
  reload: () => Promise<void>;
}

export function AdminEmployees({ data, reload }: AdminEmployeesProps) {
  const { api, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AdminEmployee | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminEmployee | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase('ru');
    if (!normalized) return data.employees;
    return data.employees.filter((employee) =>
      `${employee.fullName} ${employee.position}`
        .toLocaleLowerCase('ru')
        .includes(normalized),
    );
  }, [data.employees, search]);

  const nextSortOrder =
    data.employees.reduce(
      (max, employee) => Math.max(max, employee.sortOrder),
      0,
    ) + 1;

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (employee: AdminEmployee) => {
    setEditing(employee);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.admin.deleteEmployee(deleteTarget.id);
      await reload();
      showToast('Сотрудник удалён.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const exportEmployees = () => {
    downloadCsv(
      `spasibo-sotrudniki-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        [
          'Имя',
          'Должность',
          'О себе',
          'Статус',
          'Получено спасибо',
          'Отправлено спасибо',
          'Уникальных коллег',
        ],
        ...data.employees.map((employee) => [
          employee.fullName,
          employee.position,
          employee.about,
          employee.isActive ? 'активен' : 'неактивен',
          employee.receivedCount,
          employee.givenCount,
          employee.uniqueSenders,
        ]),
      ],
    );
  };

  return (
    <div className="admin-section">
      <div className="admin-toolbar">
        <div className="admin-toolbar__search">
          <Search size={15} aria-hidden="true" />
          <input
            className="input"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Найти сотрудника…"
            aria-label="Найти сотрудника"
          />
        </div>
        <div className="admin-toolbar__actions">
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={() => setImportOpen(true)}
          >
            <Upload size={14} aria-hidden="true" />
            Импорт
          </button>
          <button
            type="button"
            className="btn btn--small btn--quiet"
            onClick={exportEmployees}
          >
            <Download size={14} aria-hidden="true" />
            CSV
          </button>
          <button
            type="button"
            className="btn btn--small btn--primary"
            onClick={openCreate}
          >
            <Plus size={14} aria-hidden="true" />
            Добавить
          </button>
        </div>
      </div>

      <div className="admin-card">
        <div className="admin-card__head">
          <span className="admin-card__title">
            Сотрудники · {data.employees.length}
          </span>
          <span className="hint">
            {data.employees.filter((item) => item.isActive).length}{' '}
            {plural(
              data.employees.filter((item) => item.isActive).length,
              'активный',
              'активных',
              'активных',
            )}
          </span>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Сотрудник</th>
                <th>Статус</th>
                <th>Получено</th>
                <th>Отправлено</th>
                <th aria-label="Действия" />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="admin-empty">
                      {search
                        ? 'Никого не нашли. Попробуйте другой запрос.'
                        : 'Пока нет сотрудников. Добавьте первого — и ёлка оживёт.'}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div className="admin-person">
                        <Avatar
                          name={employee.fullName}
                          photoUrl={employee.photoUrl}
                          size="sm"
                          decorative
                        />
                        <span className="admin-person__copy">
                          <span className="admin-person__name">
                            {employee.fullName}
                          </span>
                          <span className="admin-person__position">
                            {employee.position || 'Без должности'}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={
                          employee.isActive
                            ? 'admin-badge admin-badge--active'
                            : 'admin-badge admin-badge--inactive'
                        }
                      >
                        {employee.isActive ? 'активен' : 'скрыт'}
                      </span>
                    </td>
                    <td>
                      <span className="admin-number admin-number--gold">
                        {employee.receivedCount}
                      </span>
                    </td>
                    <td>
                      <span className="admin-number">{employee.givenCount}</span>
                    </td>
                    <td>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="admin-icon-btn"
                          onClick={() => openEdit(employee)}
                          title="Редактировать"
                          aria-label={`Редактировать ${employee.fullName}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          className="admin-icon-btn admin-icon-btn--danger"
                          onClick={() => setDeleteTarget(employee)}
                          title="Удалить"
                          aria-label={`Удалить ${employee.fullName}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <EmployeeFormModal
        open={formOpen}
        employee={editing}
        nextSortOrder={nextSortOrder}
        onClose={() => setFormOpen(false)}
        onSaved={() => void reload()}
      />

      <BulkImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => void reload()}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить сотрудника?"
        text={
          deleteTarget
            ? `Удалить ${deleteTarget.fullName}? Все спасибо, отправленные и полученные этим сотрудником, тоже удалятся. Это действие необратимо.`
            : ''
        }
        confirmLabel="Удалить"
        danger
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
