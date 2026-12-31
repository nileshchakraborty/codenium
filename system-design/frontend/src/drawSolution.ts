import { CaptureUpdateAction, convertToExcalidrawElements, getCommonBounds } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { ArchitectureDiagram } from '../../../shared/tutor';

export async function drawSolution(api: ExcalidrawImperativeAPI, diagram: ArchitectureDiagram) {
    const { solutionLayout } = await import('./solutionLayout');
    const { nodes: positions, routes } = await solutionLayout(diagram);
    const existing = api.getSceneElements();
    const [, top, right] = existing.length ? getCommonBounds(existing) : [0, 0, 0];
    const origin = existing.length ? right + 160 : 0;
    const nodes = diagram.nodes.map((text, i) => {
        return {
            id: crypto.randomUUID(), type: 'rectangle' as const,
            x: origin + positions[i].x, y: top + positions[i].y,
            width: 215, height: 100, backgroundColor: '#dbeafe', strokeColor: '#364fc7',
            label: { text, fontSize: 17, color: '#1e293b' }
        };
    });
    const arrows = diagram.edges.map(({ from, to, caption }, i) => {
        const start = nodes[from];
        const end = nodes[to];
        const route = routes[i];
        const first = route[0];
        const points = route.map(({ x, y }): [number, number] => [x - first.x, y - first.y]);
        const xs = points.map(point => point[0]);
        const ys = points.map(point => point[1]);
        return {
            type: 'arrow' as const,
            label: { text: caption, fontSize: 14, color: '#334155' },
            x: origin + first.x, y: top + first.y,
            width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys),
            points,
            start: { id: start.id }, end: { id: end.id }, strokeColor: '#475569'
        };
    });
    const added = convertToExcalidrawElements([...nodes, ...arrows], { regenerateIds: false });
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...added],
        captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    api.scrollToContent(added, { fitToContent: true, animate: true });
}
