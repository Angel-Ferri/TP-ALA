/**
 * Ejercicio 3 - ALA3
 * Lista de tareas usando JavaScript limitado a POO basada en PROTOTIPOS.
 *
 * Referencia: ejercicio de lista de tareas del ALA2 (versión estructurada),
 * reescrito aquí con constructoras, prototipos y delegación.
 */

const readline = require('readline');

/* -------------------------------------------------------------------------- */
/*                            Constructor: Tarea                              */
/* -------------------------------------------------------------------------- */

/**
 * Constructor de Tarea (objeto de dominio).
 * El estado se define en la instancia; el comportamiento se delega al prototipo.
 */
function Tarea(id, descripcion) {
  this.id = id;
  this.descripcion = descripcion;
  this.completada = false;
  this.fechaCreacion = new Date();
  this.fechaEdicion = new Date();
}

/** Marca la tarea como completada (método en el prototipo). */
Tarea.prototype.marcarCompletada = function () {
  this.completada = true;
  this.fechaEdicion = new Date();
};

/** Devuelve una representación legible del estado. */
Tarea.prototype.obtenerEstado = function () {
  return this.completada ? '[X]' : '[ ]';
};

/** Devuelve una línea resumen para listados. */
Tarea.prototype.comoTexto = function () {
  return this.id + '. ' + this.obtenerEstado() + ' ' + this.descripcion;
};

/** Muestra el detalle completo de la tarea por consola. */
Tarea.prototype.mostrarDetalle = function () {
  console.log('-------------------------');
  console.log('ID:          ' + this.id);
  console.log('Descripcion: ' + this.descripcion);
  console.log('Estado:      ' + (this.completada ? 'Completada' : 'Pendiente'));
  console.log('Creacion:    ' + this.fechaCreacion.toLocaleString());
  console.log('Edicion:     ' + this.fechaEdicion.toLocaleString());
  console.log('-------------------------');
};

/* -------------------------------------------------------------------------- */
/*                     Constructor: ListaTareas (colección)                   */
/* -------------------------------------------------------------------------- */

/**
 * Constructor de ListaTareas.
 * Encapsula la colección de tareas y la lógica de negocio sobre ellas.
 */
function ListaTareas() {
  this.tareas = [];
  this.ultimoId = 0;
}

/** Genera el siguiente ID numérico. */
ListaTareas.prototype.generarId = function () {
  this.ultimoId = this.ultimoId + 1;
  return this.ultimoId;
};

/** Agrega una nueva tarea y la devuelve. */
ListaTareas.prototype.agregar = function (descripcion) {
  const tarea = new Tarea(this.generarId(), descripcion);
  this.tareas.push(tarea);
  return tarea;
};

/** Devuelve una copia del arreglo de tareas (evita exponer el interno). */
ListaTareas.prototype.obtenerTodas = function () {
  return this.tareas.slice();
};

/** Busca una tarea por ID. Devuelve la tarea o null si no existe. */
ListaTareas.prototype.buscarPorId = function (id) {
  for (let i = 0; i < this.tareas.length; i++) {
    if (this.tareas[i].id === id) {
      return this.tareas[i];
    }
  }
  return null;
};

/** Marca una tarea como completada. Devuelve true si la encontró. */
ListaTareas.prototype.completar = function (id) {
  const tarea = this.buscarPorId(id);
  if (tarea === null) {
    return false;
  }
  tarea.marcarCompletada();
  return true;
};

/** Elimina una tarea por ID. Devuelve true si la eliminó. */
ListaTareas.prototype.eliminar = function (id) {
  for (let i = 0; i < this.tareas.length; i++) {
    if (this.tareas[i].id === id) {
      this.tareas.splice(i, 1);
      return true;
    }
  }
  return false;
};

/** Indica si la lista está vacía. */
ListaTareas.prototype.estaVacia = function () {
  return this.tareas.length === 0;
};

/* -------------------------------------------------------------------------- */
/*                    Ejemplo de herencia prototípica (extra)                 */
/* -------------------------------------------------------------------------- */

/**
 * TareaPrioritaria "hereda" de Tarea mediante delegación prototípica.
 * Demuestra la cadena de prototipos: TareaPrioritaria -> Tarea -> Object.
 */
function TareaPrioritaria(id, descripcion, prioridad) {
  // Reutiliza el constructor de Tarea (inicializa propiedades base).
  Tarea.call(this, id, descripcion);
  this.prioridad = prioridad;
}

// Se establece la cadena: el prototipo de TareaPrioritaria delega en Tarea.prototype.
TareaPrioritaria.prototype = Object.create(Tarea.prototype);
// Se corrige el constructor para que apunte a TareaPrioritaria.
TareaPrioritaria.prototype.constructor = TareaPrioritaria;

/** Sobrescritura (polimorfismo): agrega la prioridad al texto. */
TareaPrioritaria.prototype.comoTexto = function () {
  return this.id + '. ' + this.obtenerEstado() + ' [Prioridad: ' + this.prioridad + '] ' + this.descripcion;
};

/* -------------------------------------------------------------------------- */
/*                          Constructor: AppTareas (UI)                       */
/* -------------------------------------------------------------------------- */

/**
 * Constructor de la aplicación de consola.
 * Separa la interacción con el usuario de la lógica de la lista.
 */
function AppTareas(listaTareas) {
  this.lista = listaTareas;
  this.rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
}

/** Muestra el menú principal. */
AppTareas.prototype.mostrarMenu = function () {
  console.log('\n==============================');
  console.log('   GESTION DE TAREAS (Proto)   ');
  console.log('==============================');
  console.log('1. Ver tareas');
  console.log('2. Agregar tarea');
  console.log('3. Agregar tarea prioritaria');
  console.log('4. Marcar tarea como completada');
  console.log('5. Eliminar tarea');
  console.log('6. Ver detalle de una tarea');
  console.log('0. Salir');
};

/** Pide texto al usuario (promesa para usar async/await de forma prolija). */
AppTareas.prototype.preguntar = function (texto) {
  const self = this;
  return new Promise(function (resolve) {
    self.rl.question(texto, function (respuesta) {
      resolve(respuesta);
    });
  });
};

/** Lista todas las tareas. */
AppTareas.prototype.verTareas = function () {
  const tareas = this.lista.obtenerTodas();
  if (tareas.length === 0) {
    console.log('\nNo hay tareas registradas en la lista.');
    return;
  }
  console.log('\n--- LISTA DE TAREAS ---');
  for (let i = 0; i < tareas.length; i++) {
    console.log(tareas[i].comoTexto());
  }
};

/** Agrega una tarea común. */
AppTareas.prototype.agregarTarea = async function () {
  const descripcion = await this.preguntar('Ingrese la descripcion de la nueva tarea: ');
  if (descripcion.trim() === '') {
    console.log('La descripcion no puede estar vacia.');
    return;
  }
  const tarea = this.lista.agregar(descripcion.trim());
  console.log('Tarea agregada exitosamente!');
  tarea.mostrarDetalle();
};

/** Agrega una tarea prioritaria (usa la sub-"clase" prototípica). */
AppTareas.prototype.agregarTareaPrioritaria = async function () {
  const descripcion = await this.preguntar('Ingrese la descripcion de la tarea prioritaria: ');
  if (descripcion.trim() === '') {
    console.log('La descripcion no puede estar vacia.');
    return;
  }
  const prioridad = await this.preguntar('Ingrese la prioridad (alta/media/baja): ');
  const tarea = new TareaPrioritaria(this.lista.generarId(), descripcion.trim(), prioridad.trim() || 'alta');
  this.lista.tareas.push(tarea);
  console.log('Tarea prioritaria agregada exitosamente!');
  tarea.mostrarDetalle();
};

/** Marca una tarea como completada. */
AppTareas.prototype.completarTarea = async function () {
  this.verTareas();
  if (this.lista.estaVacia()) {
    return;
  }
  const id = parseInt(await this.preguntar('Ingrese el ID de la tarea que desea completar: '), 10);
  const ok = this.lista.completar(id);
  if (ok) {
    console.log('La tarea ha sido marcada como completada!');
  } else {
    console.log('No se encontro ninguna tarea con el ID ingresado.');
  }
};

/** Elimina una tarea. */
AppTareas.prototype.eliminarTarea = async function () {
  this.verTareas();
  if (this.lista.estaVacia()) {
    return;
  }
  const id = parseInt(await this.preguntar('Ingrese el ID de la tarea que desea eliminar: '), 10);
  const ok = this.lista.eliminar(id);
  if (ok) {
    console.log('Tarea eliminada exitosamente!');
  } else {
    console.log('No se encontro ninguna tarea con el ID ingresado.');
  }
};

/** Muestra el detalle de una tarea. */
AppTareas.prototype.verDetalle = async function () {
  const id = parseInt(await this.preguntar('Ingrese el ID de la tarea: '), 10);
  const tarea = this.lista.buscarPorId(id);
  if (tarea === null) {
    console.log('No se encontro ninguna tarea con el ID ingresado.');
    return;
  }
  tarea.mostrarDetalle();
};

/** Bucle principal del programa. */
AppTareas.prototype.iniciar = async function () {
  let salir = false;

  while (!salir) {
    this.mostrarMenu();
    const opcion = (await this.preguntar('Seleccione una opcion: ')).trim();

    if (opcion === '1') {
      this.verTareas();
    } else if (opcion === '2') {
      await this.agregarTarea();
    } else if (opcion === '3') {
      await this.agregarTareaPrioritaria();
    } else if (opcion === '4') {
      await this.completarTarea();
    } else if (opcion === '5') {
      await this.eliminarTarea();
    } else if (opcion === '6') {
      await this.verDetalle();
    } else if (opcion === '0') {
      console.log('Saliendo de la aplicacion. Hasta luego!');
      salir = true;
    } else {
      console.log('Opcion invalida. Por favor, ingrese una opcion del menu.');
    }
  }

  this.rl.close();
};

/* -------------------------------------------------------------------------- */
/*                                Ejecución                                   */
/* -------------------------------------------------------------------------- */

const lista = new ListaTareas();
const app = new AppTareas(lista);

app.iniciar().catch(function (error) {
  console.error('Error fatal:', error);
  process.exit(1);
});
