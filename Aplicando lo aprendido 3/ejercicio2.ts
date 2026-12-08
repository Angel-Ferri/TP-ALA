import * as readline from 'readline';

/**
 * Ejercicio 2 - ALA3
 * Calculadora reescrita usando TypeScript con POO basada en CLASES.
 * (Referencia: calculadora del ALA1, ahora modelada con clases, encapsulamiento y polimorfismo)
 */

/** Abstracción: contrato común para una operación. */
abstract class Operacion {
  public abstract nombre(): string;
  public abstract simbolo(): string;
  public abstract valorInicial(): number;
  public abstract aplicar(acumulado: number, valor: number): number;

  /** Método de plantilla: ejecuta la operación sobre una lista de operandos. */
  public calcular(operandos: number[]): number {
    if (operandos.length === 0) {
      return this.valorInicial();
    }
    const [primero, ...resto] = operandos;
    const inicial = resto.length === 0 ? primero : this.aplicar(this.valorInicial(), primero);
    const lista = resto.length === 0 ? [] : resto;
    return lista.reduce((acc, n) => this.aplicar(acc, n), inicial);
  }
}

/** Suma: acumula sumando. */
class Suma extends Operacion {
  public nombre(): string { return 'Suma'; }
  public simbolo(): string { return '+'; }
  public valorInicial(): number { return 0; }
  public aplicar(acumulado: number, valor: number): number { return acumulado + valor; }
}

/** Resta: parte del primer operando y resta los siguientes. */
class Resta extends Operacion {
  public nombre(): string { return 'Resta'; }
  public simbolo(): string { return '-'; }
  public valorInicial(): number { return 0; }
  public aplicar(acumulado: number, valor: number): number { return acumulado - valor; }
  public calcular(operandos: number[]): number {
    if (operandos.length === 0) return 0;
    const [primero, ...resto] = operandos;
    return resto.reduce((acc, n) => this.aplicar(acc, n), primero);
  }
}

/** Multiplicación: acumula multiplicando. */
class Multiplicacion extends Operacion {
  public nombre(): string { return 'Multiplicacion'; }
  public simbolo(): string { return '*'; }
  public valorInicial(): number { return 1; }
  public aplicar(acumulado: number, valor: number): number { return acumulado * valor; }
}

/** División: parte del primer operando y divide por los siguientes. */
class Division extends Operacion {
  public nombre(): string { return 'Division'; }
  public simbolo(): string { return '/'; }
  public valorInicial(): number { return 1; }
  public aplicar(acumulado: number, valor: number): number {
    if (valor === 0) {
      throw new Error('No se puede dividir por cero.');
    }
    return acumulado / valor;
  }
  public calcular(operandos: number[]): number {
    if (operandos.length === 0) return 0;
    const [primero, ...resto] = operandos;
    return resto.reduce((acc, n) => this.aplicar(acc, n), primero);
  }
}

/**
 * Calculadora: conoce las operaciones disponibles y delega el cálculo.
 * (Encapsulamiento: la colección de operaciones es interna.)
 */
class Calculadora {
  private readonly operaciones: Operacion[];

  constructor(operaciones: Operacion[]) {
    this.operaciones = operaciones;
  }

  public listarOperaciones(): Operacion[] {
    return [...this.operaciones];
  }

  public obtenerOperacion(indice: number): Operacion | undefined {
    return this.operaciones[indice];
  }

  public calcular(indiceOperacion: number, operandos: number[]): number {
    const operacion = this.obtenerOperacion(indiceOperacion);
    if (!operacion) {
      throw new Error('Operacion invalida.');
    }
    return operacion.calcular(operandos);
  }
}

/** Clase de interfaz de consola (separa UI de la lógica). */
class AppCalculadora {
  private readonly calculadora: Calculadora;
  private readonly rl: readline.Interface;

  constructor(calculadora: Calculadora) {
    this.calculadora = calculadora;
    this.rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  }

  public async iniciar(): Promise<void> {
    console.log('Bienvenido a la calculadora (OOP con clases)');
    this.mostrarMenu();

    const opcion = await this.preguntar('Ingrese el numero de la operacion que desea realizar: ');
    const indice = parseInt(opcion, 10) - 1;
    const operacion = this.calculadora.obtenerOperacion(indice);

    if (!operacion) {
      console.log('Opcion invalida.');
      this.rl.close();
      return;
    }

    const cantidadStr = await this.preguntar(`Ingrese la cantidad de numeros que desea usar para ${operacion.nombre().toLowerCase()}: `);
    const cantidad = parseInt(cantidadStr, 10);

    if (Number.isNaN(cantidad) || cantidad < 2) {
      console.log('Debe ingresar al menos 2 numeros.');
      this.rl.close();
      return;
    }

    const operandos = await this.pedirOperandos(cantidad);

    try {
      const resultado = this.calculadora.calcular(indice, operandos);
      console.log(`La ${operacion.nombre().toLowerCase()} es: ${resultado}`);
    } catch (error: unknown) {
      const mensaje = error instanceof Error ? error.message : 'Error inesperado';
      console.log(`Error: ${mensaje}`);
    }

    this.rl.close();
  }

  private mostrarMenu(): void {
    console.log('Ingrese que operacion desea realizar');
    this.calculadora.listarOperaciones().forEach((op, i) => {
      console.log(`${i + 1}. ${op.nombre()}`);
    });
  }

  private async pedirOperandos(cantidad: number): Promise<number[]> {
    const operandos: number[] = [];
    for (let i = 0; i < cantidad; i++) {
      const valorStr = await this.preguntar(`Ingrese el numero ${i + 1}: `);
      const valor = parseFloat(valorStr);
      if (Number.isNaN(valor)) {
        console.log('Valor invalido, se usara 0.');
        operandos.push(0);
      } else {
        operandos.push(valor);
      }
    }
    return operandos;
  }

  private preguntar(texto: string): Promise<string> {
    return new Promise((resolve) => this.rl.question(texto, resolve));
  }
}

// Composición / ejecución
const calculadora = new Calculadora([
  new Suma(),
  new Resta(),
  new Multiplicacion(),
  new Division(),
]);

const app = new AppCalculadora(calculadora);
app.iniciar().catch((error) => {
  console.error('Error fatal:', error);
  process.exit(1);
});
