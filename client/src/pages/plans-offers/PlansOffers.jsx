// UC-07 (Manager): add/edit plans & prices (O1) and offers (O2); changes show on the website.
// No deletion. Plans have a "Show on website" toggle (C3). Offers never change payments (D5).
import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Info } from 'lucide-react';
import { get, post, put } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, Tabs, Toggle, Field, StatusBadge, Notice } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';

const emptyPlan = { name_en: '', name_ar: '', duration_months: 1, price: '', show_on_website: true };
const emptyOffer = { title_en: '', title_ar: '', description_en: '', description_ar: '', start_date: '', end_date: '' };

export default function PlansOffers() {
  const { t } = useLang();
  const [tab, setTab] = useState('plans');
  return (
    <div className="page">
      <PageHeader title={t('nav.plansOffers')} subtitle={t('plans.subtitle')} />
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'plans', label: t('plans.plansTab') },
          { value: 'offers', label: t('plans.offersTab') },
        ]}
      />
      {tab === 'plans' ? <PlansTab /> : <OffersTab />}
    </div>
  );
}

function PlansTab() {
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  const load = useCallback(() => {
    get('/plans')
      .then((d) => setItems(d.items))
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [toast, message]);
  useEffect(load, [load]);

  const save = async () => {
    try {
      if (form.id) await put(`/plans/${form.id}`, form);
      else await post('/plans', form);
      toast.success(t('plans.saved'));
      setForm(null);
      load();
    } catch (e) {
      setErrors(fields(e));
      if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
    }
  };

  const toggleWebsite = async (p) => {
    try {
      await put(`/plans/${p.id}`, { ...p, show_on_website: !p.show_on_website });
      toast.success(t('plans.saved'));
      load();
    } catch (e) {
      toast.error(message(e));
    }
  };

  return (
    <Card
      title={t('plans.plansTab')}
      actions={
        <button type="button" className="btn btn-primary" onClick={() => { setErrors({}); setForm({ ...emptyPlan }); }}>
          <Plus size={17} /> {t('plans.addPlan')}
        </button>
      }
    >
      <DataTable
        loading={loading}
        rows={items}
        columns={[
          { key: 'name', header: t('plans.name'), render: (p) => (<span><strong>{p.name_en}</strong>{p.name_ar && <span className="muted block" lang="ar">{p.name_ar}</span>}</span>) },
          { key: 'duration', header: t('plans.duration'), render: (p) => t('plans.months', { n: fmt.number(p.duration_months) }) },
          { key: 'price', header: t('plans.price'), render: (p) => <strong>{fmt.money(p.price)}</strong> },
          { key: 'web', header: t('common.showOnWebsite'), render: (p) => <Toggle checked={!!p.show_on_website} onChange={() => toggleWebsite(p)} label={t('common.showOnWebsite')} /> },
          {
            key: 'edit',
            header: t('common.action'),
            className: 'cell-actions',
            render: (p) => (
              <button type="button" className="btn btn-primary btn-xs" onClick={() => { setErrors({}); setForm({ ...p, show_on_website: !!p.show_on_website }); }}>
                <Pencil size={14} /> {t('common.edit')}
              </button>
            ),
          },
        ]}
      />
      <Notice type="info" icon={Info}>{t('plans.hiddenNote')}</Notice>

      {form && (
        <Modal
          title={form.id ? t('plans.editPlan') : t('plans.addPlan')}
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" className="btn btn-light" onClick={() => setForm(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn-primary" onClick={save}>{t('common.save')}</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label={t('plans.nameEn')} error={errors.name_en}>
              <input dir="ltr" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
            </Field>
            <Field label={t('plans.nameAr')} error={errors.name_ar}>
              <input dir="rtl" lang="ar" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} />
            </Field>
            <Field label={t('plans.durationMonths')} error={errors.duration_months}>
              <input type="number" min="1" value={form.duration_months} onChange={(e) => setForm({ ...form, duration_months: e.target.value })} />
            </Field>
            <Field label={t('plans.priceEgp')} error={errors.price}>
              <input type="number" min="1" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </Field>
            <label className="check-row span-2">
              <input type="checkbox" checked={form.show_on_website} onChange={(e) => setForm({ ...form, show_on_website: e.target.checked })} />
              {t('common.showOnWebsite')}
            </label>
            {form.id && <p className="field-hint span-2">{t('plans.priceNote')}</p>}
          </div>
        </Modal>
      )}
    </Card>
  );
}

function OffersTab() {
  const { t, fmt, L } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  const load = useCallback(() => {
    get('/offers')
      .then((d) => setItems(d.items))
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [toast, message]);
  useEffect(load, [load]);

  const save = async () => {
    try {
      if (form.id) await put(`/offers/${form.id}`, form);
      else await post('/offers', form);
      toast.success(t('plans.offerSaved'));
      setForm(null);
      load();
    } catch (e) {
      setErrors(fields(e));
      if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
    }
  };

  return (
    <Card
      title={t('plans.offersTab')}
      actions={
        <button type="button" className="btn btn-primary" onClick={() => { setErrors({}); setForm({ ...emptyOffer }); }}>
          <Plus size={17} /> {t('plans.addOffer')}
        </button>
      }
    >
      <Notice type="info" icon={Info}>{t('plans.offerNote')}</Notice>
      <DataTable
        loading={loading}
        rows={items}
        columns={[
          { key: 'title', header: t('plans.offerTitle'), render: (o) => (<span><strong>{L(o, 'title')}</strong>{L(o, 'description') && <span className="muted block">{L(o, 'description')}</span>}</span>) },
          { key: 'period', header: t('membership.period'), render: (o) => `${fmt.date(o.start_date)} → ${fmt.date(o.end_date)}` },
          { key: 'status', header: t('members.status'), render: (o) => <StatusBadge status={o.status} /> },
          {
            key: 'edit',
            header: t('common.action'),
            className: 'cell-actions',
            render: (o) => (
              <button type="button" className="btn btn-primary btn-xs" onClick={() => { setErrors({}); setForm({ ...o }); }}>
                <Pencil size={14} /> {t('common.edit')}
              </button>
            ),
          },
        ]}
      />

      {form && (
        <Modal
          title={form.id ? t('plans.editOffer') : t('plans.addOffer')}
          onClose={() => setForm(null)}
          footer={
            <>
              <button type="button" className="btn btn-light" onClick={() => setForm(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn-primary" onClick={save}>{t('common.save')}</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label={t('plans.titleEn')} error={errors.title_en}>
              <input dir="ltr" value={form.title_en} onChange={(e) => setForm({ ...form, title_en: e.target.value })} />
            </Field>
            <Field label={t('plans.titleAr')} error={errors.title_ar}>
              <input dir="rtl" lang="ar" value={form.title_ar} onChange={(e) => setForm({ ...form, title_ar: e.target.value })} />
            </Field>
            <Field label={t('plans.descEn')} error={errors.description_en}>
              <textarea dir="ltr" rows={3} value={form.description_en} onChange={(e) => setForm({ ...form, description_en: e.target.value })} />
            </Field>
            <Field label={t('plans.descAr')} error={errors.description_ar}>
              <textarea dir="rtl" lang="ar" rows={3} value={form.description_ar} onChange={(e) => setForm({ ...form, description_ar: e.target.value })} />
            </Field>
            <Field label={t('common.startDate')} error={errors.start_date}>
              <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label={t('common.endDate')} error={errors.end_date}>
              <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </Field>
          </div>
        </Modal>
      )}
    </Card>
  );
}
