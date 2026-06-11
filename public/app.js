// Site Survey Pro - Main Application

// ============================================
// Global State
// ============================================
let currentSurvey = {
    id: null,
    title: '',
    location: '',
    notes: '',
    metadata: [],
    media: [],
    createdAt: null,
    updatedAt: null
};

let surveys = [];
let isRecording = false;
let isVideoRecording = false;
let mediaRecorder = null;
let recordedChunks = [];
let recognition = null;
let recordingTimer = null;
let recordingSeconds = 0;
let cameraStream = null;
let currentMediaIndex = null;

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadSurveys();
    setupEventListeners();
    setupKeyboardShortcuts();
    checkFirstVisit();
    updateStorageInfo();
});

function checkFirstVisit() {
    const hasSeenTutorial = localStorage.getItem('site-survey-tutorial-seen');
    if (!hasSeenTutorial) {
        showTutorial();
    }
}

// ============================================
// Event Listeners
// ============================================
function setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // File upload drag & drop
    const uploadArea = document.getElementById('fileUploadArea');
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = 'var(--primary)';
    });
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.style.borderColor = '';
    });
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.style.borderColor = '';
        handleFiles(e.dataTransfer.files);
    });

    // Auto-save
    document.getElementById('surveyTitle')?.addEventListener('input', autoSave);
    document.getElementById('surveyLocation')?.addEventListener('input', autoSave);
    document.getElementById('notesEditor')?.addEventListener('input', () => {
        autoSave();
        updateWordCount();
    });
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey) {
            switch(e.key.toLowerCase()) {
                case 'n':
                    e.preventDefault();
                    newSurvey();
                    break;
                case 's':
                    e.preventDefault();
                    saveSurvey();
                    break;
                case 'r':
                    e.preventDefault();
                    toggleRecording();
                    break;
                case 'p':
                    e.preventDefault();
                    takePhoto();
                    break;
                case 'e':
                    e.preventDefault();
                    if (currentSurvey.id) exportSurveyToPDF(currentSurvey.id);
                    break;
                case 'm':
                    e.preventDefault();
                    addMetadataField();
                    break;
            }
        }
        if (e.key === '?') {
            showHelp();
        }
    });
}

// ============================================
// Tab Navigation
// ============================================
function switchTab(tabName) {
    document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    
    document.querySelector(`.nav-tab[data-tab="${tabName}"]`)?.classList.add('active');
    document.getElementById(`${tabName}Tab`)?.classList.add('active');
    
    if (tabName === 'surveys') {
        renderSurveysList();
    }
}

// ============================================
// Tutorial
// ============================================
let currentTutorialStep = 1;

function showTutorial() {
    document.getElementById('tutorialOverlay').classList.remove('hidden');
    currentTutorialStep = 1;
    updateTutorialStep();
}

function tutorialNext() {
    currentTutorialStep++;
    updateTutorialStep();
}

function updateTutorialStep() {
    document.querySelectorAll('.tutorial-step').forEach(step => {
        step.classList.remove('active');
    });
    document.querySelector(`.tutorial-step[data-step="${currentTutorialStep}"]`)?.classList.add('active');
    
    document.querySelectorAll('.progress-dot').forEach(dot => {
        dot.classList.remove('active');
        if (parseInt(dot.dataset.step) <= currentTutorialStep) {
            dot.classList.add('active');
        }
    });
}

function skipTutorial() {
    document.getElementById('tutorialOverlay').classList.add('hidden');
    localStorage.setItem('site-survey-tutorial-seen', 'true');
}

function finishTutorial() {
    skipTutorial();
    showToast('Welcome to Site Survey Pro!', 'success');
}

function restartTutorial() {
    currentTutorialStep = 1;
    updateTutorialStep();
    showTutorial();
}

// ============================================
// Survey Management
// ============================================
function newSurvey() {
    currentSurvey = {
        id: Date.now().toString(),
        title: '',
        location: '',
        notes: '',
        metadata: [],
        media: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    document.getElementById('surveyTitle').value = '';
    document.getElementById('surveyLocation').value = '';
    document.getElementById('notesEditor').innerHTML = '';
    document.getElementById('metadataFields').innerHTML = `
        <div class="empty-state">
            <i class="fas fa-tag"></i>
            <p>No custom fields yet. Click "Add Field" to create metadata fields for your survey.</p>
        </div>
    `;
    document.getElementById('mediaGallery').innerHTML = `
        <div class="empty-state">
            <i class="fas fa-image"></i>
            <p>No media attached yet. Take photos, record videos, or upload files.</p>
        </div>
    `;
    document.getElementById('mediaCount').textContent = '0';
    
    switchTab('survey');
    showToast('New survey created', 'success');
}

function clearSurvey() {
    if (confirm('Are you sure you want to clear this survey? All unsaved data will be lost.')) {
        newSurvey();
    }
}

function saveSurvey() {
    currentSurvey.title = document.getElementById('surveyTitle').value || 'Untitled Survey';
    currentSurvey.location = document.getElementById('surveyLocation').value;
    currentSurvey.notes = document.getElementById('notesEditor').innerHTML;
    currentSurvey.updatedAt = new Date().toISOString();
    
    // Save metadata
    currentSurvey.metadata = [];
    document.querySelectorAll('.metadata-field').forEach(field => {
        const name = field.querySelector('label')?.textContent;
        const input = field.querySelector('input, select');
        if (name && input) {
            currentSurvey.metadata.push({
                name: name,
                value: input.type === 'checkbox' ? input.checked : input.value
            });
        }
    });
    
    // Update or add to surveys array
    const existingIndex = surveys.findIndex(s => s.id === currentSurvey.id);
    if (existingIndex >= 0) {
        surveys[existingIndex] = { ...currentSurvey };
    } else {
        surveys.push({ ...currentSurvey });
    }
    
    saveToStorage();
    updateStorageInfo();
    showToast('Survey saved successfully!', 'success');
}

function autoSave() {
    if (document.getElementById('autoSave')?.checked) {
        // Debounce auto-save
        clearTimeout(window.autoSaveTimeout);
        window.autoSaveTimeout = setTimeout(() => {
            saveSurvey();
        }, 3000);
    }
}

function loadSurveys() {
    try {
        const stored = localStorage.getItem('site-survey-pro-data');
        if (stored) {
            const data = JSON.parse(stored);
            surveys = data.surveys || [];
        }
    } catch (e) {
        console.error('Error loading surveys:', e);
        surveys = [];
    }
}

function saveToStorage() {
    try {
        const data = { surveys };
        localStorage.setItem('site-survey-pro-data', JSON.stringify(data));
    } catch (e) {
        if (e.name === 'QuotaExceededError') {
            showToast('Storage limit reached. Please delete some surveys.', 'error');
        } else {
            console.error('Error saving surveys:', e);
        }
    }
}

// ============================================
// Voice Recording & Transcription
// ============================================
function toggleRecording() {
    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
}

function startRecording() {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showToast('Voice recognition not supported in this browser', 'error');
        return;
    }
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    
    recognition.lang = document.getElementById('voiceLanguage')?.value || 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    
    recognition.onstart = () => {
        isRecording = true;
        document.getElementById('recordBtn').classList.add('recording');
        document.getElementById('recordBtn').innerHTML = '<i class="fas fa-stop"></i><span>Stop</span>';
        document.getElementById('recordingStatus').classList.remove('hidden');
        document.getElementById('transcriptionStatus').textContent = 'Listening...';
        startRecordingTimer();
    };
    
    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
                finalTranscript += transcript + ' ';
            } else {
                interimTranscript += transcript;
            }
        }
        
        if (finalTranscript) {
            insertTextAtCursor(finalTranscript);
            document.getElementById('transcriptionStatus').textContent = 'Transcribed: ' + finalTranscript.substring(0, 50) + '...';
        } else if (interimTranscript) {
            document.getElementById('transcriptionStatus').textContent = 'Listening: ' + interimTranscript;
        }
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        document.getElementById('transcriptionStatus').textContent = 'Error: ' + event.error;
    };
    
    recognition.onend = () => {
        if (isRecording) {
            recognition.start(); // Restart if still recording
        }
    };
    
    recognition.start();
}

function stopRecording() {
    isRecording = false;
    if (recognition) {
        recognition.stop();
        recognition = null;
    }
    
    document.getElementById('recordBtn').classList.remove('recording');
    document.getElementById('recordBtn').innerHTML = '<i class="fas fa-microphone"></i><span>Record</span>';
    document.getElementById('recordingStatus').classList.add('hidden');
    document.getElementById('transcriptionStatus').textContent = '';
    stopRecordingTimer();
    
    showToast('Recording stopped', 'success');
}

function startRecordingTimer() {
    recordingSeconds = 0;
    updateRecordingTime();
    recordingTimer = setInterval(() => {
        recordingSeconds++;
        updateRecordingTime();
    }, 1000);
}

function stopRecordingTimer() {
    clearInterval(recordingTimer);
    recordingSeconds = 0;
}

function updateRecordingTime() {
    const minutes = Math.floor(recordingSeconds / 60).toString().padStart(2, '0');
    const seconds = (recordingSeconds % 60).toString().padStart(2, '0');
    document.getElementById('recordingTime').textContent = `${minutes}:${seconds}`;
}

// ============================================
// Camera & Media Capture
// ============================================
async function startCamera() {
    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment' }, 
            audio: false 
        });
        
        const video = document.getElementById('cameraPreview');
        video.srcObject = cameraStream;
        video.classList.add('active');
        document.getElementById('cameraPlaceholder').classList.add('hidden');
        
        showToast('Camera started', 'success');
    } catch (err) {
        console.error('Error accessing camera:', err);
        showToast('Could not access camera: ' + err.message, 'error');
    }
}

function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }
    
    document.getElementById('cameraPreview').classList.remove('active');
    document.getElementById('cameraPlaceholder').classList.remove('hidden');
}

function takePhoto() {
    if (!cameraStream) {
        showToast('Please start the camera first', 'warning');
        return;
    }
    
    const video = document.getElementById('cameraPreview');
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    
    const mediaItem = {
        id: Date.now().toString(),
        type: 'image',
        data: imageData,
        name: `photo_${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`,
        timestamp: new Date().toISOString()
    };
    
    currentSurvey.media.push(mediaItem);
    renderMediaGallery();
    autoSave();
    
    showToast('Photo captured', 'success');
}

async function toggleVideoRecording() {
    if (isVideoRecording) {
        stopVideoRecording();
    } else {
        startVideoRecording();
    }
}

async function startVideoRecording() {
    if (!cameraStream) {
        try {
            cameraStream = await navigator.mediaDevices.getUserMedia({ 
                video: { facingMode: 'environment' }, 
                audio: true 
            });
            
            const video = document.getElementById('cameraPreview');
            video.srcObject = cameraStream;
            video.classList.add('active');
            document.getElementById('cameraPlaceholder').classList.add('hidden');
        } catch (err) {
            showToast('Could not access camera: ' + err.message, 'error');
            return;
        }
    }
    
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(cameraStream);
    
    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
            recordedChunks.push(e.data);
        }
    };
    
    mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: 'video/webm' });
        const reader = new FileReader();
        reader.onload = () => {
            const mediaItem = {
                id: Date.now().toString(),
                type: 'video',
                data: reader.result,
                name: `video_${new Date().toISOString().replace(/[:.]/g, '-')}.webm`,
                timestamp: new Date().toISOString()
            };
            
            currentSurvey.media.push(mediaItem);
            renderMediaGallery();
            autoSave();
        };
        reader.readAsDataURL(blob);
    };
    
    mediaRecorder.start();
    isVideoRecording = true;
    
    document.getElementById('videoRecordIcon').className = 'fas fa-stop';
    document.getElementById('videoRecordIcon').parentElement.style.background = 'var(--danger)';
    
    showToast('Video recording started', 'success');
}

function stopVideoRecording() {
    if (mediaRecorder && isVideoRecording) {
        mediaRecorder.stop();
        isVideoRecording = false;
        
        document.getElementById('videoRecordIcon').className = 'fas fa-video-slash';
        document.getElementById('videoRecordIcon').parentElement.style.background = '';
        
        showToast('Video saved', 'success');
    }
}

// ============================================
// File Upload
// ============================================
function handleFileUpload(event) {
    handleFiles(event.target.files);
}

function handleFiles(files) {
    Array.from(files).forEach(file => {
        if (file.size > 50 * 1024 * 1024) {
            showToast(`File "${file.name}" exceeds 50MB limit`, 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const mediaItem = {
                id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
                type: file.type.startsWith('image/') ? 'image' : 
                      file.type.startsWith('video/') ? 'video' : 'file',
                data: e.target.result,
                name: file.name,
                size: file.size,
                timestamp: new Date().toISOString()
            };
            
            currentSurvey.media.push(mediaItem);
            renderMediaGallery();
            autoSave();
        };
        reader.readAsDataURL(file);
    });
    
    if (files.length > 0) {
        showToast(`${files.length} file(s) uploaded`, 'success');
    }
}

function renderMediaGallery() {
    const gallery = document.getElementById('mediaGallery');
    const count = document.getElementById('mediaCount');
    
    count.textContent = currentSurvey.media.length;
    
    if (currentSurvey.media.length === 0) {
        gallery.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-image"></i>
                <p>No media attached yet. Take photos, record videos, or upload files.</p>
            </div>
        `;
        return;
    }
    
    gallery.innerHTML = currentSurvey.media.map((item, index) => {
        let preview;
        if (item.type === 'image') {
            preview = `<img src="${item.data}" alt="${item.name}">`;
        } else if (item.type === 'video') {
            preview = `
                <video src="${item.data}"></video>
                <div class="media-type">VIDEO</div>
            `;
        } else {
            const icon = getFileIcon(item.name);
            preview = `
                <div class="file-icon">
                    <i class="fas ${icon}"></i>
                    <span>${item.name}</span>
                </div>
            `;
        }
        
        return `
            <div class="media-item" onclick="previewMedia(${index})">
                ${preview}
                <button class="delete-media" onclick="event.stopPropagation(); deleteMedia(${index})">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
    }).join('');
}

function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const iconMap = {
        'pdf': 'fa-file-pdf',
        'doc': 'fa-file-word', 'docx': 'fa-file-word',
        'xls': 'fa-file-excel', 'xlsx': 'fa-file-excel',
        'ppt': 'fa-file-powerpoint', 'pptx': 'fa-file-powerpoint',
        'zip': 'fa-file-archive', 'rar': 'fa-file-archive',
        'txt': 'fa-file-alt'
    };
    return iconMap[ext] || 'fa-file';
}

function previewMedia(index) {
    currentMediaIndex = index;
    const item = currentSurvey.media[index];
    
    document.getElementById('mediaModalTitle').textContent = item.name;
    
    let preview;
    if (item.type === 'image') {
        preview = `<img src="${item.data}" style="max-width:100%; max-height:70vh; object-fit:contain;">`;
    } else if (item.type === 'video') {
        preview = `<video src="${item.data}" controls style="max-width:100%; max-height:70vh;"></video>`;
    } else {
        preview = `
            <div style="text-align:center; padding:60px;">
                <i class="fas ${getFileIcon(item.name)}" style="font-size:64px; color:var(--primary);"></i>
                <p style="margin-top:20px;">${item.name}</p>
                <a href="${item.data}" download="${item.name}" class="btn-primary" style="margin-top:20px;">
                    <i class="fas fa-download"></i> Download
                </a>
            </div>
        `;
    }
    
    document.getElementById('mediaPreviewContainer').innerHTML = preview;
    openModal('mediaModal');
}

function deleteMedia(index) {
    if (confirm('Delete this media?')) {
        currentSurvey.media.splice(index, 1);
        renderMediaGallery();
        autoSave();
        showToast('Media deleted', 'success');
    }
}

function deleteCurrentMedia() {
    if (currentMediaIndex !== null) {
        deleteMedia(currentMediaIndex);
        closeModal('mediaModal');
    }
}

// ============================================
// Custom Metadata Fields
// ============================================
function addMetadataField() {
    document.getElementById('metadataFieldName').value = '';
    document.getElementById('metadataFieldType').value = 'text';
    document.getElementById('metadataFieldOptions').value = '';
    document.getElementById('metadataRequired').checked = false;
    document.getElementById('metadataOptionsGroup').style.display = 'none';
    openModal('metadataModal');
}

function updateMetadataOptions() {
    const type = document.getElementById('metadataFieldType').value;
    document.getElementById('metadataOptionsGroup').style.display = type === 'select' ? 'block' : 'none';
}

function saveMetadataField() {
    const name = document.getElementById('metadataFieldName').value.trim();
    const type = document.getElementById('metadataFieldType').value;
    const options = document.getElementById('metadataFieldOptions').value;
    const required = document.getElementById('metadataRequired').checked;
    
    if (!name) {
        showToast('Please enter a field name', 'error');
        return;
    }
    
    // Remove empty state if present
    const container = document.getElementById('metadataFields');
    if (container.querySelector('.empty-state')) {
        container.innerHTML = '';
    }
    
    const fieldId = 'meta_' + Date.now();
    let inputHtml;
    
    switch(type) {
        case 'select':
            const opts = options.split(',').map(o => `<option value="${o.trim()}">${o.trim()}</option>`).join('');
            inputHtml = `<select id="${fieldId}" ${required ? 'required' : ''}><option value="">Select...</option>${opts}</select>`;
            break;
        case 'checkbox':
            inputHtml = `<input type="checkbox" id="${fieldId}" ${required ? 'required' : ''}>`;
            break;
        case 'number':
            inputHtml = `<input type="number" id="${fieldId}" placeholder="Enter number" ${required ? 'required' : ''}>`;
            break;
        case 'date':
            inputHtml = `<input type="date" id="${fieldId}" ${required ? 'required' : ''}>`;
            break;
        default:
            inputHtml = `<input type="text" id="${fieldId}" placeholder="Enter ${name}" ${required ? 'required' : ''}>`;
    }
    
    const fieldDiv = document.createElement('div');
    fieldDiv.className = 'metadata-field';
    fieldDiv.innerHTML = `
        <label>${name}${required ? ' *' : ''}</label>
        ${inputHtml}
        <button class="btn-icon" onclick="removeMetadataField(this)" title="Remove field">
            <i class="fas fa-trash"></i>
        </button>
    `;
    
    container.appendChild(fieldDiv);
    closeModal('metadataModal');
    autoSave();
    
    showToast('Metadata field added', 'success');
}

function removeMetadataField(btn) {
    if (confirm('Remove this field?')) {
        btn.closest('.metadata-field').remove();
        
        // Check if empty
        const container = document.getElementById('metadataFields');
        if (container.children.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tag"></i>
                    <p>No custom fields yet. Click "Add Field" to create metadata fields for your survey.</p>
                </div>
            `;
        }
        autoSave();
    }
}

// ============================================
// Surveys List
// ============================================
function renderSurveysList() {
    const container = document.getElementById('surveysList');
    
    if (surveys.length === 0) {
        container.innerHTML = `
            <div class="empty-state large">
                <i class="fas fa-clipboard-list"></i>
                <h3>No Surveys Yet</h3>
                <p>Create your first survey to get started</p>
                <button class="btn-primary" onclick="newSurvey()">Create Survey</button>
            </div>
        `;
        return;
    }
    
    const searchTerm = document.getElementById('surveySearch')?.value.toLowerCase() || '';
    const filtered = surveys.filter(s => 
        s.title.toLowerCase().includes(searchTerm) || 
        s.location.toLowerCase().includes(searchTerm)
    ).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    container.innerHTML = filtered.map(survey => {
        const date = new Date(survey.updatedAt).toLocaleDateString();
        const mediaCount = survey.media?.length || 0;
        const hasNotes = survey.notes && survey.notes.length > 0;
        
        return `
            <div class="survey-card">
                <div class="survey-info">
                    <h3>${escapeHtml(survey.title)}</h3>
                    <p>
                        <i class="fas fa-map-marker-alt"></i> ${escapeHtml(survey.location || 'No location')}
                        <span style="margin: 0 8px;">•</span>
                        <i class="fas fa-calendar"></i> ${date}
                    </p>
                </div>
                <div class="survey-meta">
                    <div class="survey-stats">
                        <span class="stat"><i class="fas fa-image"></i> ${mediaCount}</span>
                        <span class="stat"><i class="fas fa-sticky-note"></i> ${hasNotes ? 'Yes' : 'No'}</span>
                    </div>
                    <div class="survey-actions-list">
                        <button class="btn-icon" onclick="loadSurvey('${survey.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon" onclick="exportSurvey('${survey.id}')" title="Export JSON">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn-icon" onclick="exportSurveyToPDF('${survey.id}')" title="Export PDF">
                            <i class="fas fa-file-pdf"></i>
                        </button>
                        <button class="btn-icon" onclick="deleteSurvey('${survey.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function searchSurveys() {
    renderSurveysList();
}

function loadSurvey(id) {
    const survey = surveys.find(s => s.id === id);
    if (!survey) return;
    
    currentSurvey = { ...survey };
    
    document.getElementById('surveyTitle').value = survey.title;
    document.getElementById('surveyLocation').value = survey.location || '';
    document.getElementById('notesEditor').innerHTML = survey.notes || '';
    
    // Render metadata
    const metadataContainer = document.getElementById('metadataFields');
    if (survey.metadata && survey.metadata.length > 0) {
        metadataContainer.innerHTML = '';
        survey.metadata.forEach(meta => {
            const fieldDiv = document.createElement('div');
            fieldDiv.className = 'metadata-field';
            fieldDiv.innerHTML = `
                <label>${escapeHtml(meta.name)}</label>
                <input type="text" value="${escapeHtml(meta.value || '')}">
                <button class="btn-icon" onclick="removeMetadataField(this)">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            metadataContainer.appendChild(fieldDiv);
        });
    }
    
    // Render media
    renderMediaGallery();
    
    switchTab('survey');
    showToast('Survey loaded', 'success');
}

function deleteSurvey(id) {
    if (!confirm('Delete this survey? This cannot be undone.')) return;
    
    surveys = surveys.filter(s => s.id !== id);
    saveToStorage();
    renderSurveysList();
    updateStorageInfo();
    
    showToast('Survey deleted', 'success');
}

// ============================================
// Export/Import
// ============================================
function exportSurvey(id) {
    const survey = surveys.find(s => s.id === id);
    if (!survey) return;
    
    const dataStr = JSON.stringify(survey, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `survey_${survey.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${id}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('Survey exported', 'success');
}

function exportSurveyToPDF(id) {
    const survey = surveys.find(s => s.id === id);
    if (!survey) return;

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - 2 * margin;
    let y = margin;

    function checkPageBreak(needed) {
        if (y + needed > doc.internal.pageSize.getHeight() - margin) {
            doc.addPage();
            y = margin;
        }
    }

    function stripHtml(html) {
        const tmp = document.createElement('div');
        tmp.innerHTML = html || '';
        return tmp.textContent || tmp.innerText || '';
    }

    function addSectionHeader(text) {
        checkPageBreak(20);
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, y, contentWidth, 10, 'F');
        doc.setTextColor(124, 58, 237);
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text(text, margin + 4, y + 7);
        y += 14;
    }

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Site Survey Pro', margin, 18);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Engineering Survey Report', margin, 26);
    doc.setFontSize(8);
    doc.text('Generated: ' + new Date().toLocaleString(), margin, 33);
    y = 50;

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(survey.title || 'Untitled Survey', margin, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    if (survey.location) {
        doc.text('Location: ' + survey.location, margin, y);
        y += 6;
    }
    doc.text('Created: ' + new Date(survey.createdAt).toLocaleString(), margin, y);
    y += 6;
    doc.text('Last Updated: ' + new Date(survey.updatedAt).toLocaleString(), margin, y);
    y += 10;

    doc.setDrawColor(200, 200, 200);
    doc.line(margin, y, pageWidth - margin, y);
    y += 8;

    const notesText = stripHtml(survey.notes);
    if (notesText.trim()) {
        addSectionHeader('NOTES');
        doc.setTextColor(50, 50, 50);
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const noteLines = doc.splitTextToSize(notesText.trim(), contentWidth);
        noteLines.forEach(line => {
            checkPageBreak(6);
            doc.text(line, margin, y);
            y += 5;
        });
        y += 6;
    }

    if (survey.metadata && survey.metadata.length > 0) {
        addSectionHeader('METADATA');
        checkPageBreak(survey.metadata.length * 8 + 10);
        doc.setFontSize(10);
        survey.metadata.forEach(meta => {
            const val = typeof meta.value === 'boolean' ? (meta.value ? 'Yes' : 'No') : String(meta.value || '');
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(50, 50, 50);
            doc.text(meta.name + ':', margin, y);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(80, 80, 80);
            doc.text(val, margin + 45, y);
            y += 7;
        });
        y += 6;
    }

    if (survey.media && survey.media.length > 0) {
        addSectionHeader('MEDIA (' + survey.media.length + ' items)');

        const images = survey.media.filter(m => m.type === 'image');
        const videos = survey.media.filter(m => m.type === 'video');
        const files = survey.media.filter(m => m.type !== 'image' && m.type !== 'video');

        if (images.length > 0) {
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(50, 50, 50);
            doc.text('Photos (' + images.length + '):', margin, y);
            y += 8;

            const imgWidth = 50;
            const imgHeight = 38;
            const gap = 8;
            let x = margin;
            let rowCount = 0;

            images.forEach((img, idx) => {
                if (x + imgWidth > pageWidth - margin) {
                    x = margin;
                    y += imgHeight + 4;
                    rowCount = 0;
                }
                checkPageBreak(imgHeight + 30);
                try {
                    doc.addImage(img.data, 'JPEG', x, y, imgWidth, imgHeight);
                } catch (e) {
                    doc.setFillColor(230, 230, 230);
                    doc.rect(x, y, imgWidth, imgHeight, 'F');
                    doc.setFontSize(8);
                    doc.setTextColor(150, 150, 150);
                    doc.text('[Image Error]', x + 8, y + 20);
                }
                doc.setFontSize(7);
                doc.setTextColor(100, 100, 100);
                const nameLines = doc.splitTextToSize(img.name, imgWidth);
                doc.text(nameLines[0], x, y + imgHeight + 4);
                x += imgWidth + gap;
                rowCount++;
                if (rowCount === 3) {
                    y += imgHeight + 14;
                    x = margin;
                    rowCount = 0;
                }
            });
            y += imgHeight + 14;
        }

        if (videos.length > 0) {
            checkPageBreak(videos.length * 7 + 10);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(50, 50, 50);
            doc.text('Videos (' + videos.length + '):', margin, y);
            y += 6;
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(80, 80, 80);
            videos.forEach(v => {
                doc.text('  ' + v.name + ' - ' + new Date(v.timestamp).toLocaleString(), margin, y);
                y += 6;
            });
            y += 4;
        }

        if (files.length > 0) {
            checkPageBreak(files.length * 7 + 10);
            doc.setFontSize(10);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(50, 50, 50);
            doc.text('Files (' + files.length + '):', margin, y);
            y += 6;
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(80, 80, 80);
            files.forEach(f => {
                const size = f.size ? ' (' + (f.size / 1024).toFixed(1) + ' KB)' : '';
                doc.text('  ' + f.name + size + ' - ' + new Date(f.timestamp).toLocaleString(), margin, y);
                y += 6;
            });
            y += 4;
        }
    }

    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(
            'Page ' + i + ' of ' + pageCount + ' | Site Survey Pro',
            pageWidth / 2,
            doc.internal.pageSize.getHeight() - 10,
            { align: 'center' }
        );
    }

    const fileName = `survey_${(survey.title || 'untitled').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${id}.pdf`;
    doc.save(fileName);
    showToast('PDF exported successfully', 'success');
}

function exportAllData() {
    const data = { surveys, exportDate: new Date().toISOString() };
    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `site_survey_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('All data exported', 'success');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                
                if (data.surveys && Array.isArray(data.surveys)) {
                    surveys = [...surveys, ...data.surveys];
                } else if (Array.isArray(data)) {
                    surveys = [...surveys, ...data];
                } else {
                    surveys.push(data);
                }
                
                saveToStorage();
                renderSurveysList();
                updateStorageInfo();
                showToast('Data imported successfully', 'success');
            } catch (err) {
                showToast('Invalid file format', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

function clearAllData() {
    if (!confirm('WARNING: This will delete ALL surveys and data. This cannot be undone. Are you sure?')) return;
    if (!confirm('Really sure? All your surveys will be permanently deleted.')) return;
    
    surveys = [];
    localStorage.removeItem('site-survey-pro-data');
    newSurvey();
    updateStorageInfo();
    
    showToast('All data cleared', 'success');
}

// ============================================
// Notes Editor
// ============================================
function formatText(command) {
    document.execCommand(command, false, null);
    document.getElementById('notesEditor').focus();
}

function insertTimestamp() {
    const now = new Date();
    const timestamp = `[${now.toLocaleString()}] `;
    insertTextAtCursor(timestamp);
}

function insertTextAtCursor(text) {
    const editor = document.getElementById('notesEditor');
    
    if (document.execCommand('insertText', false, text)) {
        return;
    }
    
    // Fallback
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        range.deleteContents();
        range.insertNode(document.createTextNode(text));
        range.collapse(false);
    } else {
        editor.innerHTML += text;
    }
}

function clearNotes() {
    if (confirm('Clear all notes?')) {
        document.getElementById('notesEditor').innerHTML = '';
        autoSave();
    }
}

function updateWordCount() {
    // Could implement word count display here
}

// ============================================
// Storage Info
// ============================================
function updateStorageInfo() {
    try {
        const data = localStorage.getItem('site-survey-pro-data') || '';
        const sizeInBytes = new Blob([data]).size;
        const sizeInMB = (sizeInBytes / (1024 * 1024)).toFixed(2);
        const percentage = Math.min((sizeInBytes / (5 * 1024 * 1024)) * 100, 100);
        
        document.getElementById('storageText').textContent = `${sizeInMB} MB`;
        document.getElementById('storageUsed').style.width = `${percentage}%`;
    } catch (e) {
        console.error('Error calculating storage:', e);
    }
}

// ============================================
// Modal System
// ============================================
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
    document.body.style.overflow = '';
}

// Close modal on overlay click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// ============================================
// Help & Settings
// ============================================
function showHelp() {
    openModal('helpModal');
}

// ============================================
// Toast Notifications
// ============================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="fas ${icons[type] || icons.info}"></i>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// ============================================
// Utilities
// ============================================
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Handle page unload
window.addEventListener('beforeunload', (e) => {
    if (isRecording) {
        e.preventDefault();
        e.returnValue = '';
    }
});
