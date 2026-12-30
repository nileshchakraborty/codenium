import { expect, it } from 'vitest';
import { canvasFlow } from './canvasFlow';

const nodes = [
    { id: 'a', type: 'rectangle' }, { id: 'b', type: 'ellipse' },
    { id: 'first', type: 'text', text: 'Client', containerId: 'a' },
    { id: 'second', type: 'text', text: 'API', containerId: 'b' }
];
const edge = { type: 'arrow', id: 'link', startBinding: { elementId: 'a' }, endBinding: { elementId: 'b' } };

it('separates arrow captions from components and normalizes direction', () => {
    const graph = canvasFlow([...nodes, { ...edge, startArrowhead: 'arrow' },
        { id: 'caption', type: 'text', text: '200 OK', containerId: 'link' }]);
    expect(graph.labels).toEqual(['Client', 'API']);
    expect(graph.connections).toEqual([{ from: 'API', to: 'Client', caption: '200 OK', direction: 'forward' }]);
});

it('preserves bidirectional and undirected links and ignores deleted elements', () => {
    const graph = canvasFlow([...nodes, { ...edge, startArrowhead: 'arrow', endArrowhead: 'arrow' },
        { ...edge, id: 'plain', type: 'line' }, { ...edge, id: 'gone', isDeleted: true }]);
    expect(graph.connections.map(link => link.direction)).toEqual(['both', 'undirected']);
});

it('keeps duplicate names distinct and leaves unbound endpoints unknown', () => {
    const graph = canvasFlow([...nodes, { id: 'replica', type: 'text', text: 'API' },
        { ...edge, startBinding: { elementId: 'replica' }, endBinding: null, endArrowhead: 'arrow' }]);
    expect(graph.connections[0]).toMatchObject({ from: 'API (2)', to: null });
    expect(canvasFlow(nodes).connections).toEqual([]);
});
