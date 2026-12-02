import React from 'react';

export function State({ error, loading, empty, emptyTitle = 'Записей нет', emptyDescription = 'Добавьте запись, чтобы она появилась в списке.', children }) {
  if (loading) return <div className="loading-lines"><i/><i/><i/></div>;
  if (error) return <div className="state error-state"><b>Данные недоступны</b><p>{error}</p></div>;
  if (empty) return <div className="state"><b>{emptyTitle}</b><p>{emptyDescription}</p></div>;
  return children;
}

export function Heading({ kicker, title, description, action }) {
  return <div className="section-heading"><div>{kicker && <span className="eyebrow">{kicker}</span>}<h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>;
}

export const dayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
export function dateLabel(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' }).format(new Date(`${value}T12:00:00`));
}
export function initials(name = '') { return name.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
