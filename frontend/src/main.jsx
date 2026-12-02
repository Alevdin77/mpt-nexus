import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Maximize2, Menu, Minimize2, Pause, Play, RefreshCw, X } from 'lucide-react';
import { api } from './api';
import { Overview } from './views/Overview';
import { SchedulePage } from './views/SchedulePage';
import { QueuePage } from './views/QueuePage';
import { PeoplePage } from './views/PeoplePage';
import { SystemPage } from './views/SystemPage';
import { BlackHoleBackdrop } from './BlackHoleBackdrop';
import './portal.css';

const pages = ['Обзор', 'Расписание', 'Очереди', 'Участники', 'Система'];
const endpoints = {
  users: '/api/users', lessons: '/api/schedule', queues: '/api/queue',
  summary: '/api/analytics/summary', system: '/api/system/status'
};

function App() {
  const [page, setPage] = useState('Обзор');
  const [menuOpen, setMenuOpen] = useState(false);
  const [data, setData] = useState({ users: [], lessons: [], queues: [], summary: null, system: null });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [cinematic, setCinematic] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(() => {
    try { return localStorage.getItem('nexus-scene-motion') !== 'paused'; } catch { return true; }
  });
  useEffect(() => {
    try { localStorage.setItem('nexus-scene-motion', motionEnabled ? 'playing' : 'paused'); } catch { /* Storage may be unavailable in private mode. */ }
  }, [motionEnabled]);

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    const keys = Object.keys(endpoints);
    const results = await Promise.allSettled(keys.map(key => api(endpoints[key])));
    setData(current => {
      const next = { ...current };
      results.forEach((result, i) => { next[keys[i]] = result.status === 'fulfilled' ? result.value : (keys[i] === 'summary' || keys[i] === 'system' ? null : []); });
      return next;
    });
    setErrors(Object.fromEntries(results.flatMap((result, i) => result.status === 'rejected' ? [[keys[i], result.reason.message]] : [])));
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); const timer = setInterval(() => refresh(true), 12000); return () => clearInterval(timer); }, [refresh]);
  useEffect(() => { window.scrollTo(0, 0); }, [page]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = event => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(null), 4500); return () => clearTimeout(timer); }, [notice]);
  useEffect(() => {
    if (!cinematic) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const leave = event => { if (event.key === 'Escape') setCinematic(false); };
    window.addEventListener('keydown', leave);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', leave); };
  }, [cinematic]);

  const action = async (work, success) => {
    try { await work(); setNotice({ type: 'ok', text: success }); await refresh(true); return true; }
    catch (error) { setNotice({ type: 'error', text: error.message }); return false; }
  };
  const props = { ...data, errors, loading, action, refresh, setPage };
  const date = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' }).format(new Date());
  const current = page === 'Обзор' ? <Overview {...props}/> :
    page === 'Расписание' ? <SchedulePage {...props}/> :
    page === 'Очереди' ? <QueuePage {...props}/> :
    page === 'Участники' ? <PeoplePage {...props}/> : <SystemPage {...props}/>;

  return <div className={`app ${cinematic ? 'is-cinematic' : ''} ${motionEnabled ? 'motion-on' : 'motion-paused'}`}>
    <BlackHoleBackdrop cinematic={cinematic} motionEnabled={motionEnabled}/>
    {menuOpen && <button className="scrim" onClick={() => setMenuOpen(false)} aria-label="Закрыть навигацию"/>}
    <header className={`sidebar ${menuOpen ? 'open' : ''}`}>
      <button className="brand" onClick={() => { setPage('Обзор'); setMenuOpen(false); }} aria-label="MPT NEXUS — главная">
        <b>MPT<span>/</span>NEXUS</b><small>Студенческий портал</small>
      </button>
      <nav id="main-navigation" aria-label="Разделы">{pages.map(label => <button key={label} className={page === label ? 'selected' : ''}
        aria-current={page === label ? 'page' : undefined} onClick={() => { setPage(label); setMenuOpen(false); }}>{label === 'Обзор' ? 'Главная' : label}</button>)}</nav>
      <span className="connection-state"><i className={errors.system ? 'offline' : ''}/>{loading && !data.system ? 'Подключение' : errors.system ? 'Нет связи' : 'На связи'}</span>
      <button className="mobile-menu icon-button" onClick={() => setMenuOpen(value => !value)} aria-controls="main-navigation" aria-expanded={menuOpen} aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
    </header>
    <main className="main"><header className="topbar">
      <div><p className="page-date">{date}</p><h1>{page === 'Обзор' ? 'Учебный день' : page}</h1></div>
      <div className="top-actions">
        <button className="icon-button" onClick={() => refresh()} aria-label="Обновить данные" title="Обновить данные"><RefreshCw size={18}/></button></div>
    </header><div className={`content ${page === 'Обзор' ? 'overview-content' : 'workspace-content'}`} key={page}>{current}</div></main>
    <div className="scene-controls" aria-label="Управление космической сценой">
    <button className="scene-pause" onClick={() => setMotionEnabled(value => !value)}
      aria-label={motionEnabled ? 'Приостановить анимацию' : 'Включить анимацию'} title={motionEnabled ? 'Приостановить анимацию' : 'Включить анимацию'}>
      {motionEnabled ? <Pause size={16}/> : <Play size={16}/>}
    </button>
    <button className="scene-toggle" onClick={() => setCinematic(value => !value)} aria-pressed={cinematic}
      aria-label={cinematic ? 'Вернуться к приложению' : 'Развернуть фон на весь экран'}>
      {cinematic ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}<span>{cinematic ? 'Вернуться' : 'На весь экран'}</span>
    </button></div>
    {cinematic && <div className="cinema-title">MPT / NEXUS</div>}
    {notice && <div role="status" className={`toast ${notice.type}`}>{notice.text}</div>}
  </div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);
