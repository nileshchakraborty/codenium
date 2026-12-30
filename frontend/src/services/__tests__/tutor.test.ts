import { describe, expect, it, vi, afterEach } from 'vitest';
import { askTutor, decodeRun } from '../tutor';
import { recentHistory } from '../../../../shared/tutor';

const answer = {
    title: 'Merge from the back', summary: 'Protect unread values.',
    sections: [{ heading: 'Example', body: 'Place 6 last.' }],
    code: '', language: '', followUps: ['Show code']
};
const stream = (value: unknown) => [
    { type: 'RUN_STARTED', runId: 'r', threadId: 't' },
    { type: 'TEXT_MESSAGE_START', messageId: 'm', role: 'assistant' },
    { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm', delta: answer.summary },
    { type: 'TEXT_MESSAGE_END', messageId: 'm' },
    { type: 'CUSTOM', name: 'tutor.answer', value: { messageId: 'm', answer: value } },
    { type: 'RUN_FINISHED', runId: 'r', threadId: 't' }
].map(event => 'data: ' + JSON.stringify(event) + '\n\n').join('');

describe('Tutor protocol', () => {
    afterEach(() => { vi.unstubAllGlobals(); });
    it('combines the fallback and structured events into one reply', () => {
        expect(decodeRun(stream(answer), 'r').answer).toEqual(answer);
    });
    it('rejects malformed answers and mismatched runs', () => {
        expect(() => decodeRun(stream({}), 'r')).toThrow();
        expect(() => decodeRun(stream(answer), 'other')).toThrow();
    });
    it('limits history and drops the greeting', () => {
        expect(recentHistory([{ role: 'assistant', content: 'Hi' }])).toEqual([]);
        expect(recentHistory([{ role: 'user', content: 'x'.repeat(5000) }])[0].content).toHaveLength(3600);
    });
    it.each([429, 504, 200])('preserves the question without automatic retries on status %s', async status => {
        const request = vi.fn().mockResolvedValue(new Response('invalid', { status }));
        vi.stubGlobal('fetch', request);
        const reply = await askTutor({ kind: 'coding', slug: 'two-sum' }, 'How?');
        expect(reply.retry).toBe('How?');
        expect(request).toHaveBeenCalledTimes(1);
    });
});
