/* SIGNATURE:{"name":"data-audit","timestamp":1779483651570,"hash":"800e93f9b94daecbc2456553cf66ec6692e7b429eff0b68b0181ba594887b2dd"} */
// Processing Plugin: Data Audit Logger
// Logs summary statistics about bird data (post-load only)

var currentSettings = {
  active: true,
  logToConsole: true
};

var dataAuditPlugin = {
  name: 'Data Audit',
  description: 'Logs summary statistics after loading bird data',

  preSave: null,

  postLoad: function(data) {
    if (!currentSettings.active) return data;

    var summary = {
      total: data.length,
      types: {},
      avgAge: 0,
      avgWeight: 0
    };

    var totalAge = 0, totalWeight = 0;
    data.forEach(function(item) {
      summary.types[item.type] = (summary.types[item.type] || 0) + 1;
      totalAge += item.age || 0;
      totalWeight += item.weight || 0;
    });

    if (data.length > 0) {
      summary.avgAge = (totalAge / data.length).toFixed(1);
      summary.avgWeight = (totalWeight / data.length).toFixed(2);
    }

    if (currentSettings.logToConsole) {
      console.log('=== Bird Data Audit ===');
      console.log('Total birds:', summary.total);
      console.log('Types:', summary.types);
      console.log('Average age:', summary.avgAge, 'years');
      console.log('Average weight:', summary.avgWeight, 'kg');
      console.log('=======================');
    }

    return data;
  },

  getSettings: function() {
    return [
      { key: 'active', label: 'Аудит после загрузки', type: 'checkbox', defaultValue: true },
      { key: 'logToConsole', label: 'Вывод в консоль', type: 'checkbox', defaultValue: true }
    ];
  },

  applySettings: function(settings) {
    if (settings.active !== undefined) currentSettings.active = settings.active;
    if (settings.logToConsole !== undefined) currentSettings.logToConsole = settings.logToConsole;
  },

  getCurrentSettings: function() {
    return currentSettings;
  }
};

window.ProcessingPluginRegistry.getInstance().register(dataAuditPlugin);