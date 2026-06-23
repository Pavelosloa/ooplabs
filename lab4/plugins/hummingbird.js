/* SIGNATURE:{"name":"hummingbird","timestamp":1779480205553,"hash":"a999f5e604a131cdfc7279cd81fb69043d44541c322954abcd61053e07f8db94"} */
"use strict";
// Plugin: Hummingbird — extends FlyingBird
// This plugin adds a new bird type to the hierarchy
class Hummingbird extends window.FlyingBird {
    constructor(data) {
        super(data.name, data.age, data.weight, data.wingspan);
        this.wingBeatRate = data.wingBeatRate;
        this.beakLength = data.beakLength;
    }
    getType() {
        return 'hummingbird';
    }
    toJSON() {
        return Object.assign(Object.assign({}, super.toJSON()), { wingBeatRate: this.wingBeatRate, beakLength: this.beakLength });
    }
}
window.Bird.registerType('hummingbird', Hummingbird);
// Register UI metadata for the new type
window.PluginTypeRegistry.getInstance().register({
    type: 'hummingbird',
    label: 'Колибри',
    parentClass: 'FlyingBird',
    fields: [
        { key: 'wingspan', label: 'Размах крыльев (м)', type: 'number', step: '0.01', min: '0.01', required: true },
        { key: 'wingBeatRate', label: 'Частота взмахов (Гц)', type: 'number', step: '1', min: '1', required: true },
        { key: 'beakLength', label: 'Длина клюва (см)', type: 'number', step: '0.1', min: '0.1', required: true }
    ]
});