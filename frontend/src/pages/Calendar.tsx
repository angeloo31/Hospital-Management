import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Calendar } from 'lucide-react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  isSameDay,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  startOfWeek as startWk,
  endOfWeek as endWk,
  eachHourOfInterval,
  setHours,
  setMinutes,
  addDays,
  Locale,
} from 'date-fns';
import { ar, fr, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';
import { rdvApi } from '../services/api';
import { RendezVous, RdvStatus, RdvStatusColors, RdvStatusLabels, Patient } from '../types';

const STATUS_DOT_COLORS: Record<RdvStatus, string> = {
  PLANIFIE: 'bg-blue-400',
  CONFIRME: 'bg-teal-400',
  EN_COURS: 'bg-amber-400',
  TERMINE: 'bg-green-400',
  ANNULE: 'bg-red-400',
};

const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const [view, setView] = useState<'month' | 'week'>('month');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);

  const locales: Record<string, Locale> = { fr, ar, en: enUS };
  const currentLocale = locales[i18n.language.substring(0, 2)] || enUS;

  // Fetch appointments for the current view range
  const getRange = () => {
    if (view === 'month') {
      return {
        dateFrom: format(startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
        dateTo: format(endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 }), 'yyyy-MM-dd'),
      };
    } else {
      return {
        dateFrom: format(startWk(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
        dateTo: format(endWk(currentDate, { weekStartsOn: 1 }), 'yyyy-MM-dd'),
      };
    }
  };

  const { dateFrom, dateTo } = getRange();

  const { data } = useQuery({
    queryKey: ['calendar-rdv', view, dateFrom, dateTo],
    queryFn: () =>
      rdvApi.getAll({ dateFrom, dateTo, limit: 500 }).then((r) => r.data.rdvs as RendezVous[]),
  });

  const rdvs: RendezVous[] = data || [];

  const getRdvsForDay = (day: Date) =>
    rdvs.filter((r) => isSameDay(new Date(r.dateTime), day));

  const navigate_period = (dir: 'prev' | 'next') => {
    setCurrentDate((d) =>
      view === 'month'
        ? dir === 'prev' ? subMonths(d, 1) : addMonths(d, 1)
        : dir === 'prev' ? subWeeks(d, 1) : addWeeks(d, 1)
    );
  };

  // Month grid
  const monthDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 }),
  });

  // Week hours
  const weekDays = eachDayOfInterval({
    start: startWk(currentDate, { weekStartsOn: 1 }),
    end: endWk(currentDate, { weekStartsOn: 1 }),
  });

  const weekHours = Array.from({ length: 12 }, (_, i) => i + 8); // 08:00 – 19:00

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate_period('prev')} className="btn-secondary p-2">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-lg font-bold text-gray-900 min-w-[12rem] text-center capitalize">
            {view === 'month'
              ? format(currentDate, 'MMMM yyyy', { locale: currentLocale })
              : `${t('common.week', 'Week')} ${format(startWk(currentDate, { weekStartsOn: 1 }), 'd MMM', { locale: currentLocale })}`
            }
          </h2>
          <button onClick={() => navigate_period('next')} className="btn-secondary p-2">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCurrentDate(new Date())}
            className="btn-ghost text-xs py-2 px-3 text-primary-600"
          >
            {t('dashboard.today_rdv')}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
            {(['month', 'week'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  view === v
                    ? 'bg-white shadow-sm text-gray-900'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {v === 'month' ? t('calendar.month') : t('calendar.week')}
              </button>
            ))}
          </div>

          <button onClick={() => navigate('/appointments/new')} className="btn-primary">
            <Plus className="w-4 h-4" /> {t('appointments.new_rdv_title')}
          </button>
        </div>
      </div>

      {/* ===== MONTH VIEW ===== */}
      {view === 'month' && (
        <div className="card p-0 overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-gray-100">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((d, idx) => (
              <div key={idx} className="py-2.5 text-center text-xs font-semibold text-gray-500">
                {format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), idx), 'EEE', { locale: currentLocale })}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthDays.map((day) => {
              const dayRdvs = getRdvsForDay(day);
              const isThisMonth = isSameMonth(day, currentDate);
              const isSelected = selectedDay && isSameDay(day, selectedDay);

              return (
                <div
                  key={day.toISOString()}
                  onClick={() => setSelectedDay(isSameDay(day, selectedDay || new Date(0)) ? null : day)}
                  className={`min-h-[5.5rem] p-2 border-b border-r border-gray-50 cursor-pointer transition-all ${
                    !isThisMonth ? 'opacity-40 bg-gray-50/50' : 'hover:bg-primary-50/40'
                  } ${isSelected ? 'bg-primary-50 ring-2 ring-inset ring-primary-300' : ''}`}
                >
                  <div className={`w-7 h-7 flex items-center justify-center rounded-full text-sm font-semibold mb-1 ${
                    isToday(day)
                      ? 'bg-primary-600 text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}>
                    {format(day, 'd')}
                  </div>
                  <div className="space-y-0.5">
                    {dayRdvs.slice(0, 3).map((rdv) => {
                      const p = rdv.patient as Patient;
                      return (
                        <div
                          key={rdv._id}
                          onClick={(e) => { e.stopPropagation(); navigate(`/appointments/${rdv._id}`); }}
                          className={`text-[10px] truncate px-1.5 py-0.5 rounded-md cursor-pointer font-medium ${RdvStatusColors[rdv.status]}`}
                        >
                          {format(new Date(rdv.dateTime), 'HH:mm')} {p?.lastName}
                        </div>
                      );
                    })}
                    {dayRdvs.length > 3 && (
                      <p className="text-[10px] text-gray-400 pl-1">+{dayRdvs.length - 3} {t('calendar.others')}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ===== WEEK VIEW ===== */}
      {view === 'week' && (
        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              {/* Header: days */}
              <div className="grid" style={{ gridTemplateColumns: '4rem repeat(7, 1fr)' }}>
                <div className="border-b border-r border-gray-100" />
                {weekDays.map((day) => (
                  <div
                    key={day.toISOString()}
                    className="py-2.5 px-2 text-center border-b border-r border-gray-100 last:border-r-0"
                  >
                    <p className="text-xs font-semibold text-gray-500 capitalize">
                      {format(day, 'EEE', { locale: currentLocale })}
                    </p>
                    <p className={`text-lg font-bold mt-0.5 w-8 h-8 flex items-center justify-center mx-auto rounded-full ${
                      isToday(day) ? 'bg-primary-600 text-white' : 'text-gray-800'
                    }`}>
                      {format(day, 'd')}
                    </p>
                  </div>
                ))}
              </div>

              {/* Hourly rows */}
              <div className="max-h-[500px] overflow-y-auto">
                {weekHours.map((hour) => (
                  <div key={hour} className="grid" style={{ gridTemplateColumns: '4rem repeat(7, 1fr)' }}>
                    <div className="py-2 px-2 text-xs text-gray-400 text-right border-r border-gray-100 border-b">
                      {String(hour).padStart(2, '0')}:00
                    </div>
                    {weekDays.map((day) => {
                      const slotRdvs = rdvs.filter((r) => {
                        const dt = new Date(r.dateTime);
                        return isSameDay(dt, day) && dt.getHours() === hour;
                      });
                      return (
                        <div key={day.toISOString()} className="border-r border-b border-gray-50 last:border-r-0 min-h-[3rem] p-1 relative">
                          {slotRdvs.map((rdv) => {
                            const p = rdv.patient as Patient;
                            return (
                              <div
                                key={rdv._id}
                                onClick={() => navigate(`/appointments/${rdv._id}`)}
                                className={`text-[10px] font-medium px-1.5 py-0.5 rounded cursor-pointer truncate mb-0.5 ${RdvStatusColors[rdv.status]}`}
                              >
                                {p?.firstName} {p?.lastName}
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Selected day RDV panel */}
      {selectedDay && view === 'month' && (
        <div className="card">
          <h3 className="section-title mb-4 capitalize">
            {format(selectedDay, 'EEEE d MMMM yyyy', { locale: currentLocale })}
          </h3>
          {getRdvsForDay(selectedDay).length === 0 ? (
            <p className="text-gray-400 text-sm">{t('calendar.no_rdv_this_day')}</p>
          ) : (
            <div className="space-y-3">
              {getRdvsForDay(selectedDay).map((rdv) => {
                const p = rdv.patient as Patient;
                return (
                  <div
                    key={rdv._id}
                    onClick={() => navigate(`/appointments/${rdv._id}`)}
                    className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50/30 cursor-pointer transition-all"
                  >
                    <p className="text-sm font-bold text-primary-600 min-w-[3rem]">
                      {format(new Date(rdv.dateTime), 'HH:mm')}
                    </p>
                    <p className="flex-1 text-sm font-medium text-gray-800">
                      {p?.firstName} {p?.lastName} — {rdv.motif}
                    </p>
                    <span className={`badge ${RdvStatusColors[rdv.status]}`}>
                      {RdvStatusLabels[rdv.status]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
