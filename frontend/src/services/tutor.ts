import { type CanvasConnection, answerSchema, recentHistory, type TutorKind, type TutorMessage } from '../../../shared/tutor';
import { getAuthToken } from '../utils/auth';

export function decodeRun(body: string, runId: string): TutorMessage {
    let messageId = '';
    let content = '';
    let answer;
    let finished = false;
    for (const line of body.split('\n')) {
        if (!line.startsWith('data: ')) continue;
        const event = JSON.parse(line.slice(6));
        if (event.type === 'RUN_ERROR') throw new Error(event.message);
        if (event.type === 'TEXT_MESSAGE_START') messageId = event.messageId;
        if (event.type === 'TEXT_MESSAGE_CONTENT' && messageId === event.messageId) content += event.delta;
        if (event.type === 'CUSTOM' && event.name === 'tutor.answer' && event.value.messageId === messageId) {
            answer = answerSchema.parse(event.value.answer);
        }
        if (event.type === 'RUN_FINISHED' && event.runId === runId) finished = true;
    }
    if (!finished || !answer || !content) throw new Error('Incomplete answer');
    return { role: 'assistant', content, answer };
}

export async function askTutor(state: {
    kind: TutorKind;
    slug: string;
    editor?: string;
    labels?: string[];
    connections?: CanvasConnection[];
    review?: string;
}, question: string, history: TutorMessage[] = []): Promise<TutorMessage> {
    const runId = crypto.randomUUID();
    const messages = [...recentHistory(history), { role: 'user', content: question.slice(0, 4000) }];
    try {
        const response = await fetch((import.meta.env.VITE_API_URL || '/api') + '/ai/run', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + getAuthToken(), 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(58000),
            body: JSON.stringify({
                threadId: state.kind + '-' + state.slug, runId, state,
                tools: [], context: [], forwardedProps: {},
                messages: messages.map(m => ({ ...m, id: crypto.randomUUID() }))
            })
        });
        if (response.status === 429) throw new Error('AI usage limit reached. Try again later.');
        if (response.status === 401) throw new Error('Sign in again to continue.');
        if (!response.ok) throw new Error('Could not load the answer.');
        return decodeRun(await response.text(), runId);
    } catch (error) {
        const message = error instanceof Error && /^(AI usage limit|Sign in again|Unable to complete)/.test(error.message)
            ? error.message : 'Could not finish the answer. Please retry.';
        return { role: 'assistant', content: message, retry: question };
    }
}
