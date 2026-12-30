import { CaptureUpdateAction, convertToExcalidrawElements, getCommonBounds } from '@excalidraw/excalidraw';
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types';
import type { ArchitectureDiagram } from '../../../shared/tutor';

export function drawSolution(api: ExcalidrawImperativeAPI, diagram: ArchitectureDiagram) {
    const existing = api.getSceneElements();
    const [, top, right] = existing.length ? getCommonBounds(existing) : [0, 0, 0];
    const origin = existing.length ? right + 160 : 0;
    const nodes = diagram.nodes.map((text, i) => {
        const row = Math.floor(i / 3);
        const column = row % 2 ? 2 - i % 3 : i % 3;
        return {
            id: crypto.randomUUID(), type: 'rectangle' as const,
            x: origin + column * 415, y: top + row * 255,
            width: 215, height: 100, backgroundColor: '#dbeafe', strokeColor: '#364fc7',
            label: { text, fontSize: 17, color: '#1e293b' }
        };
    });
    const arrows = diagram.edges.map(({ from, to, caption }) => {
        const start = nodes[from];
        const end = nodes[to];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const inset = Math.min(115 / Math.abs(dx), 58 / Math.abs(dy));
        return {
            type: 'arrow' as const,
            label: { text: caption, fontSize: 14, color: '#334155' },
            x: start.x + 107.5 + dx * inset, y: start.y + 50 + dy * inset,
            width: Math.abs(dx * (1 - 2 * inset)), height: Math.abs(dy * (1 - 2 * inset)),
            points: [[0, 0], [dx * (1 - 2 * inset), dy * (1 - 2 * inset)]] as [number, number][],
            start: { id: start.id }, end: { id: end.id }, strokeColor: '#475569'
        };
    });
    const added = convertToExcalidrawElements([...nodes, ...arrows], { regenerateIds: false });
    api.updateScene({ elements: [...api.getSceneElementsIncludingDeleted(), ...added],
        captureUpdate: CaptureUpdateAction.IMMEDIATELY });
    api.scrollToContent(added, { fitToContent: true, animate: true });
}
