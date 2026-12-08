import {
  CreateTaskInput,
  TaskDifficulty,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
  ValidationResult,
} from '../models/types';

/** Campos obligatorios para crear una tarea. */
const REQUIRED_CREATE_FIELDS: Array<keyof CreateTaskInput> = [
  'title',
  'description',
  'difficulty',
  'priority',
];

/**
 * Construye un resultado de validación a partir de una lista de errores.
 * Función pura: mismo input => mismo output.
 */
function buildResult(errors: string[]): ValidationResult {
  return { valid: errors.length === 0, errors };
}

/** Verifica que un valor sea una cadena no vacía (luego de recortar espacios). */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Verifica si un valor es una fecha ISO válida. */
function isValidIsoDate(value: string): boolean {
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) === false;
}

/** Verifica que un valor pertenezca a un enum de strings. */
function isEnumValue<T extends Record<string, string>>(
  enumObject: T,
  value: unknown,
): value is T[keyof T] {
  return typeof value === 'string' && Object.values(enumObject).includes(value);
}

/**
 * Valida los datos de creación de una tarea.
 * No asume que los datos son correctos (defensa ante entradas inválidas).
 */
export function validateCreateInput(input: Partial<CreateTaskInput>): ValidationResult {
  const errors: string[] = [];

  for (const field of REQUIRED_CREATE_FIELDS) {
    if (input[field] === undefined || input[field] === null) {
      errors.push(`El campo "${field}" es obligatorio.`);
    }
  }

  if (input.title !== undefined && !isNonEmptyString(input.title)) {
    errors.push('El título no puede estar vacío.');
  }

  if (input.description !== undefined && !isNonEmptyString(input.description)) {
    errors.push('La descripción no puede estar vacía.');
  }

  if (input.difficulty !== undefined && !isEnumValue(TaskDifficulty, input.difficulty)) {
    errors.push('La dificultad indicada no es válida.');
  }

  if (input.priority !== undefined && !isEnumValue(TaskPriority, input.priority)) {
    errors.push('La prioridad indicada no es válida.');
  }

  if (input.dueDate !== undefined && input.dueDate !== null) {
    if (typeof input.dueDate !== 'string' || !isValidIsoDate(input.dueDate)) {
      errors.push('La fecha de vencimiento no tiene un formato válido.');
    }
  }

  if (input.relatedTaskIds !== undefined) {
    if (!Array.isArray(input.relatedTaskIds) || input.relatedTaskIds.some((id) => typeof id !== 'string')) {
      errors.push('La lista de tareas relacionadas debe ser un arreglo de IDs (strings).');
    }
  }

  return buildResult(errors);
}

/**
 * Valida los datos de edición de una tarea.
 * Solo valida los campos presentes (edición parcial).
 */
export function validateUpdateInput(input: UpdateTaskInput): ValidationResult {
  const errors: string[] = [];

  if (input.title !== undefined && !isNonEmptyString(input.title)) {
    errors.push('El título no puede estar vacío.');
  }

  if (input.description !== undefined && !isNonEmptyString(input.description)) {
    errors.push('La descripción no puede estar vacía.');
  }

  if (input.status !== undefined && !isEnumValue(TaskStatus, input.status)) {
    errors.push('El estado indicado no es válido.');
  }

  if (input.difficulty !== undefined && !isEnumValue(TaskDifficulty, input.difficulty)) {
    errors.push('La dificultad indicada no es válida.');
  }

  if (input.priority !== undefined && !isEnumValue(TaskPriority, input.priority)) {
    errors.push('La prioridad indicada no es válida.');
  }

  if (input.dueDate !== undefined && input.dueDate !== null) {
    if (typeof input.dueDate !== 'string' || !isValidIsoDate(input.dueDate)) {
      errors.push('La fecha de vencimiento no tiene un formato válido.');
    }
  }

  if (input.relatedTaskIds !== undefined) {
    if (!Array.isArray(input.relatedTaskIds) || input.relatedTaskIds.some((id) => typeof id !== 'string')) {
      errors.push('La lista de tareas relacionadas debe ser un arreglo de IDs (strings).');
    }
  }

  return buildResult(errors);
}

/**
 * Valida que un ID de tarea tenga formato no vacío.
 * (La verificación de existencia se hace en el servicio.)
 */
export function validateTaskId(id: unknown): ValidationResult {
  if (!isNonEmptyString(id)) {
    return buildResult(['El ID de la tarea es inválido.']);
  }
  return buildResult([]);
}
