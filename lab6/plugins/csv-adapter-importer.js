/* SIGNATURE:{"name":"csv-adapter-importer","timestamp":1779483651509,"hash":"35eae66b36fd8576569329e469b6e623d4c57b765faafae6031ea700fcca16bf"} */
// Plugin: CSV Adapter Importer — демонстрация паттерна Адаптер
// Адаптирует внешний формат CSV к иерархии Bird без изменения существующего кода
//
// Паттерн Adapter: CsvBirdAdapter реализует IBirdImporter, оборачивая CsvParser
// (адаптируемый класс с несовместимым интерфейсом). Позволяет внешним данным
// в формате CSV быть импортированными как Bird-объекты.

// Adaptee: простой парсер CSV (несовместимый с Bird интерфейс)
var CsvParser = (function () {
  function CsvParser() {}
  CsvParser.prototype.parse = function (csv) {
    var lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    var headers = lines[0].split(',').map(function(h) { return h.trim(); });
    var rows = [];
    for (var i = 1; i < lines.length; i++) {
      var values = lines[i].split(',').map(function(v) { return v.trim(); });
      var row = {};
      headers.forEach(function(h, idx) { row[h] = values[idx] || ''; });
      rows.push(row);
    }
    return rows;
  };
  return CsvParser;
})();

// Adapter: адаптирует CsvParser → IBirdImporter
var CsvBirdAdapter = (function () {
  function CsvBirdAdapter() {
    this.sourceName = 'CSV Importer';
    this.parser = new CsvParser();
  }
  CsvBirdAdapter.prototype.importData = function (csv) {
    var self = this;
    var rows = this.parser.parse(csv);
    return rows.map(function(row) { return self._mapRow(row); });
  };
  // Сопоставляет CSV-колонки с полями Bird
  CsvBirdAdapter.prototype._mapRow = function (row) {
    var result = {};
    var fieldMap = {
      'type': 'type', 'bird_type': 'type', 'kind': 'type',
      'name': 'name', 'title': 'name', 'bird_name': 'name',
      'age': 'age', 'years': 'age',
      'weight': 'weight', 'kg': 'weight', 'mass': 'weight',
      'wingspan': 'wingspan', 'wing_span': 'wingspan',
      'swimSpeed': 'swimSpeed', 'swim_speed': 'swimSpeed',
      'preyType': 'preyType', 'prey': 'preyType',
      'canTalk': 'canTalk', 'talks': 'canTalk',
      'canDive': 'canDive', 'dives': 'canDive',
      'beakColor': 'beakColor', 'beak': 'beakColor'
    };
    for (var key in row) {
      if (!row.hasOwnProperty(key)) continue;
      var mappedKey = fieldMap[key] || key;
      var val = row[key];
      if (val === 'true') result[mappedKey] = true;
      else if (val === 'false') result[mappedKey] = false;
      else if (/^\d+$/.test(val)) result[mappedKey] = parseInt(val, 10);
      else if (/^\d+\.\d+$/.test(val)) result[mappedKey] = parseFloat(val);
      else result[mappedKey] = val;
    }
    return result;
  };
  return CsvBirdAdapter;
})();

// Экспорт в глобальную область видимости
window.CsvBirdAdapter = CsvBirdAdapter;

console.log('CSV Adapter Importer plugin loaded (Adapter pattern demo)');