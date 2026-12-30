import { z } from 'zod';

export const connectionSchema = z.object({
    from: z.string().max(100).nullable(),
    to: z.string().max(100).nullable(),
    direction: z.enum(['forward', 'both', 'undirected']),
    caption: z.string().max(100)
}).strict();
export type CanvasConnection = z.infer<typeof connectionSchema>;

export const tutorKinds = ['coding', 'design', 'review'] as const;
export type TutorKind = typeof tutorKinds[number];

export const diagramSchema = z.object({
    nodes: z.array(z.string().trim().min(1).max(60)).min(2).max(10),
    edges: z.array(z.object({
        from: z.number().int(),
        to: z.number().int(),
        caption: z.string().trim().min(1).max(32)
    }).strict()).min(1).max(16)
}).strict().refine(({ nodes, edges }) => edges.every(({ from, to }) =>
    from >= 0 && to >= 0 && from < nodes.length && to < nodes.length && from !== to
), 'Invalid diagram connection');

export type ArchitectureDiagram = z.infer<typeof diagramSchema>;

export const answerSchema = z.object({
    title: z.string().trim().min(1),
    summary: z.string().trim().min(1),
    sections: z.array(z.object({
        heading: z.string().trim().min(1),
        body: z.string().trim().min(1)
    }).strict()).max(8),
    language: z.string(),
    code: z.string(),
    diagram: diagramSchema.optional(),
    followUps: z.array(z.string().trim().min(1).max(100)).max(3)
}).strict();

export type TutorAnswer = z.infer<typeof answerSchema>;
export interface TutorMessage {
    role: 'user' | 'assistant';
    content: string;
    answer?: TutorAnswer;
    retry?: string;
}

export function recentHistory(messages: TutorMessage[]) {
    const start = messages.findIndex(m => m.role === 'user');
    if (start < 0) return [];
    let budget = 3600;
    const history: TutorMessage[] = [];
    for (const m of messages.slice(start).slice(-8).reverse()) {
        if (m.retry || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string') continue;
        const content = m.content.slice(0, budget);
        history.unshift({ role: m.role, content });
        budget -= content.length;
        if (!budget) break;
    }
    return history;
}

export function answerText(answer: TutorAnswer) {
    return [answer.title, answer.summary, ...answer.sections.map(s => s.heading + '\n' + s.body),
        answer.code && ['```' + answer.language, answer.code, '```'].join('\n')].filter(Boolean).join('\n\n');
}
