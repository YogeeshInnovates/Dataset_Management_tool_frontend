import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { FiDownload, FiImage, FiLayers, FiAlertCircle, FiCheckCircle, FiX, FiPlus, FiTrash2 } from 'react-icons/fi';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import { datasetApi } from '../api/datasetApi';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ErrorMessage from '../components/Common/ErrorMessage';
import API_BASE_URL from '../config';
import './DatasetDetailsPage.css';

// Register Chart.js components
ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function DatasetDetailsPage() {
    const { id } = useParams();
    const [dataset, setDataset] = useState(null);
    const [images, setImages] = useState([]);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');

    const [selectedImage, setSelectedImage] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        fetchDatasetDetails();
    }, [id]);

    const fetchDatasetDetails = async () => {
        try {
            setLoading(true);
            setError(null);
            setPage(1);

            const [datasetData, imagesData] = await Promise.all([
                datasetApi.getDataset(id),
                datasetApi.getDatasetImages(id, { page: 1, limit: 12, force_file_labels: true })
            ]);

            setDataset(datasetData);
            setImages(imagesData.images);
            setHasMore(imagesData.page < imagesData.total_pages);
        } catch (err) {
            setError(err.response?.data?.detail || 'Failed to load dataset details');
        } finally {
            setLoading(false);
        }
    };

    const loadMoreImages = async () => {
        if (loadingMore || !hasMore) return;

        try {
            setLoadingMore(true);
            const nextPage = page + 1;
            const imagesData = await datasetApi.getDatasetImages(id, { page: nextPage, limit: 12, force_file_labels: true });

            setImages(prev => [...prev, ...imagesData.images]);
            setPage(nextPage);
            setHasMore(imagesData.page < imagesData.total_pages);
        } catch (err) {
            console.error('Failed to load more images', err);
        } finally {
            setLoadingMore(false);
        }
    };

    const handleImageClick = (image) => {
        setSelectedImage(image);
        setIsModalOpen(true);
    };

    const handleUpdateLabels = async (imageId, newLabels) => {
        try {
            await datasetApi.updateImageLabels(id, imageId, newLabels);
            // Update local state
            setImages(prev => prev.map(img =>
                img.id === imageId
                    ? { ...img, labels: newLabels, has_label: newLabels.length > 0 }
                    : img
            ));
            setIsModalOpen(false);
        } catch (err) {
            alert('Failed to update labels: ' + (err.response?.data?.detail || err.message));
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
                            <div key={image.id} className="image-card card" onClick={() => handleImageClick(image)}>
                                <div className="image-container">
                                    {image.url ? (
                                        <>
                                            <img
                                                src={`${API_BASE_URL}${image.url}`}
                                                alt={image.file_name}
                                                className="dataset-image"
                                            />
                                            {image.labels && image.labels.map((label, idx) => {
                                                const yolo = label.bbox?.yolo || [0, 0, 0, 0];
                                                const [cx, cy, w, h] = yolo.map(n => parseFloat(n) || 0);

                                                // Only render if we have valid dimensions
                                                if (w <= 0 || h <= 0) return null;

                                                return (
                                                    <div
                                                        key={idx}
                                                        className="bounding-box"
                                                        title={`Class: ${label.class_id} | YOLO: ${yolo.join(', ')}`}
                                                        style={{
                                                            left: `${(cx - w / 2) * 100}%`,
                                                            top: `${(cy - h / 2) * 100}%`,
                                                            width: `${w * 100}%`,
                                                            height: `${h * 100}%`,
                                                            borderColor: idx % 2 === 0 ? '#00ff00' : '#ff00ff' // Alternate colors for visibility
                                                        }}
                                                    >
                                                        <span className="box-label">{label.class_id}</span>
                                                    </div>
                                                );
                                            })}
                                        </>
                                    ) : (
                                        <div className="image-placeholder">
                                            <FiImage />
                                            <p className="image-name">{image.file_name}</p>
                                        </div>
                                    )}
                                </div>
                                <div className="image-info">
                                    <div className="image-filename-row">
                                        <span className="image-filename">{image.file_name}</span>
                                    </div>
                                    <div className="image-tags">
                                        {image.has_label ? (
                                            <span className="badge badge-success">
                                                <FiCheckCircle /> Labeled ({image.labels?.length || 0})
                                            </span>
                                        ) : (
                                            <span className="badge badge-warning">
                                                <FiAlertCircle /> No Label
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {hasMore && (
                        <div className="load-more-container">
                            <button
                                className="btn btn-secondary load-more-btn"
                                onClick={loadMoreImages}
                                disabled={loadingMore}
                            >
                                {loadingMore ? 'Loading...' : 'Show More'}
                            </button>
                        </div>
                    )}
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

            {isModalOpen && selectedImage && (
                <LabelingModal
                    image={selectedImage}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleUpdateLabels}
                />
            )}
        </div>
    );
}

function LabelingModal({ image, onClose, onSave }) {
    const [labels, setLabels] = useState(JSON.parse(JSON.stringify(image.labels || [])));
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawStart, setDrawStart] = useState(null);
    const [activeLabelIndex, setActiveLabelIndex] = useState(null);
    const [interaction, setInteraction] = useState({ mode: null, handle: null });
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    const handleAddLabel = () => {
        const newLabel = { class_id: '0', bbox: { yolo: [0.5, 0.5, 0.2, 0.2] } };
        setLabels(prev => [...prev, newLabel]);
        setActiveLabelIndex(labels.length);
    };

    const handleRemoveLabel = (index) => {
        setLabels(prev => prev.filter((_, i) => i !== index));
        if (activeLabelIndex === index) setActiveLabelIndex(null);
    };

    const handleChange = (index, field, value) => {
        setLabels(prev => prev.map((lbl, i) => {
            if (i !== index) return lbl;
            if (field === 'class_id') return { ...lbl, class_id: value };

            const bboxIndex = { 'cx': 0, 'cy': 1, 'w': 2, 'h': 3 }[field];
            const newYolo = [...lbl.bbox.yolo];
            newYolo[bboxIndex] = parseFloat(value) || 0;
            return { ...lbl, bbox: { ...lbl.bbox, yolo: newYolo } };
        }));
    };

    // Interactive Drawing/Moving/Resizing Logic
    const handleMouseDown = (e, handle = null) => {
        if (activeLabelIndex === null && !handle) return; // Only allow drawing if no active label or if a handle is clicked

        const rect = e.currentTarget.closest('.preview-container').getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;

        if (handle) {
            setInteraction({ mode: 'resizing', handle });
        } else if (e.target.classList.contains('bounding-box') && activeLabelIndex !== null) {
            setInteraction({ mode: 'moving', handle: null, startX: x, startY: y, initialYolo: labels[activeLabelIndex].bbox.yolo });
        } else {
            setInteraction({ mode: 'drawing', handle: null });
            setDrawStart({ x, y });
        }
        setIsDrawing(true);
    };

    const handleMouseMove = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

        setMousePos({ x, y });

        if (!isDrawing || activeLabelIndex === null) return;

        const currentLabel = labels[activeLabelIndex];
        let [cx, cy, w, h] = currentLabel.bbox.yolo;

        if (interaction.mode === 'drawing') {
            cx = (drawStart.x + x) / 2;
            cy = (drawStart.y + y) / 2;
            w = Math.abs(x - drawStart.x);
            h = Math.abs(y - drawStart.y);
        } else if (interaction.mode === 'moving') {
            const dx = x - interaction.startX;
            const dy = y - interaction.startY;
            const [initialCx, initialCy, initialW, initialH] = interaction.initialYolo;

            cx = initialCx + dx;
            cy = initialCy + dy;
            w = initialW;
            h = initialH;
        } else if (interaction.mode === 'resizing') {
            const { handle } = interaction;
            let x1 = cx - w / 2;
            let x2 = cx + w / 2;
            let y1 = cy - h / 2;
            let y2 = cy + h / 2;

            if (handle.includes('l')) x1 = x;
            if (handle.includes('r')) x2 = x;
            if (handle.includes('t')) y1 = y;
            if (handle.includes('b')) y2 = y;

            cx = (x1 + x2) / 2;
            cy = (y1 + y2) / 2;
            w = Math.abs(x2 - x1);
            h = Math.abs(y2 - y1);
        }

        setLabels(prev => prev.map((lbl, i) =>
            i === activeLabelIndex
                ? { ...lbl, bbox: { ...lbl.bbox, yolo: [cx, cy, w, h] } }
                : lbl
        ));
    };

    const handleMouseUp = () => {
        setIsDrawing(false);
        setInteraction({ mode: null, handle: null });
        setDrawStart(null); // Reset drawStart
    };

    return (
        <div className="modal-overlay">
            <div className="modal-card labeling-modal">
                <div className="modal-header">
                    <div className="header-info">
                        <h3>Labeling Editor</h3>
                        <span className="image-name-hint">{image.file_name}</span>
                    </div>
                    <button className="close-btn" onClick={onClose}><FiX /></button>
                </div>
                <div className="modal-body">
                    <div className="label-editor-layout">
                        <div className="image-preview-pane">
                            <div
                                className={`preview-container ${activeLabelIndex !== null ? 'drawing-active' : ''} ${isDrawing ? 'is-drawing' : ''}`}
                                onMouseDown={(e) => handleMouseDown(e)}
                                onMouseMove={handleMouseMove}
                                onMouseUp={handleMouseUp}
                                onMouseLeave={handleMouseUp}
                            >
                                <img
                                    src={`${API_BASE_URL}${image.url}`}
                                    alt="Preview"
                                    draggable="false"
                                />

                                {/* Crosshair Guides */}
                                {activeLabelIndex !== null && (
                                    <>
                                        <div className="crosshair-v" style={{ left: `${mousePos.x * 100}%` }}></div>
                                        <div className="crosshair-h" style={{ top: `${mousePos.y * 100}%` }}></div>
                                        <div className="coordinate-hint" style={{
                                            left: `${mousePos.x * 100}%`,
                                            top: `${mousePos.y * 100}%`
                                        }}>
                                            {mousePos.x.toFixed(3)}, {mousePos.y.toFixed(3)}
                                        </div>
                                    </>
                                )}

                                {labels.map((label, idx) => {
                                    const yolo = label.bbox?.yolo || [0, 0, 0, 0];
                                    const [cx, cy, w, h] = yolo;
                                    const isActive = activeLabelIndex === idx;
                                    return (
                                        <div
                                            key={idx}
                                            className={`bounding-box preview ${isActive ? 'active' : ''}`}
                                            onMouseDown={(e) => isActive && handleMouseDown(e)}
                                            onClick={(e) => {
                                                if (isDrawing) return;
                                                e.stopPropagation();
                                                setActiveLabelIndex(idx);
                                            }}
                                            style={{
                                                left: `${(cx - w / 2) * 100}%`,
                                                top: `${(cy - h / 2) * 100}%`,
                                                width: `${w * 100}%`,
                                                height: `${h * 100}%`,
                                                zIndex: isActive ? 100 : 10,
                                                pointerEvents: (isDrawing && !isActive) ? 'none' : 'auto'
                                            }}
                                        >
                                            <span className="box-label">
                                                {isActive ? 'Editing' : label.class_id}
                                            </span>
                                            {isActive && (
                                                <div className="resize-handles">
                                                    <div className="handle tl" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'tl'); }}></div>
                                                    <div className="handle tr" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'tr'); }}></div>
                                                    <div className="handle bl" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'bl'); }}></div>
                                                    <div className="handle br" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'br'); }}></div>
                                                    <div className="handle t" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 't'); }}></div>
                                                    <div className="handle b" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'b'); }}></div>
                                                    <div className="handle l" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'l'); }}></div>
                                                    <div className="handle r" onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, 'r'); }}></div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                            {activeLabelIndex !== null && (
                                <div className="drawing-hint">
                                    {isDrawing ? "Release mouse to finish" : "Click and drag to re-draw the box"}
                                    <button className="btn-link" onClick={() => setActiveLabelIndex(null)}>Cancel Selection</button>
                                </div>
                            )}
                        </div>
                        <div className="labels-list-pane">
                            <div className="labels-header">
                                <h4>Labels ({labels.length})</h4>
                                <button className="btn btn-sm btn-secondary" onClick={handleAddLabel}>
                                    <FiPlus /> Add
                                </button>
                            </div>
                            <div className="labels-items">
                                {labels.map((label, idx) => (
                                    <div
                                        key={idx}
                                        className={`label-item-form ${activeLabelIndex === idx ? 'active' : ''}`}
                                        onClick={() => setActiveLabelIndex(idx)}
                                    >
                                        <div className="form-header">
                                            <div className="form-row">
                                                <label>Class ID</label>
                                                <input
                                                    type="text"
                                                    value={label.class_id}
                                                    onChange={(e) => handleChange(idx, 'class_id', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                            <button
                                                className="delete-label-btn"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleRemoveLabel(idx);
                                                }}
                                            >
                                                <FiTrash2 />
                                            </button>
                                        </div>
                                        <div className="form-grid">
                                            <div>
                                                <label>CX</label>
                                                <input
                                                    type="number"
                                                    step="0.001"
                                                    value={label.bbox.yolo[0].toFixed(4)}
                                                    onChange={(e) => handleChange(idx, 'cx', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                            <div>
                                                <label>CY</label>
                                                <input
                                                    type="number"
                                                    step="0.001"
                                                    value={label.bbox.yolo[1].toFixed(4)}
                                                    onChange={(e) => handleChange(idx, 'cy', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                            <div>
                                                <label>W</label>
                                                <input
                                                    type="number"
                                                    step="0.001"
                                                    value={label.bbox.yolo[2].toFixed(4)}
                                                    onChange={(e) => handleChange(idx, 'w', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                            <div>
                                                <label>H</label>
                                                <input
                                                    type="number"
                                                    step="0.001"
                                                    value={label.bbox.yolo[3].toFixed(4)}
                                                    onChange={(e) => handleChange(idx, 'h', e.target.value)}
                                                    onClick={(e) => e.stopPropagation()}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {labels.length === 0 && (
                                    <div className="empty-state">
                                        <FiLayers size={32} />
                                        <p>No labels. Click "Add" or click on the image to start.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <div className="footer-status">
                        {activeLabelIndex !== null ? (
                            <span className="status-msg drawing">Drawing Mode Active</span>
                        ) : (
                            <span className="status-msg">Select a label to adjust</span>
                        )}
                    </div>
                    <div className="footer-btns">
                        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
                        <button className="btn btn-primary" onClick={() => onSave(image.id, labels)}>
                            Update Label File
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DatasetDetailsPage;
