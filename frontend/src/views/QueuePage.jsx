import React, { useState } from 'react';
import { Check, ChevronDown, Clock3, ListOrdered, LogOut, Plus, SkipForward } from 'lucide-react';
import { api } from '../api';
import { Heading, State } from './Shared';

export function QueuePage({ queues, users, errors, loading, action }) {
  const [selected, setSelected] = useState(null);
  const [subject, setSubject] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [room, setRoom] = useState('');
  const [studentId, setStudentId] = useState('');
  const [estimate, setEstimate] = useState(null);
  const queue = queues.find(item => item.id === selected) || queues[0];
  const students = users.filter(user => user.role !== 'Преподаватель');
  const teachers = users.filter(user => user.role === 'Преподаватель');
  const userName = id => users.find(user => user.id === id)?.name || `Студент #${id}`;
  const run = (work, message) => action(work, message);
  const create = async event => { event.preventDefault(); const ok = await run(() => api('/api/queue', 'POST', { subject, teacherId: Number(teacherId), room }), 'Очередь создана');
    if (ok) { setSubject(''); setRoom(''); setTeacherId(''); }
  };
  const lookupEstimate = async () => {
    if (!queue) return;
    try { setEstimate(await api(`/api/queue/${queue.id}/estimate`)); }
    catch (error) { setEstimate({ message: error.message, fallback: true }); }
  };
  return <div className="queue-layout"><section className="panel"><Heading title="Открытые очереди"/>
    <State error={errors.queues} loading={loading} empty={!queues.length}><div className="queue-selector">{queues.map(item => <button key={item.id} className={queue?.id === item.id ? 'active' : ''} onClick={() => { setSelected(item.id); setEstimate(null); }}><span className="queue-choice-icon"><ListOrdered size={18}/></span><span><b>{item.subject}</b><small>{item.room} · {item.entries.filter(entry => entry.status === 'WAITING').length} ожидают</small></span><ChevronDown size={16}/></button>)}</div></State>
    <details className="new-queue"><summary><Plus size={16}/> Новая очередь</summary><form className="inline-form create-queue" onSubmit={create}><label>Тема<input required value={subject} onChange={e => setSubject(e.target.value)} placeholder="Например, защита проекта"/></label><label>Преподаватель<select required value={teacherId} onChange={e => setTeacherId(e.target.value)}><option value="">Выберите преподавателя</option>{teachers.map(user => <option value={user.id} key={user.id}>{user.name}</option>)}</select></label><label>Аудитория<input required value={room} onChange={e => setRoom(e.target.value)} placeholder="А-312"/></label><button className="primary"><Plus size={17}/> Создать очередь</button></form></details>
  </section>
  <section className="panel"><Heading title={queue?.subject || 'Выберите очередь'} description={queue ? `${queue.room} · ${userName(queue.teacherId)}` : 'Выберите очередь из списка выше.'}/>
    {queue && <><div className="queue-controls"><label>Студент<select value={studentId} onChange={e => setStudentId(e.target.value)}><option value="">Выберите студента</option>{students.map(user => <option value={user.id} key={user.id}>{user.name}</option>)}</select></label><button className="primary" disabled={!studentId} onClick={() => run(() => api(`/api/queue/${queue.id}/join?studentId=${studentId}`, 'POST'), 'Студент добавлен в очередь')}><Plus size={16}/> Встать</button></div>
      <div className="queue-ops"><button className="soft" onClick={() => run(() => api(`/api/queue/${queue.id}/next`, 'POST'), 'Вызван следующий студент')}><SkipForward size={16}/> Вызвать следующего</button><button className="soft" onClick={() => run(() => api(`/api/queue/${queue.id}/complete`, 'POST'), 'Обслуживание завершено')}><Check size={16}/> Завершить вызов</button><button className="subtle" onClick={lookupEstimate}><Clock3 size={16}/> Прогноз ожидания</button></div>
      {estimate && <div className={`estimate ${estimate.fallback ? 'estimate-warn' : ''}`}><Clock3 size={19}/><div><b>{estimate.fallback ? estimate.message : `Ожидание ~ ${estimate.estimatedTime} мин`}</b>{!estimate.fallback && <small>{estimate.peopleBefore} перед вами · среднее обслуживание {estimate.averageTime} мин</small>}</div></div>}
      <State error={errors.queues} loading={loading} empty={!queue.entries.length} emptyTitle="В очереди никого нет" emptyDescription="Выберите студента и нажмите «Встать»."><div className="entry-list">{queue.entries.map(entry => <div className="entry" key={entry.id}><span className="position">{String(entry.position).padStart(2, '0')}</span><span className="entry-person"><b>{userName(entry.studentId)}</b><small>Студент #{entry.studentId}</small></span><span className={`status ${entry.status.toLowerCase()}`}>{({ WAITING: 'Ожидает', CALLED: 'Вызван', DONE: 'Готово', LEFT: 'Вышел' })[entry.status]}</span>{entry.status === 'WAITING' && <button className="icon-button danger" title="Выйти из очереди" onClick={() => run(() => api(`/api/queue/${queue.id}/leave?studentId=${entry.studentId}`, 'DELETE'), 'Студент вышел из очереди')}><LogOut size={16}/></button>}</div>)}</div></State></>}
  </section></div>;
}
