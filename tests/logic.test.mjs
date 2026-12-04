import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate, rowsFor, connectionError, demos, gate } from '../src/logic.ts'

test('meio somador nas quatro combinações', () => {
  assert.deepEqual(rowsFor(demos.half).map(row => row.outputs), [[0,0],[1,0],[1,0],[0,1]])
})

test('XOR e rede de quatro NANDs nas quatro combinações', () => {
  assert.deepEqual(rowsFor(demos.nand).map(row => row.outputs), [[0,0],[1,1],[1,1],[0,0]])
  assert.deepEqual(demos.nand.nodes.filter(node => node.data.kind === 'NAND').length, 4)
})

test('XOR e rede de cinco NORs nas quatro combinações', () => {
  assert.deepEqual(rowsFor(demos.nor).map(row => row.outputs), [[0,0],[1,1],[1,1],[0,0]])
  assert.equal(demos.nor.nodes.filter(node => node.data.kind === 'NOR').length, 5)
  assert.equal(gate('NOR', [null, 1]), 0)
  assert.equal(gate('NOR', [null, 0]), null)
})

test('propaga sinal indefinido e resolve entradas dominantes', () => {
  assert.equal(evaluate({...demos.half, edges: []}).get('sum'), null)
  assert.equal(gate('AND', [null, 0]), 0)
  assert.equal(gate('OR', [null, 1]), 1)
  assert.equal(gate('NOT', [null]), null)
})

test('bloqueia pino ocupado e ciclo e aceita ramificação', () => {
  assert.match(connectionError(demos.half, {source:'b', target:'xor', targetHandle:'a'}), /ocupado/)
  assert.match(connectionError(demos.nand, {source:'n4', target:'n2', targetHandle:'b'}), /ocupado/)
  const graph = {...demos.nand, edges:demos.nand.edges.filter(edge => !(edge.target === 'n2' && edge.targetHandle === 'b'))}
  assert.match(connectionError(graph, {source:'n4', target:'n2', targetHandle:'b'}), /ciclo/)
  assert.equal(connectionError({...demos.half, edges:[]}, {source:'a', target:'xor', targetHandle:'a'}), '')
})
