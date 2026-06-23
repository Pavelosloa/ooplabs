# Lab 6: Паттерны проектирования

Расширение Lab 5. Реализованы 3 паттерна GoF.

## Реализованные паттерны

### 1. Adapter (Адаптер) — `CsvBirdAdapter`
- **Цель**: Импорт CSV-данных в иерархию Bird без изменения существующего кода.
- **Адаптируемый (Adaptee)**: `CsvParser` — парсит CSV в сырые объекты `{key: value}`.
- **Адаптер**: `CsvBirdAdapter` реализует `IBirdImporter`, преобразуя поля CSV в поля Bird.
- **Почему уместен**: Внешние данные имеют несовместимый формат; адаптер позволяет использовать их без модификации иерархии Bird.
- Плагин: `csv-adapter-importer.js`

### 2. Observer (Наблюдатель) — `EventEmitter`
- **Цель**: Автоматическое обновление UI при изменении данных.
- **Издатели**: `PluginManager`, `PluginTypeRegistry`, `ProcessingPluginRegistry`, `CommandManager`.
- **Подписчики**: UI-функции (`renderHierarchy`, `renderPluginList`, `updateUndoRedoButtons` и др.).
- **Почему уместен**: Множество UI-компонентов реагируют на одни и те же события; Observer устраняет жёсткие связи между моделью и представлением.

### 3. Command (Команда) — `CommandManager`
- **Цель**: Отмена/повтор операций (undo/redo).
- **Команды**: `AddBirdCommand`, `DeleteBirdCommand`, `EditBirdCommand`.
- **Invoker**: `CommandManager` со стеками undo/redo.
- **Почему уместен**: CRUD-операции должны быть обратимыми; Command инкапсулирует состояние до/после и позволяет откат без усложнения UI-кода.

## Сборка
```bash
npx tsc -p tsconfig.json
node sign-plugin.mjs plugins/*.js
```

## Плагины
- `hummingbird.js` — Колибри (иерархия)
- `ostrich.js` — Страус (иерархия)
- `xslt-processor.js` — XSLT-трансформация (processing)
- `field-filter.js` — Фильтр полей (processing)
- `data-audit.js` — Аудит данных (processing)
- `csv-adapter-importer.js` — CSV-импорт через Adapter
