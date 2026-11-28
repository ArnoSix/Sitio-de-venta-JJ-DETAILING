# Pruebas de la base de datos

Prueban `schema.sql` en un PostgreSQL local que imita a Supabase (roles `anon`/`authenticated` y `auth.uid()`):

```bash
createdb jj
psql -d jj -v ON_ERROR_STOP=1 -f supabase/test/supabase_stub.sql -f supabase/schema.sql -f supabase/seed.sql -f supabase/test/pruebas.sql
```

Termina con `TODAS LAS PRUEBAS PASARON` o se detiene en la primera regla que falle.
