import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Heading, State, dateLabel } from './Shared';
import { GROUPS } from '../catalog';

export function Overview({ users, lessons, queues, errors, loading, setPage }) {
  const [activeGroup, setActiveGroup] = useState(() => {
    try { const saved = localStorage.getItem('nexus-group'); return GROUPS.includes(saved) ? saved : 'Все'; } catch { return 'Все'; }
  });
  const chooseGroup = group => {
    setActiveGroup(group);
    try { localStorage.setItem('nexus-group', group); } catch { /* Selection still works without storage. */ }
  };
  const waiting = queues.reduce((count, queue) => count + queue.entries.filter(entry => entry.status === 'WAITING').length, 0);
  const now = new Date();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(now);
  const nextLessons = [...lessons].filter(lesson => (activeGroup === 'Все' || lesson.groupName === activeGroup) && new Date(`${lesson.date}T${lesson.endTime || lesson.startTime}`) >= now)
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)).slice(0, 5);
  return <>
    <div className="group-tabs" aria-label="Быстрый выбор группы"><span>Группа</span>{['Все', ...GROUPS].map(group => <button key={group} aria-pressed={activeGroup === group} className={activeGroup === group ? 'active' : ''} onClick={() => chooseGroup(group)}>{group}</button>)}</div>
    <div className="overview-grid">
      <section className="panel"><Heading title="Ближайшие пары" action={<button className="text-action" onClick={() => setPage('Расписание')}>Всё расписание <ArrowRight size={15}/></button>}/>
        <State error={errors.lessons} loading={loading} empty={!nextLessons.length} emptyTitle="Ближайших пар нет" emptyDescription="Другие даты и группы можно посмотреть в расписании.">{nextLessons.map(lesson => <div className="lesson-line" key={lesson.id}><div className="time-cell"><b>{lesson.startTime.slice(0, 5)}</b><small>{lesson.endTime?.slice(0, 5)}</small></div><div className="lesson-details"><b>{lesson.subject}</b><small>{lesson.teacher} · {lesson.groupName} · {lesson.date === today ? 'Сегодня' : dateLabel(lesson.date)}</small></div><span className="room">{lesson.room}</span></div>)}</State>
      </section>
      <section className="panel"><Heading title="Очереди на консультацию" action={<button className="text-action" onClick={() => setPage('Очереди')}>Открыть <ArrowRight size={15}/></button>}/>
        <State error={errors.queues} loading={loading} empty={!queues.length} emptyTitle="Открытых очередей нет" emptyDescription="Создайте очередь в разделе «Очереди»."><div className="queue-highlights">{queues.slice(0, 3).map(queue => <button className="queue-highlight" key={queue.id} onClick={() => setPage('Очереди')}><span><b>{queue.subject}</b><small>{queue.room} · Ожидают: {queue.entries.filter(entry => entry.status === 'WAITING').length}</small></span><ArrowRight size={17}/></button>)}</div></State>
      </section>
    </div>
    <dl className="overview-totals"><div><dt>Участники</dt><dd>{errors.users ? '—' : users.length}</dd></div><div><dt>Занятия</dt><dd>{errors.lessons ? '—' : lessons.length}</dd></div><div><dt>В очередях</dt><dd>{errors.queues ? '—' : waiting}</dd></div></dl>
  </>;
}
