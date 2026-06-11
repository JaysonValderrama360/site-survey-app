# 🏗️ Site Survey Pro

A comprehensive engineering site survey application designed for field documentation. Take notes, record voice memos with transcription, capture photos and videos, attach files, and create custom metadata fields - all in one place.

## ✨ Features

### 📝 Rich Note Taking
- Rich text editor with formatting (bold, italic, underline)
- Auto-timestamp insertion
- Persistent storage between sessions

### 🎤 Voice to Text
- Real-time speech-to-text transcription
- Multiple language support
- Hands-free note taking for field work
- Continuous recording mode

### 📷 Media Capture
- **Camera Integration**: Take photos directly from the app
- **Video Recording**: Record site videos with audio
- **File Uploads**: Attach PDFs, documents, spreadsheets
- **Drag & Drop**: Easy file upload with drag and drop

### 🏷️ Custom Metadata Fields
- Create your own data fields
- Field types: Text, Number, Date, Dropdown, Checkbox
- Required field validation
- Project-specific customization

### 📊 Survey Management
- Save and organize multiple surveys
- Search and filter surveys
- Export surveys as JSON
- Import/backup functionality

### 🎓 Interactive Tutorial
- Step-by-step onboarding for new users
- Feature highlights and explanations
- Restart tutorial anytime from settings

### ⌨️ Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| `Ctrl + N` | New Survey |
| `Ctrl + S` | Save Survey |
| `Ctrl + R` | Start/Stop Recording |
| `Ctrl + P` | Take Photo |
| `Ctrl + M` | Add Metadata Field |
| `?` | Show Help |

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) version 14 or higher
- Modern web browser with camera and microphone support
- HTTPS or localhost access (required for camera/microphone)

### Installation

1. Navigate to the app directory:
```bash
cd site-survey-app
```

2. Start the server:
```bash
npm start
```

3. Open your browser:
```
http://localhost:3001
```

## 📱 Usage Guide

### Creating a New Survey
1. Click "New Survey" or press `Ctrl + N`
2. Enter survey title and location
3. Add notes in the rich text editor
4. Use the record button for voice transcription
5. Capture photos/videos or upload files
6. Add custom metadata fields as needed
7. Click "Save Survey"

### Using Voice Transcription
1. Click the red "Record" button in the Notes section
2. Speak clearly - your words will appear in the notes
3. Click "Stop" when finished
4. Edit transcribed text as needed

### Capturing Media
1. Click "Start Camera" to activate your device camera
2. Click the camera icon to take photos
3. Click the video icon to start/stop video recording
4. Or drag & drop files onto the upload area

### Creating Custom Metadata Fields
1. Click "Add Field" in the Custom Metadata section
2. Enter field name and select type
3. For dropdown fields, enter comma-separated options
4. Mark as required if needed
5. Click "Add Field"

## 🔒 Security & Privacy

- All data stored locally in your browser (localStorage)
- No data sent to external servers
- Camera and microphone access only with your permission
- Enterprise-grade security headers implemented
- Content Security Policy (CSP) protection

### Storage Limitations
- Data persists between browser sessions
- Storage limit: ~5-10MB (browser dependent)
- Works offline
- Data is device/browser specific
- Use Export feature for backups

## ☁️ Future: SharePoint/OneDrive Integration

Coming soon: Cloud synchronization options

- **SharePoint**: Sync surveys to SharePoint document libraries
- **OneDrive**: Automatic backup to your OneDrive
- **Team Collaboration**: Share surveys with team members
- **Version History**: Track changes over time

## 🛠️ Technical Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Node.js HTTP server
- **Storage**: Browser localStorage
- **Speech Recognition**: Web Speech API
- **Media Capture**: MediaDevices API, MediaRecorder API
- **Styling**: Modern CSS with CSS variables

## 🌐 Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome/Edge | ✅ Full support (recommended) |
| Firefox | ✅ Full support |
| Safari | ⚠️ Limited (voice transcription) |
| Mobile Chrome | ✅ Full support |
| Mobile Safari | ⚠️ Limited |

## 📝 Data Structure

```json
{
  "id": "timestamp-id",
  "title": "Survey Title",
  "location": "Site Address",
  "notes": "HTML formatted notes",
  "metadata": [
    { "name": "Inspector", "value": "John Doe" },
    { "name": "Equipment ID", "value": "EQ-001" }
  ],
  "media": [
    {
      "id": "media-id",
      "type": "image|video|file",
      "data": "base64-data",
      "name": "filename.jpg",
      "timestamp": "ISO-date"
    }
  ],
  "createdAt": "ISO-date",
  "updatedAt": "ISO-date"
}
```

## 🐛 Troubleshooting

### Camera not working
- Ensure you're using HTTPS or localhost
- Check browser permissions for camera access
- Try a different browser (Chrome/Edge recommended)

### Voice transcription not working
- Check microphone permissions
- Use Chrome or Edge for best support
- Ensure you're in a quiet environment

### Storage full
- Export and backup old surveys
- Delete unused media files
- Clear browser data if necessary

## 📄 License

MIT License - feel free to use and modify for your needs.

---

**Site Survey Pro** - Streamlined field documentation for engineering professionals.
