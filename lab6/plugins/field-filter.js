/* SIGNATURE:{"name":"field-filter","timestamp":1779483651629,"hash":"b0b0112a895580fb12c974c0a30694c98051c42b1fb58f5fb58cf2b6d7ffafca"} */
// Processing Plugin: Field Filter
// Filters which fields to keep in bird data before saving

// Standard fields per bird type
var typeFields = {
  'eagle': ['type', 'name', 'age', 'weight', 'wingspan', 'preyType'],
  'parrot': ['type', 'name', 'age', 'weight', 'wingspan', 'canTalk'],
  'penguin': ['type', 'name', 'age', 'weight', 'swimSpeed', 'canDive'],
  'duck': ['type', 'name', 'age', 'weight', 'swimSpeed', 'beakColor']
};

var currentSettings = {
  active: false,
  mode: 'minimal', // 'minimal' = core only, 'all-except-weight' = everything but weight, 'custom' = user list
  customFields: 'type,name,age'
};

var fieldFilterPlugin = {
  name: 'Field Filter',
  description: 'Filters bird data fields before saving',

  preSave: function(data) {
    if (!currentSettings.active) return data;
    return data.map(function(item) {
      return filterFields(item);
    });
  },

  postLoad: null, // Only pre-save

  getSettings: function() {
    return [
      { key: 'active', label: 'Фильтровать поля при сохранении', type: 'checkbox', defaultValue: false },
      { key: 'mode', label: 'Режим фильтрации', type: 'select', defaultValue: 'minimal', options: ['minimal', 'all-except-weight', 'custom'] }
    ];
  },

  applySettings: function(settings) {
    if (settings.active !== undefined) currentSettings.active = settings.active;
    if (settings.mode !== undefined) currentSettings.mode = settings.mode;
  },

  getCurrentSettings: function() {
    return currentSettings;
  }
};

function filterFields(item) {
  if (currentSettings.mode === 'minimal') {
    // Keep only type, name, age
    return {
      type: item.type,
      name: item.name,
      age: item.age
    };
  } else if (currentSettings.mode === 'all-except-weight') {
    // Remove weight field
    var filtered = {};
    for (var k in item) {
      if (k !== 'weight') filtered[k] = item[k];
    }
    return filtered;
  } else {
    // Custom: keep only fields in the comma-separated list
    var keepFields = currentSettings.customFields.split(',').map(function(s) { return s.trim(); });
    var filtered = {};
    for (var k in item) {
      if (keepFields.indexOf(k) >= 0) filtered[k] = item[k];
    }
    return filtered;
  }
}

window.ProcessingPluginRegistry.getInstance().register(fieldFilterPlugin);