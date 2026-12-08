/**
 * Tipos y enumeraciones del dominio de la lista de tareas.
 * Se centralizan aquí para evitar "magic strings" y favorecer consistencia (estructurado).
 */

/** Estados posibles de una tarea. */
export enum TaskStatus {
  PENDING = 'pendiente',
  IN_PROGRESS = 'en curso',
  COMPLETED = 'terminada',
}

/** Niveles de dificultad permitidos. */
export enum TaskDifficulty {
  EASY = 'facil',
  MEDIUM = 'medio',
  HARD = 'dificil',
}

/** Prioridad de la tarea (usada para consultas). */
export enum TaskPriority {
  LOW = 'baja',
  MEDIUM = 'media',
  HIGH = 'alta',
}

/** Campos por los que se puede ordenar la lista. */
export enum TaskSortField {
  TITLE = 'titulo',
  DUE_DATE = 'vencimiento',
  CREATED_AT = 'creacion',
  DIFFICULTY = 'dificultad',
}

/** Dirección de ordenamiento. */
export type SortDirection = 'asc' | 'desc';

/**
 * Estructura de datos plana de una tarea (para persistencia/serialización).
 * Separar la forma de datos de la clase permite persistir sin acoplar el formato.
 */
export interface TaskData {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  difficulty: TaskDifficulty;
  priority: TaskPriority;
  createdAt: string;   // ISO 8601
  dueDate: string | null; // ISO 8601 o null si no tiene vencimiento
  relatedTaskIds: string[];
  deletedAt: string | null; // null = activa (soft delete)
}

/** Datos necesarios para crear una tarea nueva. */
export interface CreateTaskInput {
  title: string;
  description: string;
  difficulty: TaskDifficulty;
  priority: TaskPriority;
  dueDate: string | null;
  relatedTaskIds?: string[];
}

/** Datos que pueden editarse en una tarea existente. */
export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: TaskStatus;
  difficulty?: TaskDifficulty;
  priority?: TaskPriority;
  dueDate?: string | null;
  relatedTaskIds?: string[];
}

/** Resultado de una validación: o es válido, o trae una lista de errores. */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}
