import * as readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import { Task } from '../models/Task';
import {
  CreateTaskInput,
  SortDirection,
  TaskDifficulty,
  TaskPriority,
  TaskSortField,
  TaskStatus,
  UpdateTaskInput,
} from '../models/types';
import { NotFoundError, TaskService, ValidationError } from '../services/TaskService';
import { TaskStats } from '../utils/taskQueries';

/**
 * Capa de presentación (CLI).
 * Responsabilidad única: interacción con el usuario (entrada/salida).
 * No contiene lógica de negocio; delega en TaskService.
 */
export class TaskCli {
  private readonly service: TaskService;
  private readonly rl: readline.Interface;

  constructor(service: TaskService) {
    this.service = service;
    this.rl = readline.createInterface({ input, output });
  }

  /** Punto de entrada del menú interactivo. */
  public async run(): Promise<void> {
    this.printHeader();
    let running = true;

    while (running) {
      this.printMenu();
      const option = await this.ask('Elegí una opción: ');
      running = await this.handleOption(option.trim());
    }

    this.rl.close();
  }

  /* ---------------------------------------------------------------------- */
  /*                               Menú principal                            */
  /* ---------------------------------------------------------------------- */

  private printHeader(): void {
    console.log('\n========================================');
    console.log('   LISTA DE TAREAS - PDP 2026 (TS)');
    console.log('========================================');
  }

  private printMenu(): void {
    console.log('\n--- Menú ---');
    console.log('1. Crear tarea');
    console.log('2. Listar tareas (con orden)');
    console.log('3. Ver detalle de una tarea');
    console.log('4. Editar tarea');
    console.log('5. Cambiar estado de una tarea');
    console.log('6. Eliminar tarea (soft delete)');
    console.log('7. Ver estadísticas');
    console.log('8. Consultas');
    console.log('0. Salir');
  }

  /**
   * Despacha la opción elegida. Devuelve false cuando el usuario quiere salir.
   * Se mantiene plano (sin anidamiento profundo) delegando en handlers.
   */
  private async handleOption(option: string): Promise<boolean> {
    const handlers: Record<string, () => Promise<void>> = {
      '1': () => this.createTask(),
      '2': () => this.listTasks(),
      '3': () => this.showTaskDetail(),
      '4': () => this.editTask(),
      '5': () => this.changeStatus(),
      '6': () => this.deleteTask(),
      '7': () => this.showStats(),
      '8': () => this.showQueries(),
    };

    if (option === '0') {
      console.log('¡Hasta luego!');
      return false;
    }

    const handler = handlers[option];
    if (!handler) {
      console.log('Opción inválida. Intentá de nuevo.');
      return true;
    }

    await this.runSafely(handler);
    return true;
  }

  /** Ejecuta un handler capturando errores de negocio de forma uniforme. */
  private async runSafely(action: () => Promise<void>): Promise<void> {
    try {
      await action();
    } catch (error: unknown) {
      this.printError(error);
    }
  }

  /* ---------------------------------------------------------------------- */
  /*                                 Handlers                                */
  /* ---------------------------------------------------------------------- */

  private async createTask(): Promise<void> {
    console.log('\n[Crear tarea]');
    const title = await this.ask('Título: ');
    const description = await this.ask('Descripción: ');
    const difficulty = await this.askEnum('Dificultad', TaskDifficulty);
    const priority = await this.askEnum('Prioridad', TaskPriority);
    const dueDate = await this.askOptionalDate('Fecha de vencimiento (YYYY-MM-DD) o vacío: ');
    const relatedRaw = await this.ask('IDs de tareas relacionadas (separados por coma) o vacío: ');

    const input: CreateTaskInput = {
      title,
      description,
      difficulty,
      priority,
      dueDate,
      relatedTaskIds: this.parseIds(relatedRaw),
    };

    const task = await this.service.createTask(input);
    console.log('\n✅ Tarea creada con éxito:');
    this.printTask(task);
  }

  private async listTasks(): Promise<void> {
    console.log('\n[Listar tareas]');
    const field = await this.askEnum('Ordenar por', TaskSortField);
    const direction = await this.askDirection();
    const tasks = await this.service.listTasks(field, direction);

    if (tasks.length === 0) {
      console.log('No hay tareas para mostrar.');
      return;
    }

    console.log(`\nMostrando ${tasks.length} tarea(s):`);
    tasks.forEach((task, index) => this.printTaskLine(task, index + 1));
  }

  private async showTaskDetail(): Promise<void> {
    const id = await this.ask('ID de la tarea: ');
    const task = await this.service.getTaskById(id.trim());
    console.log('\n[Detalle de tarea]');
    this.printTask(task);
  }

  private async editTask(): Promise<void> {
    const id = await this.ask('ID de la tarea a editar: ');
    const existing = await this.service.getTaskById(id.trim());
    console.log('Dejá vacío un campo para conservar el valor actual.');

    const title = await this.ask(`Título (${existing.title}): `);
    const description = await this.ask(`Descripción (${existing.description}): `);
    const difficulty = await this.askOptionalEnum('Dificultad', TaskDifficulty, existing.difficulty);
    const priority = await this.askOptionalEnum('Prioridad', TaskPriority, existing.priority);
    const dueDate = await this.askOptionalDateEdit('Fecha de vencimiento (YYYY-MM-DD), vacío = mantener, "-" = quitar: ', existing.dueDate);
    const relatedRaw = await this.ask(`IDs relacionadas (coma) o vacío para mantener: `);

    const changes: UpdateTaskInput = {
      title: this.optionalString(title),
      description: this.optionalString(description),
      difficulty,
      priority,
      dueDate,
      relatedTaskIds: this.optionalIds(relatedRaw),
    };

    const updated = await this.service.updateTask(id.trim(), changes);
    console.log('\n✅ Tarea actualizada:');
    this.printTask(updated);
  }

  private async changeStatus(): Promise<void> {
    const id = await this.ask('ID de la tarea: ');
    const status = await this.askEnum('Nuevo estado', TaskStatus);
    const updated = await this.service.updateTask(id.trim(), { status });
    console.log('\n✅ Estado actualizado:');
    this.printTask(updated);
  }

  private async deleteTask(): Promise<void> {
    const id = await this.ask('ID de la tarea a eliminar: ');
    const confirm = await this.ask('¿Confirmás la eliminación lógica? (s/n): ');
    if (confirm.trim().toLowerCase() !== 's') {
      console.log('Operación cancelada.');
      return;
    }

    const deleted = await this.service.deleteTask(id.trim());
    console.log(`\n🗑️  Tarea eliminada (soft delete): ${deleted.title} (${deleted.id})`);
  }

  private async showStats(): Promise<void> {
    const stats = await this.service.getStats();
    this.printStats(stats);
  }

  private async showQueries(): Promise<void> {
    console.log('\n[Consultas]');
    console.log('1. Tareas de prioridad alta');
    console.log('2. Tareas vencidas');
    console.log('3. Tareas relacionadas a una tarea');
    console.log('4. Buscar por título/descripción');
    console.log('0. Volver');

    const option = await this.ask('Elegí una consulta: ');
    await this.runQuery(option.trim());
  }

  private async runQuery(option: string): Promise<void> {
    const actions: Record<string, () => Promise<void>> = {
      '1': () => this.listHighPriority(),
      '2': () => this.listOverdue(),
      '3': () => this.listRelated(),
      '4': () => this.searchTasks(),
    };

    if (option === '0') {
      return;
    }

    const action = actions[option];
    if (!action) {
      console.log('Opción inválida.');
      return;
    }
    await this.runSafely(action);
  }

  private async listHighPriority(): Promise<void> {
    const tasks = await this.service.listHighPriority();
    this.printTaskCollection('Tareas de prioridad alta', tasks);
  }

  private async listOverdue(): Promise<void> {
    const tasks = await this.service.listOverdue(new Date());
    this.printTaskCollection('Tareas vencidas', tasks);
  }

  private async listRelated(): Promise<void> {
    const id = await this.ask('ID de la tarea origen: ');
    const tasks = await this.service.listRelatedTo(id.trim());
    this.printTaskCollection(`Tareas relacionadas a ${id.trim()}`, tasks);
  }

  private async searchTasks(): Promise<void> {
    const query = await this.ask('Texto a buscar: ');
    const tasks = await this.service.searchTasks(query);
    this.printTaskCollection(`Resultados para "${query.trim()}"`, tasks);
  }

  /* ---------------------------------------------------------------------- */
  /*                              Presentación                               */
  /* ---------------------------------------------------------------------- */

  private printTask(task: Task): void {
    console.log('----------------------------------------');
    console.log(`ID:          ${task.id}`);
    console.log(`Título:      ${task.title}`);
    console.log(`Descripción: ${task.description}`);
    console.log(`Estado:      ${task.status}`);
    console.log(`Dificultad:  ${task.difficulty}`);
    console.log(`Prioridad:   ${task.priority}`);
    console.log(`Creación:    ${this.formatDate(task.createdAt)}`);
    console.log(`Vencimiento: ${task.dueDate ? this.formatDate(task.dueDate) : '(sin fecha)'}`);
    console.log(`Relacionadas:${task.relatedTaskIds.length > 0 ? ' ' + task.relatedTaskIds.join(', ') : ' (ninguna)'}`);
    console.log(`Vencida:     ${task.isOverdue() ? 'Sí' : 'No'}`);
    console.log('----------------------------------------');
  }

  private printTaskLine(task: Task, index: number): void {
    const due = task.dueDate ? this.formatDate(task.dueDate) : 'sin vencimiento';
    console.log(`${index}. [${task.status}] (${task.difficulty}/${task.priority}) ${task.title} | vence: ${due} | id: ${task.id}`);
  }

  private printTaskCollection(title: string, tasks: Task[]): void {
    console.log(`\n${title}:`);
    if (tasks.length === 0) {
      console.log('  (sin resultados)');
      return;
    }
    tasks.forEach((task, index) => this.printTaskLine(task, index + 1));
  }

  private printStats(stats: TaskStats): void {
    console.log('\n[Estadísticas]');
    console.log(`Total de tareas activas: ${stats.total}`);
    console.log('\nPor estado:');
    stats.byStatus.forEach((item) => console.log(`  - ${item.key}: ${item.count} (${item.percentage}%)`));
    console.log('\nPor dificultad:');
    stats.byDifficulty.forEach((item) => console.log(`  - ${item.key}: ${item.count} (${item.percentage}%)`));
  }

  private printError(error: unknown): void {
    if (error instanceof ValidationError) {
      console.log('\n❌ Error de validación:');
      error.errors.forEach((message) => console.log(`  - ${message}`));
      return;
    }
    if (error instanceof NotFoundError) {
      console.log(`\n❌ ${error.message}`);
      return;
    }
    if (error instanceof Error) {
      console.log(`\n❌ Error inesperado: ${error.message}`);
      return;
    }
    console.log('\n❌ Error inesperado.');
  }

  /* ---------------------------------------------------------------------- */
  /*                            Helpers de entrada                           */
  /* ---------------------------------------------------------------------- */

  private async ask(question: string): Promise<string> {
    return this.rl.question(question);
  }

  /** Pide un valor de un enum mostrando las opciones válidas. */
  private async askEnum<T extends Record<string, string>>(label: string, enumObject: T): Promise<T[keyof T]> {
    const values = Object.values(enumObject);
    const answer = await this.ask(`${label} (${values.join(' / ')}): `);
    const normalized = answer.trim().toLowerCase();

    const match = values.find((value) => value.toLowerCase() === normalized);
    if (match) {
      return match as T[keyof T];
    }

    console.log(`Valor inválido. Se usará el primero por defecto: ${values[0]}`);
    return values[0] as T[keyof T];
  }

  /** Pide un valor opcional de enum; vacío conserva el valor actual. */
  private async askOptionalEnum<T extends Record<string, string>>(
    label: string,
    enumObject: T,
    current: T[keyof T],
  ): Promise<T[keyof T] | undefined> {
    const values = Object.values(enumObject);
    const answer = await this.ask(`${label} (${values.join(' / ')}) [actual: ${current}]: `);
    const normalized = answer.trim().toLowerCase();
    if (normalized === '') {
      return undefined;
    }
    const match = values.find((value) => value.toLowerCase() === normalized);
    if (match) {
      return match as T[keyof T];
    }
    console.log('Valor inválido, se mantiene el actual.');
    return undefined;
  }

  /** Pide dirección de ordenamiento. */
  private async askDirection(): Promise<SortDirection> {
    const answer = await this.ask('Dirección (asc/desc): ');
    return answer.trim().toLowerCase() === 'desc' ? 'desc' : 'asc';
  }

  /** Pide una fecha opcional (YYYY-MM-DD). Devuelve null si está vacía. */
  private async askOptionalDate(prompt: string): Promise<string | null> {
    const answer = (await this.ask(prompt)).trim();
    if (answer === '') {
      return null;
    }
    // Se interpreta como fecha local al inicio del día y se guarda en ISO.
    const iso = this.toIsoDate(answer);
    return iso ?? answer; // si no se puede parsear, se deja para que la validación lo detecte
  }

  /**
   * Pide fecha en edición: vacío = mantener, "-" = quitar, valor = nueva fecha.
   */
  private async askOptionalDateEdit(prompt: string, current: string | null): Promise<string | null | undefined> {
    const answer = (await this.ask(prompt)).trim();
    if (answer === '') {
      return undefined;
    }
    if (answer === '-') {
      return null;
    }
    const iso = this.toIsoDate(answer);
    return iso ?? answer;
  }

  /** Convierte "YYYY-MM-DD" a ISO; devuelve null si no es parseable. */
  private toIsoDate(value: string): string | null {
    const match = /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (!match) {
      return null;
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    return date.toISOString();
  }

  /** Formatea una fecha ISO para mostrarla al usuario. */
  private formatDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return iso;
    }
    return date.toISOString().slice(0, 10);
  }

  /** Parsea IDs separados por coma. */
  private parseIds(raw: string): string[] {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }

  /** Devuelve undefined si el string está vacío (para no sobreescribir). */
  private optionalString(value: string): string | undefined {
    const trimmed = value.trim();
    return trimmed === '' ? undefined : trimmed;
  }

  /** Devuelve undefined si no se ingresaron IDs nuevos. */
  private optionalIds(raw: string): string[] | undefined {
    const trimmed = raw.trim();
    if (trimmed === '') {
      return undefined;
    }
    return this.parseIds(trimmed);
  }
}
