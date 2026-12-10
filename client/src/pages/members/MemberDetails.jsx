// Member details: record (Information Req. 1), edit personal details (M6), renew (UC-04),
// membership/payment history with receipts, recent check-ins.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, RefreshCw } from 'lucide-react';
import { get, put } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { Card, StatusBadge, Avatar, InfoRow, Field, EmptyState } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';
import MembershipFlow from '../../components/membership/MembershipFlow.jsx';
import ReceiptModal from '../../components/membership/ReceiptModal.jsx';

export default function MemberDetails() {
  const { id } = useParams();
  const { t, fmt, L } = useLang();
  const toast = useToast();
  const { message, fields } = useApiError();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [receipt, setReceipt] = useState(null);

  const load = useCallback(() => {
    get(`/members/${id}`)
      .then(setData)
      .catch((e) => (e.status === 404 ? setNotFound(true) : toast.error(message(e))));
  }, [id, toast, message]);
  useEffect(load, [load]);

  const saveEdit = async () => {
    try {
      await put(`/members/${id}`, editing);
      toast.success(t('members.updated'));
      setEditing(null);
      load();
    } catch (e) {
      setEditErrors(fields(e));
      if (e.code !== 'VALIDATION_ERROR') toast.error(message(e));
    }
  };

  if (notFound) return <EmptyState title={t('errors.MEMBER_NOT_FOUND')}><Link to="/app/members" className="btn btn-primary">{t('nav.members')}</Link></EmptyState>;
  if (!data) return <div className="page-loading">{t('common.loading')}</div>;
  const m = data.member;

  return (
    <div className="page">
      <Link to="/app/members" className="back-link">
        <ArrowLeft size={16} className="flip-rtl" /> {t('nav.members')}
      </Link>
      <div className="page-header">
        <div className="member-heading">
          <Avatar name={m.full_name} size={64} />
          <div>
            <h1 className="page-title">{m.full_name}</h1>
            <p className="page-subtitle">
              <span className="mono">{m.code}</span> · <StatusBadge status={m.status} />
            </p>
          </div>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" onClick={() => { setEditErrors({}); setEditing({ full_name: m.full_name, phone: m.phone, national_id: m.national_id }); }}>
            <Pencil size={16} /> {t('common.edit')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setRenewing(true)}>
            <RefreshCw size={16} /> {t('members.renew')}
          </button>
        </div>
      </div>

      <div className="details-grid">
        <Card title={t('members.recordTitle')}>
          <div className="info-list">
            <InfoRow label={t('members.memberId')} value={<span className="mono">{m.code}</span>} />
            <InfoRow label={t('members.fullName')} value={m.full_name} />
            <InfoRow label={t('members.phone')} value={<span dir="ltr">{m.phone}</span>} />
            <InfoRow label={t('members.nationalId')} value={<span dir="ltr" className="mono">{m.national_id}</span>} />
            <InfoRow label={t('members.plan')} value={L(m, 'plan_name')} />
            <InfoRow label={t('members.startDate')} value={fmt.date(m.start_date)} />
            <InfoRow label={t('members.endDate')} value={fmt.date(m.end_date)} />
            <InfoRow label={t('members.status')} value={<StatusBadge status={m.status} />} />
            <InfoRow label={t('members.joinedDate')} value={fmt.dateTime(m.created_at)} />
          </div>
        </Card>
        <Card title={t('members.recentCheckIns')} actions={<span className="muted">{t('members.totalVisits', { n: fmt.number(data.total_visits) })}</span>}>
          <DataTable
            rows={data.attendance}
            emptyText={t('attendance.none')}
            columns={[
              { key: 'date', header: t('common.date'), render: (a) => fmt.date(a.check_in_date) },
              { key: 'time', header: t('attendance.checkInTime'), render: (a) => fmt.time(a.check_in_time) },
            ]}
          />
        </Card>
      </div>

      <Card title={t('members.history')}>
        <DataTable
          rows={data.memberships}
          columns={[
            { key: 'created', header: t('common.date'), render: (r) => fmt.dateTime(r.created_at) },
            { key: 'type', header: t('members.type'), render: (r) => t(`membership.type.${r.type}`) },
            { key: 'plan', header: t('members.plan'), render: (r) => L(r, 'plan_name') },
            { key: 'period', header: t('membership.period'), render: (r) => `${fmt.date(r.start_date)} → ${fmt.date(r.end_date)}` },
            { key: 'price', header: t('payments.amount'), render: (r) => fmt.money(r.price) },
            {
              key: 'receipt',
              header: t('payments.paymentId'),
              className: 'cell-actions',
              render: (r) =>
                r.payment_id ? (
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => setReceipt(r.payment_id)}>
                    {r.payment_code}
                  </button>
                ) : (
                  '—'
                ),
            },
          ]}
        />
      </Card>

      {renewing && (
        <MembershipFlow
          mode="renew"
          member={m}
          onClose={() => setRenewing(false)}
          onDone={() => {
            toast.success(t('membership.renewed'));
            load();
          }}
        />
      )}
      {receipt && <ReceiptModal paymentId={receipt} onClose={() => setReceipt(null)} />}
      {editing && (
        <Modal
          title={t('members.editTitle')}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>{t('common.cancel')}</button>
              <button type="button" className="btn btn-primary" onClick={saveEdit}>{t('common.save')}</button>
            </>
          }
        >
          <div className="form-grid">
            <Field label={t('members.fullName')} error={editErrors.full_name} className="span-2">
              <input value={editing.full_name} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} />
            </Field>
            <Field label={t('members.phone')} error={editErrors.phone} hint={t('members.phoneHint')}>
              <input dir="ltr" inputMode="numeric" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
            </Field>
            <Field label={t('members.nationalId')} error={editErrors.national_id} hint={t('members.nationalIdHint')}>
              <input dir="ltr" inputMode="numeric" value={editing.national_id} onChange={(e) => setEditing({ ...editing, national_id: e.target.value })} />
            </Field>
            <p className="field-hint span-2">{t('members.datesNote')}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
