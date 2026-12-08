import { Task } from '../models/Task';

/**
 * Predicado de búsqueda por texto (case-insensitive).
 * Función de orden superior: recibe el término y devuelve el predicado.
 * Función pura.
 */
export const matchesQuery = (query: string): ((task: Task) => boolean) => {
  const normalized = query.trim().toLowerCase();
  return (task: Task): boolean => {
    if (normalized.length === 0) {
      return true;
    }
    const haystack = `${task.title} ${task.description}`.toLowerCase();
    return haystack.includes(normalized);
  };
};
