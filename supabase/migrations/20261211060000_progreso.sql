-- Progreso de lectura: la página por la que vas en un libro.
-- Las políticas de user_books ya cubren la columna: todos los miembros la ven y cada uno edita la suya.
-- Cambiar de página no crea actividad en el feed (log_activity solo mira el estado y la reseña).
alter table public.user_books
  add column current_page int check (current_page between 0 and 100000);
