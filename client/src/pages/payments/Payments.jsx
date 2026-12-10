// Payment records (P4) with receipts (FR-03). "Add Payment" opens the renewal flow so every
// payment belongs to a membership (D19). Cash only.
import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { get } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, SearchInput, Field } from '../../components/common/ui.jsx';
import DataTable, { Pagination } from '../../components/common/DataTable.jsx';
import MembershipFlow from '../../components/membership/MembershipFlow.jsx';
import ReceiptModal from '../../components/membership/ReceiptModal.jsx';

const PAGE_SIZE = 10;

export default function Payments() {
  const { t, fmt } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [receipt, setReceipt] = useState(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(() => {
    setLoading(true);
    get('/payments', { search: query, ...filters, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [query, filters, page, toast, message]);
  useEffect(load, [load]);

  return (
    <div className="page">
      <PageHeader
        title={t('nav.payments')}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={17} /> {t('payments.addPayment')}
          </button>
        }
      />
      <div className="toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder={t('payments.searchPlaceholder')} />
        <div className="date-filters">
          <Field label={t('common.from')}>
            <input type="date" value={filters.from} onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setPage(1); }} />
          </Field>
          <Field label={t('common.to')}>
            <input type="date" value={filters.to} onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setPage(1); }} />
          </Field>
        </div>
      </div>
      <Card>
        <DataTable
          loading={loading}
          rows={data.items}
          columns={[
            { key: 'code', header: t('payments.paymentId'), render: (p) => <span className="mono">{p.code}</span> },
            { key: 'member_code', header: t('members.memberId'), render: (p) => <span className="mono">{p.member_code}</span> },
            { key: 'member', header: t('members.name'), render: (p) => p.member_name },
            { key: 'date', header: t('common.date'), render: (p) => fmt.date(p.paid_at) },
            { key: 'method', header: t('payments.method'), render: () => t('payments.cash') },
            { key: 'amount', header: t('payments.amount'), render: (p) => <strong>{fmt.money(p.amount)}</strong> },
            {
              key: 'action',
              header: t('common.action'),
              className: 'cell-actions',
              render: (p) => (
                <button type="button" className="btn btn-primary btn-xs" onClick={() => setReceipt(p.id)}>
                  {t('payments.viewReceipt')}
                </button>
              ),
            },
          ]}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      </Card>

      {receipt && <ReceiptModal paymentId={receipt} onClose={() => setReceipt(null)} />}
      {adding && (
        <MembershipFlow
          mode="renew"
          onClose={() => setAdding(false)}
          onDone={() => {
            toast.success(t('payments.added'));
            load();
          }}
        />
      )}
    </div>
  );
}
