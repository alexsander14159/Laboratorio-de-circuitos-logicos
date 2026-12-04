import type { Edge, Node } from '@xyflow/react'

export type Bit = 0 | 1
export type Signal = Bit | null
export const kinds = ['Entrada', 'LED', 'AND', 'OR', 'NOT', 'XOR', 'NAND', 'NOR'] as const
export type Kind = typeof kinds[number]
export type Mode = 'half' | 'nand' | 'nor'
export type ComponentData = { kind: Kind; label: string; value?: Bit }
export type Component = Node<ComponentData, 'component'>
export type Circuit = { nodes: Component[]; edges: Edge[] }

export const pins = (kind: Kind) =>
  kind === 'Entrada' ? [] : kind === 'LED' || kind === 'NOT' ? ['a'] : ['a', 'b']

export function gate(kind: Kind, [a = null, b = null]: Signal[]): Signal {
  switch (kind) {
    case 'LED': return a
    case 'NOT': return a === null ? null : a === 0 ? 1 : 0
    case 'AND':
    case 'NAND': {
      const result = a === 0 || b === 0 ? 0 : a === 1 && b === 1 ? 1 : null
      return kind === 'NAND' && result !== null ? result === 0 ? 1 : 0 : result
    }
    case 'OR':
    case 'NOR': {
      const result = a === 1 || b === 1 ? 1 : a === 0 && b === 0 ? 0 : null
      return kind === 'NOR' && result !== null ? result === 0 ? 1 : 0 : result
    }
    case 'XOR': return a === null || b === null ? null : a === b ? 0 : 1
    default: return null
  }
}

export function evaluate({nodes, edges}: Circuit, inputs = new Map<string, Bit>()) {
  const components = new Map(nodes.map(node => [node.id, node]))
  const wires = new Map(edges.map(edge => [`${edge.target}:${edge.targetHandle}`, edge.source]))
  const values = new Map<string, Signal>()
  function read(id: string): Signal {
    if (values.has(id)) return values.get(id) ?? null
    const node = components.get(id)
    if (!node) return null
    values.set(id, null)
    const {kind, value} = node.data
    const signal = kind === 'Entrada'
      ? inputs.get(id) ?? value ?? 0
      : gate(kind, pins(kind).map(pin => read(wires.get(`${id}:${pin}`) ?? '')))
    values.set(id, signal)
    return signal
  }
  nodes.forEach(node => read(node.id))
  return values
}

export function connectionError(circuit: Circuit, wire: Pick<Edge, 'source' | 'target' | 'targetHandle'>) {
  const source = circuit.nodes.find(node => node.id === wire.source)
  const target = circuit.nodes.find(node => node.id === wire.target)
  if (!source || !target || source.data.kind === 'LED' || !pins(target.data.kind).includes(wire.targetHandle ?? '')) {
    return 'Conecte uma saída a um pino de entrada.'
  }
  if (circuit.edges.some(edge => edge.target === wire.target && edge.targetHandle === wire.targetHandle)) {
    return 'Este pino já está ocupado.'
  }
  const pending = [wire.target]
  const seen = new Set<string>()
  while (pending.length) {
    const id = pending.pop()!
    if (id === wire.source) return 'Esta conexão criaria um ciclo.'
    if (seen.has(id)) continue
    seen.add(id)
    for (const edge of circuit.edges) if (edge.source === id) pending.push(edge.target)
  }
  return ''
}

export function rowsFor(circuit: Circuit) {
  const inputs = circuit.nodes.filter(node => node.data.kind === 'Entrada')
  const outputs = circuit.nodes.filter(node => node.data.kind === 'LED')
  if (inputs.length > 4 || !outputs.length) return []
  return Array.from({length: 2 ** inputs.length}, (_, row) => {
    const bits = inputs.map((_, index) => ((row >> (inputs.length - index - 1)) & 1) as Bit)
    const values = evaluate(circuit, new Map(inputs.map((node, index) => [node.id, bits[index]])))
    return {bits, outputs: outputs.map(node => values.get(node.id) ?? null)}
  })
}

export function component(id: string, kind: Kind, label: string, x: number, y: number, value?: Bit): Component {
  return {id, type: 'component', position: {x, y}, data: {kind, label, value}}
}

function wire(source: string, target: string, targetHandle = 'a'): Edge {
  return {id: `${source}-${target}-${targetHandle}`, source, sourceHandle: 'out', target, targetHandle}
}

const inputs = () => [component('a', 'Entrada', 'A', 0, 50, 1), component('b', 'Entrada', 'B', 0, 210, 0)]

export const demos: Record<Mode, Circuit> = {
  half: {
    nodes: [...inputs(), component('xor', 'XOR', 'XOR', 230, 44), component('and', 'AND', 'AND', 230, 204),
      component('sum', 'LED', 'Soma', 460, 44), component('carry', 'LED', 'Vai-um', 460, 204)],
    edges: [wire('a','xor'), wire('b','xor','b'), wire('a','and'), wire('b','and','b'), wire('xor','sum'), wire('and','carry')],
  },
  nand: {
    nodes: [...inputs(), component('xor', 'XOR', 'XOR', 348, -118), component('classic', 'LED', 'XOR direto', 750, -118),
      component('n1','NAND','NAND 1', 180, 117), component('n2','NAND','NAND 2', 366, 34),
      component('n3','NAND','NAND 3', 366, 214), component('n4','NAND','NAND 4', 552, 117),
      component('nand','LED','Só NAND', 750, 117)],
    edges: [wire('a','xor'), wire('b','xor','b'), wire('xor','classic'), wire('a','n1'), wire('b','n1','b'),
      wire('a','n2'), wire('n1','n2','b'), wire('n1','n3'), wire('b','n3','b'), wire('n2','n4'), wire('n3','n4','b'), wire('n4','nand')],
  },
  nor: {
    nodes: [...inputs(), component('xor', 'XOR', 'XOR', 435, -118), component('classic', 'LED', 'XOR direto', 946, -118),
      component('n1','NOR','NOR 1', 180, 117), component('n2','NOR','NOR 2', 366, 34),
      component('n3','NOR','NOR 3', 366, 214), component('n4','NOR','NOR 4', 552, 117),
      component('n5','NOR','NOR 5', 750, 117), component('nor','LED','Só NOR', 946, 117)],
    edges: [wire('a','xor'), wire('b','xor','b'), wire('xor','classic'), wire('a','n1'), wire('b','n1','b'),
      wire('a','n2'), wire('n1','n2','b'), wire('n1','n3'), wire('b','n3','b'), wire('n2','n4'), wire('n3','n4','b'),
      wire('n4','n5'), wire('n4','n5','b'), wire('n5','nor')],
  },
}
