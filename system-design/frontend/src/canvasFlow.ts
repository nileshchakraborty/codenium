import type { CanvasConnection } from '../../../shared/tutor';

interface CanvasItem {
    id: string;
    type: string;
    isDeleted?: boolean;
    containerId?: string | null;
    text?: string;
    originalText?: string;
    startBinding?: { elementId: string } | null;
    endBinding?: { elementId: string } | null;
    startArrowhead?: string | null;
    endArrowhead?: string | null;
}

export function canvasFlow(scene: readonly CanvasItem[]) {
    const live = scene.filter(item => !item.isDeleted);
    const byId = new Map(live.map(item => [item.id, item]));
    const names = new Map<string, string>();
    const captions = new Map<string, string>();
    const counts = new Map<string, number>();
    for (const item of live) {
        if (item.type !== 'text') continue;
        const text = (item.originalText || item.text || '').trim().slice(0, 90);
        if (!text) continue;
        const id = item.containerId || item.id;
        const owner = byId.get(id);
        if (owner?.type === 'arrow' || owner?.type === 'line') {
            captions.set(id, text);
            continue;
        }
        const count = (counts.get(text) || 0) + 1;
        counts.set(text, count);
        const name = count === 1 ? text : text + ' (' + count + ')';
        names.set(id, name);
        names.set(item.id, name);
    }

    const labels = [...new Set(names.values())];
    const connections: CanvasConnection[] = [];
    for (const item of live) {
        if (item.type !== 'arrow' && item.type !== 'line') continue;
        const start = names.get(item.startBinding?.elementId || '') || null;
        const end = names.get(item.endBinding?.elementId || '') || null;
        const reverse = Boolean(item.startArrowhead && !item.endArrowhead);
        connections.push({
            from: reverse ? end : start,
            to: reverse ? start : end,
            direction: item.startArrowhead && item.endArrowhead ? 'both' :
                item.startArrowhead || item.endArrowhead ? 'forward' : 'undirected',
            caption: captions.get(item.id) || ''
        });
    }
    return { labels, connections };
}
