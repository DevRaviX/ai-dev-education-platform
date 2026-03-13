import { useEffect, useState } from 'react';
import { fetchLessons } from '../services/api';
import { Lesson } from '../types';

const useLessons = () => {
    const [lessons, setLessons] = useState<Lesson[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const loadLessons = async () => {
            try {
                const fetchedLessons = await fetchLessons();
                setLessons(fetchedLessons);
            } catch (err) {
                setError('Failed to fetch lessons');
            } finally {
                setLoading(false);
            }
        };

        loadLessons();
    }, []);

    return { lessons, loading, error };
};

export default useLessons;