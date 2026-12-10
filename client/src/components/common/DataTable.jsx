import { ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';

/**
 * columns: [{ key, header, render?(row), className? }]
 */
export default function DataTable({ columns, rows, rowKey = 'id', loading, emptyText, rowClassName }) {
  const { t } = useLang();
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={c.className}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={columns.length} className="table-message">
                {t('common.loading')}
              </td>
            </tr>
          )}
          {!loading && rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="table-message">
                {emptyText || t('common.noRecords')}
              </td>
            </tr>
          )}
          {!loading &&
            rows.map((r) => (
              <tr key={r[rowKey]} className={rowClassName ? rowClassName(r) : undefined}>
                {columns.map((c) => (
                  <td key={c.key} className={c.className} data-label={typeof c.header === 'string' ? c.header : undefined}>
                    {c.render ? c.render(r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, pageSize, total, onChange }) {
  const { t, fmt } = useLang();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  return (
    <div className="pagination">
      <span className="muted">{t('common.pageOf', { page: fmt.number(page), pages: fmt.number(pages), total: fmt.number(total) })}</span>
      <div className="pagination-buttons">
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(1)} aria-label={t('common.firstPage')}>
          <ChevronsLeft size={16} className="flip-rtl" />
        </button>
        <button type="button" className="page-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t('common.previous')}>
          <ChevronLeft size={16} className="flip-rtl" />
        </button>
        <button type="button" className="page-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label={t('common.next')}>
          <ChevronRight size={16} className="flip-rtl" />
        </button>
      </div>
    </div>
  );
}
