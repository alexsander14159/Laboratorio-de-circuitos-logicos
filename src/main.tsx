import { createContext, useContext, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Background, Controls, Handle, Position, ReactFlow, ReactFlowProvider,
  addEdge, applyEdgeChanges, applyNodeChanges, useReactFlow,
  type Edge, type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import './style.css'
import {
  component, connectionError, demos, evaluate, kinds, pins, rowsFor,
  type Bit, type Circuit, type Component, type Kind, type Mode, type Signal,
} from './logic'

const signals = {
  high: { value: '1', description: 'Alto', color: 'var(--signal-high)' },
  low: { value: '0', description: 'Baixo', color: 'var(--signal-low)' },
  open: { value: '?', description: 'Indefinido', color: 'var(--signal-open)' },
}
const signalKey = (value: Signal) => value === 1 ? 'high' : value === 0 ? 'low' : 'open'
const signalText = (value: Signal) => signals[signalKey(value)].value
const symbols: Record<Kind, string> = {Entrada: '↦', LED: '◉', AND: '∧', OR: '∨', NOT: '¬', XOR: '⊕', NAND: '⊼', NOR: '⊽'}

const Live = createContext({ values: new Map<string, Signal>(), toggle: (_id: string) => {} })

function CircuitNode({ id, data, selected }: NodeProps<Component>) {
  const { values, toggle } = useContext(Live)
  const value = values.get(id) ?? null
  const state = signalKey(value)
  const targets = pins(data.kind)
  return (
    <div className={`component ${state} ${selected ? 'selected' : ''}`}>
      {targets.map((pin, index) => (
        <Handle key={pin} type="target" id={pin} position={Position.Left}
          aria-label={`Pino ${pin.toUpperCase()}`}
          style={{top: targets.length === 1 ? '50%' : index === 0 ? '32%' : '68%'}} />
      ))}
      <div className="component-type">{data.kind === 'LED' ? 'Saída LED' : data.kind === 'Entrada' ? 'Entrada' : 'Porta lógica'}</div>
      <div className="component-line">
        <span className="component-symbol" aria-hidden="true">{symbols[data.kind]}</span>
        <strong>{data.label}</strong>
        {data.kind === 'Entrada'
          ? <button className="bit nodrag" aria-label={`Alternar ${data.label}, valor ${signalText(value)}`} onClick={() => toggle(id)}>{signalText(value)}</button>
          : <span className="bit" aria-label={signals[state].description}>{signalText(value)}</span>}
      </div>
      {data.kind !== 'LED' && <Handle type="source" id="out" position={Position.Right} aria-label="Pino de saída" />}
    </div>
  )
}

const nodeTypes = { component: CircuitNode }
const palette: Record<Kind, string> = {
  Entrada: 'Alterna entre 0 e 1', LED: 'Exibe o sinal recebido', AND: 'E lógico',
  OR: 'OU lógico', NOT: 'Inversor', XOR: 'OU exclusivo', NAND: 'E negado', NOR: 'OU negado',
}

const modes: Record<Mode, string> = {half: 'Editor', nand: 'Só NAND', nor: 'Só NOR'}

function Bench({ mode, circuit, setCircuit }: {
  mode: Mode
  circuit: Circuit
  setCircuit: React.Dispatch<React.SetStateAction<Circuit>>
}) {
  const { fitView, screenToFlowPosition } = useReactFlow<Component, Edge>()
  const area = useRef<HTMLDivElement>(null)
  const nextId = useRef(Math.max(0, ...circuit.nodes.map(node => Number(node.id.split("added-")[1]) || 0)))
  const [message, setMessage] = useState('')
  const values = useMemo(() => evaluate(circuit), [circuit])
  const rows = useMemo(() => rowsFor(circuit), [circuit])
  const inputs = circuit.nodes.filter(node => node.data.kind === 'Entrada')
  const outputs = circuit.nodes.filter(node => node.data.kind === 'LED')
  const selected = circuit.nodes.some(node => node.selected) || circuit.edges.some(edge => edge.selected)
  const matches = rows.length === 4 && rows.every(row => row.outputs[0] === row.outputs[1])
  const comparison = mode !== 'half'
  const basis = mode === 'nor' ? 'NOR' : 'NAND'
  const isHalfAdder = circuit.nodes.length === demos.half.nodes.length &&
    circuit.edges.length === demos.half.edges.length &&
    demos.half.edges.every(original => circuit.edges.some(edge =>
      edge.source === original.source && edge.target === original.target && edge.targetHandle === original.targetHandle))
  const edges = circuit.edges.map(edge => {
    const state = signalKey(values.get(edge.source) ?? null)
    return { ...edge, label: signals[state].value, style: {stroke: signals[state].color, strokeWidth: edge.selected ? 4 : 2.2,
      strokeDasharray: state === 'open' ? '5 4' : undefined}, labelStyle: {fill: signals[state].color}, labelBgStyle: {fill: 'var(--paper)'} }
  })

  function setBits(bits: Map<string, Bit>) {
    setCircuit(current => ({...current, nodes: current.nodes.map(node => {
      const value = bits.get(node.id)
      return value === undefined ? node : {...node, data: {...node.data, value}}
    })}))
  }

  function toggle(id: string) {
    setCircuit(current => ({...current, nodes: current.nodes.map(node =>
      node.id === id ? {...node, data: {...node.data, value: node.data.value === 1 ? 0 : 1}} : node)}))
  }

  function add(kind: Kind) {
    const bounds = area.current!.getBoundingClientRect()
    const sequence = ++nextId.current
    const offset = ((sequence - 1) % 5) * 18
    const position = screenToFlowPosition({x: bounds.left + bounds.width / 2 - 60 + offset, y: bounds.top + bounds.height / 2 - 34 + offset})
    const label = kind === 'Entrada' ? `E${sequence}` : kind === 'LED' ? `LED ${sequence}` : kind
    setCircuit(current => ({...current, nodes: [
      ...current.nodes.map(node => ({...node, selected: false})),
      {...component(`added-${sequence}`, kind, label, position.x, position.y, kind === 'Entrada' ? 0 : undefined), selected: true},
    ], edges: current.edges.map(edge => ({...edge, selected: false}))}))
    setMessage('')
  }

  function removeSelection() {
    const removed = new Set(circuit.nodes.filter(node => node.selected).map(node => node.id))
    setCircuit({nodes: circuit.nodes.filter(node => !removed.has(node.id)),
      edges: circuit.edges.filter(edge => !edge.selected && !removed.has(edge.source) && !removed.has(edge.target))})
    setMessage('')
  }

  return (
    <main className="workspace">
      <aside className="panel tools">
        <h2>{comparison ? 'Circuitos' : 'Componentes'}</h2>
        {comparison
          ? <div className="comparison-notes"><p><strong>XOR convencional</strong>Uma porta XOR recebe A e B.</p>
            <p><strong>XOR com {basis}</strong>{mode === 'nor' ? 'Cinco' : 'Quatro'} portas {basis} recebem os mesmos sinais A e B.</p></div>
          : <div className="palette">{kinds.map(kind => (
            <button key={kind} onClick={() => add(kind)} aria-label={`Adicionar ${kind}`}>
              <span className="tool-icon" aria-hidden="true">{symbols[kind]}</span>
              <span><strong>{kind}</strong><small>{palette[kind]}</small></span><span className="plus" aria-hidden="true">+</span>
            </button>
          ))}</div>}
        <div className="legend" aria-label="Legenda de sinais">
          {Object.entries(signals).map(([key, signal]) => <span className={key} key={key}><b>{signal.value}</b> {signal.description}</span>)}
        </div>
      </aside>

      <section className="panel workbench" aria-label="Área do circuito">
        <div className="bench-header">
          <div><h2>{comparison ? `XOR convencional × XOR com ${basis}` : isHalfAdder ? 'Meio somador' : 'Bancada de circuitos'}</h2>
            <p>{comparison ? 'A e B alimentam os dois circuitos.' : isHalfAdder ? 'Soma e vai-um de dois bits' : null}</p></div>
          <div className="actions">
            {!comparison && <button onClick={removeSelection} disabled={!selected}>Remover</button>}
            <button onClick={() => {setCircuit(demos[mode]); setMessage(''); void fitView({duration: 180, padding: 0.18, maxZoom: 1})}}>Restaurar</button>
          </div>
        </div>
        <div className="canvas" ref={area}>
          <Live.Provider value={{values, toggle}}>
            <ReactFlow<Component, Edge>
              colorMode="light" nodes={circuit.nodes} edges={edges} nodeTypes={nodeTypes}
              fitView fitViewOptions={{padding: 0.18, maxZoom: 1}} minZoom={0.25} maxZoom={2}
              nodesConnectable={!comparison} edgesReconnectable={false} elementsSelectable={!comparison}
              deleteKeyCode={null}
              onNodesChange={changes => setCircuit(current => ({...current, nodes: applyNodeChanges(changes, current.nodes)}))}
              onEdgesChange={changes => setCircuit(current => ({...current, edges: applyEdgeChanges(changes, current.edges)}))}
              onConnect={wire => {
                const error = connectionError(circuit, wire)
                setMessage(error)
                if (!error) setCircuit(current => connectionError(current, wire) ? current : {...current, edges: addEdge(wire, current.edges)})
              }}
              onConnectStart={() => setMessage('')}
              onConnectEnd={(_, state) => {
                if (state.isValid || !state.fromNode || !state.toNode || !state.toHandle) return
                const startsAtOutput = state.fromHandle.type === 'source'
                const target = startsAtOutput ? state.toHandle : state.fromHandle
                const source = startsAtOutput ? state.fromHandle : state.toHandle
                if (source.type !== 'source' || target.type !== 'target') return
                setMessage(connectionError(circuit, {
                  source: source.nodeId, target: target.nodeId, targetHandle: target.id,
                }))
              }}
              isValidConnection={wire => !connectionError(circuit, wire)}
              proOptions={{hideAttribution: true}}
              ariaLabelConfig={{
                'controls.ariaLabel': 'Controles de navegação',
                'controls.zoomIn.ariaLabel': 'Aproximar',
                'controls.zoomOut.ariaLabel': 'Afastar',
                'controls.fitView.ariaLabel': 'Enquadrar circuito',
              }}
            >
              <Background color="var(--grid)" gap={19} size={1.05} />
              <Controls showInteractive={false} />
            </ReactFlow>
          </Live.Provider>
        </div>
        <p className="canvas-help" role="status">{message || (comparison ? 'Arraste a área para navegar. Use os controles para ajustar o zoom.' : 'Conecte o pino da direita a um pino da esquerda. Selecione um item para removê-lo.')}</p>
      </section>

      <aside className="readout">
        <section className="panel live-panel">
          <h2>Sinais ao vivo</h2>
          {inputs.length > 0 && <div className="signal-group"><h3>Entradas</h3><div className="signal-list">
            {inputs.map(node => {
              const value = values.get(node.id) ?? null
              return <button key={node.id} className={signalKey(value)} aria-label={`Alternar ${node.data.label}, valor ${signalText(value)}`} onClick={() => toggle(node.id)}>{node.data.label} <b>{signalText(value)}</b></button>
            })}
          </div></div>}
          <div className="signal-group"><h3>Saídas</h3><div className="signal-list" aria-live="polite">
            {outputs.map(node => {
              const value = values.get(node.id) ?? null
              return <span key={node.id} className={signalKey(value)}>{node.data.label} <b>{signalText(value)}</b></span>
            })}
            {!outputs.length && <small>Adicione um LED para ler a saída.</small>}
          </div></div>
        </section>
        <section className="panel table-panel">
          <h2>Tabela-verdade</h2>
          {rows.length > 0 ? <>
            <p>Clique em uma linha para aplicar.</p>
            <div className="table-scroll"><table>
              <thead><tr>{inputs.map(node => <th scope="col" key={node.id}>{node.data.label}</th>)}
                {outputs.map(node => <th scope="col" key={node.id}>{node.data.label}</th>)}
                <th scope="col" className="apply-cell"><span className="sr-only">Aplicar</span></th></tr></thead>
              <tbody>{rows.map((row, index) => {
                const current = inputs.every((node, bit) => (node.data.value ?? 0) === row.bits[bit])
                const apply = () => setBits(new Map(inputs.map((node, bit) => [node.id, row.bits[bit]])))
                return <tr key={index} className={current ? 'current' : ''} onClick={apply}>
                  {row.bits.map((bit, column) => <td key={inputs[column].id}>{bit}</td>)}
                  {row.outputs.map((bit, column) => <td className={signalKey(bit)} key={outputs[column].id}>{signalText(bit)}</td>)}
                  <td className="apply-cell"><button onClick={event => {event.stopPropagation(); apply()}}
                    aria-label={row.bits.length ? `Aplicar combinação ${row.bits.join(', ')}` : 'Aplicar linha'}
                    aria-current={current ? 'true' : undefined}>{current ? '●' : '↵'}</button></td>
                </tr>
              })}</tbody>
            </table></div>
          </> : <p>{inputs.length > 4 ? 'A tabela aceita até 4 entradas.' : 'Adicione um LED para gerar a tabela.'}</p>}
          {comparison && <div className={`equivalence ${matches ? 'high' : 'open'}`}>{matches ? '✓ Saídas iguais nas 4 combinações' : 'As saídas divergem'}</div>}
        </section>
      </aside>
    </main>
  )
}

function App() {
  const [mode, setMode] = useState<Mode>('half')
  const [circuits, setCircuits] = useState(demos)
  const setCircuit: React.Dispatch<React.SetStateAction<Circuit>> = update => {
    setCircuits(current => ({
      ...current,
      [mode]: typeof update === 'function' ? update(current[mode]) : update,
    }))
  }
  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">⊕</div>
          <div><h1>Laboratório de Circuitos Lógicos</h1><p>Monte, conecte e simule circuitos digitais.</p></div>
        </div>
        <nav aria-label="Modo do laboratório">
          {(Object.keys(modes) as Mode[]).map(item => (
            <button key={item} aria-pressed={mode === item} onClick={() => setMode(item)}>{modes[item]}</button>
          ))}
        </nav>
      </header>
      <ReactFlowProvider key={mode}>
        <Bench mode={mode} circuit={circuits[mode]} setCircuit={setCircuit} />
      </ReactFlowProvider>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

