// FR-05 / UC-08 Generate Reports (Manager): report type + period -> totals -> display / print.
// UC-08 2a: if there is no data for the period, a message is shown.
import { useState } from 'react';
import { Printer, BarChart3, Info } from 'lucide-react';
import { get } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, Tabs, Field, Notice, Logo } from '../../components/common/ui.jsx';
import DataTable from '../../components/common/DataTable.jsx';

const pad = (n) => String(n).padStart(2, '0');
const ds = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function Reports() {
  const { t, fmt, L } = useLang();
  const { message } = useApiError();
  const now = new Date();
  const [type, setType] = useState('membership');
  const [from, setFrom] = useState(ds(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(ds(now));
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setError('');
    if (!from || !to || to < from) {
      setError(t('errors.INVALID_PERIOD'));
      return;
    }
    setBusy(true);
    try {
      const path = type === 'payments' ? '/reports/payments' : type === 'attendance' ? '/reports/attendance' : '/reports/membership';
      const d = await get(path, { from, to });
      setReport({ ...d, type });
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  };

  const changeType = (v) => {
    setType(v);
    setReport(null);
  };

  let totals = [];
  let columns = [];
  if (report?.type === 'membership') {
    totals = [
      { label: t('reports.newMembers'), value: fmt.number(report.totals.new_members) },
      { label: t('reports.renewals'), value: fmt.number(report.totals.renewals) },
    ];
    columns = [
      { key: 'date', header: t('common.date'), render: (r) => fmt.date(r.date) },
      { key: 'member', header: t('members.name'), render: (r) => r.member_name },
      { key: 'code', header: t('members.memberId'), render: (r) => <span className="mono">{r.member_code}</span> },
      { key: 'type', header: t('members.type'), render: (r) => t(`membership.type.${r.type}`) },
      { key: 'plan', header: t('members.plan'), render: (r) => L(r, 'plan_name') },
      { key: 'period', header: t('membership.period'), render: (r) => `${fmt.date(r.start_date)} → ${fmt.date(r.end_date)}` },
    ];
  } else if (report?.type === 'payments') {
    totals = [
      { label: t('reports.totalIncome'), value: fmt.money(report.totals.total_income) },
      { label: t('reports.paymentsCount'), value: fmt.number(report.totals.payments_count) },
    ];
    columns = [
      { key: 'date', header: t('common.date'), render: (r) => fmt.date(r.paid_at) },
      { key: 'code', header: t('payments.paymentId'), render: (r) => <span className="mono">{r.code}</span> },
      { key: 'member', header: t('members.name'), render: (r) => r.member_name },
      { key: 'type', header: t('members.type'), render: (r) => t(`membership.type.${r.type}`) },
      { key: 'plan', header: t('members.plan'), render: (r) => L(r, 'plan_name') },
      { key: 'method', header: t('payments.method'), render: () => t('payments.cash') },
      { key: 'amount', header: t('payments.amount'), render: (r) => fmt.money(r.amount) },
    ];
  } else if (report?.type === 'attendance') {
    totals = [
      { label: t('reports.totalCheckIns'), value: fmt.number(report.totals.total_check_ins) },
      { label: t('reports.daysWithCheckIns'), value: fmt.number(report.totals.days_with_check_ins) },
    ];
    columns = [
      { key: 'date', header: t('common.date'), render: (r) => { const [y, m, d] = r.date.split('-').map(Number); return `${fmt.weekday(new Date(y, m - 1, d).getDay())} · ${fmt.date(r.date)}`; } },
      { key: 'count', header: t('reports.checkIns'), render: (r) => fmt.number(r.check_ins) },
    ];
  }

  return (
    <div className="page">
      <PageHeader title={t('nav.reports')} subtitle={t('reports.subtitle')} />
      <Tabs
        value={type}
        onChange={changeType}
        tabs={[
          { value: 'membership', label: t('reports.membership') },
          { value: 'payments', label: t('reports.payments') },
          { value: 'attendance', label: t('reports.attendance') },
        ]}
      />
      <Card>
        <div className="report-form">
          <Field label={t('common.from')}>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label={t('common.to')}>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <button type="button" className="btn btn-primary" onClick={generate} disabled={busy}>
            <BarChart3 size={16} /> {t('reports.generate')}
          </button>
          {report && !report.empty && (
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={16} /> {t('reports.print')}
            </button>
          )}
        </div>
        {error && <p className="form-error">{error}</p>}
      </Card>

      {report && report.empty && <Notice type="info" icon={Info}>{t('reports.noData')}</Notice>}

      {report && !report.empty && (
        <div className="print-area report-output">
          <div className="print-only report-print-head">
            <Logo compact />
          </div>
          <div className="report-heading">
            <h2>{t(`reports.${report.type}`)}</h2>
            <span className="muted">
              {t('reports.periodLabel', { from: fmt.date(report.from), to: fmt.date(report.to) })}
            </span>
          </div>
          <div className={`stat-grid stat-grid-${totals.length}`}>
            {totals.map((c) => (
              <div className="stat-card" key={c.label}>
                <strong>{c.value}</strong>
                <span>{c.label}</span>
              </div>
            ))}
          </div>
          <Card>
            <DataTable rows={report.rows} rowKey={report.type === 'attendance' ? 'date' : 'id'} columns={columns} />
          </Card>
        </div>
      )}
    </div>
  );
}
