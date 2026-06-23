# Lab 5: Processing-плагины и XSLT

Расширение Lab 4: плагины обработки данных перед сохранением / после загрузки.

## Новое относительно Lab 4
- **ProcessingPlugin** — интерфейс с хуками `preSave()` / `postLoad()`
- **ProcessingPluginRegistry** — пайплайн обработки данных
- **Меню настроек** — динамически формируется из загруженных плагинов
- JSON ↔ XML ↔ XSLT преобразование

## Processing-плагины
- **XSLT Transformer** — 4 шаблона XSLT (identity, uppercase, sort, mark-processed)
- **Field Filter** — фильтрация полей (minimal / без веса / custom)
- **Data Audit** — статистика при загрузке (типы, возраст, вес)

## Сборка
```bash
npx tsc -p tsconfig.json                 # основной модуль
node sign-plugin.mjs plugins/*.js         # подписать плагины
```

## Использование
1. Открыть `index.html`
2. Плагины загружаются автоматически из `plugins.json`
3. Настроить обработку: «Настройки обработки» → выбрать плагин → применить
4. Сохранить JSON — срабатывают preSave-хуки
5. Загрузить JSON — срабатывают postLoad-хуки
