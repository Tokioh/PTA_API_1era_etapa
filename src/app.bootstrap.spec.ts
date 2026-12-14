import { parseCorsOrigins } from './app.bootstrap';

describe('parseCorsOrigins (Unit)', () => {
  it('debe retornar orígenes locales por defecto cuando CORS_ORIGINS no está definido', () => {
    const origins = parseCorsOrigins(undefined);
    expect(origins).toContain('http://localhost:5173');
    expect(origins).toContain('http://localhost:8080');
  });

  it('debe separar orígenes por coma, limpiar espacios y eliminar barras finales', () => {
    const origins = parseCorsOrigins(
      ' https://techstore-web.vercel.app/ , http://localhost:5173/// ,  ',
    );
    expect(origins).toEqual([
      'https://techstore-web.vercel.app',
      'http://localhost:5173',
    ]);
  });

  it('debe soportar comodín * cuando se especifica explícitamente', () => {
    expect(parseCorsOrigins('*')).toEqual(['*']);
  });
});
