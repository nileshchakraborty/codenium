import { expect, it, vi } from 'vitest';
import { OpenAIService } from './OpenAIService';

const create = vi.hoisted(() => vi.fn());
vi.mock('openai', () => ({ default: class {
    chat = { completions: { create } };
} }));

function respond(value: object) {
    create.mockReset().mockResolvedValue({ choices: [{ message: { content: JSON.stringify(value) } }] });
}

it('restricts the guided action to one hint and question', async () => {
    respond({ hint: 'Start at the end.', question: 'Which value goes last?' });
    const result = await new OpenAIService().answerQuestion('Merge', 'Sorted arrays', [], 'Guide me step by step');
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0].response_format.json_schema.schema.required).toEqual(['hint', 'question']);
    expect(result.answer.sections).toEqual([]);
    expect(result.answer.summary).toBe('Start at the end.\n\nWhich value goes last?');
});

it('uses the actual review instead of a previous chat topic', async () => {
    respond({ title: 'Location', summary: 'Add a geo index.', sections: [], code: '', language: '', followUps: [] });
    await new OpenAIService().answerQuestion('Ride sharing', 'Rider App lacks a location service',
        [{ role: 'user', content: 'Earlier unrelated chat' }], 'Ask about this feedback', 'Ask about uncertain connections.');
    const messages = create.mock.calls[0][0].messages;
    expect(messages[0].content).toContain('Explain the architecture review');
    expect(messages[1].content).toContain('Rider App');
    expect(JSON.stringify(messages)).not.toContain('Earlier unrelated chat');
    expect(create).toHaveBeenCalledTimes(1);
});

it('recovers from a rejected generation and retains the submitted labels', async () => {
    respond({ observation: 'Redis tracks drivers.', gap: 'No expiry', improvement: 'Expire stale locations.' });
    create.mockRejectedValueOnce({ status: 400 });
    const result = await new OpenAIService().analyzeDesign('Ride sharing', 'Match drivers', ['Redis', 'Rider App', 'Redis']);
    expect(create).toHaveBeenCalledTimes(2);
    expect(JSON.parse(create.mock.calls[1][0].messages[1].content).submittedLabels).toEqual(['Redis', 'Rider App']);
    expect(result.answer.summary).toContain('Redis · Rider App');
});

it('stops after two invalid replies and never retries quotas', async () => {
    respond({});
    await expect(new OpenAIService().analyzeDesign('Chat', 'Messaging', ['Queue'])).rejects.toThrow();
    expect(create).toHaveBeenCalledTimes(2);
    create.mockReset().mockRejectedValue({ status: 429 });
    await expect(new OpenAIService().analyzeDesign('Chat', 'Messaging', ['Queue'])).rejects.toMatchObject({ status: 429 });
    expect(create).toHaveBeenCalledTimes(1);
});

it('accepts editable components and rejects dangling connections', async () => {
    const service = new OpenAIService();
    const graph = { summary: 'Route traffic.', nodes: ['Client', 'Gateway'], edges: [{ from: 0, to: 1, caption: 'Send message' }] };
    respond(graph);
    const result = await service.drawDesign('Chat', 'Messaging', 'Share a solution');
    expect(result.answer.diagram?.nodes).toEqual(graph.nodes);
    respond({ ...graph, edges: [{ from: 0, to: 5, caption: 'Send message' }] });
    await expect(service.drawDesign('Chat', 'Messaging', 'Draw a solution')).rejects.toThrow();
});

it('sends the request flow as evidence and preserves it in the visible review', async () => {
    respond({ observation: 'Client calls API.', gap: 'No persistence.', improvement: 'Connect storage.' });
    const result = await new OpenAIService().analyzeDesign('Chat', 'Send messages', ['Client', 'API'], [],
        [{ from: 'Client', to: 'API', direction: 'forward', caption: 'POST' }]);
    expect(JSON.parse(create.mock.calls[0][0].messages[1].content).connections).toEqual(['Client → API (POST)']);
    expect(result.content).toContain('Client → API (POST)');
});

it('requires a readable operation on each generated connector', async () => {
    const service = new OpenAIService();
    for (const caption of [undefined, '   ', 'x'.repeat(33)]) {
        respond({ summary: 'Read through.', nodes: ['Cache', 'Database'], edges: [{ from: 0, to: 1, caption }] });
        await expect(service.drawDesign('Links', 'Redirect', 'Draw a solution')).rejects.toThrow();
    }
});

it.each(['', 'read on miss'])('allows a valid cache read without forcing an issue: %s', async caption => {
    respond({ observation: 'Cache can fetch a record on a miss.', gap: '', improvement: 'Check expiration policy.' });
    const result = await new OpenAIService().analyzeDesign('Links', 'Redirect', ['Cache', 'Database'], [],
        [{ from: 'Cache', to: 'Database', direction: 'forward', caption }]);
    expect(create.mock.calls[0][0].messages[0].content).toContain('Direction alone never proves an error');
    expect(result.content).toContain('Cache → Database' + (caption ? ' (read on miss)' : ''));
    expect(result.answer.sections.map(section => section.heading)).not.toContain('Observed issue');
});
