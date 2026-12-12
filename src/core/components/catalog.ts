export interface ComponentDef { label: string; category: string; ins: string[]; outs: string[]; inputs: number; outputs: number }
const def = (category: string) => (label: string, i = '', o = ''): ComponentDef => {
  const ins = i ? i.split(' ') : [], outs = o ? o.split(' ') : []
  return { label, category, ins, outs, inputs: ins.length, outputs: outs.length }
}
const gate = def('Puertas'), io = def('Entradas y salidas'), comb = def('Combinacionales'), seq = def('Secuenciales')
export const CATALOG = {
  and: gate('AND', 'A B', 'Y'), or: gate('OR', 'A B', 'Y'), not: gate('NOT', 'A', 'Y'), nand: gate('NAND', 'A B', 'Y'),
  nor: gate('NOR', 'A B', 'Y'), xor: gate('XOR', 'A B', 'Y'), xnor: gate('XNOR', 'A B', 'Y'),
  switch: io('Interruptor', '', 'Q'), button: io('Botón', '', 'Q'), binary: io('Entrada binaria', '', 'b0 b1 b2 b3'),
  clock: io('Reloj', '', 'Q'), led: io('LED', 'A'), probe: io('Indicador', 'A'), seven: io('7 segmentos', 'b0 b1 b2 b3'),
  mux: comb('MUX 2:1', 'D0 D1 S', 'Y'), demux: comb('DEMUX 1:2', 'D S', 'Y0 Y1'),
  decoder: comb('Decodif.', 'A0 A1', 'Y0 Y1 Y2 Y3'), encoder: comb('Codif.', 'I0 I1 I2 I3', 'A0 A1'),
  adder: comb('Sumador', 'A B Ci', 'S Co'), comparator: comb('Compar.', 'A B', '> = <'),
  sr: seq('SR', 'S R CLK', 'Q !Q'), d: seq('D', 'D CLK', 'Q !Q'), jk: seq('JK', 'J K CLK', 'Q !Q'), t: seq('T', 'T CLK', 'Q !Q'),
  register: seq('Registro', 'D0 D1 D2 D3 CLK', 'Q0 Q1 Q2 Q3'), counter: seq('Contador', 'CLK RST', 'Q0 Q1 Q2 Q3'),
} satisfies Record<string, ComponentDef>
export type ComponentType = keyof typeof CATALOG
export const isComponentType = (v: string): v is ComponentType => Object.hasOwn(CATALOG, v)
