# SLOVO — контракт блока видеосвязи (WebRTC)

## 1. Что уже существует

В основной платформе есть только внешняя видеоссылка:
- `lessons.meeting_url` хранит URL;
- `repo.cleanUrl()` разрешает только `http:`/`https:`;
- преподаватель может добавить ссылку в карточку занятия, а интерфейс показывает кнопку входа;
- `studentRoutes.js` передаёт `meetingUrl` в кабинет ученика;
- ученик может открыть или скопировать внешнюю ссылку;
- `tests/video-live.mjs` проверяет именно сохранение и видимость URL.

Это не встроенный звонок: в проекте не было локального WebRTC signaling, peer connection, обмена SDP/ICE, запроса камеры/микрофона и управления завершением медиа-сессии.

## 2. Новая автономная часть

Файлы этого блока:
- `src/video.js` — комнаты, авторизация доступа на уровне сервиса, сигнализация SDP/ICE, срок действия и очистка;
- `src/video-client.js` — браузерный `RTCPeerConnection`-клиент преподавателя/ученика;
- `tests/video-module-live.mjs` — тесты сервиса на временной SQLite-БД;
- `tests/video-client-live.mjs` — тесты обмена offer/answer на mock WebRTC;
- `docs/video-contract.md` — интеграционный контракт.

`ensureVideoSchema()` добавляет таблицы `video_rooms` и `video_signals` через `CREATE TABLE IF NOT EXISTS`. Существующие `lessons`, `meeting_url`, аккаунты и миграции не изменяются.

Медиа-поток передаётся напрямую между браузерами по WebRTC. Сервер SLOVO хранит только короткоживущие сигнальные сообщения (SDP и ICE); видео и звук не проксируются и не записываются.

## 3. Экспортируемые функции `src/video.js`

- `ensureVideoSchema()` — повторно безопасно создаёт таблицы сигнализации.
- `createVideoRoom(lessonId)` — преподаватель открывает или повторно получает действующую комнату для онлайн-занятия.
- `getStudentVideoRoomForLesson(lessonId, studentId)` — ученик получает открытую комнату своего занятия.
- `joinVideoRoomAsStudent(roomId, studentId)` — проверяет привязку и переводит комнату в `active`.
- `sendTeacherVideoSignal(roomId, { type, payload })` — записывает offer/answer/ICE/hangup преподавателя.
- `sendStudentVideoSignal(roomId, studentId, { type, payload })` — записывает сигнал только назначенного ученика.
- `listTeacherVideoSignals(roomId, { after, limit })` — возвращает только сигналы ученика.
- `listStudentVideoSignals(roomId, studentId, { after, limit })` — возвращает только сигналы преподавателя.
- `closeVideoRoom(roomId)` — закрывает комнату преподавателем и отправляет hangup.
- `leaveVideoRoomAsStudent(roomId, studentId)` — сообщает о выходе ученика, не закрывая комнату преподавателя.
- `cleanupVideoRooms({ at })` — закрывает просроченные комнаты и очищает старые SDP/ICE-сообщения.

Комната создаётся только для онлайн-занятия с учеником, не отменённого и не завершённого. Срок жизни комнаты — шесть часов. Размер одного сигнала ограничен 64 КиБ. Опрос возвращает не более 100 сообщений за запрос.

## 4. API-маршруты для интеграции

Обработчики должны вызывать сервисные функции. Не принимать `teacherId`/`studentId` от тела запроса.

| Метод | Путь | Доступ | Обработчик |
|---|---|---|---|
| POST | `/api/lessons/:id/video-room` | преподаватель | `createVideoRoom(params.id)` |
| GET | `/api/video/rooms/:id/signals?after=0&limit=50` | преподаватель | `{ signals: listTeacherVideoSignals(params.id, query) }` |
| POST | `/api/video/rooms/:id/signals` | преподаватель | `sendTeacherVideoSignal(params.id, body)` |
| POST | `/api/video/rooms/:id/close` | преподаватель | `closeVideoRoom(params.id)` |
| GET | `/api/student/lessons/:id/video-room` | ученик | `getStudentVideoRoomForLesson(params.id, requireStudent(req))` |
| POST | `/api/student/video/rooms/:id/join` | ученик | `joinVideoRoomAsStudent(params.id, requireStudent(req))` |
| GET | `/api/student/video/rooms/:id/signals?after=0&limit=50` | ученик | `{ signals: listStudentVideoSignals(params.id, requireStudent(req), query) }` |
| POST | `/api/student/video/rooms/:id/signals` | ученик | `sendStudentVideoSignal(params.id, requireStudent(req), body)` |
| POST | `/api/student/video/rooms/:id/leave` | ученик | `leaveVideoRoomAsStudent(params.id, requireStudent(req))` |

Для `src/video-client.js` GET-обработчики должны возвращать объект `{ signals: [...] }`, POST-обработчики принимают `{ type, payload }`. Текущие сессии преподавателя и ученика уже имеют отдельные cookie; student-маршруты обязательно используют `readStudentSession(req)` как другие маршруты кабинета.

## 5. Необходимые изменения при интеграции

Пока намеренно не редактировались общие файлы, замороженные правилами параллельной разработки. Следующий согласованный интеграционный шаг:

1. `src/server.js`: добавить teacher routes, импорт функций видео, student routes для комнаты, сигналов и leave/join. Сохранить существующую обработку авторизации и `HttpError`.
2. `src/studentRoutes.js`: добавить маршруты ученика, каждый раз получать `studentId` из `readStudentSession`, не доверять параметру клиента.
3. `src/db.js`: вызов `ensureVideoSchema()` при старте или оставить ленивое создание при первом вызове. Отдельная миграция не требуется: таблицы создаются аддитивно.
4. `public/**`: добавить видео-контейнеры `<video autoplay playsinline>` для локального и удалённого потоков, кнопки камеры/микрофона/завершения, состояние ожидания/ошибки. Сохранить `meeting_url` как внешнюю альтернативу.
5. Подключить `src/video-client.js` как ES-модуль со страницы преподавателя и ученического кабинета. Передать элементам `srcObject` локальный и удалённый `MediaStream` по событиям `remote-track` и `started`.
6. Включить видео-тесты в `package.json` только на согласованном интеграционном этапе; отдельные команды сейчас: `node tests/video-module-live.mjs` и `node tests/video-client-live.mjs`.
7. Настроить периодическую очистку `cleanupVideoRooms()` либо вызывать её при создании комнаты и при старте сервера.

## 6. Ограничения, обязательные до реального использования

### HTTPS и камера/микрофон
Браузеры разрешают `getUserMedia()` только в secure context (HTTPS или localhost). Текущий LAN-доступ SLOVO по `http://<IP>:4173` на телефоне не является secure context. Для встроенного видео нужно настроить HTTPS с доверенным сертификатом на локальном домене/IP либо иной безопасный способ доступа. Пока этого нет, кнопки камеры/микрофона на телефоне будут заблокированы браузером.

### NAT, STUN и TURN
`src/video-client.js` принимает `iceServers` параметром и по умолчанию не обращается к внешним STUN/TURN. В одной локальной сети WebRTC часто может соединиться по host ICE-кандидатам. Через разные сети/NAT соединение не гарантируется без STUN; в некоторых сетях нужен TURN-релей. Для надёжной связи между разными сетями понадобится согласовать STUN/TURN-инфраструктуру и её политику приватности/стоимости. Это не заменяется только сигнализацией.

### Другие ограничения
- Реальная камера/микрофон и два независимых браузера не тестировались автоматическими тестами: тесты проверяют базу, права доступа, signaling и mock-последовательность offer/answer.
- Пока нет демонстрации экрана, записи, групповых звонков, чата, шумоподавления и восстановления вызова после потери сети.
- Сигнальные сообщения могут содержать локальные/публичные IP-кандидаты. Они не содержат видео, но удаляются через 24 часа после закрытия/истечения комнаты.
- Сигнализация использует HTTP polling каждые ~700 мс; для одного учителя и одного ученика достаточно, но в будущем можно заменить на WebSocket/SSE.

## 7. Команды проверки

- `node tests/video-module-live.mjs` — сервисная часть на временной БД.
- `node tests/video-client-live.mjs` — браузерный клиент с mock `RTCPeerConnection` и `getUserMedia`.

До подключения маршрутов и UI встроенная видеосвязь не считается интегрированной в платформу.
