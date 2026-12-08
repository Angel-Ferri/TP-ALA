import { Task } from '../models/Task';
import {
  CreateTaskInput,
  SortDirection,
  TaskSortField,
  UpdateTaskInput,
} from '../models/types';
import { TaskRepository } from '../repository/TaskRepository';
import {
  computeStats,
  filterActive,
  filterHighPriority,
  filterOverdue,
  filterRelatedTo,
  sortTasks,
  TaskStats,
} from '../utils/taskQueries';
import { matchesQuery } from '../utils/search';
import { validateCreateInput, validateTaskId, validateUpdateInput } from '../utils/validation';

/** Error de negocio para entradas inválidas. */
export class ValidationError extends Error {
  public readonly errors: string[];

  constructor(errors: string[]) {
    super(errors.join(' | '));
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

/** Error de negocio cuando no se encuentra una tarea. */
export class NotFoundError extends Error {
  constructor(id: string) {
    super(`No se encontró una tarea activa con el ID "${id}".`);
    this.name = 'NotFoundError';
  }
}

/**
 * Servicio de aplicación para gestionar tareas.
 *
 * OOP: una sola responsabilidad (orquestar casos de uso de tareas).
 * Depende de la abstracción TaskRepository (no de una implementación concreta).
 * Funcional: delega consultas/estadísticas/ordenamiento a funciones puras.
 */
export class TaskService {
  private readonly repository: TaskRepository;

  constructor(repository: TaskRepository) {
    this.repository = repository;
  }

  /** Crea una tarea nueva, la persiste y la devuelve. */
  public async createTask(input: CreateTaskInput): Promise<Task> {
    const validation = validateCreateInput(input);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    const tasks = await this.repository.loadAll();
    const newTask = Task.create(input);
    const updated = [...tasks, newTask];
    await this.repository.saveAll(updated);
    return newTask;
  }

  /** Devuelve todas las tareas activas (sin las eliminadas lógicamente). */
  public async listTasks(field: TaskSortField = TaskSortField.CREATED_AT, direction: SortDirection = 'asc'): Promise<Task[]> {
    const tasks = await this.repository.loadAll();
    const active = filterActive(tasks);
    return sortTasks(active, field, direction);
  }

  /** Busca una tarea activa por su ID. */
  public async getTaskById(id: string): Promise<Task> {
    const validation = validateTaskId(id);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    const task = await this.findActiveById(id);
    if (!task) {
      throw new NotFoundError(id);
    }
    return task;
  }

  /** Actualiza una tarea existente (edición parcial). */
  public async updateTask(id: string, changes: UpdateTaskInput): Promise<Task> {
    const idValidation = validateTaskId(id);
    if (!idValidation.valid) {
      throw new ValidationError(idValidation.errors);
    }

    const changesValidation = validateUpdateInput(changes);
    if (!changesValidation.valid) {
      throw new ValidationError(changesValidation.errors);
    }

    const tasks = await this.repository.loadAll();
    const index = tasks.findIndex((task) => task.id === id && !task.isDeleted());
    if (index === -1) {
      throw new NotFoundError(id);
    }

    const updatedTask = tasks[index].update(changes);
    const nextTasks = tasks.map((task, i) => (i === index ? updatedTask : task));
    await this.repository.saveAll(nextTasks);
    return updatedTask;
  }

  /**
   * Elimina una tarea de forma lógica (soft delete).
   * Se marca como eliminada pero no se quita del almacenamiento.
   */
  public async deleteTask(id: string): Promise<Task> {
    const idValidation = validateTaskId(id);
    if (!idValidation.valid) {
      throw new ValidationError(idValidation.errors);
    }

    const tasks = await this.repository.loadAll();
    const index = tasks.findIndex((task) => task.id === id && !task.isDeleted());
    if (index === -1) {
      throw new NotFoundError(id);
    }

    const deletedTask = tasks[index].softDelete();
    const nextTasks = tasks.map((task, i) => (i === index ? deletedTask : task));
    await this.repository.saveAll(nextTasks);
    return deletedTask;
  }

  /** Devuelve estadísticas calculadas sobre las tareas activas. */
  public async getStats(): Promise<TaskStats> {
    const tasks = await this.repository.loadAll();
    return computeStats(tasks);
  }

  /** Devuelve el listado de tareas activas de prioridad alta. */
  public async listHighPriority(): Promise<Task[]> {
    const tasks = await this.repository.loadAll();
    return filterHighPriority(tasks);
  }

  /** Devuelve las tareas vencidas (activas, no completadas, con fecha pasada). */
  public async listOverdue(referenceDate: Date = new Date()): Promise<Task[]> {
    const tasks = await this.repository.loadAll();
    return filterOverdue(tasks, referenceDate);
  }

  /**
   * Devuelve las tareas relacionadas a una tarea dada.
   * La relación se resuelve a partir de los IDs guardados en la tarea origen.
   */
  public async listRelatedTo(taskId: string): Promise<Task[]> {
    const source = await this.getTaskById(taskId);
    const tasks = await this.repository.loadAll();
    return filterRelatedTo(tasks, source);
  }

  /**
   * Busca tareas activas cuyo título o descripción contenga el texto indicado.
   * La búsqueda se delega a un predicado puro (functional).
   */
  public async searchTasks(query: string): Promise<Task[]> {
    const tasks = await this.repository.loadAll();
    return filterActive(tasks).filter(matchesQuery(query));
  }

  /** Busca una tarea activa por ID (helper interno). */
  private async findActiveById(id: string): Promise<Task | undefined> {
    const tasks = await this.repository.loadAll();
    return tasks.find((task) => task.id === id && !task.isDeleted());
  }
}
