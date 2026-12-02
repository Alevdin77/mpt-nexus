import React, { useState } from 'react';
import { Mail, Plus, Trash2 } from 'lucide-react';
import { api } from '../api';
import { Heading, State, initials } from './Shared';
import { GROUPS } from '../catalog';

export function PeoplePage({ users, errors, loading, action }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Студент', groupName: GROUPS[0] });
  const create = async event => { event.preventDefault(); const ok = await action(() => api('/api/users', 'POST', form), 'Участник добавлен');
    if (ok) setForm({ name: '', email: '', password: '', role: 'Студент', groupName: GROUPS[0] });
  };
  return <div className="people-layout"><section className="panel"><Heading title="Список участников"/>
    <State error={errors.users} loading={loading} empty={!users.length}><div className="people-list">{users.map((user, index) => <div className="person" key={user.id} style={{ '--i': index }}><span className="avatar">{initials(user.name)}</span><div><b>{user.name}</b><small>{user.role} · {user.groupName}</small><a href={`mailto:${user.email}`}><Mail size={13}/> {user.email}</a></div><button className="icon-button danger" title="Удалить участника" onClick={() => { if (confirm(`Удалить ${user.name}?`)) action(() => api(`/api/users/${user.id}`, 'DELETE'), 'Участник удалён'); }}><Trash2 size={16}/></button></div>)}</div></State>
  </section><section className="panel"><Heading title="Добавить участника"/>
    <form className="inline-form" onSubmit={create}><label>ФИО<input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Имя Фамилия"/></label><label>Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@mpt.ru"/></label><label>Пароль<input required minLength={6} type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Не менее 6 символов"/></label><div className="form-grid"><label>Роль<select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option>Студент</option><option>Староста</option><option>Преподаватель</option></select></label><label>Группа<select required value={form.groupName} onChange={e => setForm({ ...form, groupName: e.target.value })}>{GROUPS.map(group => <option key={group}>{group}</option>)}</select></label></div><button className="primary"><Plus size={17}/> Добавить участника</button></form>
  </section></div>;
}
