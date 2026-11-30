// Compatibilidad de `depd` bajo Jest VM cuando se ejecuta sobre el runtime de Bun
module.exports = function depd() {
  const deprecate = function () {};
  deprecate.function = function (fn) {
    return fn;
  };
  deprecate.property = function () {};
  return deprecate;
};
