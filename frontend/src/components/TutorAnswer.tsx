import { useState } from 'react';
import type { TutorMessage } from '../../../shared/tutor';

interface Props {
    message: TutorMessage;
    onAction?: (question: string) => void;
    busy: boolean;
}

export function TutorAnswer({ message, onAction, busy }: Props) {
    const [copied, setCopied] = useState(false);
    const { answer, retry, content } = message;
    const actions = retry ? ['Retry'] : [...(answer?.followUps || [])];
    if (answer && onAction && !actions.includes('Show the full solution')) {
        const guidedIndex = actions.findIndex(action => /guid|step by step/i.test(action));
        if (guidedIndex >= 0) actions.splice(guidedIndex, 1);
        actions.splice(2, 1, 'Guide me step by step');
    }
    return <div className="space-y-3 text-sm leading-relaxed break-words min-w-0" data-tutor-answer={answer ? 'structured' : 'text'}>
        {answer ? <>
            <h3 className="font-semibold text-base">{answer.title}</h3>
            <p className="whitespace-pre-wrap">{answer.summary}</p>
            {answer.sections.map((section, i) => <details key={i} open>
                <summary className="font-semibold cursor-pointer">{section.heading}</summary>
                <p className="whitespace-pre-wrap mt-1">{section.body}</p>
            </details>)}
            {answer.code && <div className="rounded-lg bg-slate-950 text-slate-100 overflow-hidden">
                <div className="flex justify-between px-3 py-2 text-xs text-slate-300">
                    {answer.language || 'Code'}
                    <button type="button" onClick={async () => {
                        await navigator.clipboard.writeText(answer.code);
                        setCopied(true);
                    }}>{copied ? 'Copied' : 'Copy code'}</button>
                </div>
                <pre className="overflow-x-auto p-3 text-xs"><code>{answer.code}</code></pre>
            </div>}
        </> : <p className="whitespace-pre-wrap">{content}</p>}
        {onAction && <div className="flex flex-wrap gap-2">
            {actions.map((action, i) => <button type="button" key={i} disabled={busy}
                className="rounded-lg border border-indigo-400/50 px-2 py-1 text-xs font-medium hover:bg-indigo-400/10 disabled:opacity-50"
                onClick={() => onAction(retry || action)}>{action}</button>)}
        </div>}
    </div>;
}
