// Cards shared by the public pages.
import { Clock, CalendarDays, BadgePercent, Award } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';
import { Avatar } from '../../components/common/ui.jsx';

export function PlanCard({ plan }) {
  const { t, fmt, L } = useLang();
  return (
    <article className="plan-card">
      <h3>{L(plan, 'name')}</h3>
      <div className="plan-price">
        <strong>{fmt.money(plan.price)}</strong>
      </div>
      <p className="plan-duration">
        <CalendarDays size={16} /> {t('plans.months', { n: fmt.number(plan.duration_months) })}
      </p>
      <p className="plan-note">{t('public.registerAtGym')}</p>
    </article>
  );
}

export function OfferCard({ offer }) {
  const { t, fmt, L } = useLang();
  return (
    <article className="offer-card">
      <span className="offer-icon">
        <BadgePercent size={22} />
      </span>
      <div>
        <h3>{L(offer, 'title')}</h3>
        {L(offer, 'description') && <p>{L(offer, 'description')}</p>}
        <p className="offer-dates">
          {t('public.validUntil', { date: fmt.date(offer.end_date) })}
        </p>
      </div>
    </article>
  );
}

export function TrainerCard({ trainer, showSchedule = true }) {
  const { t, fmt, L } = useLang();
  const days = [...new Set(trainer.slots.map((s) => s.day_of_week))];
  return (
    <article className="trainer-card">
      <div className="trainer-card-head">
        <Avatar name={trainer.name} size={56} />
        <div>
          <h3>{trainer.name}</h3>
          <p className="trainer-spec">{L(trainer, 'specialization')}</p>
          <p className="trainer-exp">
            <Award size={14} /> {t('trainers.years', { n: fmt.number(trainer.experience_years) })}
          </p>
        </div>
      </div>
      {showSchedule && (
        <div className="trainer-times">
          <h4>
            <Clock size={15} /> {t('public.trainerTimes')}
          </h4>
          {days.length === 0 && <p className="muted">{t('public.noTimes')}</p>}
          <ul>
            {days.map((d) => (
              <li key={d}>
                <span className="day">{fmt.weekday(d)}</span>
                <span className="slots">
                  {trainer.slots
                    .filter((s) => s.day_of_week === d)
                    .map((s, i) => (
                      <span key={i} className={`slot ${s.available ? '' : 'slot-off'}`}>
                        <span dir="ltr">{fmt.time(s.start_time)} – {fmt.time(s.end_time)}</span>
                        {!s.available && <em>{t('status.unavailable')}</em>}
                      </span>
                    ))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export function SectionTitle({ eyebrow, title, text }) {
  return (
    <div className="section-title">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}
