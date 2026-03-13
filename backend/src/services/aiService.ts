import axios from 'axios';

const AI_API_URL = 'https://api.example.com/ai'; // Replace with actual AI API URL

export const generateContent = async (topic: string): Promise<any> => {
    try {
        const response = await axios.post(`${AI_API_URL}/generate`, { topic });
        return response.data;
    } catch (error: any) {
        throw new Error('Error generating content: ' + error.message);
    }
};

export const fetchTrendingTopics = async (): Promise<string[]> => {
    try {
        const response = await axios.get(`${AI_API_URL}/trending`);
        return response.data.topics;
    } catch (error: any) {
        throw new Error('Error fetching trending topics: ' + error.message);
    }
};