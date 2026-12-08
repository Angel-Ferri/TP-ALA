# Ejercicio 1 — JavaScript (OOP basada en prototipos) según Kuhn

Se analiza JavaScript acotado al paradigma de **Programación Orientada a Objetos basada en prototipos** usando los cuatro componentes de un paradigma propuestos por Thomas Kuhn.

## 1) Generalización simbólica
Son las reglas formales/simbólicas del lenguaje que la comunidad acepta y usa para “hablar” el paradigma.

- **Objetos como mapas de propiedades**: casi todo se modela como objetos (`{ clave: valor }`) con propiedades y métodos.
- **Prototipo interno**: todo objeto puede tener un prototipo del cual hereda propiedades (enlace `[[Prototype]]`, accesible históricamente como `__proto__` y de forma estándar con `Object.getPrototypeOf` / `Object.setPrototypeOf`).
- **Delegación por la cadena de prototipos**: si una propiedad/método no está en el objeto, se busca en su prototipo, luego en el prototipo del prototipo, etc., hasta `null`.
- **Funciones constructoras y `new`**: una función puede actuar como constructor; al invocar `new Constructor(...)` se crea un objeto nuevo cuyo prototipo es `Constructor.prototype`.
- **`prototype` de las funciones**: las funciones (constructoras) tienen una propiedad `prototype` donde se definen métodos/propiedades compartidos por las instancias.
- **`this`**: referencia dinámica al objeto receptor de la llamada (su valor depende de *cómo* se invoca la función/método).
- **Creación directa de objetos**: `Object.create(proto)` crea un objeto con un prototipo explícito, sin necesidad de clases.
- **Comprobaciones/relaciones**: `instanceof` verifica si `Constructor.prototype` aparece en la cadena de prototipos de un objeto; `hasOwnProperty` distingue propiedades propias de heredadas.

Estas reglas permiten expresar el paradigma sin clases, usando objetos y delegación.

## 2) Creencias de los profesionales
Son las convicciones compartidas sobre qué hace “bueno” a este enfoque.

- **La delegación es más flexible que la herencia clásica rígida**: se pueden compartir comportamientos sin imponer jerarquías profundas de clases.
- **Los objetos son la unidad natural de modelado**: es más directo pensar en “objetos concretos que colaboran” que en estructuras estáticas.
- **Reutilización por composición/delegación**: se prefiere extender o componer comportamientos (agregar/reemplazar métodos en prototipos u objetos) antes que duplicar código.
- **El lenguaje es dinámico y expresivo**: modificar objetos/prototipos en tiempo de ejecución da flexibilidad para prototipar y adaptar soluciones.
- **Simplicidad del modelo**: “todo es un objeto” (o se comporta como tal) y un único mecanismo (cadena de prototipos) explica la herencia/reutilización.
- **Pragmatismo**: se valora una solución que funcione y sea fácil de evolucionar; el prototipo permite crear objetos rápido a partir de otros.

## 3) Valores
Criterios con los que la comunidad evalúa una “buena” solución en este paradigma.

- **Simplicidad y claridad**: objetos con responsabilidades entendibles.
- **Reutilización**: compartir comportamiento mediante prototipos en lugar de copiar código.
- **Flexibilidad/extensibilidad**: poder agregar capacidades sin reescribir todo.
- **Cohesión**: cada objeto/constructor agrupa datos y comportamiento relacionados.
- **Bajo acoplamiento**: objetos que colaboran por mensajes/métodos, ocultando detalles internos.
- **Consistencia**: uso predecible de `this`, constructores y prototipos.

## 4) Ejemplares
Son ejemplos “canónicos” que enseñan cómo se aplica el paradigma.

- Definir un **constructor** (`function Tarea(...) { ... }`) y agregar métodos en `Tarea.prototype`.
- Crear instancias con `new` y hacer que compartan métodos por prototipo.
- Usar `Object.create` para construir un objeto que delegue en otro.
- Extender una “clase” prototípica haciendo que el prototipo hijo delegue en el padre (`Hija.prototype = Object.create(Padre.prototype)`) y reasignando el constructor.
- Ejemplos integradores como una **lista de tareas** o una **calculadora** modeladas como objetos con estado y métodos que operan sobre ese estado.
