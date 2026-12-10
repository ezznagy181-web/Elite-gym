// Settings: change own password (all roles, D3); Staff Accounts and Inquiries (Manager, D2, D4, D12).
import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Info } from 'lucide-react';
import { get, post, put, patch } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, Tabs, Field, StatusBadge, PersonCell, FilterMenu, Notice } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

export default function Settings() {
  const { user } = useAuth();
  const { t } = useLang();
  const isManager = user.role === 'manager';
  const [tab, setTab] = useState('password');
  const [newInquiries, setNewInquiries] = useState(0);

  useEffect(() => {
    if (isManager) get('/inquiries', { status: 'new' }).then((d) => setNewInquiries(d.new_count)).catch(() => {});
  }, [isManager, tab]);

  const tabs = [{ value: 'password', label: t('settings.changePassword') }];
  if (isManager) {
    tabs.push({ value: 'staff', label: t('settings.staffAccounts') });
    tabs.push({ value: 'inquiries', label: t('settings.inquiries'), badge: newInquiries || null });
  }

  return (
    <div className="page">
      <PageHeader title={t('nav.settings')} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'password' && <ChangePassword />}
      {tab === 'staff' && isManager && <StaffAccounts />}
      {tab === 'inquiries' && isManager && <Inquiries onChange={setNewInquiries} />}
    </div>
  );
}

function ChangePassword() {
  const { t } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [errors, setErrors] = useState({});

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.current_password) errs.current_password = t('errors.REQUIRED');
    if (form.new_password.length < 8) errs.new_password = t('errors.PASSWORD_TOO_SHORT');
    if (form.new_password !== form.confirm) errs.confirm = t('errors.PASSWORDS_DONT_MATCH');
    setErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      await post('/auth/change-password', { current_password: form.current_password, new_password: form.new_password });
      toast.success(t('settings.passwordChanged'));
      setForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      if (err.code === 'WRONG_CURRENT_PASSWORD') setErrors({ current_password: message(err) });
      else if (err.code === 'VALIDATION_ERROR') setErrors(fields(err));
      else toast.error(message(err));
    }
  };

  return (
    <Card title={t('settings.changePassword')} className="narrow-card">
      <form onSubmit={submit} className="stack" noValidate>
        <Field label={t('settings.currentPassword')} error={errors.current_password}>
          <input type="password" autoComplete="current-password" value={form.current_password} onChange={(e) => setForm({ ...form, current_password: e.target.value })} />
        </Field>
        <Field label={t('settings.newPassword')} error={errors.new_password} hint={t('settings.passwordRule')}>
          <input type="password" autoComplete="new-password" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
        </Field>
        <Field label={t('settings.confirmPassword')} error={errors.confirm}>
          <input type="password" autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
        </Field>
        <button type="submit" className="btn btn-primary">{t('settings.updatePassword')}</button>
      </form>
    </Card>
  );
}

const emptyAccount = { full_name: '', email: '', role: 'employee', trainer_id: '', password: '' };

function StaffAccounts() {
  const { t } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [items, setItems] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  const load = useCallback(() => {
    Promise.all([get('/users'), get('/trainers')])
      .then(([u, tr]) => {
        setItems(u.items);
        setTrainers(tr.items);
      })
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [toast, message]);
  useEffect(load, [load]);

  const save = async () => {
    const body = { ...form, trainer_id: form.role === 'trainer' ? Number(form.trainer_id) || null : null };
    if (form.id && !body.password) delete body.password;
    try {
      if (form.id) await put(`/users/${form.id}`, body);
      else await post('/users', body);
      toast.success(t('settings.accountSaved'));
      setForm(null);
      load();
    } catch (e) {
      setErrors(fields(e));
      if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
    }
  };

  const setActive = async (u, active) => {
    try {
      await patch(`/users/${u.id}/active`, { active });
      toast.success(active ? t('settings.accountActivated') : t('settings.accountDeactivated'));
      load();
    } catch (e) {
      toast.error(message(e));
    }
  };

  // Trainers without an account (or the one linked to the account being edited)
  const freeTrainers = trainers.filter((tr) => !tr.account_email || (form?.id && Number(form.trainer_id) === tr.id));

  return (
    <Card
      title={t('settings.staffAccounts')}
      actions={
        <button type="button" className="btn btn-primary" onClick={() => { setErrors({}); setForm({ ...emptyAccount }); }}>
          <Plus size={17} /> {t('settings.addAccount')}
        </button>
      }
    >
      <DataTable
        loading={loading}
        rows={items}
        columns={[
          { key: 'name', header: t('settings.fullName'), render: (u) => <PersonCell name={u.full_name} sub={u.email} /> },
          { key: 'role', header: t('settings.role'), render: (u) => t(`roles.${u.role}`) },
          { key: 'trainer', header: t('settings.linkedTrainer'), render: (u) => u.trainer_name || '—' },
          { key: 'status', header: t('members.status'), render: (u) => <StatusBadge status={u.active ? 'active' : 'deactivated'} /> },
          {
            key: 'actions',
            header: t('common.actions'),
            className: 'cell-actions',
            render: (u) =>
              u.role === 'manager' ? (
                <span className="muted">—</span>
              ) : (
                <span className="btn-row">
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => { setErrors({}); setForm({ ...u, trainer_id: u.trainer_id || '', password: '' }); }}>
                    <Pencil size={14} /> {t('common.edit')}
                  </button>
                  {u.active ? (
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => setActive(u, false)}>{t('settings.deactivate')}</button>
                  ) : (
                    <button type="button" className="btn btn-light btn-xs" onClick={() => setActive(u, true)}>{t('settings.activate')}</button>
                  )}
                </span>
              ),
          },
        ]}
      />

      {form && (
        <Modal
          title={form.id ? t('settings.editAccount') : t('settings.addAccount')}
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" className="btn btn-light" onClick={() => setForm(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn-primary" onClick={save}>{t('common.save')}</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label={t('settings.fullName')} error={errors.full_name}>
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </Field>
            <Field label={t('login.email')} error={errors.email}>
              <input type="email" dir="ltr" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label={t('settings.role')} error={errors.role}>
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="employee">{t('roles.employee')}</option>
                <option value="trainer">{t('roles.trainer')}</option>
              </select>
            </Field>
            {form.role === 'trainer' && (
              <Field label={t('settings.linkedTrainer')} error={errors.trainer_id}>
                <select value={form.trainer_id} onChange={(e) => setForm({ ...form, trainer_id: e.target.value })}>
                  <option value="">{t('settings.chooseTrainer')}</option>
                  {freeTrainers.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.name} ({tr.code})
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field
              label={form.id ? t('settings.newPasswordOptional') : t('login.password')}
              error={errors.password}
              hint={t('settings.passwordRule')}
              className={form.role === 'trainer' ? 'span-2' : ''}
            >
              <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}
    </Card>
  );
}

function Inquiries({ onChange }) {
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    get('/inquiries', { status })
      .then((d) => {
        setItems(d.items);
        onChange(d.new_count);
      })
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [status, toast, message, onChange]);
  useEffect(load, [load]);

  const markHandled = async (i) => {
    try {
      await patch(`/inquiries/${i.id}/handled`);
      toast.success(t('settings.inquiryHandled'));
      load();
    } catch (e) {
      toast.error(message(e));
    }
  };

  return (
    <Card
      title={t('settings.inquiries')}
      actions={
        <FilterMenu
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: t('common.all') },
            { value: 'new', label: t('status.new') },
            { value: 'handled', label: t('status.handled') },
          ]}
        />
      }
    >
      <Notice type="info" icon={Info}>{t('settings.inquiriesNote')}</Notice>
      <DataTable
        loading={loading}
        rows={items}
        emptyText={t('settings.noInquiries')}
        columns={[
          { key: 'date', header: t('common.date'), render: (i) => fmt.dateTime(i.created_at) },
          { key: 'name', header: t('public.contact.name'), render: (i) => i.name },
          { key: 'phone', header: t('members.phone'), render: (i) => <span dir="ltr">{i.phone}</span> },
          { key: 'message', header: t('public.contact.message'), className: 'cell-message', render: (i) => i.message },
          {
            key: 'status',
            header: t('members.status'),
            render: (i) => (
              <span className="stack-xs">
                <StatusBadge status={i.status} />
                {i.status === 'handled' && <span className="muted small">{i.handled_by_name} · {fmt.date(i.handled_at)}</span>}
              </span>
            ),
          },
          {
            key: 'action',
            header: t('common.action'),
            className: 'cell-actions',
            render: (i) =>
              i.status === 'new' ? (
                <button type="button" className="btn btn-primary btn-xs" onClick={() => markHandled(i)}>
                  {t('settings.markHandled')}
                </button>
              ) : (
                <span className="muted">—</span>
              ),
          },
        ]}
      />
    </Card>
  );
}
