import * as path from 'path';
import { JsonTaskRepository } from './repository/JsonTaskRepository';
import { TaskService } from './services/TaskService';
import { TaskCli } from './ui/cli';

/**
 * Punto de entrada de la aplicación.
 *
 * Actúa como "composition root": arma las dependencias concretas
 * y las inyecta (DIP). La lógica de negocio no conoce la implementación de persistencia.
 */
async function main(): Promise<void> {
  const dataFile = path.resolve(__dirname, 'data', 'tareas.json');
  const repository = new JsonTaskRepository(dataFile);
  const service = new TaskService(repository);
  const cli = new TaskCli(service);

  await cli.run();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Error desconocido';
  console.error(`Error fatal: ${message}`);
  process.exit(1);
});
