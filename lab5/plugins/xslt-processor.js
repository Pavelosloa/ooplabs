/* SIGNATURE:{"name":"xslt-processor","timestamp":1779481790810,"hash":"a21a5c4051a5d7b6edfebd1661f9bc909bebf2ebd1b3dac6245ad76a42925ef7"} */
// Processing Plugin: XSLT Transformer
// Transforms bird data via XSLT before save and after load

// Default identity XSLT (passes data through unchanged)
var IDENTITY_XSLT = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">' +
  '<xsl:output method="xml" indent="yes"/>' +
  '<xsl:template match="/">' +
    '<xsl:copy-of select="."/>' +
  '</xsl:template>' +
'</xsl:stylesheet>';

// XSLT to uppercase all bird names
var UPPERCASE_XSLT = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">' +
  '<xsl:output method="xml" indent="yes"/>' +
  '<xsl:template match="/">' +
    '<birds>' +
      '<xsl:for-each select="birds/bird">' +
        '<bird>' +
          '<xsl:for-each select="*">' +
            '<xsl:choose>' +
              '<xsl:when test="name()=\'name\'">' +
                '<name><xsl:value-of select="translate(., \'abcdefghijklmnopqrstuvwxyz\', \'ABCDEFGHIJKLMNOPQRSTUVWXYZ\')"/></name>' +
              '</xsl:when>' +
              '<xsl:otherwise>' +
                '<xsl:copy-of select="."/>' +
              '</xsl:otherwise>' +
            '</xsl:choose>' +
          '</xsl:for-each>' +
        '</bird>' +
      '</xsl:for-each>' +
    '</birds>' +
  '</xsl:template>' +
'</xsl:stylesheet>';

// XSLT to sort birds by name
var SORT_XSLT = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">' +
  '<xsl:output method="xml" indent="yes"/>' +
  '<xsl:template match="birds">' +
    '<birds>' +
      '<xsl:for-each select="bird">' +
        '<xsl:sort select="name" order="ascending"/>' +
        '<xsl:copy-of select="."/>' +
      '</xsl:for-each>' +
    '</birds>' +
  '</xsl:template>' +
'</xsl:stylesheet>';

// XSLT to add a "processed" attribute
var MARK_XSLT = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">' +
  '<xsl:output method="xml" indent="yes"/>' +
  '<xsl:template match="birds">' +
    '<birds>' +
      '<xsl:for-each select="bird">' +
        '<bird>' +
          '<processed>true</processed>' +
          '<xsl:copy-of select="*"/>' +
        '</bird>' +
      '</xsl:for-each>' +
    '</birds>' +
  '</xsl:template>' +
'</xsl:stylesheet>';

var xsltOptions = {
  'identity': IDENTITY_XSLT,
  'uppercase-names': UPPERCASE_XSLT,
  'sort-by-name': SORT_XSLT,
  'mark-processed': MARK_XSLT
};

// Current settings
var currentSettings = {
  activePreSave: false,
  activePostLoad: false,
  xsltTemplate: 'identity',
  customXslt: ''
};

var xsltPlugin = {
  name: 'XSLT Transformer',
  description: 'Transforms bird data via XSLT (JSON→XML→XSLT→XML→JSON)',

  preSave: function(data) {
    if (!currentSettings.activePreSave) return data;
    return applyTransformation(data);
  },

  postLoad: function(data) {
    if (!currentSettings.activePostLoad) return data;
    return applyTransformation(data);
  },

  getSettings: function() {
    return [
      { key: 'activePreSave', label: 'Применять перед сохранением', type: 'checkbox', defaultValue: false },
      { key: 'activePostLoad', label: 'Применять после загрузки', type: 'checkbox', defaultValue: false },
      { key: 'xsltTemplate', label: 'Шаблон XSLT', type: 'select', defaultValue: 'identity', options: ['identity', 'uppercase-names', 'sort-by-name', 'mark-processed', 'custom'] }
    ];
  },

  applySettings: function(settings) {
    if (settings.activePreSave !== undefined) currentSettings.activePreSave = settings.activePreSave;
    if (settings.activePostLoad !== undefined) currentSettings.activePostLoad = settings.activePostLoad;
    if (settings.xsltTemplate !== undefined) currentSettings.xsltTemplate = settings.xsltTemplate;
  },

  getCurrentSettings: function() {
    return currentSettings;
  }
};

function applyTransformation(data) {
  var xml = window.BirdUtils.jsonToXml(data, 'birds');
  var xslt = xsltOptions[currentSettings.xsltTemplate] || IDENTITY_XSLT;
  var transformed = window.BirdUtils.applyXslt(xml, xslt);
  return window.BirdUtils.xmlToJson(transformed);
}

window.ProcessingPluginRegistry.getInstance().register(xsltPlugin);