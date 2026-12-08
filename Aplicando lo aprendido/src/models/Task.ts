import { v4 as uuidv4 } from 'uuid';
import {
  CreateTaskInput,
  TaskData,
  TaskDifficulty,
  TaskPriority,
  TaskStatus,
  UpdateTaskInput,
} from './types';

/**
 * Entidad de dominio que representa una tarea.
 *
 * OOP: encapsula estado y comportamiento relevante de una tarea.
 * Funcional: los métodos de modificación NO mutan la instancia actual,
 * devuelven una nueva instancia (inmutabilidad), lo que evita efectos secundarios.
 */
export class Task {
  public readonly id: string;
  public readonly title: string;
  public readonly description: string;
  public readonly status: TaskStatus;
  public readonly difficulty: TaskDifficulty;
  public readonly priority: TaskPriority;
  public readonly createdAt: string;
  public readonly dueDate: string | null;
  public readonly relatedTaskIds: readonly string[];
  public readonly deletedAt: string | null;

  /** Constructor privado: usar las fábricas estáticas para crear instancias. */
  private constructor(data: TaskData) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description;
    this.status = data.status;
    this.difficulty = data.difficulty;
    this.priority = data.priority;
    this.createdAt = data.createdAt;
    this.dueDate = data.dueDate;
    this.relatedTaskIds = Object.freeze([...data.relatedTaskIds]);
    this.deletedAt = data.deletedAt;
    Object.freeze(this);
  }

  /**
   * Crea una tarea nueva a partir de los datos de entrada.
   * Genera un UUID único y la fecha de creación automáticamente.
   */
  public static create(input: CreateTaskInput): Task {
    return new Task({
      id: uuidv4(),
      title: input.title.trim(),
      description: input.description.trim(),
      status: TaskStatus.PENDING,
      difficulty: input.difficulty,
      priority: input.priority,
      createdAt: new Date().toISOString(),
      dueDate: input.dueDate,
      relatedTaskIds: input.relatedTaskIds ?? [],
      deletedAt: null,
    });
  }

  /** Reconstruye una tarea desde datos planos (por ejemplo, desde el JSON). */
  public static fromData(data: TaskData): Task {
    return new Task({ ...data, relatedTaskIds: [...data.relatedTaskIds] });
  }

  /** Convierte la tarea a un objeto plano apto para serialización. */
  public toData(): TaskData {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      status: this.status,
      difficulty: this.difficulty,
      priority: this.priority,
      createdAt: this.createdAt,
      dueDate: this.dueDate,
      relatedTaskIds: [...this.relatedTaskIds],
      deletedAt: this.deletedAt,
    };
  }

  /**
   * Devuelve una nueva tarea con los cambios aplicados.
   * No muta la tarea original (inmutabilidad).
   */
  public update(changes: UpdateTaskInput): Task {
    return new Task({
      ...this.toData(),
      title: changes.title !== undefined ? changes.title.trim() : this.title,
      description: changes.description !== undefined ? changes.description.trim() : this.description,
      status: changes.status ?? this.status,
      difficulty: changes.difficulty ?? this.difficulty,
      priority: changes.priority ?? this.priority,
      dueDate: changes.dueDate !== undefined ? changes.dueDate : this.dueDate,
      relatedTaskIds: changes.relatedTaskIds !== undefined
        ? [...changes.relatedTaskIds]
        : [...this.relatedTaskIds],
    });
  }

  /** Devuelve una copia marcada como eliminada (eliminación lógica / soft delete). */
  public softDelete(): Task {
    return new Task({
      ...this.toData(),
      deletedAt: new Date().toISOString(),
    });
  }

  /** Indica si la tarea fue eliminada lógicamente. */
  public isDeleted(): boolean {
    return this.deletedAt !== null;
  }

  /** Indica si la tarea está vencida (tiene fecha de vencimiento pasada y no está terminada). */
  public isOverdue(referenceDate: Date = new Date()): boolean {
    if (this.dueDate === null) {
      return false;
    }
    if (this.status === TaskStatus.COMPLETED) {
      return false;
    }
    return new Date(this.dueDate).getTime() < referenceDate.getTime();
  }

  /** Indica si la tarea es de prioridad alta. */
  public isHighPriority(): boolean {
    return this.priority === TaskPriority.HIGH;
  }
}
