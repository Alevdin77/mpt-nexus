import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { api } from '../api';
import { Heading, State, dayNames, dateLabel } from './Shared';
import { GROUPS, SUBJECTS } from '../catalog';

const blank = { subject: SUBJECTS[0], teacher: '', groupName: GROUPS[0], room: '', date: new Date().toISOString().slice(0, 10), startTime: '09:00', endTime: '10:30' };

export function SchedulePage({ lessons, errors, loading, action }) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(() => {
    try { const saved = localStorage.getItem('nexus-group'); return GROUPS.includes(saved) ? saved : 'Все группы'; } catch { return 'Все группы'; }
  });
  const [date, setDate] = useState('');
  const chooseGroup = value => {
    setGroup(value);
    try { localStorage.setItem('nexus-group', value === 'Все группы' ? 'Все' : value); } catch { /* Filtering also works without storage. */ }
  };
  const [form, setForm] = useState(null);
  const dialogRef = useRef(null);
  const formOpen = Boolean(form);
  useEffect(() => {
    if (!formOpen) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => [...dialogRef.current.querySelectorAll('button:not(:disabled), input, select')];
    focusable().find(element => element.tagName === 'SELECT')?.focus();
    const onKeyDown = event => {
      if (event.key === 'Escape') setForm(null);
      if (event.key !== 'Tab') return;
      const elements = focusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [formOpen]);
  const groups = useMemo(() => ['Все группы', ...GROUPS, ...new Set(lessons.map(lesson => lesson.groupName).filter(value => !GROUPS.includes(value)))], [lessons]);
  const filtered = lessons.filter(lesson => (group === 'Все группы' || lesson.groupName === group) && (!date || lesson.date === date) &&
    `${lesson.subject} ${lesson.teacher} ${lesson.room}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const save = async event => { event.preventDefault(); const payload = { ...form }; delete payload.id;
    const ok = await action(() => api(form.id ? `/api/schedule/${form.id}` : '/api/schedule', form.id ? 'PUT' : 'POST', payload), form.id ? 'Занятие обновлено' : 'Занятие добавлено');
    if (ok) setForm(null);
  };
  return <section className="panel full-panel"><Heading title="Занятия"
    action={<button className="primary" onClick={() => setForm({ ...blank, groupName: GROUPS.includes(group) ? group : GROUPS[0], date: new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow' }).format(new Date()) })}><Plus size={17}/> Добавить занятие</button>}/>
    <div className="filters"><label className="search-field"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Предмет, преподаватель, аудитория" aria-label="Поиск занятий"/></label>
      <select value={group} onChange={e => chooseGroup(e.target.value)} aria-label="Группа">{groups.map(item => <option key={item}>{item}</option>)}</select>
      <input type="date" value={date} onChange={e => setDate(e.target.value)} aria-label="Дата"/><button className="subtle" onClick={() => { setQuery(''); chooseGroup('Все группы'); setDate(''); }}>Сбросить</button></div>
    <State error={errors.lessons} loading={loading} empty={!filtered.length} emptyTitle="Занятия не найдены" emptyDescription="Попробуйте другую группу или сбросьте фильтры."><div className="schedule-list">{filtered.map((lesson, index) => <div className="schedule-item" key={lesson.id} style={{ '--i': index }}><div className="date-tile"><b>{dayNames[new Date(`${lesson.date}T12:00:00`).getDay()]}</b><span>{new Date(`${lesson.date}T12:00:00`).getDate()}</span></div>
      <div className="schedule-primary"><b>{lesson.subject}</b><span>{lesson.teacher} · {lesson.groupName}</span></div><div className="schedule-meta"><b>{lesson.startTime.slice(0, 5)}–{lesson.endTime.slice(0, 5)}</b><span>{dateLabel(lesson.date)} · {lesson.room}</span></div>
      <div className="row-actions"><button className="icon-button" title="Изменить" onClick={() => setForm({ id: lesson.id, subject: lesson.subject, teacher: lesson.teacher, groupName: lesson.groupName, room: lesson.room, date: lesson.date, startTime: lesson.startTime, endTime: lesson.endTime })}><Pencil size={16}/></button><button className="icon-button danger" title="Удалить" onClick={() => { if (confirm(`Удалить занятие «${lesson.subject}»?`)) action(() => api(`/api/schedule/${lesson.id}`, 'DELETE'), 'Занятие удалено'); }}><Trash2 size={16}/></button></div></div>)}</div></State>
    {form && createPortal(<div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setForm(null); }}><form ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="schedule-dialog-title" onSubmit={save}><div className="modal-head"><div><span className="eyebrow">РАСПИСАНИЕ</span><h2 id="schedule-dialog-title">{form.id ? 'Изменить занятие' : 'Новое занятие'}</h2></div><button type="button" className="icon-button" onClick={() => setForm(null)} aria-label="Закрыть"><X size={18}/></button></div>
      <div className="form-grid"><label>Предмет<select aria-label="Предмет" required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })}>{[...new Set([...SUBJECTS, form.subject])].map(subject => <option key={subject}>{subject}</option>)}</select></label><label>Преподаватель<input required value={form.teacher} onChange={e => setForm({ ...form, teacher: e.target.value })}/></label><label>Группа<select aria-label="Группа" required value={form.groupName} onChange={e => setForm({ ...form, groupName: e.target.value })}>{[...new Set([...GROUPS, form.groupName])].map(group => <option key={group}>{group}</option>)}</select></label><label>Аудитория<input required value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}/></label><label>Дата<input required type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}/></label><label>Начало<input required type="time" value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })}/></label><label>Окончание<input required type="time" value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })}/></label></div><div className="modal-actions"><button type="button" className="subtle" onClick={() => setForm(null)}>Отмена</button><button className="primary">Сохранить</button></div></form></div>, document.body)}
    </section>;
}
