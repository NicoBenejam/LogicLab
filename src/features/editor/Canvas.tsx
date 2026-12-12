import { Background, ConnectionMode, Controls, ReactFlow, useReactFlow } from '@xyflow/react'
import { useEffect, useRef } from 'react'
import { isComponentType } from '../../core/components/catalog'
import { out } from '../../core/simulation/engine'
import { Properties } from './Properties'
import { check, useEditor } from '../../store/editor'
import { useSim } from '../../store/simulation'
import { color } from '../../ui/styles'
import { useProjects } from '../../store/projects'
import { ComponentNode } from './ComponentNode'

const nodeTypes = { component: ComponentNode }

export function Canvas() {
  const { nodes, edges, change, changeEdges, checkpoint, add, wire } = useEditor()
  const signals = useSim((s) => s.signals)
  const painted = edges.map((e) => {
    const v = signals.get(out(e.source, Number(e.sourceHandle!.slice(6)))) ?? null
    return { ...e, style: { stroke: color(v), strokeWidth: e.selected ? 5 : 2.5, strokeDasharray: v === null ? '6 4' : undefined } }
  })
  const replacing = useRef<string>(undefined)
  useEffect(() => {
    let timer = 0
    const save = () => useProjects.getState().save()
    const stop = useEditor.subscribe((s, before) => {
      if (s.nodes === before.nodes && s.edges === before.edges) return
      clearTimeout(timer)
      timer = window.setTimeout(save, 300)
    })
    window.addEventListener('pagehide', save)
    return () => { stop(); clearTimeout(timer); window.removeEventListener('pagehide', save) }
  }, [])
  const { screenToFlowPosition } = useReactFlow()
  return (
    <ReactFlow nodes={nodes} nodeTypes={nodeTypes} onNodesChange={change} colorMode="dark"
      edges={painted} onEdgesChange={changeEdges} connectionMode={ConnectionMode.Loose}
      onConnect={(x) => wire(x)}
      isValidConnection={(x) => typeof check(useEditor.getState(), x, replacing.current) !== 'string'}
      onConnectEnd={(_, s) => {
        if (s.isValid || !s.fromHandle || !s.toHandle) return
        const x = { source: s.fromHandle.nodeId, sourceHandle: s.fromHandle.id!, target: s.toHandle.nodeId, targetHandle: s.toHandle.id! }
        const reason = check(useEditor.getState(), x, replacing.current)
        if (typeof reason === 'string') useEditor.setState({ message: reason })
      }}
      onReconnectStart={(_, e) => { replacing.current = e.id }}
      onReconnect={(old, x) => wire(x, old.id)}
      onReconnectEnd={() => { replacing.current = undefined }}
      onNodeDragStart={checkpoint} onSelectionDragStart={checkpoint}
      deleteKeyCode={null} disableKeyboardA11y multiSelectionKeyCode={['Shift', 'Meta', 'Control']}
      minZoom={0.1}
      snapToGrid snapGrid={[20, 20]}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const type = e.dataTransfer.getData('text/plain')
        if (isComponentType(type)) add(type, screenToFlowPosition({ x: e.clientX, y: e.clientY }))
      }}>
      <Background gap={20} />
      <Controls showInteractive={false} />
      <Properties />
    </ReactFlow>
  )
}
