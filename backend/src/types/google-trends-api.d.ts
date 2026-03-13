declare module 'google-trends-api' {
    export function realTimeTrends(options: {
        geo: string;
        category?: string;
    }): Promise<any>;
    
    export function dailyTrends(options: {
        geo: string;
        trendDate?: Date;
    }): Promise<any>;
}
