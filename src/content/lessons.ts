import type { ComponentType } from '../core/components/catalog'

export type Question = [question: string, options: string[], correct: number, why: string]
export interface Lesson {
  level: number; title: string; text: string; visual: string
  exercise: string; solution: string; test: Question[]; demo?: { expr: string } | { part: ComponentType }
}
const L = (level: number, title: string, text: string, visual: string, exercise: string, solution: string, test: Question[], demo?: Lesson['demo']): Lesson =>
  ({ level, title, text, visual, exercise, solution, test, demo })

export const LEVELS = ['Fundamentos', 'Puertas lógicas', 'Circuitos combinacionales', 'Circuitos secuenciales']
export const LESSONS: Lesson[] = [
  L(1, 'Sistema binario', 'Solo usa los dígitos 0 y 1. Cada posición vale el doble que la de su derecha: 1, 2, 4, 8… El número es la suma de los pesos donde hay un 1.',
    'Peso   8  4  2  1\nBit    1  0  1  1   = 8 + 2 + 1 = 11', 'Convierte 13 a binario.', '13 = 8 + 4 + 1, así que se marcan los pesos 8, 4 y 1: 1101.',
    [['¿Cuánto es 0110?', ['3', '6', '12'], 1, '4 + 2 = 6.'], ['¿Cuál es el mayor número con 4 bits?', ['15', '16', '8'], 0, '8+4+2+1 = 15.']]),
  L(1, 'Bits y niveles lógicos', 'Un bit es la unidad mínima de información. En un circuito se representa con dos rangos de tensión: bajo (0) y alto (1). Entre ambos hay una zona no válida.',
    'alto  (1)  ───┐     ┌───\n              │     │\nbajo  (0)     └─────┘', '¿Cuántas combinaciones hay con 3 bits?', 'Cada bit duplica las posibilidades: 2 × 2 × 2 = 8.',
    [['Un byte tiene…', ['4 bits', '8 bits', '16 bits'], 1, 'Un byte son 8 bits.'], ['Con n bits hay…', ['2n combinaciones', 'n² combinaciones', '2ⁿ combinaciones'], 2, 'Cada bit duplica el total.']]),
  L(1, 'Álgebra de Boole', 'Es el álgebra de variables que solo valen 0 o 1. Permite describir circuitos y simplificarlos con leyes como A+0=A, A·1=A, A+A’=1 y A·A’=0.',
    "A·(B + C) = A·B + A·C\n(A·B)' = A' + B'     (De Morgan)", 'Simplifica A·B + A·B’.', 'Se saca A como factor común: A·(B + B’) = A·1 = A.',
    [['¿Cuánto vale A + 1?', ['A', '1', '0'], 1, 'En un OR basta un 1.'], ['(A + B)’ es igual a…', ['A’ · B’', 'A’ + B’', 'A · B'], 0, 'Ley de De Morgan.']], { expr: "AB + AB'" }),
  L(1, 'Operaciones lógicas', 'Las tres operaciones básicas son el producto (AND), la suma (OR) y la negación (NOT). Primero se niega, después se multiplica y al final se suma.',
    "A·B   los dos a 1\nA+B   al menos uno a 1\nA'    el contrario", 'Calcula 1 + 0·1’.', 'Primero 1’ = 0, luego 0·0 = 0 y por último 1 + 0 = 1.',
    [['1 · 0 =', ['1', '0'], 1, 'AND exige dos unos.'], ['¿Qué se calcula antes en A + B·C?', ['A + B', 'B · C'], 1, 'El producto va antes que la suma.']], { expr: "A + BC'" }),
  L(2, 'AND, OR y NOT', 'AND da 1 solo si todas sus entradas son 1. OR da 1 si alguna lo es. NOT invierte su única entrada.',
    'A ─┐\n   AND ── A·B\nB ─┘', 'Una alarma suena si hay movimiento (M) y está activada (E). ¿Qué puerta usas?', 'Una AND: deben cumplirse las dos condiciones.',
    [['¿Qué puerta da 1 con entradas 0 y 1?', ['AND', 'OR'], 1, 'A OR le basta un 1.'], ['NOT de 0 es…', ['0', '1'], 1, 'NOT invierte.']], { expr: 'AB' }),
  L(2, 'NAND y NOR', 'Son AND y OR con la salida negada. Las dos son universales: con cualquiera de ellas se construye cualquier circuito.',
    'NAND con las dos entradas unidas = NOT\nA ──┬─┐\n    │ NAND ── A’\n    └─┘', 'Haz una AND usando solo NAND.', 'Una NAND seguida de otra NAND que actúa como NOT: la doble negación deja A·B.',
    [['¿Cuándo da 0 una NAND?', ['Con 1 y 1', 'Con 0 y 0'], 0, 'Es la AND invertida.'], ['¿Cuándo da 1 una NOR?', ['Con todo a 1', 'Con todo a 0'], 1, 'Es la OR invertida.']], { expr: "(AB)'" }),
  L(2, 'XOR y XNOR', 'XOR da 1 cuando sus dos entradas son diferentes. XNOR da 1 cuando son iguales.',
    "A ^ B = A·B' + A'·B\nXNOR  = (A ^ B)'", '¿Cómo compruebas si dos bits son iguales?', 'Con una XNOR: su salida es 1 solo si coinciden.',
    [['1 XOR 1 =', ['0', '1'], 0, 'Son iguales.'], ['XOR se usa en la suma para obtener…', ['el acarreo', 'el bit de suma'], 1, 'El acarreo lo da una AND.']], { expr: 'A ^ B' }),
  L(2, 'Tablas de verdad', 'Enumeran todas las combinaciones de entrada y la salida de cada una. Dos circuitos con la misma tabla son equivalentes.',
    'A B │ A·B  A+B  A^B\n0 0 │  0    0    0\n0 1 │  0    1    1\n1 0 │  0    1    1\n1 1 │  1    1    0', 'Escribe la columna de salida de A’·B.', 'Solo vale 1 con A=0 y B=1: de arriba abajo, 0 1 0 0.',
    [['¿Cuántas filas tiene una tabla de 4 entradas?', ['8', '16', '4'], 1, '2⁴ = 16.'], ['Misma tabla significa…', ['circuitos equivalentes', 'mismas puertas'], 0, 'Pueden usar puertas distintas.']], { expr: "A'B" }),
  L(3, 'Simplificación de expresiones', 'Simplificar es obtener la misma tabla con menos puertas. La regla más útil es X·Y + X·Y’ = X.',
    "A'B + AB = B·(A' + A) = B", 'Simplifica A + A·B.', 'A·(1 + B) = A·1 = A. Se llama absorción.',
    [['A·B + A’·B =', ['A', 'B', 'A·B'], 1, 'A desaparece.'], ['Simplificar cambia la tabla de verdad.', ['Verdadero', 'Falso'], 1, 'Debe ser la misma.']], { expr: "A'B + AB" }),
  L(3, 'Mapas de Karnaugh', 'Colocan la tabla en una rejilla donde las casillas vecinas difieren en un bit. Se agrupan los unos en bloques de 1, 2, 4 u 8, lo más grandes posible. Practica en Herramientas.',
    '      B=0  B=1\nA=0    0    1\nA=1    0    1    → grupo vertical: B', 'Con unos en las filas 2 y 3 de una tabla A,B, ¿qué queda?', 'Son 10 y 11: A se mantiene en 1 y B cambia, así que la salida es A.',
    [['¿Qué tamaño de grupo no vale?', ['2', '3', '4'], 1, 'Solo potencias de dos.'], ['El orden de las columnas es…', ['00 01 10 11', '00 01 11 10'], 1, 'Código Gray.']]),
  L(3, 'Multiplexores', 'Eligen una de varias entradas de datos según las señales de selección, como un conmutador.',
    'D0 ─┐\n    MUX ── Y = D0·S’ + D1·S\nD1 ─┘ ↑S', 'Con D0=0 y D1=1, ¿qué sale?', 'Y = S: se copia D0 (0) si S=0 y D1 (1) si S=1.',
    [['¿Cuántas selecciones necesita un MUX 4:1?', ['1', '2', '4'], 1, '2² = 4.'], ['Si S=0, la salida es…', ['D0', 'D1'], 0, 'S elige el índice.']], { part: 'mux' }),
  L(3, 'Decodificadores', 'Con n entradas activan exactamente una de sus 2ⁿ salidas: la que corresponde al número binario.',
    'A1 A0 = 10  →  Y2 = 1, resto 0', '¿Qué salida se activa con A1=1, A0=1?', '11 es el 3 en binario: se activa Y3.',
    [['Un decodificador 3 a… tiene', ['6 salidas', '8 salidas'], 1, '2³ = 8.'], ['¿Cuántas salidas están a 1?', ['Una', 'Todas'], 0, 'Solo la seleccionada.']], { part: 'decoder' }),
  L(3, 'Sumadores', 'El sumador completo suma A, B y el acarreo de entrada. Encadenando varios se suman números de más bits.',
    'S  = A ^ B ^ Ci\nCo = A·B + Ci·(A ^ B)', 'Calcula S y Co para 1 + 1 + 1.', 'El total es 3, en binario 11: S=1 y Co=1.',
    [['El semisumador no tiene…', ['acarreo de entrada', 'acarreo de salida'], 0, 'Solo suma A y B.'], ['1 + 1 en binario es', ['10', '2', '11'], 0, 'Suma 0 y acarreo 1.']], { part: 'adder' }),
  L(4, 'Señales de reloj', 'Un reloj alterna entre 0 y 1 a ritmo fijo y marca cuándo cambian los circuitos secuenciales. Aquí actúan en el flanco de subida, el paso de 0 a 1.',
    'CLK  _|‾|_|‾|_|‾|_\n      ↑   ↑   ↑  flancos de subida', 'Con un reloj de 2 Hz, ¿cuántos flancos de subida hay en 3 s?', '2 por segundo × 3 segundos = 6.',
    [['El flanco de subida es…', ['de 1 a 0', 'de 0 a 1'], 1, 'La señal sube.'], ['Entre flancos, un flip-flop…', ['conserva su valor', 'copia la entrada'], 0, 'Tiene memoria.']], { part: 'd' }),
  L(4, 'Biestables', 'Un biestable tiene dos estados estables y guarda un bit. En el SR, S pone Q a 1 y R lo pone a 0. S=R=1 está prohibido.',
    'S R │ Q\n0 0 │ se mantiene\n1 0 │ 1\n0 1 │ 0\n1 1 │ prohibido', 'Tras S=1 y luego S=0, R=0, ¿cuánto vale Q?', 'Sigue en 1: con 0 0 recuerda el último valor. El ejemplo de esta app usa reloj, así que necesita un flanco.',
    [['¿Cuántos bits guarda?', ['1', '2'], 0, 'Un biestable, un bit.'], ['Para poner Q a 0 activas…', ['S', 'R'], 1, 'R de reset.']], { part: 'sr' }),
  L(4, 'Flip-Flops', 'Son biestables que cambian solo en el flanco. D copia la entrada, T invierte si T=1 y JK combina set, reset e inversión (J=K=1).',
    'D:  Q ← D\nT:  Q ← Q ^ T\nJK: 10→1  01→0  11→Q’', '¿Qué hace un T con T=1 fijo?', 'Invierte Q en cada flanco: divide la frecuencia del reloj entre 2.',
    [['¿Cuál evita el estado prohibido invirtiendo?', ['SR', 'JK'], 1, 'Con J=K=1 invierte.'], ['D cambia Q…', ['en cuanto cambia D', 'en el flanco'], 1, 'Espera al reloj.']], { part: 'jk' }),
  L(4, 'Registros', 'Un grupo de flip-flops con el mismo reloj que guarda varios bits a la vez. Si se encadenan, desplazan los bits una posición por flanco.',
    'D0..D3 ──▶ [ FF FF FF FF ] ──▶ Q0..Q3\n                 ↑ CLK', '¿Cuántos flip-flops guardan un byte?', 'Ocho: uno por bit.',
    [['¿Cuándo carga el registro?', ['En el flanco', 'Siempre'], 0, 'Está sincronizado.'], ['Un registro de desplazamiento mueve…', ['un puesto por flanco', 'todo de golpe'], 0, 'Cada etapa toma la anterior.']], { part: 'register' }),
  L(4, 'Contadores', 'Recorren una secuencia de números, uno por flanco. Uno de 4 bits cuenta de 0 a 15 y vuelve a 0.',
    '0000 → 0001 → 0010 → … → 1111 → 0000', 'Tras 18 flancos desde 0, ¿qué muestra un contador de 4 bits?', '18 − 16 = 2, es decir, 0010.',
    [['¿Cuántos estados tiene con 3 bits?', ['6', '8'], 1, '2³ = 8.'], ['RST a 1…', ['pone el contador a 0', 'lo pausa'], 0, 'Reinicia.']], { part: 'counter' }),
]
