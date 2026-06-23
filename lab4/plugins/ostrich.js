/* SIGNATURE:{"name":"ostrich","timestamp":1779480205616,"hash":"9942d3c1a12d312cfe01e0abbc085dc5780bdf8c2218013939a3cbe29d7e237f"} */
"use strict";
// Plugin: Ostrich — extends Bird directly (flightless, not waterfowl)
// Demonstrates a class that inherits directly from Bird
class Ostrich extends window.Bird {
    constructor(data) {
        super(data.name, data.age, data.weight);
        this.runSpeed = data.runSpeed;
        this.eggWeight = data.eggWeight;
    }
    getType() {
        return 'ostrich';
    }
    toJSON() {
        return Object.assign(Object.assign({}, super.toJSON()), { runSpeed: this.runSpeed, eggWeight: this.eggWeight });
    }
}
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