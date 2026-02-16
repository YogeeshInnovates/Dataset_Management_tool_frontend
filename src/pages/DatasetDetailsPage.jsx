import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiDownload, FiImage, FiLayers, FiAlertCircle, FiCheckCircle } from 'react-icons/fi';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { datasetApi } from '../api/datasetApi';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ErrorMessage from '../components/Common/ErrorMessage';
import './DatasetDetailsPage.css';

// Register Chart.js components
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function DatasetDetailsPage() {
    const { id } = useParams();
    const [dataset, setDataset] = useState(null);
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    useEffect(() => {
        fetchDatasetDetails();
    }, [id]);

    const fetchDatasetDetails = async () => {
        try {
            setLoading(true);
            setError(null);

            const [datasetData, imagesData] = await Promise.all([
                datasetApi.getDataset(id),
                datasetApi.getDatasetImages(id, { page: 1, limit: 12 })
            ]);

            setDataset(datasetData);
            setImages(imagesData.images);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load dataset details');
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        try {
            const response = await datasetApi.getDownloadUrl(id);
            window.open(response.download_url, '_blank');
        } catch (err) {
            setError('Failed to get download URL');
        }
    };

    if (loading) {
        return <LoadingSpinner message="Loading dataset details..." />;
    }

    if (error && !dataset) {
        return (
            <div className="dataset-details-page">
                <ErrorMessage message={error} />
            </div>
        );
    }

    // Prepare chart data
    const classDistributionData = {
        labels: dataset.class_distribution.map(cd => `Class ${cd.class_id}`),
        datasets: [{
            label: 'Object Count',
            data: dataset.class_distribution.map(cd => cd.object_count),
            backgroundColor: [
                'rgba(102, 126, 234, 0.8)',
                'rgba(118, 75, 162, 0.8)',
                'rgba(240, 147, 251, 0.8)',
                'rgba(245, 87, 108, 0.8)',
                'rgba(79, 172, 254, 0.8)',
                'rgba(0, 242, 254, 0.8)',
                'rgba(67, 233, 123, 0.8)',
                'rgba(56, 249, 215, 0.8)',
            ],
            borderColor: 'rgba(255, 255, 255, 0.2)',
            borderWidth: 2,
        }]
    };

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: '#e0e0e0',
                }
            }
        },
        scales: {
            y: {
                ticks: { color: '#e0e0e0' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            },
            x: {
                ticks: { color: '#e0e0e0' },
                grid: { color: 'rgba(255, 255, 255, 0.1)' }
            }
        }
    };

    return (
        <div className="dataset-details-page fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dataset Details</h1>
                    <p className="page-subtitle">ID: {id}</p>
                </div>
                <div className="header-actions">
                    <Link to="/augment" state={{ datasetId: id }} className="btn btn-secondary">
                        Augment
                    </Link>
                    <button onClick={handleDownload} className="btn btn-primary">
                        <FiDownload /> Download
                    </button>
                </div>
            </div>

            {error && <ErrorMessage message={error} onClose={() => setError(null)} />}

            <div className="tabs">
                <button
                    className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    Overview
                </button>
                <button
                    className={`tab ${activeTab === 'images' ? 'active' : ''}`}
                    onClick={() => setActiveTab('images')}
                >
                    Images
                </button>
                <button
                    className={`tab ${activeTab === 'validation' ? 'active' : ''}`}
                    onClick={() => setActiveTab('validation')}
                >
                    Validation
                </button>
            </div>

            {activeTab === 'overview' && (
                <div className="tab-content">
                    <div className="stats-grid grid grid-4">
                        <div className="stat-card card">
                            <FiImage className="stat-icon" />
                            <div>
                                <div className="stat-value">{dataset.total_images}</div>
                                <div className="stat-label">Total Images</div>
                            </div>
                        </div>
                        <div className="stat-card card">
                            <FiLayers className="stat-icon" />
                            <div>
                                <div className="stat-value">{dataset.total_classes}</div>
                                <div className="stat-label">Total Classes</div>
                            </div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-icon">🎯</div>
                            <div>
                                <div className="stat-value">{dataset.total_objects}</div>
                                <div className="stat-label">Total Objects</div>
                            </div>
                        </div>
                        <div className="stat-card card">
                            <div className="stat-icon">📊</div>
                            <div>
                                <div className="stat-value">{dataset.avg_objects_per_image.toFixed(2)}</div>
                                <div className="stat-label">Avg Objects/Image</div>
                            </div>
                        </div>
                    </div>

                    <div className="charts-grid">
                        <div className="chart-card card">
                            <h3>Class Distribution (Bar Chart)</h3>
                            <div className="chart-container">
                                <Bar data={classDistributionData} options={chartOptions} />
                            </div>
                        </div>
                        <div className="chart-card card">
                            <h3>Class Distribution (Pie Chart)</h3>
                            <div className="chart-container">
                                <Pie data={classDistributionData} options={{ ...chartOptions, scales: undefined }} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'images' && (
                <div className="tab-content">
                    <div className="images-grid grid grid-4">
                        {images.map((image) => (
                            <div key={image.id} className="image-card card">
                                <div className="image-placeholder">
                                    <FiImage />
                                    <p className="image-name">{image.file_name}</p>
                                </div>
                                <div className="image-info">
                                    {image.has_label ? (
                                        <span className="badge badge-success">
                                            <FiCheckCircle /> Labeled
                                        </span>
                                    ) : (
                                        <span className="badge badge-warning">
                                            <FiAlertCircle /> No Label
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'validation' && dataset.validation && (
                <div className="tab-content">
                    <div className="validation-grid grid grid-2">
                        <div className="validation-card card">
                            <h3>Validation Summary</h3>
                            <div className="validation-stats">
                                <div className="validation-stat">
                                    <span className="label">Total Images:</span>
                                    <span className="value">{dataset.validation.total_images}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Total Labels:</span>
                                    <span className="value">{dataset.validation.total_labels}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Missing Labels:</span>
                                    <span className="value error">{dataset.validation.missing_labels}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Orphan Labels:</span>
                                    <span className="value error">{dataset.validation.orphan_labels}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Empty Labels:</span>
                                    <span className="value error">{dataset.validation.empty_labels}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Corrupted Images:</span>
                                    <span className="value error">{dataset.validation.corrupted_images}</span>
                                </div>
                            </div>
                        </div>

                        <div className="validation-card card">
                            <h3>Dataset Info</h3>
                            <div className="validation-stats">
                                <div className="validation-stat">
                                    <span className="label">Format:</span>
                                    <span className="value">{dataset.format_type.toUpperCase()}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Created:</span>
                                    <span className="value">{new Date(dataset.created_at).toLocaleString()}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Missing Label Count:</span>
                                    <span className="value">{dataset.missing_label_count}</span>
                                </div>
                                <div className="validation-stat">
                                    <span className="label">Corrupted Image Count:</span>
                                    <span className="value">{dataset.corrupted_image_count}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default DatasetDetailsPage;
