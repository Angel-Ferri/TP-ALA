# Lista de Tareas - Trabajo Final PDP 2026

Implementación en **TypeScript** de una lista de tareas que integra los paradigmas
**estructurado, orientado a objetos y funcional**.

## Cómo ejecutar

```bash
npm install
npm run dev      # ejecuta con ts-node (desarrollo)
# o
npm run build
npm start        # ejecuta la versión compilada
```

Los datos se persisten en `src/data/tareas.json` (se crea automáticamente).

## Funcionalidades

- Crear, listar, ver detalle, editar y eliminar tareas.
- Eliminación lógica (*soft delete*): la tarea se marca como eliminada pero no se borra del archivo.
- Cada tarea tiene un ID único (UUID).
- Ordenar por título, fecha de vencimiento, fecha de creación o dificultad (asc/desc).
- Estadísticas: total, por estado y por dificultad (cantidad y %).
- Consultas: prioridad alta, vencidas, relacionadas a una tarea, búsqueda por texto.
- Persistencia en archivo JSON.

## Mapa de paradigmas (para la defensa oral)

### Estructurado
- Modularización por responsabilidad (`models/`, `services/`, `repository/`, `utils/`, `ui/`).
- Validación explícita de entradas (`utils/validation.ts`), sin asumir datos correctos.
- Funciones/procedimientos pequeños con un solo propósito y nombres descriptivos.
- Separación de lógica de negocio (`TaskService`) y presentación (`TaskCli`).
- Sin variables globales mutables; datos pasan por parámetros.
- Anidamiento bajo (handlers planos, *early returns*).
- JSDoc en clases y funciones clave.

### Orientado a Objetos
- `Task` como entidad de dominio con atributos y comportamiento (`isOverdue`, `isHighPriority`, `update`, `softDelete`).
- SRP: `Task` (dominio), `JsonTaskRepository` (persistencia), `TaskService` (casos de uso), `TaskCli` (UI).
- Abstracción/contrato: `TaskRepository` (interface) + `JsonTaskRepository` (implementación).
- Inyección de dependencias manual en `index.ts` (composition root).
- Encapsulamiento: estado interno readonly; cambios mediante métodos que devuelven nuevas instancias.

### Funcional
- Funciones puras en `utils/taskQueries.ts` y `utils/search.ts` (sin mutación, mismo input => mismo output).
- Funciones de orden superior: `hasStatus`, `hasDifficulty`, `isOverdueOn`, `applyDirection`, `and`, `matchesQuery`.
- Uso de `map`, `filter`, `reduce`, `sort` (sin bucles imperativos en la lógica de consulta/estadísticas).
- Composición: predicados combinables (`and`, `queryTasks`) y comparadores componibles.
- Inmutabilidad: `sortTasks` copia antes de ordenar; `Task.update/softDelete` devuelven nuevas instancias.
- Efectos secundarios (I/O de archivo, consola) aislados en los bordes (repositorio/UI).

### Decisiones / trade-offs
- Se eligió **soft delete** para conservar historial y permitir auditoría simple.
- La clase `Task` es inmutable (estilo funcional) aunque sea OOP: reduce bugs por estado compartido.
- La persistencia se implementó con JSON para cumplir el bonus y mantener la solución simple.
- Se priorizó claridad y separación de responsabilidades sobre "meter" patrones forzados.
