# Pomodoro Classic

## Быстрый запуск

1. [Скачай архив](https://github.com/whoIsClownHere/pomidoro/archive/refs/heads/productivity-os.zip) и распакуй его.
2. Для работы без аккаунта можно открыть `index.html` двойным кликом. Для постоянной работы и синхронизации лучше сразу запустить `npm start` в папке проекта с установленным Node.js. Устанавливать зависимости не нужно.
3. Открой [http://localhost:4173](http://localhost:4173). Оставь терминал открытым. Для остановки нажми Ctrl+C.

Открытый с диска файл, localhost и опубликованный сайт хранят данные отдельно. Чтобы перенести уже существующие записи, сначала открой прежнюю версию по старому адресу и сохрани JSON через **Today → Customize** или **Cloud → Export JSON**, если там доступен экспорт. В новой версии выбери **Cloud → Import JSON**, проверь количество записей и подтверди замену. Это полная замена, поэтому сначала сохрани копию данных назначения. JSON хранится без шифрования.

## Первый рабочий день

Слева от Pomodoro нажми значок панели. Создай цель через **+ Goal**, добавь измеримый этап в **Goals**. В **Today** создай привычку с единицей `min`, укажи дневную норму и цель. Создай задачу с этой привычкой. Цель подставится автоматически. Если есть этапы, выбери нужный.

![Основной экран с примером задач](Classic.png)

Нажми на название задачи, чтобы выбрать её. Строка внизу списка откроет привычку, оттуда можно перейти к цели. На телефоне этот список открывается кнопкой **Tasks**. Кнопка с оценкой времени или карандашом меняет связи. В быстром вводе можно продолжить через **Add a date, habit or goal**, сохранив набранный текст.

[Как выглядит список на телефоне](Phone.png)

После полной сессии минуты попадут в историю, статистику цели и привычку с единицей `min`. Страницы и повторения отмечаются вручную. **Finish task** закрывает задачу. **Undo** отменяет отметку. Этапы цели отмечаются отдельно.

![Детали цели после сессии](Goal.png)

## Google и Firebase

В коде уже указана конфигурация проекта Habit Tracker. На этом этапе не нужны новые ключи, файл окружения или сервер приложения. В текущей конфигурации разрешены localhost, 127.0.0.1 и whoisclownhere.github.io. Храни данные в одном профиле браузера и работай в одной вкладке.

1. Открой **Cloud → Sign in with Google**. Если Google отключён, проверь [провайдеры входа](https://console.firebase.google.com/project/habits-1111/authentication/providers). Если используешь другой хост, проверь [разрешённые домены](https://console.firebase.google.com/project/habits-1111/authentication/settings).
2. Перед загрузкой личных данных проверь [правила Firestore](https://console.firebase.google.com/project/habits-1111/firestore/rules). Путь приложения — `users/{uid}/habitData/pomidoro-v1`. Читать и записывать его должен только владелец. При отказе в доступе см. раздел ниже.
3. Придумай отдельную фразу из 12 или более символов и сохрани её в менеджере паролей. При первой настройке повтори её. **Check cloud copy → Enable sync** запишет первую копию. Дождись **Synced**. Восстановить забытую фразу через Google нельзя.
4. На втором устройстве войди под тем же аккаунтом, введи ту же фразу, нажми **Check cloud copy → Use cloud copy**. Проверь на тестовой задаче. Изменения отправляются через секунду после последней правки. При **Cloud updated** выбери **Refresh cloud** и сравни копии. Автоматического объединения нет.
5. После перезагрузки страницы подключись заново. Ключ и сессия Google находятся в памяти. **Disconnect** сохраняет локальные записи. Обратный отсчёт, звуки и оформление остаются на устройстве.

## Если Firestore отказал в доступе

Сохрани текущие правила. Внутрь существующего блока `match /databases/{database}/documents` можно добавить приведённый фрагмент для одного документа. В общей базе проверь все совпадающие разрешения, включая шаблоны с `**`. Более широкое разрешение продолжит действовать. Если такое разрешение даёт доступ чужому пользователю, сначала ограничь его и проверь работу Habit Tracker в симуляторе. Полный файл [firestore.rules](../firestore.rules) предназначен только для тестового эмулятора. Его публикация целиком заменит правила других приложений.

```text
    match /users/{uid}/habitData/pomidoro-v1 {
      function own() {
        return request.auth != null && request.auth.uid == uid;
      }
      function encrypted() {
        let d = request.resource.data;
        return d.keys().hasOnly(['ownerUid', 'version', 'iv', 'salt', 'payload'])
          && d.ownerUid == uid
          && d.version is string && d.version.size() == 36
          && d.iv is string && d.iv.size() == 16
          && d.salt is string && d.salt.size() == 24
          && d.payload is string && d.payload.size() > 20 && d.payload.size() <= 950000;
      }
      allow get: if own();
      allow create: if own() && encrypted();
      allow update: if own() && encrypted()
        && resource.data.ownerUid == uid
        && request.resource.data.salt == resource.data.salt
        && request.resource.data.version != resource.data.version;
    }
```

Перед сохранением проверь чтение своего документа, запрет чтения чужого документа и работу прежнего приложения. В Pomodoro запросы к документу Habit Tracker `main` отсутствуют. Переноса данных из Habit Tracker в этой версии нет.

[Вход через Google](https://firebase.google.com/docs/auth/web/google-signin) · [Как Firestore применяет пересекающиеся правила](https://firebase.google.com/docs/firestore/security/rules-structure#overlapping_match_statements)
