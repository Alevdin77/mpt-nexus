import React from 'react';
import { ArrowUpRight, Braces, Network, ShieldCheck } from 'lucide-react';
import { Heading, State } from './Shared';

const links = [
  ['Eureka Dashboard', 'http://localhost:8761', 'Регистрация и обнаружение сервисов'],
  ['Config Server', 'http://localhost:8888/user-service/default', 'Централизованная конфигурация'],
  ['User OpenAPI', 'http://localhost:8081/swagger-ui/index.html', 'Документация User Service'],
  ['Schedule OpenAPI', 'http://localhost:8082/swagger-ui/index.html', 'Документация Schedule Service'],
  ['Queue OpenAPI', 'http://localhost:8083/swagger-ui/index.html', 'Документация Queue Service'],
  ['Gateway Health', 'http://localhost:8080/actuator/health', 'Проверка состояния Gateway']
];
export function SystemPage({ system, errors, loading }) {
  return <div className="system-layout"><section className="panel"><Heading title="Сервисы" description="Регистрация и состояние в Eureka."/>
    <State error={errors.system} loading={loading} empty={!system?.services?.length}><div className="service-list">{system?.services?.map(service => <div className="service" key={service.name}><span className="service-icon"><Network size={18}/></span><div><b>{service.name}</b><small>Обнаружение через Eureka</small></div><span className={`service-status ${service.online ? 'up' : 'down'}`}><i/>{service.online ? 'UP' : 'DOWN'}</span></div>)}</div></State>
  </section><section className="panel"><Heading title="Документация и диагностика"/>
    <div className="link-list">{links.map(([name, url, subtitle]) => <a key={name} href={url} target="_blank" rel="noreferrer"><span className="link-icon"><Braces size={17}/></span><span><b>{name}</b><small>{subtitle}</small></span><ArrowUpRight size={16}/></a>)}</div>
    <div className="architecture-note"><ShieldCheck size={21}/><span><b>Circuit Breaker</b><small>Queue Service вызывает Analytics через Resilience4j; при сбое возвращает понятный fallback.</small></span></div>
  </section></div>;
}
