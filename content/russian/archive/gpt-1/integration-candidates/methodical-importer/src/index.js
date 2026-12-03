'use strict';
const constants = require('./constants');
const validator = require('./validator');
const { SqliteMethodicalAdapter } = require('./sqlite-adapter');
const { MethodicalImporter } = require('./importer');
function createMethodicalImportModule(options = {}) {
const adapter = new SqliteMethodicalAdapter(options.dbPath || ':memory:');
if (options.autoInitSchema !== false) {
adapter.initSchema(options.schemaPath);
}
const importer = new MethodicalImporter(adapter, options);
return {
importer,
adapter,
validatePackage: (rawInput) => validator.validateAndNormalizePackage(rawInput, options),
close: () => adapter.close()
};
}
module.exports = {
createMethodicalImportModule,
MethodicalImporter,
SqliteMethodicalAdapter,
validateAndNormalizePackage: validator.validateAndNormalizePackage,
constants
};

