import type { CanvasConnection } from '../../../shared/tutor';
export interface AIService {
    generateHint(problem: string, code: string): Promise<any>;
    explainSolution(code: string, title: string): Promise<any>;
    answerQuestion(problemTitle: string, problemDesc: string, chatHistory: any[], userMessage: string, systemPrompt?: string): Promise<any>;
    generateSolution(problemTitle: string, problemDesc: string): Promise<any>;
    drawDesign?(title: string, description: string, question: string): Promise<any>;
    analyzeDesign(problemTitle: string, problemDesc: string, elements: string[], expectedComponents?: string[], connections?: CanvasConnection[]): Promise<any>;
}
