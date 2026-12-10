/**
 * FR-04 / UC-06 Record Attendance (check-in only).
 * 1. Find the member by ID or phone  2. System checks membership status  3. Saves date & time.
 * 2a. Expired -> offer renewal (UC-04); otherwise check-in is refused.
 * One check-in per member per day (C1).
 */
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { get, post } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, PersonCell, SearchInput, StatusBadge, Field } from '../../components/common/ui.jsx';
import DataTable, { Pagination } from '../../components/common/DataTable.jsx';
import Modal from '../../components/common/Modal.jsx';
import MembershipFlow from '../../components/membership/MembershipFlow.jsx';

const PAGE_SIZE = 10;

export default function Attendance() {
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const [lookup, setLookup] = useState('');
  const [busy, setBusy] = useState(false);
  const [choices, setChoices] = useState(null); // several members share a phone
  const [expired, setExpired] = useState(null); // { member }
  const [renewFor, setRenewFor] = useState(null);
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    get('/attendance', { ...filters, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [filters, page, toast, message]);
  useEffect(load, [load]);

  const checkIn = async (member) => {
    setBusy(true);
    try {
      const d = await post('/attendance/check-in', { member_id: member.id });
      toast.success(t('attendance.recorded', { name: d.attendance.member_name, time: fmt.time(d.attendance.check_in_time) }));
      setLookup('');
      setChoices(null);
      setPage(1);
      load();
    } catch (err) {
      if (err.code === 'MEMBERSHIP_EXPIRED') {
        setChoices(null);
        setExpired(err.data.member);
      } else if (err.code === 'ALREADY_CHECKED_IN') {
        toast.error(t('errors.ALREADY_CHECKED_IN', { name: err.data.member?.full_name, time: fmt.time(err.data.check_in_time) }));
      } else {
        toast.error(message(err));
      }
    } finally {
      setBusy(false);
    }
  };

  // Step 1: find member by ID or phone
  const find = async () => {
    const q = lookup.trim();
    if (!q) {
      toast.error(t('attendance.enterIdOrPhone'));
      return;
    }
    setBusy(true);
    try {
      const d = await get('/members/find', { q });
      if (d.items.length === 0) toast.error(t('errors.MEMBER_NOT_FOUND'));
      else if (d.items.length === 1) await checkIn(d.items[0]);
      else setChoices(d.items);
    } catch (err) {
      toast.error(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <PageHeader title={t('nav.attendance')} subtitle={t('attendance.subtitle')} />
      <div className="toolbar">
        <SearchInput value={lookup} onChange={setLookup} onSubmit={find} placeholder={t('attendance.searchPlaceholder')} autoFocus />
        <button type="button" className="btn btn-primary" onClick={find} disabled={busy}>
          {t('attendance.checkIn')}
        </button>
      </div>

      <Card
        title={t('attendance.log')}
        actions={
          <div className="date-filters">
            <Field label={t('common.from')}>
              <input type="date" value={filters.from} onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setPage(1); }} />
            </Field>
            <Field label={t('common.to')}>
              <input type="date" value={filters.to} onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setPage(1); }} />
            </Field>
          </div>
        }
      >
        <DataTable
          loading={loading}
          rows={data.items}
          emptyText={t('attendance.none')}
          columns={[
            { key: 'date', header: t('common.date'), render: (a) => fmt.date(a.check_in_date) },
            { key: 'member', header: t('dashboard.memberName'), render: (a) => <PersonCell name={a.member_name} /> },
            { key: 'code', header: t('members.memberId'), render: (a) => <span className="mono">{a.member_code}</span> },
            { key: 'time', header: t('attendance.checkInTime'), render: (a) => fmt.time(a.check_in_time) },
            { key: 'by', header: t('attendance.recordedBy'), render: (a) => a.recorded_by_name || '—' },
          ]}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      </Card>

      {choices && (
        <Modal title={t('attendance.chooseMember')} onClose={() => setChoices(null)}>
          <ul className="pick-list">
            {choices.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => checkIn(m)} disabled={busy}>
                  <PersonCell name={m.full_name} sub={`${m.code} · ${m.phone}`} />
                  <StatusBadge status={m.status} />
                </button>
              </li>
            ))}
          </ul>
        </Modal>
      )}

      {expired && (
        <Modal
          title={t('attendance.refusedTitle')}
          size="sm"
          onClose={() => setExpired(null)}
          footer={
            <>
              <button type="button" className="btn btn-light" onClick={() => setExpired(null)}>{t('common.close')}</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const d = await get(`/members/${expired.id}`).catch(() => null);
                  setRenewFor(d?.member || expired);
                  setExpired(null);
                }}
              >
                <RefreshCw size={16} /> {t('members.renew')}
              </button>
            </>
          }
        >
          <div className="refused">
            <AlertTriangle size={40} />
            <p>
              <strong>{expired.full_name}</strong> ({expired.code})
            </p>
            <p>{t('attendance.expiredText', { date: fmt.date(expired.end_date) })}</p>
          </div>
        </Modal>
      )}

      {renewFor && (
        <MembershipFlow
          mode="renew"
          member={renewFor}
          onClose={() => setRenewFor(null)}
          onDone={(d) => {
            // UC-04 extends UC-06: after renewal, the check-in proceeds (D30).
            toast.success(t('membership.renewed'));
            checkIn(d.member);
          }}
        />
      )}
    </div>
  );
}
