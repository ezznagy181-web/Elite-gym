// About, Plans, Offers, Trainers and Contact pages (FR-01, UC-02, Business Requirements 1.2).
import { useState } from 'react';
import { Info, MapPin, Phone, Clock, Send, CheckCircle2, Dumbbell, HeartPulse, Users, Lock } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';
import { Notice, Field } from '../../components/common/ui.jsx';
import { usePublicData } from './usePublicData.js';
import { PlanCard, OfferCard, TrainerCard } from './PublicCards.jsx';
import { post } from '../../api/client.js';
import { useApiError } from '../../utils/useApiError.js';

function PageHero({ title, text }) {
  return (
    <section className="page-hero">
      <div className="container">
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
    </section>
  );
}

export function About() {
  const { t } = useLang();
  const facilities = [
    { icon: Dumbbell, key: 'weights' },
    { icon: HeartPulse, key: 'cardio' },
    { icon: Users, key: 'studio' },
    { icon: Lock, key: 'lockers' },
  ];
  const services = ['trainers', 'plans', 'women', 'assessment'];
  return (
    <>
      <PageHero title={t('public.about.title')} />
      <section className="section">
        <div className="container about-grid">
          <div className="about-text">
            {/* First sentence documented in the PDF, section 1.1.3; the rest is demo content. */}
            <p className="lead">{t('public.about.documented')}</p>
            <h2 className="sub-heading">{t('public.about.storyTitle')}</h2>
            <p>{t('public.about.story')}</p>
            <p>{t('public.about.mission')}</p>
            <h2 className="sub-heading">{t('public.about.facilitiesTitle')}</h2>
            <div className="facility-grid">
              {facilities.map((f) => (
                <div className="facility" key={f.key}>
                  <span className="facility-icon">
                    <f.icon size={20} />
                  </span>
                  <div>
                    <strong>{t(`public.about.facilities.${f.key}.title`)}</strong>
                    <p>{t(`public.about.facilities.${f.key}.text`)}</p>
                  </div>
                </div>
              ))}
            </div>
            <h2 className="sub-heading">{t('public.about.servicesTitle')}</h2>
            <ul className="check-list">
              {services.map((k) => (
                <li key={k}>
                  <CheckCircle2 size={18} /> {t(`public.about.services.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="about-facts">
            <ContactFacts />
            <div className="fact">
              <Info size={20} />
              <div>
                <strong>{t('public.about.howToJoin')}</strong>
                <span>{t('public.registerAtGym')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** Demo gym contact details: location, phone, opening hours (demo information, not real). */
export function ContactFacts() {
  const { t } = useLang();
  return (
    <>
      <div className="fact">
        <MapPin size={20} />
        <div>
          <strong>{t('public.contact.location')}</strong>
          <span>{t('public.info.address')}</span>
        </div>
      </div>
      <div className="fact">
        <Phone size={20} />
        <div>
          <strong>{t('public.contact.phone')}</strong>
          <span dir="ltr">{t('public.info.phone')}</span>
          <span dir="ltr">{t('public.info.mobile')}</span>
        </div>
      </div>
      <div className="fact">
        <Clock size={20} />
        <div>
          <strong>{t('public.contact.hours')}</strong>
          <span>{t('public.info.hoursWeek')}</span>
          <span>{t('public.info.hoursFri')}</span>
        </div>
      </div>
      <p className="demo-note">
        <Info size={14} /> {t('public.info.demoNote')}
      </p>
    </>
  );
}

export function Plans() {
  const { t } = useLang();
  const { plans = [], offers = [], loading } = usePublicData(['plans', 'offers']);
  return (
    <>
      <PageHero title={t('public.plans.title')} text={t('public.plans.lead')} />
      <section className="section">
        <div className="container">
          {!loading && plans.length === 0 && <Notice type="info" icon={Info}>{t('public.noPlans')}</Notice>}
          <div className="plan-grid">
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} />
            ))}
          </div>
          {offers.length > 0 && (
            <>
              <h2 className="sub-heading">{t('public.home.currentOffers')}</h2>
              <div className="offer-grid">
                {offers.map((o) => (
                  <OfferCard key={o.id} offer={o} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

export function Offers() {
  const { t } = useLang();
  const { plans = [], offers = [], loading } = usePublicData(['plans', 'offers']);
  return (
    <>
      <PageHero title={t('public.offers.title')} text={t('public.offers.lead')} />
      <section className="section">
        <div className="container">
          {loading && <p className="muted">{t('common.loading')}</p>}
          {!loading && offers.length === 0 && (
            <>
              {/* UC-02 2a / FR-01 alternative flow */}
              <Notice type="info" icon={Info}>{t('public.noOffers')}</Notice>
              <h2 className="sub-heading">{t('public.offers.regularPrices')}</h2>
              <div className="plan-grid">
                {plans.map((p) => (
                  <PlanCard key={p.id} plan={p} />
                ))}
              </div>
            </>
          )}
          <div className="offer-grid">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function Trainers() {
  const { t } = useLang();
  const { trainers = [], loading } = usePublicData(['trainers']);
  return (
    <>
      <PageHero title={t('public.trainers.title')} text={t('public.trainers.lead')} />
      <section className="section">
        <div className="container">
          {!loading && trainers.length === 0 && <Notice type="info" icon={Info}>{t('public.noTrainers')}</Notice>}
          <div className="trainer-grid trainer-grid-full">
            {trainers.map((tr) => (
              <TrainerCard key={tr.id} trainer={tr} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function Contact() {
  const { t } = useLang();
  const { message, fields } = useApiError();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = t('errors.INVALID_NAME');
    if (!/^01\d{9}$/.test(form.phone.trim())) errs.phone = t('errors.INVALID_PHONE');
    if (!form.message.trim()) errs.message = t('errors.REQUIRED');
    setErrors(errs);
    setError('');
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      await post('/public/inquiries', form);
      setSent(true);
      setForm({ name: '', phone: '', message: '' });
    } catch (err) {
      setErrors(fields(err));
      setError(message(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHero title={t('public.contact.title')} text={t('public.contact.lead')} />
      <section className="section">
        <div className="container contact-grid">
          <div className="contact-info">
            <ContactFacts />
            <Notice type="info" icon={Info}>{t('public.registerAtGym')}</Notice>
          </div>

          <form className="card contact-form" onSubmit={submit} noValidate>
            <h2 className="card-title">{t('public.contact.formTitle')}</h2>
            {sent && (
              <Notice type="success" icon={CheckCircle2}>{t('public.contact.sent')}</Notice>
            )}
            {error && <p className="form-error">{error}</p>}
            <Field label={t('public.contact.name')} error={errors.name}>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label={t('public.contact.phoneField')} error={errors.phone} hint={t('members.phoneHint')}>
              <input inputMode="numeric" dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label={t('public.contact.message')} error={errors.message}>
              <textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </Field>
            <p className="field-hint">{t('public.contact.privacy')}</p>
            <button type="submit" className="btn btn-primary btn-lg" disabled={busy}>
              <Send size={17} className="flip-rtl" /> {t('public.contact.send')}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
