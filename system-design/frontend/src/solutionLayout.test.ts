import { expect, it } from 'vitest';
import { solutionLayout } from './solutionLayout';

it.each([
    [[0,1],[1,2],[0,2],[2,0],[0,1]],
    [[0,1],[0,2],[0,3],[1,4],[2,4],[3,4],[4,5],[5,1]],
    [[0,1],[0,2],[0,3],[0,4],[1,5],[2,5],[3,6],[4,6],[5,7],[6,7],[7,8],[7,9],[8,1],[9,0],[2,6],[3,5]],
    [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9]]
].map(links => ({ links })))('keeps bound captions clear of each other and all components: $links', async ({ links }) => {
    const nodes = Array.from({ length: Math.max(...links.flat()) + 1 }, (_, i) => 'Service ' + i);
    const edges = links.map(([from, to]) => ({ from, to, caption: 'read on cache miss' }));
    const result = await solutionLayout({ nodes, edges });
    const occupied = result.nodes.map(n => ({ x: n.x + 107.5, y: n.y + 50, w: 215, h: 100 }));
    for (const route of result.routes) {
        expect(route.length % 2).toBe(1);
        const point = route[Math.floor(route.length / 2)];
        const box = { ...point, w: 150, h: 24 };
        for (const other of occupied) {
            expect(Math.abs(box.x - other.x) >= (box.w + other.w) / 2 ||
                Math.abs(box.y - other.y) >= (box.h + other.h) / 2, JSON.stringify({ box, other, route })).toBe(true);
        }
        occupied.push(box);
    }
});
