// Payment receipt (FR-03, UC-05): view and print. Layout follows the "Payment Receipt" screenshot.
import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import { Avatar, Logo } from '../common/ui.jsx';
import { get } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useApiError } from '../../utils/useApiError.js';

export default function ReceiptModal({ paymentId, onClose }) {
  const { t, fmt, L } = useLang();
  const { message } = useApiError();
  const [payment, setPayment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get(`/payments/${paymentId}`)
      .then((d) => setPayment(d.payment))
      .catch((e) => setError(message(e)));
  }, [paymentId, message]);

  return (
    <Modal
      title={t('receipt.title')}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-light" onClick={onClose}>
            {t('common.close')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()} disabled={!payment}>
            <Printer size={16} /> {t('receipt.print')}
          </button>
        </>
      }
    >
      {error && <p className="form-error">{error}</p>}
      {!payment && !error && <p className="muted">{t('common.loading')}</p>}
      {payment && (
        <div className="receipt print-area">
          <div className="print-only receipt-print-head">
            <Logo compact />
            <h2>{t('receipt.title')}</h2>
          </div>
          <span className="receipt-label">{t('receipt.memberName')}</span>
          <div className="receipt-member">
            <Avatar name={payment.member_name} size={40} />
            <div>
              <strong>{payment.member_name}</strong>
              <span className="muted">{payment.member_code}</span>
            </div>
          </div>
          <div className="receipt-grid">
            <div>
              <span className="receipt-label">{t('receipt.paymentId')}</span>
              <strong>{payment.code}</strong>
            </div>
            <div>
              <span className="receipt-label">{t('receipt.amount')}</span>
              <strong className="receipt-amount">{fmt.money(payment.amount)}</strong>
            </div>
            <div>
              <span className="receipt-label">{t('receipt.date')}</span>
              <strong>{fmt.dateTime(payment.paid_at)}</strong>
            </div>
            <div>
              <span className="receipt-label">{t('receipt.method')}</span>
              <strong>{t('payments.cash')}</strong>
            </div>
            <div>
              <span className="receipt-label">{t('receipt.plan')}</span>
              <strong>
                {L(payment, 'plan_name')} · {t(`membership.type.${payment.type}`)}
              </strong>
            </div>
            <div>
              <span className="receipt-label">{t('receipt.period')}</span>
              <strong>
                {fmt.date(payment.start_date)} → {fmt.date(payment.end_date)}
              </strong>
            </div>
            <div className="receipt-wide">
              <span className="receipt-label">{t('receipt.recordedBy')}</span>
              <strong>{payment.recorded_by_name || '—'}</strong>
            </div>
          </div>
          <p className="print-only receipt-foot">Abu Homs Gym · {t('public.location')}</p>
        </div>
      )}
    </Modal>
  );
}
