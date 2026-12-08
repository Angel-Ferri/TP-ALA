# Ejercicio 4 — Características de OOP utilizadas (Ej. 2 y 3)

## Ejercicio 2 — Calculadora (TypeScript, OOP basada en **clases**)

### 1. Abstracción
Se modeló el dominio con conceptos claros: `Operacion`, `Calculadora` y `AppCalculadora`.
La clase abstracta `Operacion` define *qué* debe saber hacer una operación (`nombre`, `simbolo`, `aplicar`, `calcular`) sin atar al programa a una operación concreta.

**Ejemplo:** `Operacion` declara `aplicar(acumulado, valor)` y `calcular(operandos)`, y la calculadora trabaja con ese contrato.

### 2. Encapsulamiento
El estado interno se protege y se expone sólo lo necesario.
- `Calculadora` guarda las operaciones en un atributo `private readonly operaciones` y las expone mediante `listarOperaciones()` / `obtenerOperacion()`.
- `AppCalculadora` encapsula el `readline` y el flujo de interacción.

Esto evita que código externo modifique la colección de operaciones directamente.

### 3. Herencia
Las operaciones concretas heredan de `Operacion`:
`Suma`, `Resta`, `Multiplicacion` y `Division` extienden la clase base y reutilizan su estructura/comportamiento común.

**Ejemplo:** todas heredan de `Operacion` y comparten la interfaz del método `calcular`.

### 4. Polimorfismo
La calculadora invoca `operacion.calcular(operandos)` sin conocer el tipo concreto. Cada subclase responde con su propia lógica (`aplicar`/`calcular`).
También hay **sobrescritura**: `Resta` y `Division` redefinen `calcular` porque su caso inicial es distinto (se parte del primer operando).

**Ejemplo:** `Calculadora.calcular()` delega en la operación seleccionada; sumar y dividir producen resultados distintos ante el mismo mensaje.

### 5. Clases y objetos (instanciación)
Se definen clases como moldes y se crean objetos reales:
```ts
const calculadora = new Calculadora([new Suma(), new Resta(), new Multiplicacion(), new Division()]);
```
Cada operación es un objeto con comportamiento propio.

### 6. Modularidad / separación de responsabilidades
- `Operacion` y subclases: lógica matemática.
- `Calculadora`: coordinación/selección de operaciones.
- `AppCalculadora`: entrada/salida por consola.

Esto facilita mantener y extender (por ejemplo, agregar `Potencia` creando una nueva clase sin tocar la UI).

### 7. Composición
`Calculadora` *tiene* operaciones (composición/agregación): recibe un arreglo de objetos `Operacion` y los usa.

### ¿Qué no se usó (o no fue necesario)?
- **Herencia múltiple**: TypeScript/JS no la soportan en clases y no era necesaria; se resolvió con una jerarquía simple.
- **Interfaces separadas adicionales**: la clase abstracta ya cumplía el rol de contrato; para este tamaño no hacía falta otra interfaz.
- **Encapsulamiento con campos privados de JS (#)**: se usó `private` de TypeScript, suficiente para el objetivo del ejercicio.
- **Sobrecarga de métodos**: no aportaba claridad en este caso.

---

## Ejercicio 3 — Lista de tareas (JavaScript, OOP basada en **prototipos**)

### 1. Objetos y constructoras
Se modelaron entidades con funciones constructoras: `Tarea`, `ListaTareas`, `AppTareas` y `TareaPrioritaria`.
Al usar `new`, se crea un objeto con estado propio.

**Ejemplo:** `const tarea = new Tarea(this.generarId(), descripcion);`

### 2. Prototipos y delegación
Los métodos no se copian en cada instancia: se definen en el `prototype` y las instancias los resuelven por delegación en la cadena de prototipos.

**Ejemplo:**
```js
Tarea.prototype.marcarCompletada = function () { ... };
ListaTareas.prototype.agregar = function (descripcion) { ... };
```
Todas las tareas comparten los mismos métodos, ahorrando memoria y centralizando comportamiento.

### 3. Encapsulamiento (a nivel objeto/responsabilidad)
Cada constructor agrupa estado + comportamiento relacionado:
- `Tarea`: datos y acciones de una tarea (`marcarCompletada`, `mostrarDetalle`).
- `ListaTareas`: colección y operaciones de negocio (`agregar`, `buscarPorId`, `completar`, `eliminar`).
- `AppTareas`: interacción por consola.

Aunque JS (en este estilo) no tiene `private` fuerte, se respeta la responsabilidad y el acceso por métodos.

### 4. Herencia prototípica
`TareaPrioritaria` hereda de `Tarea` mediante la cadena de prototipos:
```js
Tarea.call(this, id, descripcion); // reutiliza inicialización del "padre"
TareaPrioritaria.prototype = Object.create(Tarea.prototype);
TareaPrioritaria.prototype.constructor = TareaPrioritaria;
```
Así, una tarea prioritaria hereda `marcarCompletada`, `mostrarDetalle`, etc.

### 5. Polimorfismo
`TareaPrioritaria` sobrescribe `comoTexto()` para incluir la prioridad. El listado llama `tareas[i].comoTexto()` sin distinguir el tipo concreto: cada objeto responde según su prototipo.

### 6. Abstracción
Se trabajó con entidades del dominio (tarea, lista, app) y métodos con nombres de negocio (`completar`, `eliminar`, `agregar`), ocultando detalles de implementación (recorridos, índices, formato).

### 7. Mensajes / invocación de métodos
Los objetos colaboran enviándose mensajes (llamadas a métodos): `AppTareas` pide acciones a `ListaTareas`, y `ListaTareas` delega en `Tarea` (`tarea.marcarCompletada()`).

### ¿Qué no se usó (o no fue necesario)?
- **Clases (`class`)**: se evitó a propósito porque el ejercicio pedía OOP basada en prototipos.
- **Encapsulamiento estricto con privados (#)**: se priorizó el estilo prototípico clásico; se podría agregar, pero no era el foco.
- **Herencia múltiple**: no existe en JS; se resolvió con una cadena prototípica simple.
- **Mixins/composición avanzada**: la jerarquía era pequeña y no justificaba mayor complejidad.
- **Persistencia en archivo**: el enunciado pedía modificar la implementación de la lista con enfoque OOP prototípico; se mantuvo en memoria para enfocarse en el paradigma.
