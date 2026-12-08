import { Task } from '../models/Task';
import { SortDirection, TaskDifficulty, TaskSortField, TaskStatus } from '../models/types';

/**
 * Módulo de utilidades FUNCIONALES (puras).
 *
 * - Todas las funciones son puras: no mutan argumentos ni dependen de estado externo.
 * - Se usan funciones de orden superior (map/filter/reduce/sort con comparadores).
 * - No se usan bucles imperativos; se privilegia la composición declarativa.
 * - Estas funciones operan sobre listas de Task y devuelven listas nuevas.
 */

/* -------------------------------------------------------------------------- */
/*                              Predicados (base)                             */
/* -------------------------------------------------------------------------- */

/** Predicado: la tarea no fue eliminada lógicamente. */
export const isActive = (task: Task): boolean => !task.isDeleted();

/** Predicado: la tarea está completada. */
export const isCompleted = (task: Task): boolean => task.status === TaskStatus.COMPLETED;

/** Predicado: la tarea está pendiente. */
export const isPending = (task: Task): boolean => task.status === TaskStatus.PENDING;

/** Predicado: la tarea está en curso. */
export const isInProgress = (task: Task): boolean => task.status === TaskStatus.IN_PROGRESS;

/** Predicado: la tarea es de prioridad alta. */
export const isHighPriority = (task: Task): boolean => task.isHighPriority();

/**
 * Fábrica de predicado: tareas vencidas respecto de una fecha de referencia.
 * Función de orden superior (devuelve otra función).
 */
export const isOverdueOn = (referenceDate: Date): ((task: Task) => boolean) => {
  return (task: Task): boolean => task.isOverdue(referenceDate);
};

/**
 * Fábrica de predicado: tareas que pertenecen a un estado dado.
 * Función de orden superior.
 */
export const hasStatus = (status: TaskStatus): ((task: Task) => boolean) => {
  return (task: Task): boolean => task.status === status;
};

/**
 * Fábrica de predicado: tareas que tienen una dificultad dada.
 * Función de orden superior.
 */
export const hasDifficulty = (difficulty: TaskDifficulty): ((task: Task) => boolean) => {
  return (task: Task): boolean => task.difficulty === difficulty;
};

/* -------------------------------------------------------------------------- */
/*                                   Filtros                                  */
/* -------------------------------------------------------------------------- */

/** Devuelve solo las tareas activas (no eliminadas). */
export const filterActive = (tasks: readonly Task[]): Task[] => tasks.filter(isActive);

/** Devuelve las tareas de prioridad alta (solo activas). */
export const filterHighPriority = (tasks: readonly Task[]): Task[] =>
  filterActive(tasks).filter(isHighPriority);

/** Devuelve las tareas vencidas respecto de una fecha de referencia (solo activas). */
export const filterOverdue = (tasks: readonly Task[], referenceDate: Date = new Date()): Task[] =>
  filterActive(tasks).filter(isOverdueOn(referenceDate));

/**
 * Devuelve las tareas relacionadas a una tarea dada.
 * Se interpreta como: las tareas activas cuyo ID está en la lista de relacionadas de la tarea origen.
 */
export const filterRelatedTo = (tasks: readonly Task[], sourceTask: Task): Task[] => {
  const relatedIds = new Set(sourceTask.relatedTaskIds);
  return filterActive(tasks).filter((task) => relatedIds.has(task.id));
};

/* -------------------------------------------------------------------------- */
/*                                Ordenamiento                                */
/* -------------------------------------------------------------------------- */

/** Mapa de peso para ordenar dificultades de forma determinística. */
const DIFFICULTY_WEIGHT: Readonly<Record<TaskDifficulty, number>> = {
  [TaskDifficulty.EASY]: 1,
  [TaskDifficulty.MEDIUM]: 2,
  [TaskDifficulty.HARD]: 3,
};

/** Comparador por título (case-insensitive, locale es-AR). */
const compareByTitle = (a: Task, b: Task): number =>
  a.title.localeCompare(b.title, 'es-AR', { sensitivity: 'base' });

/** Comparador por fecha de creación (ISO). */
const compareByCreatedAt = (a: Task, b: Task): number =>
  a.createdAt.localeCompare(b.createdAt);

/**
 * Comparador por fecha de vencimiento.
 * Las tareas sin fecha de vencimiento se consideran "más lejanas" (van al final en asc).
 */
const compareByDueDate = (a: Task, b: Task): number => {
  if (a.dueDate === null && b.dueDate === null) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate.localeCompare(b.dueDate);
};

/** Comparador por dificultad (easy < medium < hard). */
const compareByDifficulty = (a: Task, b: Task): number =>
  DIFFICULTY_WEIGHT[a.difficulty] - DIFFICULTY_WEIGHT[b.difficulty];

/** Selecciona el comparador base según el campo solicitado (función de orden superior). */
const comparatorFor = (field: TaskSortField): ((a: Task, b: Task) => number) => {
  const comparators: Record<TaskSortField, (a: Task, b: Task) => number> = {
    [TaskSortField.TITLE]: compareByTitle,
    [TaskSortField.DUE_DATE]: compareByDueDate,
    [TaskSortField.CREATED_AT]: compareByCreatedAt,
    [TaskSortField.DIFFICULTY]: compareByDifficulty,
  };
  return comparators[field];
};

/**
 * Aplica una dirección a un comparador (función de orden superior / composición).
 * No muta el comparador original; devuelve uno nuevo.
 */
const applyDirection = (
  comparator: (a: Task, b: Task) => number,
  direction: SortDirection,
): ((a: Task, b: Task) => number) => {
  return (a: Task, b: Task): number => {
    const result = comparator(a, b);
    return direction === 'asc' ? result : -result;
  };
};

/**
 * Ordena tareas por el campo y dirección indicados.
 * Devuelve un arreglo NUEVO (no muta el original) - pureza.
 */
export const sortTasks = (
  tasks: readonly Task[],
  field: TaskSortField,
  direction: SortDirection = 'asc',
): Task[] => {
  const comparator = applyDirection(comparatorFor(field), direction);
  return [...tasks].sort(comparator);
};

/* -------------------------------------------------------------------------- */
/*                                 Estadísticas                               */
/* -------------------------------------------------------------------------- */

/** Estructura de una estadística agrupada (cantidad y porcentaje). */
export interface GroupStat {
  key: string;
  count: number;
  percentage: number;
}

/** Resumen de estadísticas de la lista. */
export interface TaskStats {
  total: number;
  byStatus: GroupStat[];
  byDifficulty: GroupStat[];
}

/** Calcula el porcentaje con dos decimales. Devuelve 0 si el total es 0. */
const percentage = (count: number, total: number): number => {
  if (total === 0) return 0;
  return Math.round((count / total) * 10000) / 100;
};

/**
 * Cuenta cuántas tareas cumplen un predicado.
 * Usa reduce (HOF) en lugar de un bucle imperativo.
 */
const countBy = (tasks: readonly Task[], predicate: (task: Task) => boolean): number =>
  tasks.reduce((acc, task) => (predicate(task) ? acc + 1 : acc), 0);

/**
 * Construye estadísticas agrupadas para un conjunto de claves.
 * Función pura y genérica: recibe las claves y un "extractor" de predicado.
 */
const buildGroupStats = <K extends string>(
  tasks: readonly Task[],
  keys: readonly K[],
  predicateFactory: (key: K) => (task: Task) => boolean,
): GroupStat[] => {
  const total = tasks.length;
  return keys.map((key) => {
    const count = countBy(tasks, predicateFactory(key));
    return { key, count, percentage: percentage(count, total) };
  });
};

/**
 * Calcula estadísticas generales sobre las tareas ACTIVAS.
 * Función pura: no modifica la lista original.
 */
export const computeStats = (tasks: readonly Task[]): TaskStats => {
  const active = filterActive(tasks);
  const statusKeys = Object.values(TaskStatus);
  const difficultyKeys = Object.values(TaskDifficulty);

  return {
    total: active.length,
    byStatus: buildGroupStats(active, statusKeys, hasStatus),
    byDifficulty: buildGroupStats(active, difficultyKeys, hasDifficulty),
  };
}

/* -------------------------------------------------------------------------- */
/*                           Composición de consultas                         */
/* -------------------------------------------------------------------------- */

/**
 * Compone predicados con AND lógico (composición funcional).
 * Devuelve un nuevo predicado que solo es true si todos lo son.
 */
export const and = <T>(...predicates: Array<(value: T) => boolean>): ((value: T) => boolean) => {
  return (value: T): boolean => predicates.every((predicate) => predicate(value));
};

/**
 * Filtra tareas activas que cumplan un predicado arbitrario.
 * Punto de extensión: permite combinar predicados sin duplicar lógica.
 */
export const queryTasks = (tasks: readonly Task[], predicate: (task: Task) => boolean): Task[] =>
  filterActive(tasks).filter(predicate);
