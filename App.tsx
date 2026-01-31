
import React, { useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { analyzeFinancialStatement, AnalysisResponse } from './services/geminiService';
import { AnalysisIcon, DocumentIcon, QuestionIcon, SendIcon, SparklesIcon, UploadIcon } from './components/Icons';
import { LoadingSpinner } from './components/LoadingSpinner';
import { AnalysisDisplay } from './components/AnalysisDisplay';

// Configure the PDF.js worker to ensure it can run in the background.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@4.4.168/build/pdf.worker.mjs`;

const App: React.FC = () => {
    const [statementFile, setStatementFile] = useState<File | null>(null);
    const [parsedText, setParsedText] = useState<string>('');
    const [isParsing, setIsParsing] = useState<boolean>(false);
    const [question, setQuestion] = useState<string>('');
    const [answer, setAnswer] = useState<AnalysisResponse | string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            setError('Please upload a valid PDF file.');
            return;
        }

        setStatementFile(file);
        setIsParsing(true);
        setError(null);
        setAnswer(null);
        setParsedText('');

        try {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            const numPages = pdf.numPages;
            let fullText = '';

            for (let i = 1; i <= numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map(item => ('str' in item ? item.str : '')).join(' ');
                fullText += pageText + '\n\n';
            }
            setParsedText(fullText);
        } catch (err) {
            console.error("PDF parsing error:", err);
            setError("Failed to parse the PDF document. It might be corrupted or protected.");
            setStatementFile(null);
        } finally {
            setIsParsing(false);
        }
    };

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (!parsedText.trim() || !question.trim()) {
            setError('Please upload a financial statement and ask a question.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setAnswer(null);

        try {
            const resultString = await analyzeFinancialStatement(parsedText, question);
            // Attempt to parse the JSON string, with a fallback to raw text.
            try {
                const jsonResponse = JSON.parse(resultString);
                setAnswer(jsonResponse);
            } catch (parseError) {
                console.error("Failed to parse AI response as JSON:", parseError);
                setAnswer(resultString); // Fallback to showing the raw string
            }
        } catch (err) {
            setError('An error occurred while analyzing the document. Please try again.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [parsedText, question]);

    const renderContent = () => {
        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <LoadingSpinner />
                    <p className="mt-4 text-lg">Analyzing document...</p>
                </div>
            );
        }

        if (error) {
            return (
                 <div className="flex items-center justify-center h-full text-red-400">
                    <p>{error}</p>
                </div>
            )
        }

        if (answer) {
            if (typeof answer === 'string') {
                 return <p className="whitespace-pre-wrap text-slate-300 leading-relaxed">{answer}</p>
            }
            return <AnalysisDisplay data={answer} />
        }

        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center">
                <AnalysisIcon className="h-16 w-16 mb-4" />
                <p className="text-lg">Your structured financial analysis will appear here.</p>
                <p>Upload a statement and ask a question to begin.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-900 text-slate-200 font-sans flex flex-col">
            <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50 sticky top-0 z-10">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-4">
                    <AnalysisIcon className="h-8 w-8 text-cyan-400" />
                    <h1 className="text-2xl font-bold text-white">Financial Statement Analyst AI</h1>
                </div>
            </header>

            <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
                    {/* Input Section */}
                    <div className="flex flex-col gap-6">
                        <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                            <label className="flex items-center gap-3 mb-3">
                                <DocumentIcon className="h-6 w-6 text-slate-400" />
                                <span className="text-lg font-medium text-slate-300">Upload Financial Statement</span>
                            </label>
                            <div className="mt-2 flex justify-center rounded-lg border border-dashed border-slate-600 px-6 py-10">
                                <div className="text-center">
                                    <UploadIcon className="mx-auto h-12 w-12 text-slate-500" aria-hidden="true" />
                                    <div className="mt-4 flex text-sm leading-6 text-slate-400">
                                        <label
                                            htmlFor="file-upload"
                                            className="relative cursor-pointer rounded-md bg-slate-900 font-semibold text-cyan-400 focus-within:outline-none focus-within:ring-2 focus-within:ring-cyan-500 focus-within:ring-offset-2 focus-within:ring-offset-slate-900 hover:text-cyan-300 px-1"
                                        >
                                            <span>Upload a file</span>
                                            <input id="file-upload" type="file" className="sr-only" accept=".pdf" onChange={handleFileChange} disabled={isLoading || isParsing}/>
                                        </label>
                                        <p className="pl-1">or drag and drop</p>
                                    </div>
                                    <p className="text-xs leading-5 text-slate-500">PDF only</p>
                                    {isParsing && <p className="text-sm text-cyan-400 mt-2">Parsing PDF...</p>}
                                    {error && !isParsing && <p className="text-sm text-red-400 mt-2">{error}</p>}
                                    {statementFile && !isParsing && !error && <p className="text-sm text-green-400 mt-2 truncate max-w-xs">Ready: {statementFile.name}</p>}
                                </div>
                            </div>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4 bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                            <label htmlFor="user-question" className="flex items-center gap-3">
                                <QuestionIcon className="h-6 w-6 text-slate-400" />
                                <span className="text-lg font-medium text-slate-300">Ask a Question</span>
                            </label>
                             <div className="relative">
                                <input
                                    id="user-question"
                                    type="text"
                                    value={question}
                                    onChange={(e) => setQuestion(e.target.value)}
                                    placeholder="e.g., What was the net income in the last quarter?"
                                    className="w-full bg-slate-900 border border-slate-600 rounded-lg p-4 pr-12 focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-shadow duration-300"
                                    disabled={isLoading || isParsing}
                                />
                                <button
                                    type="submit"
                                    disabled={isLoading || isParsing || !parsedText.trim() || !question.trim()}
                                    className="absolute inset-y-0 right-0 flex items-center justify-center w-12 h-full text-slate-400 hover:text-cyan-400 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors"
                                    aria-label="Submit question"
                                >
                                    <SendIcon className="h-6 w-6" />
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Output Section */}
                    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 flex flex-col">
                         <div className="flex items-center gap-3 mb-4">
                            <SparklesIcon className="h-6 w-6 text-cyan-400" />
                            <h2 className="text-xl font-semibold text-white">AI Analysis</h2>
                        </div>
                        <div className="flex-grow bg-slate-900 rounded-lg p-4 overflow-y-auto min-h-[300px] lg:min-h-0">
                           {renderContent()}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;
