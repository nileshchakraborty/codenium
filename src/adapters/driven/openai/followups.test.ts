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
