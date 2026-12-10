// FR-01 / UC-02: gym information and current offers; plans and trainers previews.
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Info } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';
import { Notice } from '../../components/common/ui.jsx';
import { usePublicData } from './usePublicData.js';
import { PlanCard, OfferCard, TrainerCard, SectionTitle } from './PublicCards.jsx';
import emblem from '../../assets/emblem.png';

export default function Home() {
  const { t } = useLang();
  const { plans = [], offers = [], trainers = [], loading } = usePublicData(['plans', 'offers', 'trainers']);

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="eyebrow">
              <MapPin size={15} /> {t('public.location')}
            </span>
            <h1>
              {t('public.home.title1')} <span className="text-red">{t('public.home.title2')}</span>
            </h1>
            <p>{t('public.home.lead')}</p>
            <div className="hero-actions">
              <Link to="/plans" className="btn btn-primary btn-lg">
                {t('public.home.viewPlans')} <ArrowRight size={18} className="flip-rtl" />
              </Link>
              <Link to="/contact" className="btn btn-outline btn-lg">
                {t('public.nav.contact')}
              </Link>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-ring">
              <img src={emblem} alt="" />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionTitle eyebrow={t('public.nav.offers')} title={t('public.home.currentOffers')} />
          {!loading && offers.length === 0 && (
            // UC-02 2a: no active offers -> only regular prices are shown
            <Notice type="info" icon={Info}>{t('public.noOffers')}</Notice>
          )}
          <div className="offer-grid">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section-gray">
        <div className="container">
          <SectionTitle eyebrow={t('public.nav.plans')} title={t('public.plans.title')} text={t('public.plans.lead')} />
          <div className="plan-grid">
            {plans.map((p) => (
              <PlanCard key={p.id} plan={p} />
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionTitle eyebrow={t('public.nav.trainers')} title={t('public.trainers.title')} />
          <div className="trainer-grid">
            {trainers.slice(0, 3).map((tr) => (
              <TrainerCard key={tr.id} trainer={tr} showSchedule={false} />
            ))}
          </div>
          <div className="center mt-24">
            <Link to="/trainers" className="btn btn-outline">
              {t('public.home.allTrainers')} <ArrowRight size={16} className="flip-rtl" />
            </Link>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-inner">
          <div>
            <h2>{t('public.home.ctaTitle')}</h2>
            <p>{t('public.registerAtGym')}</p>
          </div>
          <Link to="/contact" className="btn btn-primary btn-lg">
            {t('public.home.ctaButton')}
          </Link>
        </div>
      </section>
    </>
  );
}
