// Trainer: own schedule only (NFR 3.2, O5) and mark own times as not available (UC-07 2a, D7).
import { useEffect, useState } from 'react';
import { Award, Info } from 'lucide-react';
import { get, patch } from '../../api/client.js';
import { useLang } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { PageHeader, Card, Avatar, Notice, EmptyState, StatusBadge } from '../../components/common/ui.jsx';

const DAYS = [0, 1, 2, 3, 4, 5, 6];

export default function MySchedule() {
  const { t, fmt, L } = useLang();
  const toast = useToast();
  const { message } = useApiError();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    get('/my/schedule')
      .then(setData)
      .catch((e) => setError(message(e)));
  }, [message]);

  const setAvailable = async (slot, available) => {
    try {
      const d = await patch(`/my/slots/${slot.id}`, { available });
      setData((cur) => ({ ...cur, slots: cur.slots.map((s) => (s.id === slot.id ? d.slot : s)) }));
      toast.success(available ? t('schedule.markedAvailable') : t('schedule.markedUnavailable'));
    } catch (e) {
      toast.error(message(e));
    }
  };

  if (error) return <EmptyState title={error} />;
  if (!data) return <div className="page-loading">{t('common.loading')}</div>;

  return (
    <div className="page">
      <PageHeader title={t('nav.mySchedule')} subtitle={t('schedule.subtitle')} />
      <Card className="trainer-profile">
        <Avatar name={data.trainer.name} size={64} />
        <div>
          <h2>{data.trainer.name}</h2>
          <p className="muted">
            {L(data.trainer, 'specialization')} · <Award size={14} /> {t('trainers.years', { n: fmt.number(data.trainer.experience_years) })}
          </p>
        </div>
      </Card>
      <Notice type="info" icon={Info}>{t('schedule.note')}</Notice>
      <div className="week-grid">
        {DAYS.map((d) => {
          const slots = data.slots.filter((s) => s.day_of_week === d);
          return (
            <Card key={d} title={fmt.weekday(d)} className={`day-card ${slots.length ? '' : 'day-empty'}`}>
              {slots.length === 0 && <p className="muted">{t('schedule.noSlots')}</p>}
              {slots.map((s) => (
                <div key={s.id} className={`slot-row ${s.available ? '' : 'is-off'}`}>
                  <div>
                    <strong dir="ltr">
                      {fmt.time(s.start_time)} – {fmt.time(s.end_time)}
                    </strong>
                    <StatusBadge status={s.available ? 'available' : 'unavailable'} />
                  </div>
                  {s.available ? (
                    <button type="button" className="btn btn-outline btn-xs" onClick={() => setAvailable(s, false)}>
                      {t('schedule.markUnavailable')}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-xs" onClick={() => setAvailable(s, true)}>
                      {t('schedule.markAvailable')}
                    </button>
                  )}
                </div>
              ))}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
