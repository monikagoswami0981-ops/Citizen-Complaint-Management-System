import axios from 'axios';

const api = axios.create({
    baseURL: typeof window !== 'undefined'
        ? `http://${window.location.hostname}:8000/api`
        : 'http://localhost:8000/api',
});

// Add a request interceptor to attach the token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token'); // Using localStorage for simplicity
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add a response interceptor to handle token refresh (optional/advanced, skipping for now)

export default api;
