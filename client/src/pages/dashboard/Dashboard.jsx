// Role dashboards (UC-01 step 3, D8) - layout from the Dashboard screenshot.
// Manager: total members, trainers, active members, revenue. Employee: member counts only.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { get } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, PersonCell } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';
import MembershipFlow from '../../components/membership/MembershipFlow.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [flow, setFlow] = useState(null);
  const isManager = user.role === 'manager';

  const load = useCallback(() => {
    get('/dashboard')
      .then(setData)
      .catch((e) => toast.error(message(e)));
  }, [toast, message]);
  useEffect(load, [load]);

  const s = data?.stats || {};
  const cards = isManager
    ? [
        { label: t('dashboard.totalMembers'), value: fmt.number(s.total_members) },
        { label: t('dashboard.totalTrainers'), value: fmt.number(s.total_trainers) },
        { label: t('dashboard.activeMembers'), value: fmt.number(s.active_members) },
        { label: t('dashboard.totalRevenue'), value: fmt.money(s.total_revenue), small: true },
      ]
    : [
        { label: t('dashboard.totalMembers'), value: fmt.number(s.total_members) },
        { label: t('dashboard.activeMembers'), value: fmt.number(s.active_members) },
        { label: t('dashboard.expiredMembers'), value: fmt.number(s.expired_members) },
      ];

  return (
    <div className="page">
      <PageHeader
        title={t('nav.dashboard')}
        actions={
          <>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => setFlow('register')}>
              <Plus size={18} /> {t('members.addMember')}
            </button>
            {isManager && (
              <button type="button" className="btn btn-outline btn-lg" onClick={() => navigate('/app/trainers?new=1')}>
                <Plus size={18} /> {t('trainers.addTrainer')}
              </button>
            )}
          </>
        }
      />

      <div className={`stat-grid stat-grid-${cards.length}`}>
        {cards.map((c) => (
          <div className="stat-card" key={c.label}>
            <strong className={c.small ? 'stat-small' : ''}>{data ? c.value : '—'}</strong>
            <span>{c.label}</span>
          </div>
        ))}
      </div>

      <div className="dashboard-grid">
        <Card title={t('dashboard.recentActivity')}>
          <DataTable
            rowKey="_k"
            loading={!data}
            rows={(data?.recent || []).map((r, i) => ({ ...r, _k: `${r.action}-${r.member_id}-${r.at}-${i}` }))}
            columns={[
              { key: 'name', header: t('dashboard.memberName'), render: (r) => <PersonCell name={r.full_name} sub={r.member_code} /> },
              {
                key: 'action',
                header: t('dashboard.action'),
                render: (r) => (r.action === 'payment' ? `${t('activity.payment')} · ${fmt.money(r.amount)}` : t(`activity.${r.action}`)),
              },
              { key: 'date', header: t('common.date'), render: (r) => fmt.dateTime(r.at) },
            ]}
          />
        </Card>
        <Card title={t('dashboard.quickActions')} className="quick-actions">
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => setFlow('register')}>
            <Plus size={18} /> {t('members.addMember')}
          </button>
          <button type="button" className="btn btn-primary btn-block btn-lg" onClick={() => setFlow('renew')}>
            <Plus size={18} /> {t('payments.addPayment')}
          </button>
          <button type="button" className="btn btn-outline btn-block btn-lg" onClick={() => navigate('/app/attendance')}>
            {t('attendance.recordAttendance')}
          </button>
        </Card>
      </div>

      {flow && (
        <MembershipFlow
          mode={flow}
          onClose={() => setFlow(null)}
          onDone={(_d, mode) => {
            toast.success(mode === 'register' ? t('membership.registered') : t('membership.renewed'));
            load();
          }}
        />
      )}
    </div>
  );
}
