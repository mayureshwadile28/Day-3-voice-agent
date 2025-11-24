// Utility to load wellness history
// In production, this would fetch from an API endpoint

export interface WellnessHistoryEntry {
    timestamp: string;
    mood: string;
    objectives: string[];
    summary: string;
    userName?: string;
}

export async function loadWellnessHistory(userName?: string): Promise<WellnessHistoryEntry[]> {
    try {
        // Fetch from backend API
        const endpoint = userName
            ? `http://localhost:8001/api/wellness/history/${userName}`
            : `http://localhost:8001/api/wellness/history`;

        const response = await fetch(endpoint);

        if (!response.ok) {
            console.error('Failed to fetch wellness history:', response.statusText);
            return [];
        }

        const data = await response.json();
        return data as WellnessHistoryEntry[];
    } catch (error) {
        console.error('Failed to load wellness history:', error);
        // Return empty array on error instead of crashing
        return [];
    }
}

export function formatHistoryDate(timestamp: string): string {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === yesterday.toDateString()) {
        return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
}
