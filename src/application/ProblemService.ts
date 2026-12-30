import { ProblemRepository } from '../domain/ports/ProblemRepository';
import { AIService } from '../domain/ports/AIService';
import { ExecutionService } from '../domain/ports/ExecutionService';

export class ProblemService {
    constructor(
        private problemRepo: ProblemRepository,
        private aiService: AIService,
        private executionService: ExecutionService
    ) { }

    async getAllProblems() {
        return this.problemRepo.getAllProblems();
    }

    async getSolution(slug: string) {
        return this.problemRepo.getSolution(slug);
    }

    async executeCode(code: string, testCases: any[], language?: string, referenceCode?: string, constraints?: string[]) {
        // Can be routed via ToolRegistry or direct. Direct for now as it's a primary usecase.
        return this.executionService.execute(code, testCases, language, referenceCode, constraints);
    }

    async getAIHint(problem: string, code: string) {
        return this.aiService.generateHint(problem, code);
    }

    async getAIExplanation(code: string, title: string) {
        return this.aiService.explainSolution(code, title);
    }

    async chatWithTutor(slug: string, history: any[], message: string, code?: string) {
        // 1. Get Problem Context
        const problem = await this.problemRepo.getProblemBySlug(slug);
        const title = problem ? problem.title : "Unknown Problem";
        const desc = (problem?.description || title).slice(0, 2500) + (code ? "\nEditor context: " + code.slice(0, 3400) : "");

        // 2. Pass to AI
        return this.aiService.answerQuestion(title, desc, history, message);
    }
    async generateSolution(slug: string) {
        const problem = await this.problemRepo.getProblemBySlug(slug);
        if (!problem) throw new Error("Problem not found");

        const aiResult = await this.aiService.generateSolution(problem.title, problem.description);

        if (aiResult.error) throw new Error(aiResult.error);

        if (typeof aiResult.code !== 'string' || !aiResult.code.trim()) {
            throw new Error('The model returned an empty solution');
        }
        const existing = await this.problemRepo.getSolution(slug);
        const solution = {
            ...existing,
            slug,
            title: problem.title,
            code: existing?.code || aiResult.code,
            language: existing?.code ? existing.language || 'python' : 'javascript',
            implementations: {
                ...existing?.implementations,
                javascript: { ...existing?.implementations?.javascript, code: aiResult.code }
            },
            testCases: existing?.testCases || [],
            hints: existing?.hints || [],
            generated: true,
            timeComplexity: aiResult.timeComplexity,
            spaceComplexity: aiResult.spaceComplexity,
            explanation: aiResult.explanation
        };

        await this.problemRepo.saveSolution(slug, solution);
        return { success: true, solution };
    }
}
