import { Task } from '../models/Task';

/**
 * Contrato de persistencia de tareas.
 * OOP: permite desacoplar el servicio del mecanismo de almacenamiento
 * (Dependency Inversion / programación contra interfaces).
 */
export interface TaskRepository {
  /** Devuelve todas las tareas almacenadas (incluidas las eliminadas lógicamente). */
  loadAll(): Promise<Task[]>;

  /** Persiste la lista completa de tareas. */
  saveAll(tasks: Task[]): Promise<void>;
}
