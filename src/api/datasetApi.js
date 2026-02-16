import axios from 'axios';
import API_BASE_URL from '../config';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Dataset API
export const datasetApi = {
    // List all datasets with pagination
    listDatasets: async (params = {}) => {
        const response = await api.get('/datasets', { params });
        return response.data;
    },

    // Get dataset details
    getDataset: async (datasetId) => {
        const response = await api.get(`/datasets/${datasetId}`);
        return response.data;
    },

    // Get dataset images
    getDatasetImages: async (datasetId, params = {}) => {
        const response = await api.get(`/datasets/${datasetId}/images`, { params });
        return response.data;
    },

    // Get dataset statistics
    getDatasetStatistics: async (datasetId) => {
        const response = await api.get(`/datasets/${datasetId}/statistics`);
        return response.data;
    },

    // Upload dataset
    uploadDataset: async (formData, onProgress) => {
        const response = await api.post('/upload-dataset', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onProgress) {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    onProgress(percentCompleted);
                }
            },
        });
        return response.data;
    },

    // Apply augmentation
    augmentDataset: async (augmentationData) => {
        const response = await api.post('/augment', augmentationData);
        return response.data;
    },

    // Get download URL
    getDownloadUrl: async (datasetId) => {
        const response = await api.get(`/download/${datasetId}`);
        return response.data;
    },

    // Update image labels
    updateImageLabels: async (datasetId, imageId, labels) => {
        const response = await api.put(`/datasets/${datasetId}/images/${imageId}/labels`, labels);
        return response.data;
    },

    // Delete dataset
    deleteDataset: async (datasetId) => {
        const response = await api.delete(`/datasets/${datasetId}`);
        return response.data;
    },
};

export default api;
