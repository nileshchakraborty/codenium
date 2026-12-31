import ELK, { type ElkNode, type ElkPoint } from 'elkjs/lib/elk.bundled.js';
import type { ArchitectureDiagram } from '../../../shared/tutor';

const engine = new ELK();

// Excalidraw anchors bound text to the middle vertex or middle segment.
// Split the route at the space ELK reserved for the caption, preserving every bend.
function centerCaption(route: ElkPoint[], center: ElkPoint) {
    let best = 0;
    let distance = Infinity;
    let anchor = center;
    for (let i = 0; i < route.length - 1; i++) {
        const a = route[i], b = route[i + 1];
        const x = Math.max(Math.min(a.x, b.x), Math.min(center.x, Math.max(a.x, b.x)));
        const y = Math.max(Math.min(a.y, b.y), Math.min(center.y, Math.max(a.y, b.y)));
        const gap = Math.hypot(center.x - x, center.y - y);
        if (gap < distance) {
            distance = gap;
            best = i;
            anchor = { x, y };
        }
    }
    const before = route.slice(0, best + 1);
    const after = route.slice(best + 1);
    const halves = [before, after.reverse()];
    for (const half of halves) {
        if (half.length > 1 && half[half.length - 1].x === anchor.x && half[half.length - 1].y === anchor.y) half.pop();
    }
    const shorter = before.length < after.length ? before : after;
    const count = Math.max(before.length, after.length) - shorter.length;
    const start = shorter[shorter.length - 1];
    for (let i = 1; i <= count; i++) {
        const fraction = i / (count + 1);
        shorter.push({ x: start.x + (anchor.x - start.x) * fraction, y: start.y + (anchor.y - start.y) * fraction });
    }
    return [...before, anchor, ...after.reverse()];
}

export async function solutionLayout(diagram: ArchitectureDiagram) {
    const captionWidth = Math.max(...diagram.edges.map(edge => 24 + edge.caption.length * 9));
    const graph: ElkNode = {
        id: 'root',
        layoutOptions: {
            'elk.algorithm': 'layered',
            'elk.direction': 'DOWN',
            'elk.edgeRouting': 'ORTHOGONAL',
            'elk.spacing.nodeNode': '92',
            'elk.spacing.edgeEdge': String(captionWidth),
            'elk.layered.spacing.edgeEdgeBetweenLayers': '54',
            'elk.layered.spacing.nodeNodeBetweenLayers': '108',
            'elk.spacing.edgeNode': String(captionWidth / 2 + 20),
            'elk.edgeLabels.placement': 'CENTER',
            'elk.edgeLabels.inline': 'true'
        },
        children: diagram.nodes.map((text, index) => ({
            id: String(index), width: 215, height: 100, labels: [{ text }]
        })),
        edges: diagram.edges.map(({ from, to, caption }, index) => ({
            id: 'edge' + index, sources: [String(from)], targets: [String(to)],
            labels: [{ text: caption, width: 18 + caption.length * 9, height: 38 }]
        }))
    };
    const layout = await engine.layout(graph);
    const nodes = layout.children!.map(node => ({ x: node.x!, y: node.y! }));
    const routes = layout.edges!.map(edge => {
        const section = edge.sections![0];
        const label = edge.labels![0];
        const center = { x: label.x! + label.width! / 2, y: label.y! + label.height! / 2 };
        return centerCaption([section.startPoint, ...section.bendPoints || [], section.endPoint], center);
    });
    return { nodes, routes };
}
