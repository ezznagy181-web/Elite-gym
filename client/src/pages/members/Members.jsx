// Members list (M6): search, status filter, view; Add Member opens UC-03 registration.
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { get } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, PersonCell, SearchInput, FilterMenu, StatusBadge } from '../../components/common/ui.jsx';
import DataTable, { Pagination } from '../../components/common/DataTable.jsx';
import MembershipFlow from '../../components/membership/MembershipFlow.jsx';

const PAGE_SIZE = 10;

export default function Members() {
  const { t, fmt, L } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [query, setQuery] = useState(params.get('search') || '');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  // Top-bar search navigates here with ?search=
  useEffect(() => {
    const q = params.get('search') || '';
    setSearch(q);
    setQuery(q);
    setPage(1);
  }, [params]);

  // Search as you type (debounced)
  useEffect(() => {
    const id = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(() => {
    setLoading(true);
    get('/members', { search: query, status, page, pageSize: PAGE_SIZE })
      .then(setData)
      .catch((e) => toast.error(message(e)))
      .finally(() => setLoading(false));
  }, [query, status, page, toast, message]);
  useEffect(load, [load]);

  return (
    <div className="page">
      <PageHeader
        title={t('nav.members')}
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            <Plus size={17} /> {t('members.addMember')}
          </button>
        }
      />
      <div className="toolbar">
        <SearchInput
          value={search}
          onChange={setSearch}
          onSubmit={() => {
            setParams(search ? { search } : {});
          }}
          placeholder={t('members.searchPlaceholder')}
        />
        <FilterMenu
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: '', label: t('common.all') },
            { value: 'active', label: t('status.active') },
            { value: 'expired', label: t('status.expired') },
          ]}
        />
      </div>
      <Card title={t('members.tableTitle')}>
        <DataTable
          loading={loading}
          rows={data.items}
          columns={[
            { key: 'name', header: t('members.name'), render: (m) => <PersonCell name={m.full_name} sub={m.phone} /> },
            { key: 'code', header: t('members.memberId'), render: (m) => <span className="mono">{m.code}</span> },
            { key: 'joined', header: t('members.joinedDate'), render: (m) => fmt.dateTime(m.created_at) },
            { key: 'plan', header: t('members.plan'), render: (m) => L(m, 'plan_name') },
            { key: 'end', header: t('members.endDate'), render: (m) => fmt.date(m.end_date) },
            { key: 'status', header: t('members.status'), render: (m) => <StatusBadge status={m.status} /> },
            {
              key: 'view',
              header: '',
              className: 'cell-actions',
              render: (m) => (
                <button type="button" className="btn btn-light btn-xs" onClick={() => navigate(`/app/members/${m.id}`)}>
                  {t('common.view')}
                </button>
              ),
            },
          ]}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      </Card>

      {adding && (
        <MembershipFlow
          mode="register"
          onClose={() => setAdding(false)}
          onDone={(_d, mode) => {
            toast.success(mode === 'register' ? t('membership.registered') : t('membership.renewed'));
            load();
          }}
        />
      )}
    </div>
  );
}
