const base = import.meta.env.VITE_API_URL || 'http://localhost:8080';

export async function api(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Нет связи с API Gateway. Проверьте запуск серверов.');
  }
  if (!response.ok) {
    if (response.status === 404) throw new Error('Запись не найдена или очередь пуста.');
    if (response.status === 409) throw new Error('Действие невозможно: запись уже существует или ожидает завершения.');
    if (response.status === 400) throw new Error('Проверьте заполненные данные и выбранного пользователя.');
    throw new Error(`Ошибка сервиса: HTTP ${response.status}`);
  }
  return response.status === 204 ? null : response.json();
}
