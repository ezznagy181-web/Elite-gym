// UC-07 (Manager): add/edit trainer records (O3) and weekly schedules (O4).
// Fields: Name, Specialization, Experience only (D6). No deletion; "Show on website" toggle (C3).
// Availability of each slot is set by the trainer himself (UC-07 2a) and only displayed here.
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, CalendarDays, Trash2, Check, X } from 'lucide-react';
import { get, post, put, del } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, PersonCell, SearchInput, FilterMenu, Toggle, Field, StatusBadge } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

const emptyTrainer = { name: '', specialization_en: '', specialization_ar: '', experience_years: '', show_on_website: true };

export default function Trainers() {
  const { t, fmt, L } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [visibility, setVisibility] = useState('');
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [scheduleFor, setScheduleFor] = useState(null);

  useEffect(() => {
    if (params.get('new') === '1') {
      setForm({ ...emptyTrainer });
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  useEffect(() => {
    const id = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(() => {
    get('/trainers', { search: query })
      .then((d) => setItems(d.items))
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [query, toast, message]);
  useEffect(load, [load]);

  const save = async () => {
    try {
      if (form.id) await put(`/trainers/${form.id}`, form);
      else await post('/trainers', form);
      toast.success(t('trainers.saved'));
      setForm(null);
      load();
    } catch (e) {
      setErrors(fields(e));
      if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
    }
  };

  const toggleWebsite = async (tr) => {
    try {
      await put(`/trainers/${tr.id}`, { ...tr, show_on_website: !tr.show_on_website });
      toast.success(t('trainers.saved'));
      load();
    } catch (e) {
      toast.error(message(e));
    }
  };

  const rows = items.filter((tr) => (visibility === 'shown' ? tr.show_on_website : visibility === 'hidden' ? !tr.show_on_website : true));

  return (
    <div className="page">
      <PageHeader
        title={t('nav.trainers')}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => { setErrors({}); setForm({ ...emptyTrainer }); }}>
            <Plus size={17} /> {t('trainers.addTrainer')}
          </button>
        }
      />
      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder={t('trainers.searchPlaceholder')} />
        <FilterMenu
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: '', label: t('common.all') },
            { value: 'shown', label: t('trainers.shown') },
            { value: 'hidden', label: t('trainers.hidden') },
          ]}
        />
      </div>
      <Card>
        <DataTable
          loading={loading}
          rows={rows}
          columns={[
            { key: 'code', header: t('common.id'), render: (tr) => <span className="mono">{tr.code}</span> },
            { key: 'name', header: t('trainers.name'), render: (tr) => <PersonCell name={tr.name} /> },
            { key: 'spec', header: t('trainers.specialization'), render: (tr) => L(tr, 'specialization') },
            { key: 'exp', header: t('trainers.experience'), render: (tr) => t('trainers.years', { n: fmt.number(tr.experience_years) }) },
            { key: 'slots', header: t('trainers.weeklySlots'), render: (tr) => fmt.number(tr.slot_count) },
            { key: 'web', header: t('common.showOnWebsite'), render: (tr) => <Toggle checked={!!tr.show_on_website} onChange={() => toggleWebsite(tr)} label={t('common.showOnWebsite')} /> },
            {
              key: 'actions',
              header: t('common.actions'),
              className: 'cell-actions',
              render: (tr) => (
                <span className="btn-row">
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => { setErrors({}); setForm({ ...tr, show_on_website: !!tr.show_on_website }); }}>
                    <Pencil size={14} /> {t('common.edit')}
                  </button>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => setScheduleFor(tr)}>
                    <CalendarDays size={14} /> {t('trainers.schedule')}
                  </button>
                </span>
              ),
            },
          ]}
        />
      </Card>

      {form && (
        <Modal
          title={form.id ? t('trainers.editTrainer') : t('trainers.addTrainer')}
          onClose={() => setForm(null)}
          size="sm"
          footer={
            <>
              <button type="button" className="btn btn-primary btn-grow" onClick={save}>{t('common.save')}</button>
              <button type="button" className="btn btn-gray btn-grow" onClick={() => setForm(null)}>{t('common.cancel')}</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label={t('trainers.name')} error={errors.name}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label={t('trainers.experienceYears')} error={errors.experience_years}>
              <input type="number" min="0" value={form.experience_years} onChange={(e) => setForm({ ...form, experience_years: e.target.value })} />
            </Field>
            <Field label={t('trainers.specializationEn')} error={errors.specialization_en}>
              <input dir="ltr" value={form.specialization_en} onChange={(e) => setForm({ ...form, specialization_en: e.target.value })} />
            </Field>
            <Field label={t('trainers.specializationAr')} error={errors.specialization_ar}>
              <input dir="rtl" lang="ar" value={form.specialization_ar} onChange={(e) => setForm({ ...form, specialization_ar: e.target.value })} />
            </Field>
            <label className="check-row span-2">
              <input type="checkbox" checked={form.show_on_website} onChange={(e) => setForm({ ...form, show_on_website: e.target.checked })} />
              {t('common.showOnWebsite')}
            </label>
          </div>
        </Modal>
      )}

      {scheduleFor && <ScheduleModal trainer={scheduleFor} onClose={() => { setScheduleFor(null); load(); }} />}
    </div>
  );
}

const DAYS = [0, 1, 2, 3, 4, 5, 6];
const emptySlot = { day_of_week: '0', start_time: '', end_time: '' };

function ScheduleModal({ trainer, onClose }) {
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [slots, setSlots] = useState([]);
  const [newSlot, setNewSlot] = useState(emptySlot);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    get(`/trainers/${trainer.id}`)
      .then((d) => setSlots(d.slots))
      .catch((e) => toast.error(message(e)));
  }, [trainer.id, toast, message]);

  const handleErr = (e) => {
    setErrors(fields(e));
    if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
  };

  const add = async () => {
    try {
      const d = await post(`/trainers/${trainer.id}/slots`, newSlot);
      setSlots(d.slots);
      setNewSlot(emptySlot);
      setErrors({});
      toast.success(t('trainers.scheduleSaved'));
    } catch (e) {
      handleErr(e);
    }
  };
  const update = async () => {
    try {
      const d = await put(`/trainers/${trainer.id}/slots/${editing.id}`, editing);
      setSlots(d.slots);
      setEditing(null);
      setErrors({});
      toast.success(t('trainers.scheduleSaved'));
    } catch (e) {
      handleErr(e);
    }
  };
  const remove = async (s) => {
    try {
      const d = await del(`/trainers/${trainer.id}/slots/${s.id}`);
      setSlots(d.slots);
      toast.success(t('trainers.scheduleSaved'));
    } catch (e) {
      handleErr(e);
    }
  };

  const dayOptions = DAYS.map((d) => (
    <option key={d} value={d}>
      {fmt.weekday(d)}
    </option>
  ));

  return (
    <Modal title={t('trainers.scheduleTitle', { name: trainer.name })} onClose={onClose} size="lg">
      <p className="muted mb-16">{t('trainers.scheduleHint')}</p>
      <DataTable
        rows={slots}
        emptyText={t('trainers.noSlots')}
        columns={[
          {
            key: 'day',
            header: t('trainers.day'),
            render: (s) =>
              editing?.id === s.id ? (
                <select value={editing.day_of_week} onChange={(e) => setEditing({ ...editing, day_of_week: e.target.value })}>{dayOptions}</select>
              ) : (
                fmt.weekday(s.day_of_week)
              ),
          },
          {
            key: 'start',
            header: t('trainers.start'),
            render: (s) =>
              editing?.id === s.id ? (
                <input type="time" value={editing.start_time} onChange={(e) => setEditing({ ...editing, start_time: e.target.value })} />
              ) : (
                fmt.time(s.start_time)
              ),
          },
          {
            key: 'end',
            header: t('trainers.end'),
            render: (s) =>
              editing?.id === s.id ? (
                <input type="time" value={editing.end_time} onChange={(e) => setEditing({ ...editing, end_time: e.target.value })} />
              ) : (
                fmt.time(s.end_time)
              ),
          },
          { key: 'avail', header: t('trainers.availability'), render: (s) => <StatusBadge status={s.available ? 'available' : 'unavailable'} /> },
          {
            key: 'actions',
            header: t('common.actions'),
            className: 'cell-actions',
            render: (s) =>
              editing?.id === s.id ? (
                <span className="btn-row">
                  <button type="button" className="btn btn-primary btn-xs" onClick={update} aria-label={t('common.save')}><Check size={14} /></button>
                  <button type="button" className="btn btn-light btn-xs" onClick={() => { setEditing(null); setErrors({}); }} aria-label={t('common.cancel')}><X size={14} /></button>
                </span>
              ) : (
                <span className="btn-row">
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => { setErrors({}); setEditing({ ...s, day_of_week: String(s.day_of_week) }); }}>
                    <Pencil size={14} /> {t('common.edit')}
                  </button>
                  <button type="button" className="btn btn-light btn-xs" onClick={() => remove(s)} aria-label={t('trainers.removeSlot')} title={t('trainers.removeSlot')}>
                    <Trash2 size={14} />
                  </button>
                </span>
              ),
          },
        ]}
      />
      {(errors.end_time || errors.start_time) && <p className="form-error">{errors.end_time || errors.start_time}</p>}

      <h3 className="section-label mt-16">{t('trainers.addSlot')}</h3>
      <div className="slot-form">
        <Field label={t('trainers.day')}>
          <select value={newSlot.day_of_week} onChange={(e) => setNewSlot({ ...newSlot, day_of_week: e.target.value })}>{dayOptions}</select>
        </Field>
        <Field label={t('trainers.start')}>
          <input type="time" value={newSlot.start_time} onChange={(e) => setNewSlot({ ...newSlot, start_time: e.target.value })} />
        </Field>
        <Field label={t('trainers.end')}>
          <input type="time" value={newSlot.end_time} onChange={(e) => setNewSlot({ ...newSlot, end_time: e.target.value })} />
        </Field>
        <button type="button" className="btn btn-primary" onClick={add}>
          <Plus size={16} /> {t('common.add')}
        </button>
      </div>
    </Modal>
  );
}
