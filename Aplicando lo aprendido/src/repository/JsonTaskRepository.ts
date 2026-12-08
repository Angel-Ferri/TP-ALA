import { promises as fs } from 'fs';
import * as path from 'path';
import { Task } from '../models/Task';
import { TaskData } from '../models/types';
import { TaskRepository } from './TaskRepository';

/**
 * Repositorio que persiste tareas en un archivo JSON.
 *
 * Responsabilidad única (SRP): solo se encarga de leer/escribir el archivo.
 * No contiene lógica de negocio.
 */
export class JsonTaskRepository implements TaskRepository {
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  /** Carga todas las tareas desde el archivo JSON. */
  public async loadAll(): Promise<Task[]> {
    const content = await this.readFileOrEmpty();
    const parsed = this.parseContent(content);
    return parsed.map((item) => Task.fromData(item));
  }

  /** Guarda la lista completa de tareas en el archivo JSON. */
  public async saveAll(tasks: Task[]): Promise<void> {
    const data: TaskData[] = tasks.map((task) => task.toData());
    const serialized = JSON.stringify(data, null, 2);
    await this.ensureDirectoryExists();
    await fs.writeFile(this.filePath, serialized, 'utf-8');
  }

  /** Lee el archivo; si no existe devuelve un arreglo vacío (JSON). */
  private async readFileOrEmpty(): Promise<string> {
    try {
      return await fs.readFile(this.filePath, 'utf-8');
    } catch (error: unknown) {
      if (this.isMissingFileError(error)) {
        return '[]';
      }
      throw error;
    }
  }

  /** Verifica si el error corresponde a un archivo inexistente. */
  private isMissingFileError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === 'ENOENT';
  }

  /**
   * Parsea el contenido JSON y valida que sea un arreglo.
   * Si el contenido es inválido, devuelve arreglo vacío para no romper la app.
   */
  private parseContent(content: string): TaskData[] {
    try {
      const parsed: unknown = JSON.parse(content);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter((item): item is TaskData => this.isTaskData(item));
    } catch {
      return [];
    }
  }

  /** Guard mínimo de estructura para evitar datos corruptos. */
  private isTaskData(value: unknown): value is TaskData {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const record = value as Record<string, unknown>;
    return typeof record.id === 'string'
      && typeof record.title === 'string'
      && typeof record.description === 'string'
      && typeof record.status === 'string'
      && typeof record.difficulty === 'string'
      && typeof record.priority === 'string'
      && typeof record.createdAt === 'string';
  }

  /** Crea el directorio contenedor si no existe. */
  private async ensureDirectoryExists(): Promise<void> {
    const directory = path.dirname(this.filePath);
    await fs.mkdir(directory, { recursive: true });
  }
}
