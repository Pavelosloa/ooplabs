/* SIGNATURE:{"name":"ostrich","timestamp":1779483651748,"hash":"599b601496cdfa6850a2880567837f0acc552d54e0212e9ac96ba12321025581"} */
// Plugin: Ostrich — extends Bird directly (flightless, not waterfowl)
// Demonstrates a class that inherits directly from Bird

var Ostrich = /** @class */ (function () {
  function Ostrich(data) {
    window.Bird.call(this, data.name, data.age, data.weight);
    this.runSpeed = data.runSpeed;
    this.eggWeight = data.eggWeight;
  }
  Ostrich.prototype = Object.create(window.Bird.prototype);
  Ostrich.prototype.getType = function () { return 'ostrich'; };
  Ostrich.prototype.toJSON = function () {
    var json = window.Bird.prototype.toJSON.call(this);
    json.runSpeed = this.runSpeed;
    json.eggWeight = this.eggWeight;
    return json;
  };
  return Ostrich;
})();

window.Bird.registerType('ostrich', Ostrich);

window.PluginTypeRegistry.getInstance().register({
  type: 'ostrich',
  label: 'Страус',
  parentClass: 'Bird',
  fields: [
    { key: 'runSpeed', label: 'Скорость бега (км/ч)', type: 'number', step: '1', min: '1', required: true },
    { key: 'eggWeight', label: 'Вес яйца (кг)', type: 'number', step: '0.1', min: '0.1', required: true }
  ]
});