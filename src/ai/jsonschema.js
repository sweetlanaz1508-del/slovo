// Минимальный проверяльщик подмножества JSON Schema (draft-07-совместимого):
// type, enum, const, required, properties, additionalProperties(bool), items, minItems, minLength, pattern.
// Нужен, чтобы схемы из schemas/ реально использовались в тестах без внешних зависимостей.
function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (Number.isInteger(v)) return 'integer';
  return typeof v;
}
function typeMatches(v, t) {
  const actual = typeOf(v);
  return actual === t || (t === 'number' && actual === 'integer');
}
export function validateSchema(value, schema, path = '$') {
  const errors = [];
  if (schema.const !== undefined && value !== schema.const) errors.push(`${path}: ожидалось ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: значение вне enum`);
  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(`${path}: ожидался тип ${types.join('|')}, получен ${typeOf(value)}`);
      return errors;
    }
  }
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) errors.push(`${path}: слишком короткая строка`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) errors.push(`${path}: не соответствует pattern`);
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path}: минимум ${schema.minItems} элементов`);
    if (schema.items) value.forEach((v, i) => errors.push(...validateSchema(v, schema.items, `${path}[${i}]`)));
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const k of schema.required || []) if (!(k in value)) errors.push(`${path}: нет обязательного поля ${k}`);
    const props = schema.properties || {};
    for (const [k, v] of Object.entries(value)) {
      if (props[k]) errors.push(...validateSchema(v, props[k], `${path}.${k}`));
      else if (schema.additionalProperties === false) errors.push(`${path}: неизвестное поле ${k}`);
    }
  }
  return errors;
}
