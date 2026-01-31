
import React from 'react';
import { AnalysisResponse, KeyMetric } from '../services/geminiService';
import { CashIcon, CheckCircleIcon, TrendingDownIcon, TrendingUpIcon } from './Icons';

interface AnalysisDisplayProps {
    data: AnalysisResponse;
}

const sentimentStyles = {
    Positive: 'bg-green-500/10 text-green-400',
    Negative: 'bg-red-500/10 text-red-400',
    Neutral: 'bg-slate-600/20 text-slate-400',
};

const MetricIcon: React.FC<{ metric: KeyMetric }> = ({ metric }) => {
    const label = metric.label.toLowerCase();
    if (label.includes('revenue') || label.includes('income') || label.includes('profit') || label.includes('cash')) {
        return <CashIcon className="h-6 w-6 text-slate-400" />;
    }
    if (label.includes('growth') || label.includes('increase')) {
        return <TrendingUpIcon className="h-6 w-6 text-slate-400" />;
    }
    if (label.includes('loss') || label.includes('decrease')) {
        return <TrendingDownIcon className="h-6 w-6 text-slate-400" />;
    }
    return <CashIcon className="h-6 w-6 text-slate-400" />;
}

export const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ data }) => {
    if (!data) return null;

    const { summary, keyMetrics, sentiment, confidenceScore } = data;
    const sentimentClass = sentimentStyles[sentiment] || sentimentStyles.Neutral;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Summary Section */}
            <div>
                <p className="text-slate-300 leading-relaxed">{summary}</p>
            </div>

            {/* Key Metrics Section */}
            {keyMetrics && keyMetrics.length > 0 && (
                <div>
                    <h3 className="text-base font-semibold text-slate-400 mb-3">Key Metrics</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {keyMetrics.map((metric, index) => (
                            <div key={index} className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                                <div className="flex items-center gap-3">
                                    <div className="bg-slate-900 p-2 rounded-full">
                                        <MetricIcon metric={metric} />
                                    </div>
                                    <div>
                                        <p className="text-sm text-slate-400">{metric.label}</p>
                                        <p className="text-lg font-bold text-white">{metric.value}</p>
                                    </div>
                                </div>
                                {metric.context && <p className="text-xs text-slate-500 mt-2 pl-12">{metric.context}</p>}
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Sentiment and Confidence Section */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-slate-800">
                <div className="flex-1">
                     <h4 className="text-sm font-semibold text-slate-400 mb-2">Sentiment</h4>
                     <span className={`px-3 py-1 text-sm font-medium rounded-full ${sentimentClass}`}>
                        {sentiment}
                    </span>
                </div>
                 <div className="flex-1">
                    <h4 className="text-sm font-semibold text-slate-400 mb-2 flex items-center gap-2">
                        <CheckCircleIcon className="h-5 w-5" />
                        Confidence Score
                    </h4>
                    <div className="w-full bg-slate-700 rounded-full h-2.5">
                        <div
                            className="bg-cyan-500 h-2.5 rounded-full"
                            style={{ width: `${confidenceScore * 100}%` }}
                        ></div>
                    </div>
                    <p className="text-right text-sm text-slate-400 mt-1">{(confidenceScore * 100).toFixed(0)}%</p>
                </div>
            </div>
        </div>
    );
};
