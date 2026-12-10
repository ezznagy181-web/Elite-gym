/**
 * Front-desk flow for UC-03 Register New Member and UC-04 Renew Membership,
 * both including UC-05 Record Payment (cash only).
 *
 *  register: details -> (duplicate check by National ID) -> plan -> payment -> done
 *  renew:    find member -> plan -> payment -> done
 *
 * Nothing is saved until the payment is confirmed. Cancelling at any step leaves the
 * membership unchanged (UC-04 4a). An amount less than due does not activate the membership
 * (FR-03 alternative flow).
 */
import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, Receipt } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import { Field, Notice, PersonCell, SearchInput, StatusBadge, InfoRow } from '../common/ui.jsx';
import ReceiptModal from './ReceiptModal.jsx';
import { get, post } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useApiError } from '../../utils/useApiError.js';

const PHONE_RE = /^01\d{9}$/;
const NID_RE = /^\d{14}$/;

export default function MembershipFlow({ mode: initialMode = 'register', member: initialMember = null, onClose, onDone }) {
  const { t, fmt, L } = useLang();
  const { message, fields } = useApiError();
  const [mode, setMode] = useState(initialMode);
  const [step, setStep] = useState(initialMode === 'register' ? 'details' : initialMember ? 'plan' : 'member');
  const [member, setMember] = useState(initialMember);
  const [details, setDetails] = useState({ full_name: '', phone: '', national_id: '' });
  const [errors, setErrors] = useState({});
  const [existing, setExisting] = useState(null);
  const [plans, setPlans] = useState([]);
  const [planId, setPlanId] = useState(null);
  const [quote, setQuote] = useState(null);
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);
  // member search (renew)
  const [query, setQuery] = useState('');
  const [found, setFound] = useState(null);

  useEffect(() => {
    get('/plans', { offered: 1 })
      .then((d) => {
        setPlans(d.items);
        if (d.items.length === 1) setPlanId(d.items[0].id);
      })
      .catch((e) => setFormError(message(e)));
  }, [message]);

  // FR-02 step 2: the system calculates price and dates for the chosen plan.
  useEffect(() => {
    if (!planId || step !== 'plan') return;
    setQuote(null);
    post('/members/quote', { plan_id: planId, member_id: mode === 'renew' ? member?.id : undefined })
      .then(setQuote)
      .catch((e) => setFormError(message(e)));
  }, [planId, step, mode, member, message]);

  const title =
    step === 'done'
      ? t('membership.doneTitle')
      : mode === 'register'
        ? t('membership.registerTitle')
        : t('membership.renewTitle');

  // ---- Step: member details (register) ----
  const submitDetails = async () => {
    const e = {};
    if (details.full_name.trim().length < 2) e.full_name = t('errors.INVALID_NAME');
    if (!PHONE_RE.test(details.phone.trim())) e.phone = t('errors.INVALID_PHONE');
    if (!NID_RE.test(details.national_id.trim())) e.national_id = t('errors.INVALID_NATIONAL_ID');
    setErrors(e);
    setExisting(null);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      // UC-03 step 2: check the customer is not already registered (D13).
      const d = await get('/members/lookup', { national_id: details.national_id.trim() });
      if (d.exists) setExisting(d.member);
      else setStep('plan');
    } catch (err) {
      setFormError(message(err));
    } finally {
      setBusy(false);
    }
  };

  // UC-03 2a: customer already exists -> renew instead (UC-04)
  const switchToRenew = (m) => {
    setMode('renew');
    setMember(m);
    setExisting(null);
    setStep('plan');
  };

  // ---- Step: find member (renew) ----
  const searchMember = async (q) => {
    if (!q.trim()) return;
    setBusy(true);
    try {
      const d = await get('/members', { search: q.trim(), pageSize: 8 });
      setFound(d.items);
    } catch (err) {
      setFormError(message(err));
    } finally {
      setBusy(false);
    }
  };

  // ---- Step: payment (UC-05) ----
  const confirmPayment = async () => {
    setFormError('');
    const received = Number(amount);
    if (amount === '' || !Number.isFinite(received) || received < 0) {
      setErrors({ amount: t('errors.INVALID_NUMBER') });
      return;
    }
    setErrors({});
    if (received < quote.amount_due) {
      // FR-03 alternative flow / UC-05 2a
      setFormError(t('errors.AMOUNT_LESS_THAN_DUE'));
      return;
    }
    setBusy(true);
    try {
      const d =
        mode === 'register'
          ? await post('/members/register', { ...details, plan_id: planId, amount_received: received })
          : await post(`/members/${member.id}/renew`, { plan_id: planId, amount_received: received });
      setResult(d);
      setStep('done');
      onDone?.(d, mode);
    } catch (err) {
      if (err.code === 'ALREADY_REGISTERED') {
        setStep('details');
        setExisting(err.data.member);
      } else if (err.code === 'VALIDATION_ERROR') {
        setErrors(fields(err));
        setStep(mode === 'register' ? 'details' : 'plan');
      } else {
        setFormError(message(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const selectedPlan = plans.find((p) => p.id === planId);
  const memberName = mode === 'register' ? details.full_name : member?.full_name;

  if (showReceipt && result) {
    return <ReceiptModal paymentId={result.payment_id} onClose={onClose} />;
  }

  const steps = mode === 'register' ? ['details', 'plan', 'payment'] : ['member', 'plan', 'payment'];

  let footer = null;
  if (step === 'details') {
    footer = (
      <>
        <button type="button" className="btn btn-light" onClick={onClose}>{t('common.cancel')}</button>
        <button type="button" className="btn btn-primary" onClick={submitDetails} disabled={busy}>{t('common.next')}</button>
      </>
    );
  } else if (step === 'member') {
    footer = <button type="button" className="btn btn-light" onClick={onClose}>{t('common.cancel')}</button>;
  } else if (step === 'plan') {
    footer = (
      <>
        <button
          type="button"
          className="btn btn-light"
          onClick={() => {
            if (mode === 'register') setStep('details');
            else if (initialMode === 'register') {
              // came here through "renew instead" -> back to the customer data form
              setMode('register');
              setMember(null);
              setStep('details');
            } else if (initialMember) onClose();
            else setStep('member');
          }}
        >
          {mode === 'renew' && initialMember ? t('common.cancel') : t('common.back')}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => { setFormError(''); setStep('payment'); }} disabled={!quote}>
          {t('common.next')}
        </button>
      </>
    );
  } else if (step === 'payment') {
    footer = (
      <>
        <button type="button" className="btn btn-light" onClick={onClose}>{t('membership.cancelPayment')}</button>
        <button type="button" className="btn btn-primary" onClick={confirmPayment} disabled={busy}>{t('membership.confirmPayment')}</button>
      </>
    );
  } else if (step === 'done') {
    footer = (
      <>
        <button type="button" className="btn btn-light" onClick={onClose}>{t('common.close')}</button>
        <button type="button" className="btn btn-primary" onClick={() => setShowReceipt(true)}>
          <Receipt size={16} /> {t('membership.viewReceipt')}
        </button>
      </>
    );
  }

  return (
    <Modal title={title} onClose={onClose} footer={footer} size="md">
      {step !== 'done' && (
        <ol className="stepper">
          {steps.map((s, i) => (
            <li key={s} className={`${s === step ? 'current' : ''} ${steps.indexOf(step) > i ? 'done' : ''}`}>
              <span>{i + 1}</span> {t(`membership.steps.${s}`)}
            </li>
          ))}
        </ol>
      )}

      {formError && <p className="form-error">{formError}</p>}

      {step === 'details' && (
        <div className="form-grid">
          <Field label={t('members.fullName')} error={errors.full_name} className="span-2">
            <input value={details.full_name} onChange={(e) => setDetails({ ...details, full_name: e.target.value })} autoFocus />
          </Field>
          <Field label={t('members.phone')} error={errors.phone} hint={t('members.phoneHint')}>
            <input inputMode="numeric" dir="ltr" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
          </Field>
          <Field label={t('members.nationalId')} error={errors.national_id} hint={t('members.nationalIdHint')}>
            <input inputMode="numeric" dir="ltr" value={details.national_id} onChange={(e) => setDetails({ ...details, national_id: e.target.value })} />
          </Field>
          {existing && (
            <div className="span-2">
              <Notice type="warning" icon={AlertTriangle}>
                <p>{t('membership.alreadyRegistered', { code: existing.code, name: existing.full_name })}</p>
                <button type="button" className="btn btn-primary btn-sm mt-8" onClick={() => switchToRenew(existing)}>
                  {t('membership.renewInstead')}
                </button>
              </Notice>
            </div>
          )}
        </div>
      )}

      {step === 'member' && (
        <div>
          <SearchInput value={query} onChange={setQuery} onSubmit={searchMember} placeholder={t('membership.searchMember')} autoFocus />
          <p className="field-hint mt-8">{t('membership.searchHint')}</p>
          {found && found.length === 0 && <p className="muted mt-16">{t('common.noRecords')}</p>}
          {found && found.length > 0 && (
            <ul className="pick-list">
              {found.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => { setMember(m); setStep('plan'); }}>
                    <PersonCell name={m.full_name} sub={`${m.code} · ${m.phone}`} />
                    <span className="pick-meta">
                      <StatusBadge status={m.status} />
                      <span className="muted">{t('members.endDate')}: {fmt.date(m.end_date)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {step === 'plan' && (
        <div>
          {member && mode === 'renew' && (
            <div className="summary-box">
              <PersonCell name={member.full_name} sub={member.code} />
              <span className="pick-meta">
                <StatusBadge status={member.status} />
                <span className="muted">{t('members.endDate')}: {fmt.date(member.end_date)}</span>
              </span>
            </div>
          )}
          <h3 className="section-label">{t('membership.choosePlan')}</h3>
          {plans.length === 0 && <Notice type="warning" icon={Info}>{t('membership.noPlans')}</Notice>}
          <div className="plan-options">
            {plans.map((p) => (
              <button type="button" key={p.id} className={`plan-option ${p.id === planId ? 'selected' : ''}`} onClick={() => setPlanId(p.id)}>
                <strong>{L(p, 'name')}</strong>
                <span>{t('plans.months', { n: fmt.number(p.duration_months) })}</span>
                <span className="plan-option-price">{fmt.money(p.price)}</span>
              </button>
            ))}
          </div>
          {quote && (
            <div className="quote">
              <InfoRow label={t('membership.amountDue')} value={<strong>{fmt.money(quote.amount_due)}</strong>} />
              <InfoRow label={t('members.startDate')} value={fmt.date(quote.start_date)} />
              <InfoRow label={t('members.endDate')} value={fmt.date(quote.end_date)} />
            </div>
          )}
        </div>
      )}

      {step === 'payment' && quote && (
        <div>
          <div className="quote">
            <InfoRow label={t('membership.member')} value={memberName} />
            <InfoRow label={t('membership.plan')} value={selectedPlan ? L(selectedPlan, 'name') : ''} />
            <InfoRow label={t('membership.period')} value={`${fmt.date(quote.start_date)} → ${fmt.date(quote.end_date)}`} />
            <InfoRow label={t('receipt.method')} value={t('payments.cash')} />
          </div>
          <div className="amount-due">
            <span>{t('membership.amountDue')}</span>
            <strong>{fmt.money(quote.amount_due)}</strong>
          </div>
          <Field label={t('membership.amountReceived')} error={errors.amount}>
            <input type="number" min="0" inputMode="numeric" dir="ltr" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </Field>
          <p className="field-hint">{t('membership.cashOnly')}</p>
        </div>
      )}

      {step === 'done' && result && (
        <div className="done-box">
          <CheckCircle2 size={48} />
          <h3>{mode === 'register' ? t('membership.registered') : t('membership.renewed')}</h3>
          <div className="quote">
            <InfoRow label={t('members.memberId')} value={<strong>{result.member.code}</strong>} />
            <InfoRow label={t('members.name')} value={result.member.full_name} />
            <InfoRow label={t('receipt.paymentId')} value={result.payment_code} />
            <InfoRow label={t('members.endDate')} value={fmt.date(result.member.end_date)} />
            <InfoRow label={t('members.status')} value={<StatusBadge status={result.member.status} />} />
          </div>
        </div>
      )}
    </Modal>
  );
}
